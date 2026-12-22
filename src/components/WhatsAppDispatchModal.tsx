import React, { useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  Loader2,
  Lock,
  Minus,
  Package,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { DeliveryZone, WhatsAppLead } from '../types';
import { buildWhatsAppUrl, formatINR } from '../data/initialCatalog';
import { WhatsAppIcon } from './BrandMark';

interface WhatsAppDispatchModalProps {
  lead: WhatsAppLead | null;
  merchantPhone: string;
  deliveryZones: DeliveryZone[];
  defaultCustomerName?: string;
  defaultCustomerPhone?: string;
  defaultCustomerAddress?: string;
  isSavingToFirestore?: boolean;
  firestoreSaved?: boolean;
  onSaveChatDetails: (
    lead: WhatsAppLead,
    customerName: string,
    customerNote: string,
    deliveryArea?: string,
    deliveryCharge?: number,
    quantity?: number,
    paymentMethod?: string,
    transactionId?: string,
  ) => Promise<void>;
  onClose: () => void;
}

interface ConfirmedReceiptSnapshot {
  transactionId: string;
  confirmedAt: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  productSummary: string;
  quantity: number;
  paymentMethod: string;
  deliveryArea: string;
  deliveryChargeLabel: string;
  totalLabel: string;
}

function generateTransactionId(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let randNum = Math.floor(1000 + Math.random() * 9000);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    randNum = 1000 + (arr[0] % 9000);
  }
  return `TXN-${datePart}-${randNum}`;
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : ['—'];
}

export function WhatsAppDispatchModal({
  lead,
  merchantPhone,
  deliveryZones,
  defaultCustomerName = '',
  defaultCustomerPhone = '',
  defaultCustomerAddress = '',
  isSavingToFirestore = false,
  onSaveChatDetails,
  onClose,
}: WhatsAppDispatchModalProps) {
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [customerPhone, setCustomerPhone] = useState(defaultCustomerPhone);
  const [customerAddress, setCustomerAddress] = useState(
    defaultCustomerAddress,
  );
  const [quantity, setQuantity] = useState(lead?.quantity ?? 1);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    deliveryZones[0]?.id || '',
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [confirmedReceipt, setConfirmedReceipt] =
    useState<ConfirmedReceiptSnapshot | null>(null);

  useEffect(() => {
    setCustomerName(defaultCustomerName);
    setCustomerPhone(defaultCustomerPhone);
    setCustomerAddress(defaultCustomerAddress);
    setQuantity(lead?.quantity ?? 1);
    setSelectedZoneId(deliveryZones[0]?.id || '');
    setFormError(null);
    setIsConfirming(false);
    setOrderConfirmed(false);
    setConfirmedReceipt(null);
  }, [
    lead?.id,
    lead?.quantity,
    defaultCustomerName,
    defaultCustomerPhone,
    defaultCustomerAddress,
  ]);

  useEffect(() => {
    if (!selectedZoneId && deliveryZones.length > 0) {
      setSelectedZoneId(deliveryZones[0].id);
    }
  }, [deliveryZones, selectedZoneId]);

  useEffect(() => {
    if (!lead) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lead, onClose]);

  if (!lead) return null;

  const isGeneralInquiry = lead.productId === 'header-direct';
  const cartItems = lead.cartItems && lead.cartItems.length > 0 ? lead.cartItems : null;
  const isCartOrder = Boolean(cartItems);
  const totalCartUnits = cartItems
    ? cartItems.reduce((sum, item) => sum + item.quantity, 0)
    : quantity;
  const unitPrice = lead.unitPrice ?? lead.price;
  const itemSubtotal = isGeneralInquiry
    ? 0
    : cartItems
      ? cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
      : unitPrice * quantity;
  const selectedZone =
    deliveryZones.find((z) => z.id === selectedZoneId) || null;
  const deliveryCharge = selectedZone
    ? selectedZone.deliveryType === 'free'
      ? 0
      : selectedZone.charge
    : undefined;
  const totalPayable = isGeneralInquiry
    ? (deliveryCharge ?? 0)
    : itemSubtotal + (deliveryCharge ?? 0);

  const combinedCustomerNote = [
    customerPhone.trim() ? `Phone: ${customerPhone.trim()}` : null,
    customerAddress.trim() ? `Address: ${customerAddress.trim()}` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const baseOrderMessage = isGeneralInquiry
    ? lead.message
    : cartItems
      ? `Hi NAAZ PRODUCTION! I want to order (${totalCartUnits} items): ${cartItems
          .map(
            (item) =>
              `${item.product.title} (${item.selectedSize}/${item.selectedColor}) x${item.quantity} = ${formatINR(item.product.price * item.quantity)}`,
          )
          .join('; ')} | Items Subtotal: ${formatINR(itemSubtotal)}. Payment: Cash on Delivery (COD).`
      : `Hi NAAZ PRODUCTION! I want to order: ${lead.productTitle} • SKU: ${lead.sku} • ${lead.baseVariant || lead.variantSummary}${quantity > 1 ? ` • Qty: ${quantity}` : ''} (Product Price: ${formatINR(itemSubtotal)}). Payment: Cash on Delivery (COD).`;

  const composedMessage = (() => {
    const extras: string[] = [];
    if (selectedZone) {
      const feeText =
        selectedZone.deliveryType === 'free'
          ? 'FREE Delivery'
          : `Delivery Fee: ${formatINR(selectedZone.charge)}`;
      extras.push(`Delivery Area: ${selectedZone.areaName} (${feeText})`);
      if (!isGeneralInquiry) {
        extras.push(`Total: ${formatINR(totalPayable)}`);
      }
    }
    if (customerName.trim()) {
      extras.push(`Name: ${customerName.trim()}`);
    }
    if (customerPhone.trim()) {
      extras.push(`Phone: ${customerPhone.trim()}`);
    }
    if (customerAddress.trim()) {
      extras.push(`Address: ${customerAddress.trim()}`);
    }
    if (extras.length === 0) return baseOrderMessage;
    return `${baseOrderMessage} | ${extras.join(' | ')}`;
  })();

  const liveWaUrl = buildWhatsAppUrl(merchantPhone, composedMessage);

  const paymentMethodLabel = 'Cash on Delivery (COD)';

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!customerName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!customerPhone.trim()) {
      setFormError('Please enter your mobile number.');
      return;
    }
    if (!customerAddress.trim()) {
      setFormError('Please enter your full delivery address.');
      return;
    }

    const txnId = generateTransactionId();
    const effectiveQty = isGeneralInquiry
      ? 1
      : cartItems
        ? totalCartUnits
        : quantity;
    const productSummary = cartItems
      ? cartItems
          .map(
            (item) =>
              `${item.product.title} (${item.selectedSize}/${item.selectedColor}) x${item.quantity}`,
          )
          .join(', ')
      : `${lead.productTitle}${lead.baseVariant ? ` (${lead.baseVariant})` : ''}`;

    setIsConfirming(true);
    try {
      await onSaveChatDetails(
        lead,
        customerName.trim(),
        combinedCustomerNote,
        selectedZone?.areaName,
        deliveryCharge,
        isGeneralInquiry ? undefined : quantity,
        paymentMethodLabel,
        txnId,
      );
      setConfirmedReceipt({
        transactionId: txnId,
        confirmedAt: new Date().toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        productSummary,
        quantity: effectiveQty,
        paymentMethod: paymentMethodLabel,
        deliveryArea: selectedZone?.areaName || 'Standard Delivery',
        deliveryChargeLabel: selectedZone
          ? deliveryCharge === 0
            ? 'Free'
            : formatINR(deliveryCharge ?? 0)
          : 'Free',
        totalLabel: isGeneralInquiry ? 'COD' : formatINR(totalPayable),
      });
      setOrderConfirmed(true);
    } catch {
      setFormError(
        'Could not confirm order right now. Please try Order via WhatsApp.',
      );
    } finally {
      setIsConfirming(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!confirmedReceipt) return;

    const canvas = document.createElement('canvas');
    const width = 900;
    const padding = 52;
    const contentWidth = width - padding * 2;
    const labelColWidth = 220;
    const valueMaxWidth = contentWidth - labelColWidth - 24;

    const measureCtx = canvas.getContext('2d');
    if (!measureCtx) return;

    measureCtx.font = '600 22px system-ui, -apple-system, sans-serif';
    const rows: Array<{ label: string; value: string; mono?: boolean; highlight?: boolean }> = [
      { label: 'Transaction ID', value: confirmedReceipt.transactionId, mono: true },
      { label: 'Order Date', value: confirmedReceipt.confirmedAt },
      { label: 'Customer Name', value: confirmedReceipt.customerName },
      { label: 'Phone Number', value: confirmedReceipt.customerPhone },
      { label: 'Delivery Address', value: confirmedReceipt.customerAddress },
      { label: 'Product', value: confirmedReceipt.productSummary },
      { label: 'Quantity', value: String(confirmedReceipt.quantity) },
      { label: 'Delivery Area', value: `${confirmedReceipt.deliveryArea} (${confirmedReceipt.deliveryChargeLabel})` },
      { label: 'Payment Method', value: confirmedReceipt.paymentMethod },
      { label: 'Total Payable', value: confirmedReceipt.totalLabel, highlight: true },
    ];

    const measuredRows = rows.map((row) => {
      measureCtx.font = row.mono
        ? '700 22px ui-monospace, SFMono-Regular, Menlo, monospace'
        : '600 22px system-ui, -apple-system, sans-serif';
      const wrapped = wrapCanvasLines(measureCtx, row.value, valueMaxWidth);
      return { ...row, lines: wrapped };
    });

    const rowHeights = measuredRows.map((r) => Math.max(44, r.lines.length * 30 + 18));
    const rowsTotalHeight = rowHeights.reduce((sum, h) => sum + h, 0);
    const height = 220 + rowsTotalHeight + 175;

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#faf7f2';
    ctx.fillRect(0, 0, width, height);

    // Outer receipt card
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d4a438';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(24, 24, width - 48, height - 48, 20);
    ctx.fill();
    ctx.stroke();

    // Header band
    ctx.fillStyle = '#0d0e10';
    ctx.beginPath();
    ctx.roundRect(24, 24, width - 48, 128, [20, 20, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#d4a438';
    ctx.font = '800 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('NAAZ PRODUCTION — Order Receipt', padding, 82);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('Naaz Producation • Order Confirmed', padding, 120);

    // Delivery within 24 Hours banner
    ctx.fillStyle = '#fef2f2';
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padding, 170, contentWidth, 46, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('Delivery within 24 Hours', padding + 18, 201);

    // Rows
    let y = 236;
    measuredRows.forEach((row, index) => {
      const h = rowHeights[index];
      if (index > 0) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
      }

      ctx.fillStyle = '#64748b';
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(row.label, padding, y + 30);

      ctx.fillStyle = row.highlight ? '#006d2f' : '#191c1e';
      ctx.font = row.mono
        ? '700 22px ui-monospace, SFMono-Regular, Menlo, monospace'
        : row.highlight
          ? '800 24px system-ui, -apple-system, sans-serif'
          : '600 22px system-ui, -apple-system, sans-serif';

      row.lines.forEach((line, lineIdx) => {
        ctx.fillText(line, padding + labelColWidth, y + 30 + lineIdx * 30);
      });

      y += h;
    });

    // Footer policy
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(padding, y + 14, contentWidth, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#006d2f';
    ctx.font = '700 19px system-ui, -apple-system, sans-serif';
    ctx.fillText('Easy 2-Day Replacement & Return Policy', padding + 18, y + 44);
    ctx.fillStyle = '#475569';
    ctx.font = '500 17px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      'Replace or return unused items in original packaging within 2 days of delivery.',
      padding + 18,
      y + 72,
    );

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `NAAZ-PRODUCTION-Receipt-${confirmedReceipt.transactionId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-dispatch-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[780px] max-h-[92vh] overflow-y-auto rounded-2xl bg-[#faf7f2] border border-[#e6dfd3] shadow-2xl p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close order panel"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#e6dfd3] text-[#565e74] hover:text-[#191c1e] inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Centered Title Header */}
        <div className="text-center mb-4 sm:mb-5 pr-6 sm:pr-0">
          <h3
            id="wa-dispatch-title"
            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#191c1e]"
          >
            Place Your <span className="text-[#c5962c]">Order</span>
          </h3>
          <div className="w-12 h-[3px] rounded-full bg-[#c5962c] mx-auto mt-1.5 mb-2" />
          <p className="text-xs text-[#565e74]">
            Fill in the form below to confirm your order. We will contact you
            shortly.
          </p>
        </div>

        {/* Two-Column Order Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* Left Column: Dark Gold-Bordered Order Summary Card */}
          <div className="md:col-span-5 rounded-2xl bg-[#0d0e10] border-2 border-[#b88924]/75 p-4 text-white shadow-lg">
            {/* Product Image Box */}
            <div className="w-28 h-28 mx-auto rounded-xl bg-white p-2 flex items-center justify-center overflow-hidden shadow-xs">
              {lead.productImage ? (
                <img
                  src={lead.productImage}
                  alt={lead.productTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#25D366]/15 text-[#006d2f] inline-flex items-center justify-center">
                  <WhatsAppIcon className="w-7 h-7" />
                </div>
              )}
            </div>

            <h4 className="font-display text-sm font-bold text-white mt-3.5 mb-2">
              Order Summary
            </h4>

            <div className="divide-y divide-dashed divide-white/15 text-xs">
              {cartItems ? (
                <>
                  <div className="py-2 space-y-1.5">
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Cart Items ({totalCartUnits})</span>
                      <span className="font-semibold text-white tabular-nums">
                        {formatINR(itemSubtotal)}
                      </span>
                    </div>
                    <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                      {cartItems.map((item) => (
                        <div
                          key={item.key}
                          className="flex items-start justify-between gap-2 text-[11px] text-slate-200"
                        >
                          <span className="truncate">
                            {item.product.title} × {item.quantity}
                          </span>
                          <span className="font-semibold text-white tabular-nums shrink-0">
                            {formatINR(item.product.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="py-2 flex items-start justify-between gap-3">
                    <span className="text-slate-300 shrink-0">Product</span>
                    <span className="text-right font-semibold text-white leading-snug">
                      {lead.productTitle}
                    </span>
                  </div>

                  {!isGeneralInquiry && (
                    <div className="py-2 flex items-center justify-between gap-3">
                      <span className="text-slate-300">Unit Price</span>
                      <span className="font-semibold text-white tabular-nums">
                        {formatINR(unitPrice)}
                      </span>
                    </div>
                  )}

                  {!isGeneralInquiry && (
                    <div className="py-2 flex items-center justify-between gap-3">
                      <span className="text-slate-300">Quantity</span>
                      <span className="font-semibold text-white tabular-nums">
                        {quantity}
                      </span>
                    </div>
                  )}
                </>
              )}

              <div className="py-2 flex items-center justify-between gap-3">
                <span className="text-slate-300">Delivery Charge</span>
                <span className="font-semibold text-white tabular-nums">
                  {selectedZone
                    ? deliveryCharge === 0
                      ? 'Free'
                      : formatINR(deliveryCharge ?? 0)
                    : 'Free'}
                </span>
              </div>
            </div>

            <div className="pt-2.5 mt-1 border-t border-white/15 flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#d4a438]">
                Total
              </span>
              <span className="font-display text-base font-extrabold text-[#d4a438] tabular-nums">
                {isGeneralInquiry ? 'COD' : formatINR(totalPayable)}
              </span>
            </div>

            <div className="mt-3 pt-2.5 border-t border-dashed border-white/15 space-y-2">
              <div className="rounded-lg bg-red-500/15 border border-red-400/50 px-3 py-2 flex items-center gap-2 text-xs sm:text-sm font-extrabold text-red-400">
                <Clock className="w-4 h-4 text-red-400 shrink-0" />
                <span>Delivery within 24 Hours</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#d4a438]">
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span>Easy 2-Day Replacement &amp; Return Policy</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-relaxed pl-5">
                  Replace or return unused items in original packaging within 2
                  days of delivery.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: White Your Details Card */}
          <div className="md:col-span-7 rounded-2xl bg-white border border-[#e6dfd3] p-4 shadow-sm">
            {orderConfirmed && confirmedReceipt ? (
              <div className="py-2 space-y-4">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[#25D366]/15 text-[#006d2f] inline-flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h4 className="font-display text-lg font-bold text-[#191c1e]">
                    Order Confirmed!
                  </h4>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 border border-red-200 px-3.5 py-1 text-xs sm:text-sm font-extrabold text-red-600">
                    <Clock className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Delivery within 24 Hours</span>
                  </div>
                </div>

                {/* Order Confirmation Summary */}
                <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] divide-y divide-[#e2e8f0] text-xs">
                  <div className="px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#565e74]">Transaction ID</span>
                    <span className="font-mono font-bold text-[#191c1e] tabular-nums">
                      {confirmedReceipt.transactionId}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#565e74]">Name</span>
                    <span className="font-semibold text-[#191c1e] text-right">
                      {confirmedReceipt.customerName}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#565e74]">Phone</span>
                    <span className="font-semibold text-[#191c1e] tabular-nums">
                      {confirmedReceipt.customerPhone}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-start justify-between gap-3">
                    <span className="text-[#565e74] shrink-0">Address</span>
                    <span className="font-medium text-[#191c1e] text-right leading-snug">
                      {confirmedReceipt.customerAddress}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-start justify-between gap-3">
                    <span className="text-[#565e74] shrink-0">Product</span>
                    <span className="font-semibold text-[#191c1e] text-right leading-snug">
                      {confirmedReceipt.productSummary}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#565e74]">Quantity</span>
                    <span className="font-semibold text-[#191c1e] tabular-nums">
                      {confirmedReceipt.quantity}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#565e74]">Payment Method</span>
                    <span className="font-semibold text-[#191c1e]">
                      {confirmedReceipt.paymentMethod}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-2 bg-[#f0fdf4]/70">
                    <span className="font-bold text-[#191c1e]">Total Payable</span>
                    <span className="font-display font-extrabold text-sm text-[#006d2f] tabular-nums">
                      {confirmedReceipt.totalLabel}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] font-medium text-[#006d2f] text-center">
                  Covered by our Easy 2-Day Replacement &amp; Return Policy.
                </p>

                {/* Two Buttons Below: OK and Download */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-11 rounded-xl bg-[#191c1e] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadReceipt}
                    className="h-11 rounded-xl bg-gradient-to-r from-[#d4a438] to-[#a67c1e] hover:from-[#c5962c] hover:to-[#946c16] text-[#191c1e] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmOrder} className="space-y-3">
                <div className="flex items-center gap-2 pb-1">
                  <Package className="w-4 h-4 text-[#b88924]" />
                  <h4 className="font-display text-sm font-bold text-[#191c1e]">
                    Your Details
                  </h4>
                </div>

                {/* Your Name & Mobile Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="wa-customer-name"
                      className="block text-[11px] font-bold text-[#191c1e]"
                    >
                      Your Name <span className="text-[#ba1a1a]">*</span>
                    </label>
                    <input
                      id="wa-customer-name"
                      type="text"
                      maxLength={100}
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="Enter your full name"
                      className="w-full h-9 px-3 rounded-lg bg-white border border-[#d8d1c5] text-xs text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#c5962c]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="wa-customer-phone"
                      className="block text-[11px] font-bold text-[#191c1e]"
                    >
                      Mobile Number <span className="text-[#ba1a1a]">*</span>
                    </label>
                    <input
                      id="wa-customer-phone"
                      type="tel"
                      maxLength={24}
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="Enter your mobile number"
                      className="w-full h-9 px-3 rounded-lg bg-white border border-[#d8d1c5] text-xs text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#c5962c]"
                    />
                  </div>
                </div>

                {/* Full Address */}
                <div className="space-y-1">
                  <label
                    htmlFor="wa-customer-address"
                    className="block text-[11px] font-bold text-[#191c1e]"
                  >
                    Full Address <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <textarea
                    id="wa-customer-address"
                    rows={2}
                    maxLength={350}
                    value={customerAddress}
                    onChange={(e) => {
                      setCustomerAddress(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Village / area, police station, district, PIN"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#d8d1c5] text-xs text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#c5962c] resize-none"
                  />
                </div>

                {/* Delivery Area Dropdown + Quantity */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  {deliveryZones.length > 0 && (
                    <div
                      className={
                        isGeneralInquiry || isCartOrder
                          ? 'sm:col-span-12'
                          : 'sm:col-span-8'
                      }
                    >
                      <label
                        htmlFor="wa-delivery-area"
                        className="block text-[11px] font-bold text-[#191c1e] mb-1"
                      >
                        Delivery Area <span className="text-[#ba1a1a]">*</span>
                      </label>
                      <select
                        id="wa-delivery-area"
                        value={selectedZoneId}
                        onChange={(e) => setSelectedZoneId(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#d8d1c5] text-xs font-medium text-[#191c1e] focus:outline-none focus:border-[#c5962c]"
                      >
                        {deliveryZones.map((zone) => {
                          const feeText =
                            zone.deliveryType === 'free'
                              ? 'Free'
                              : formatINR(zone.charge);
                          return (
                            <option key={zone.id} value={zone.id}>
                              {zone.areaName} ({feeText})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}

                  {!isGeneralInquiry && !isCartOrder && (
                    <div
                      className={
                        deliveryZones.length > 0
                          ? 'sm:col-span-4'
                          : 'sm:col-span-12'
                      }
                    >
                      <span className="block text-[11px] font-bold text-[#191c1e] mb-1">
                        Quantity
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={quantity <= 1}
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          aria-label="Decrease order quantity"
                          className="w-8 h-9 rounded-lg bg-white border border-[#d8d1c5] hover:bg-[#f2f4f6] disabled:opacity-40 inline-flex items-center justify-center text-[#191c1e] cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={quantity}
                          onChange={(e) => {
                            const val = Math.round(Number(e.target.value));
                            if (Number.isFinite(val)) {
                              setQuantity(Math.max(1, Math.min(99, val)));
                            }
                          }}
                          aria-label="Order quantity"
                          className="w-12 h-9 text-center rounded-lg bg-white border border-[#d8d1c5] text-xs font-bold text-[#191c1e] tabular-nums focus:outline-none focus:border-[#c5962c]"
                        />
                        <button
                          type="button"
                          disabled={quantity >= 99}
                          onClick={() =>
                            setQuantity((q) => Math.min(99, q + 1))
                          }
                          aria-label="Increase order quantity"
                          className="w-8 h-9 rounded-lg bg-white border border-[#d8d1c5] hover:bg-[#f2f4f6] disabled:opacity-40 inline-flex items-center justify-center text-[#191c1e] cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method (Cash on Delivery Only) */}
                <div className="space-y-1">
                  <span className="block text-[11px] font-bold text-[#191c1e]">
                    Payment Method
                  </span>
                  <div className="h-9 px-3 rounded-lg border border-[#16a34a]/70 bg-[#f0fdf4]/70 flex items-center gap-2 text-xs font-semibold text-[#191c1e]">
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-[#16a34a] inline-flex items-center justify-center shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                    </span>
                    <Banknote className="w-3.5 h-3.5 text-[#006d2f] shrink-0" />
                    <span>Cash on Delivery</span>
                  </div>
                </div>

                {/* Delivery within 24 Hours + Easy 2-Day Replacement & Return Policy */}
                <div className="rounded-lg border border-dashed border-[#d4a438]/80 bg-[#fffcf5] px-3 py-2 space-y-1.5 text-[11px] text-[#3c4a3d]">
                  <div className="inline-flex items-center gap-1.5 rounded bg-red-50 border border-red-200 px-2.5 py-1 text-xs sm:text-sm font-extrabold text-red-600">
                    <Clock className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Delivery within 24 Hours</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <RefreshCw className="w-3.5 h-3.5 text-[#006d2f] shrink-0 mt-0.5" />
                    <div className="leading-snug">
                      <span className="font-bold text-[#191c1e]">
                        Easy 2-Day Replacement &amp; Return Policy:
                      </span>{' '}
                      Replace or return unused items in original packaging
                      within 2 days of delivery.
                    </div>
                  </div>
                </div>

                {formError && (
                  <p className="text-xs font-medium text-[#93000a]">
                    {formError}
                  </p>
                )}

                {/* Action Buttons */}
                <div className="space-y-2 pt-0.5">
                  <button
                    type="submit"
                    disabled={isConfirming || isSavingToFirestore}
                    className="w-full h-10 rounded-full bg-gradient-to-r from-[#d4a438] to-[#a67c1e] hover:from-[#c5962c] hover:to-[#946c16] disabled:opacity-60 text-[#191c1e] font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                  >
                    {isConfirming ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Confirming Order...</span>
                      </>
                    ) : (
                      <>
                        <CheckSquare className="w-4 h-4 text-[#166534]" />
                        <span>Confirm Order</span>
                      </>
                    )}
                  </button>

                  <a
                    href={liveWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      void onSaveChatDetails(
                        lead,
                        customerName.trim(),
                        combinedCustomerNote,
                        selectedZone?.areaName,
                        deliveryCharge,
                        isGeneralInquiry ? undefined : quantity,
                        paymentMethodLabel,
                        generateTransactionId(),
                      );
                      onClose();
                    }}
                    className="w-full h-10 rounded-full bg-[#22c55e] hover:bg-[#16a34a] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>Or Order via WhatsApp</span>
                  </a>
                </div>

                {/* Safe Privacy Footer */}
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#64748b] pt-0.5">
                  <Lock className="w-3 h-3 text-[#b88924] shrink-0" />
                  <span>
                    Your information is completely safe. Pay when you receive
                    the product.
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
