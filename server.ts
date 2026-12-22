import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface TelegramOrderItemInput {
  title?: unknown;
  variant?: unknown;
  quantity?: unknown;
  price?: unknown;
}

function asTrimmedString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function asPositiveInt(value: unknown, fallback: number, max = 999): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(1, Math.min(max, Math.round(num)));
}

function asNonNegativeNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 100000000) return null;
  return Math.round(num);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInrPlain(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/orders/telegram', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | null;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ ok: false, error: 'Invalid order payload.' });
        return;
      }

      const customerName = asTrimmedString(body.customerName, 100);
      const customerPhone = asTrimmedString(body.customerPhone, 32);
      const customerAddress = asTrimmedString(body.customerAddress, 400);
      const productTitle = asTrimmedString(body.productTitle, 200);
      const variantSummary = asTrimmedString(body.variantSummary, 200);
      const quantity = asPositiveInt(body.quantity, 1, 999);
      const paymentMethod = asTrimmedString(body.paymentMethod, 80) || 'Cash on Delivery (COD)';
      const transactionId = asTrimmedString(body.transactionId, 80);
      const deliveryArea = asTrimmedString(body.deliveryArea, 140);
      const deliveryCharge = asNonNegativeNumber(body.deliveryCharge);
      const totalAmount = asNonNegativeNumber(body.totalAmount);

      if (!customerName || !customerPhone || !customerAddress || !productTitle || !transactionId) {
        res.status(400).json({
          ok: false,
          error: 'Missing required order fields (Name, Phone, Address, Product, or Transaction ID).',
        });
        return;
      }

      const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
      const itemLines: string[] = [];
      for (const rawItem of rawItems) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const item = rawItem as TelegramOrderItemInput;
        const itemTitle = asTrimmedString(item.title, 160);
        if (!itemTitle) continue;
        const itemVariant = asTrimmedString(item.variant, 100);
        const itemQty = asPositiveInt(item.quantity, 1, 99);
        const itemPrice = asNonNegativeNumber(item.price);
        const variantPart = itemVariant ? ` (${escapeHtml(itemVariant)})` : '';
        const pricePart = itemPrice !== null ? ` — ${formatInrPlain(itemPrice)}` : '';
        itemLines.push(`• ${escapeHtml(itemTitle)}${variantPart} × ${itemQty}${pricePart}`);
      }

      const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').replace(/\s+/g, '');
      const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();

      if (!botToken || !chatId) {
        res.status(503).json({
          ok: false,
          configured: false,
          error: 'Telegram Bot credentials are not configured on the server.',
        });
        return;
      }

      const lines = [
        '🛒 <b>New Order Received — NAAZ PRODUCTION</b>',
        '',
        `👤 <b>Name:</b> ${escapeHtml(customerName)}`,
        `📞 <b>Phone:</b> ${escapeHtml(customerPhone)}`,
        `📍 <b>Address:</b> ${escapeHtml(customerAddress)}`,
        `📦 <b>Product:</b> ${escapeHtml(productTitle)}${variantSummary && itemLines.length === 0 ? ` (${escapeHtml(variantSummary)})` : ''}`,
        `🔢 <b>Quantity:</b> ${quantity}`,
      ];

      if (itemLines.length > 0) {
        lines.push('', '<b>Items Breakdown:</b>', ...itemLines, '');
      }

      if (deliveryArea) {
        const feeLabel =
          deliveryCharge === null || deliveryCharge === 0
            ? 'Free'
            : formatInrPlain(deliveryCharge);
        lines.push(`🚚 <b>Delivery Area:</b> ${escapeHtml(deliveryArea)} (${feeLabel})`);
      }

      if (totalAmount !== null && totalAmount > 0) {
        lines.push(`💰 <b>Total Payable:</b> ${formatInrPlain(totalAmount)}`);
      }

      lines.push(
        `💳 <b>Payment Method:</b> ${escapeHtml(paymentMethod)}`,
        `🆔 <b>Transaction ID:</b> <code>${escapeHtml(transactionId)}</code>`,
      );

      const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
      const tgResponse = await fetch(telegramUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines.join('\n'),
          parse_mode: 'HTML',
        }),
        signal: AbortSignal.timeout(10000),
      });

      const tgData = (await tgResponse.json().catch(() => null)) as {
        ok?: boolean;
        description?: string;
        result?: { message_id?: number };
      } | null;

      if (!tgResponse.ok || !tgData?.ok) {
        console.error('Telegram API rejected order message:', tgData?.description || tgResponse.status);
        res.status(502).json({
          ok: false,
          sent: false,
          error: tgData?.description || 'Telegram Bot failed to accept the order message.',
        });
        return;
      }

      res.json({
        ok: true,
        sent: true,
        messageId: tgData.result?.message_id ?? null,
      });
    } catch (error) {
      const safeMessage = error instanceof Error ? error.message.replace(/bot[^/]+/gi, 'bot[REDACTED]') : 'Unknown error';
      console.error('Error sending order to Telegram:', safeMessage);
      res.status(500).json({
        ok: false,
        sent: false,
        error: 'Unable to reach Telegram notification service.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`NAAZ PRODUCTION server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
