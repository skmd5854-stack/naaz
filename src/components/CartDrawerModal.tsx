import React, { useEffect } from 'react';
import {
  ArrowRight,
  Clock,
  Minus,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { CartItem } from '../types';
import { formatINR } from '../data/initialCatalog';

interface CartDrawerModalProps {
  isOpen: boolean;
  items: CartItem[];
  onUpdateQuantity: (key: string, nextQuantity: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onCheckout: () => void;
  onClose: () => void;
}

export function CartDrawerModal({
  isOpen,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCheckout,
  onClose,
}: CartDrawerModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white border-l border-[#e2e8f0] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-[#f8fafc] border-b border-[#e2e8f0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#006d2f]/10 text-[#006d2f] inline-flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="cart-drawer-title"
                className="font-display text-base font-bold text-[#191c1e] leading-tight"
              >
                Your Cart ({totalCount})
              </h2>
              <p className="text-[11px] text-[#565e74]">
                Cash on Delivery · Easy 2-Day Return
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping cart"
            className="w-8 h-8 rounded-full hover:bg-[#e2e8f0]/70 text-[#565e74] hover:text-[#191c1e] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#f2f4f6] text-[#64748b] inline-flex items-center justify-center">
                <ShoppingCart className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-[#191c1e]">
                  Your cart is empty
                </h3>
                <p className="text-xs text-[#565e74] max-w-xs">
                  Add products to your cart to order multiple items together in
                  one delivery.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 px-5 py-2.5 rounded-xl bg-[#191c1e] hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Browse Products
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3 flex gap-3"
              >
                <img
                  src={item.product.image}
                  alt={item.product.title}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-lg bg-white border border-[#e2e8f0] object-contain p-1 shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-[#191c1e] line-clamp-2 leading-snug">
                        {item.product.title}
                      </h4>
                      <p className="text-[11px] text-[#565e74] mt-0.5 truncate">
                        {item.selectedSize} · {item.selectedColor}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.key)}
                      aria-label={`Remove ${item.product.title} from cart`}
                      className="text-[#64748b] hover:text-[#93000a] p-1 rounded-md hover:bg-[#ffdad6]/40 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center h-8 rounded-lg bg-white border border-[#e2e8f0] px-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuantity(item.key, item.quantity - 1)
                        }
                        aria-label={`Decrease quantity of ${item.product.title}`}
                        className="w-6 h-6 rounded inline-flex items-center justify-center text-[#191c1e] hover:bg-[#f2f4f6] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-[#191c1e] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= 99}
                        onClick={() =>
                          onUpdateQuantity(item.key, item.quantity + 1)
                        }
                        aria-label={`Increase quantity of ${item.product.title}`}
                        className="w-6 h-6 rounded inline-flex items-center justify-center text-[#191c1e] hover:bg-[#f2f4f6] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="text-right">
                      <div className="font-display text-sm font-extrabold text-[#191c1e] tabular-nums">
                        {formatINR(item.product.price * item.quantity)}
                      </div>
                      {item.quantity > 1 && (
                        <div className="text-[10px] text-[#565e74] tabular-nums">
                          {formatINR(item.product.price)} each
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && (
          <div className="p-4 sm:p-5 bg-[#f8fafc] border-t border-[#e2e8f0] space-y-3 shrink-0">
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-1.5 flex items-center justify-center gap-1.5 text-xs font-extrabold text-red-600">
              <Clock className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>Delivery within 24 Hours</span>
            </div>

            <div className="flex items-center justify-between text-xs text-[#565e74]">
              <span className="inline-flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-[#006d2f]" />
                <span>Cash on Delivery</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5 text-[#006d2f]" />
                <span>2-Day Return</span>
              </span>
            </div>

            <div className="pt-2 border-t border-[#e2e8f0] flex items-baseline justify-between">
              <span className="text-xs font-semibold text-[#565e74]">
                Subtotal ({totalCount} {totalCount === 1 ? 'item' : 'items'})
              </span>
              <span className="font-display text-xl font-extrabold text-[#191c1e] tabular-nums">
                {formatINR(subtotal)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClearCart}
                className="h-11 px-3.5 rounded-xl bg-white hover:bg-[#f2f4f6] border border-[#e2e8f0] text-xs font-semibold text-[#565e74] hover:text-[#93000a] transition-colors cursor-pointer shrink-0"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onCheckout}
                className="flex-1 h-11 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
              >
                <span>Order Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
