import React from 'react';
import {
  CheckCircle2,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { DeliveryZone } from '../types';
import { formatINR } from '../data/initialCatalog';

export type InfoModalType = 'shipping' | 'guide' | 'returns' | null;

interface InfoDrawerModalProps {
  type: InfoModalType;
  merchantPhone: string;
  deliveryZones?: DeliveryZone[];
  onClose: () => void;
}

export function InfoDrawerModal({
  type,
  merchantPhone,
  deliveryZones = [],
  onClose,
}: InfoDrawerModalProps) {
  if (!type) return null;

  const freeZones = deliveryZones.filter((z) => z.deliveryType === 'free');
  const paidZones = deliveryZones.filter((z) => z.deliveryType === 'paid');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-[#e2e8f0] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#f8fafc] border-b border-[#e2e8f0] flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#191c1e]">
            {type === 'shipping'
              ? 'Shipping, Delivery Charges & Returns'
              : type === 'returns'
                ? 'Easy 2-Day Replacement & Return Policy'
                : 'WhatsApp Ordering Guide'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close information modal"
            className="w-8 h-8 rounded-full hover:bg-[#e2e8f0]/60 text-[#565e74] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm text-[#3c4a3d]">
          {type === 'shipping' ? (
            <>
              {deliveryZones.length > 0 && (
                <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#191c1e]">
                    <MapPin className="w-4 h-4 text-[#006d2f]" />
                    <span>Delivery Areas &amp; Charges</span>
                  </div>

                  {freeZones.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#006d2f]">
                        Special Places · Free Delivery
                      </div>
                      <div className="space-y-1.5">
                        {freeZones.map((zone) => (
                          <div
                            key={zone.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-white border border-[#e2e8f0] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#191c1e] truncate">
                                {zone.areaName}
                              </div>
                              {zone.estimatedDays && (
                                <div className="text-[11px] text-[#565e74]">
                                  {zone.estimatedDays}
                                </div>
                              )}
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-[#25D366]/18 text-[#006d2f] text-[11px] font-bold shrink-0">
                              FREE
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {paidZones.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#565e74]">
                        Distant Places · Delivery Charge
                      </div>
                      <div className="space-y-1.5">
                        {paidZones.map((zone) => (
                          <div
                            key={zone.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-white border border-[#e2e8f0] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#191c1e] truncate">
                                {zone.areaName}
                              </div>
                              {zone.estimatedDays && (
                                <div className="text-[11px] text-[#565e74]">
                                  {zone.estimatedDays}
                                </div>
                              )}
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-[#eceef0] text-[#191c1e] text-[11px] font-bold tabular-nums shrink-0">
                              {formatINR(zone.charge)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 rounded-lg bg-[#fffbeb] border border-[#fde68a] px-3 py-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#191c1e]">
                        অন্য যেকোনো এড্রেস
                      </div>
                      <div className="text-[11px] text-[#565e74]">
                        এছাড়া যেকোনো এড্রেসে ডেলিভারি চার্জ ৩০ টাকা
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-[#fef3c7] text-[#92400e] text-[11px] font-bold tabular-nums shrink-0">
                      ₹30
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 rounded-xl bg-red-50/70 border border-red-200 p-3">
                <Truck className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm sm:text-base font-extrabold text-red-600">
                    Delivery within 24 Hours
                  </div>
                  <p className="text-xs text-[#565e74] mt-0.5 leading-relaxed">
                    Orders are dispatched promptly and delivered within 24 hours
                    across our local service areas.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Wallet className="w-5 h-5 text-[#006d2f] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#191c1e]">
                    Cash on Delivery (COD) Only
                  </div>
                  <p className="text-xs text-[#565e74] mt-0.5 leading-relaxed">
                    Pay in cash at your doorstep when your order arrives. Cash
                    on Delivery is the only payment option available. Delivery
                    fee applies based on your selected area.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <RefreshCw className="w-5 h-5 text-[#006d2f] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#191c1e]">
                    Easy 2-Day Replacement &amp; Return Policy
                  </div>
                  <p className="text-xs text-[#565e74] mt-0.5 leading-relaxed">
                    Unused items in original packaging can be replaced or
                    returned within 2 days of delivery. Message us on{' '}
                    {merchantPhone} with your order details for doorstep pickup.
                  </p>
                </div>
              </div>
            </>
          ) : type === 'returns' ? (
            <>
              <div className="rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] p-4 flex items-start gap-3">
                <RefreshCw className="w-5 h-5 text-[#006d2f] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#191c1e]">
                    2-Day Replacement &amp; Return Guarantee
                  </div>
                  <p className="text-xs text-[#565e74] mt-1 leading-relaxed">
                    You can request an easy replacement or full return within{' '}
                    <strong className="text-[#191c1e]">2 days</strong> of
                    receiving your order if the item is damaged, defective, or
                    does not match your order.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#006d2f] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-[#191c1e]">
                      Simple Return Conditions
                    </div>
                    <p className="text-xs text-[#565e74] mt-0.5 leading-relaxed">
                      Products must be unused, unwashed, and kept in their
                      original box or packaging with all tags and accessories
                      intact.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Truck className="w-5 h-5 text-[#006d2f] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-[#191c1e]">
                      Quick Doorstep Pickup &amp; COD Refund
                    </div>
                    <p className="text-xs text-[#565e74] mt-0.5 leading-relaxed">
                      Message us on WhatsApp at{' '}
                      <span className="font-mono font-semibold text-[#191c1e]">
                        {merchantPhone}
                      </span>{' '}
                      within 2 days of delivery with a photo of the product. We
                      arrange doorstep pickup and provide an instant replacement
                      or refund.
                    </p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-[#006d2f] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#191c1e]">
                    Zero Forms, Zero Account Passwords
                  </div>
                  <p className="text-xs text-[#565e74] mt-0.5 leading-relaxed">
                    Select any product, pick your color or size, choose your
                    delivery area, and tap &ldquo;Continue to WhatsApp
                    Chat&rdquo;. Your SKU, variant, delivery fee, and total
                    price are pre-formatted automatically.
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] p-3.5 text-xs text-[#565e74] space-y-1.5">
                <div className="font-semibold text-[#191c1e]">
                  Direct Merchant Line
                </div>
                <p>
                  All chats connect directly with our maker fulfillment desk at{' '}
                  <span className="font-mono font-semibold text-[#191c1e]">
                    {merchantPhone}
                  </span>{' '}
                  with under 3-minute response times.
                </p>
              </div>
            </>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full h-10 rounded-xl bg-[#191c1e] hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
