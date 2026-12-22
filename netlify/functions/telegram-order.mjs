function asTrimmedString(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function asPositiveInt(value, fallback, max = 999) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(1, Math.min(max, Math.round(num)));
}

function asNonNegativeNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 100000000) return null;
  return Math.round(num);
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInrPlain(amount) {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
  }

  try {
    const rawBody = event.isBase64Encoded && event.body
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body || '';

    if (rawBody.length > 65536) {
      return jsonResponse(413, { ok: false, error: 'Order payload is too large.' });
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return jsonResponse(400, { ok: false, error: 'Invalid JSON payload.' });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonResponse(400, { ok: false, error: 'Invalid order payload.' });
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
      return jsonResponse(400, {
        ok: false,
        error: 'Missing required order fields (Name, Phone, Address, Product, or Transaction ID).',
      });
    }

    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    const itemLines = [];
    for (const rawItem of rawItems) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const itemTitle = asTrimmedString(rawItem.title, 160);
      if (!itemTitle) continue;
      const itemVariant = asTrimmedString(rawItem.variant, 100);
      const itemQty = asPositiveInt(rawItem.quantity, 1, 99);
      const itemPrice = asNonNegativeNumber(rawItem.price);
      const variantPart = itemVariant ? ` (${escapeHtml(itemVariant)})` : '';
      const pricePart = itemPrice !== null ? ` — ${formatInrPlain(itemPrice)}` : '';
      itemLines.push(`• ${escapeHtml(itemTitle)}${variantPart} × ${itemQty}${pricePart}`);
    }

    const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').replace(/\s+/g, '');
    const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();

    if (!botToken || !chatId) {
      return jsonResponse(503, {
        ok: false,
        configured: false,
        error: 'Telegram Bot credentials are not configured on the server.',
      });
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

    const tgData = await tgResponse.json().catch(() => null);

    if (!tgResponse.ok || !tgData?.ok) {
      console.error('Telegram API rejected order message:', tgData?.description || tgResponse.status);
      return jsonResponse(502, {
        ok: false,
        sent: false,
        error: tgData?.description || 'Telegram Bot failed to accept the order message.',
      });
    }

    return jsonResponse(200, {
      ok: true,
      sent: true,
      messageId: tgData.result?.message_id ?? null,
    });
  } catch (error) {
    const safeMessage = error instanceof Error ? error.message.replace(/bot[^/]+/gi, 'bot[REDACTED]') : 'Unknown error';
    console.error('Error sending order to Telegram:', safeMessage);
    return jsonResponse(500, {
      ok: false,
      sent: false,
      error: 'Unable to reach Telegram notification service.',
    });
  }
}
