import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Leaf,
  Minus,
  PackageX,
  Plus,
  RefreshCw,
  Ruler,
  ShoppingBag,
  ShoppingCart,
  Star,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { Product } from '../types';
import {
  calcDiscountPercent,
  formatINR,
  formatWhatsAppMessage,
} from '../data/initialCatalog';
import { WhatsAppIcon } from './BrandMark';

interface ProductQuickViewModalProps {
  product: Product | null;
  whatsappPhone: string;
  onClose: () => void;
  onAddToCart?: (
    product: Product,
    selectedColor: string,
    selectedSize: string,
    quantity?: number,
  ) => void;
  onOrderWhatsApp: (
    product: Product,
    selectedColor: string,
    selectedSize: string,
    channel: 'Quick View Modal',
    quantity?: number,
  ) => void;
}

export function ProductQuickViewModal({
  product,
  whatsappPhone,
  onClose,
  onAddToCart,
  onOrderWhatsApp,
}: ProductQuickViewModalProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [justAddedToCart, setJustAddedToCart] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveImageIndex(0);
    setSelectedColor(product.colors[0]?.name || 'Standard');
    const firstAvailable =
      product.sizes.find((s) => s.inStock && s.label === 'L')?.label ||
      product.sizes.find((s) => s.inStock)?.label ||
      product.sizes[0]?.label ||
      'Standard';
    setSelectedSize(firstAvailable);
    setQuantity(1);
    setShowSizeChart(false);
    setJustAddedToCart(false);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const rawGallery =
    product.gallery && product.gallery.length > 0
      ? product.gallery.filter(Boolean)
      : [product.image];
  const images: string[] = [];
  for (const url of rawGallery) {
    if (images.length < 4) images.push(url);
  }
  while (images.length < 4) {
    images.push(product.image || rawGallery[0]);
  }
  const activeImage = images[activeImageIndex] || product.image;
  const discount = calcDiscountPercent(product.price, product.mrp);
  const activeColorObj =
    product.colors.find((c) => c.name === selectedColor) || product.colors[0];
  const activeSizeObj =
    product.sizes.find((s) => s.label === selectedSize) || product.sizes[0];
  const isOutOfStock = product.status === 'out_of_stock';

  const statusText =
    product.status === 'out_of_stock'
      ? 'Currently Out of Stock'
      : product.status === 'low_stock'
        ? `Low Stock • Delivery within 24 Hours`
        : 'In Stock • Delivery within 24 Hours';

  const previewItemName = product.shortTitle || product.title;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[920px] rounded-2xl bg-white border border-[#e2e8f0] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Column: Product Gallery & Provenance */}
          <div className="md:col-span-6 p-5 sm:p-6 bg-[#f8fafc] border-b md:border-b-0 md:border-r border-[#e2e8f0] flex flex-col justify-between gap-4">
            <div className="space-y-3">
              {/* Top stock marker */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-white border border-[#e2e8f0] px-3 py-1 text-xs font-medium text-[#191c1e] shadow-2xs">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      product.status === 'out_of_stock'
                        ? 'bg-[#ba1a1a]'
                        : product.status === 'low_stock'
                          ? 'bg-amber-500'
                          : 'bg-[#006d2f]'
                    }`}
                  />
                  <span>{statusText}</span>
                </div>
                <span className="text-[11px] font-semibold text-[#565e74] tabular-nums">
                  Photo {activeImageIndex + 1} / 4
                </span>
              </div>

              {/* Main 1:1 Image Frame */}
              <div className="relative aspect-square w-full rounded-xl bg-white border border-[#e2e8f0] overflow-hidden">
                <img
                  src={activeImage}
                  alt={`${product.title} photo ${activeImageIndex + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIndex((idx) => (idx - 1 + 4) % 4)
                  }
                  aria-label="Previous product image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#e2e8f0] text-[#191c1e] inline-flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIndex((idx) => (idx + 1) % 4)}
                  aria-label="Next product image"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#e2e8f0] text-[#191c1e] inline-flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                {selectedColor && (
                  <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 backdrop-blur-xs border border-[#e2e8f0] px-2.5 py-1 text-[11px] font-semibold tracking-wider uppercase text-[#191c1e] shadow-xs">
                    {selectedColor}
                  </div>
                )}
              </div>

              {/* 4-Image Thumbnail Strip */}
              <div className="grid grid-cols-4 gap-2">
                {images.map((imgUrl, idx) => {
                  const isActive = idx === activeImageIndex;
                  return (
                    <button
                      key={`${product.id}-thumb-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`View image ${idx + 1} of 4`}
                      className={`relative aspect-square rounded-xl overflow-hidden bg-white transition-all cursor-pointer ${
                        isActive
                          ? 'ring-2 ring-[#006d2f] border border-[#006d2f]'
                          : 'border border-[#e2e8f0] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.title} view ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Provenance line */}
            <div className="flex items-center gap-2 pt-2 text-xs text-[#3c4a3d]">
              <Leaf className="w-3.5 h-3.5 text-[#006d2f] shrink-0" />
              <span>{product.provenance}</span>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Configurator */}
          <div className="md:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-5 bg-white">
            <div className="space-y-4">
              {/* Top Collection + SKU + Close */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wider uppercase text-[#505f76]">
                  {product.collectionTag}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px] font-medium text-[#565e74] bg-[#f2f4f6] border border-[#e2e8f0] rounded-md px-2 py-0.5">
                    SKU: {product.sku}
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close product quick view"
                    className="w-8 h-8 rounded-full bg-[#f2f4f6] hover:bg-[#e6e8ea] text-[#191c1e] inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Title & Rating */}
              <div className="space-y-2">
                <h2
                  id="quick-view-title"
                  className="font-display text-2xl font-bold tracking-tight text-[#191c1e] leading-snug"
                >
                  {product.title}
                </h2>
                <div className="flex items-center gap-2 text-xs text-[#565e74]">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                  <span className="font-semibold text-[#191c1e] tabular-nums">
                    {product.rating.toFixed(1)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="underline decoration-[#cbd5e1] underline-offset-2">
                    {product.reviewCount} verified customer reviews
                  </span>
                </div>
              </div>

              {/* Price Tray */}
              <div className="rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-[28px] leading-none font-extrabold text-[#191c1e] tabular-nums">
                    {formatINR(product.price)}
                  </span>
                  {product.mrp > product.price && (
                    <span className="text-sm text-[#64748b] line-through tabular-nums">
                      {formatINR(product.mrp)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="rounded-md bg-[#25D366] text-white text-[11px] font-bold px-2 py-0.5 tabular-nums">
                      {discount}% OFF
                    </span>
                  )}
                </div>
                <span className="text-xs text-[#565e74] whitespace-nowrap">
                  All taxes included
                </span>
              </div>

              {/* Color Swatches */}
              {product.colors.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#565e74]">
                      Color:{' '}
                      <strong className="font-semibold text-[#191c1e]">
                        {selectedColor}
                      </strong>
                    </span>
                    {activeColorObj?.note && (
                      <span className="text-[#006d2f] font-medium">
                        {activeColorObj.note}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    {product.colors.map((color) => {
                      const active = color.name === selectedColor;
                      return (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => setSelectedColor(color.name)}
                          title={color.name}
                          aria-label={`Select color ${color.name}`}
                          className={`w-8 h-8 rounded-full p-0.5 transition-all cursor-pointer ${
                            active
                              ? 'ring-2 ring-[#006d2f] ring-offset-2'
                              : 'ring-1 ring-[#cbd5e1] hover:ring-[#64748b]'
                          }`}
                        >
                          <span
                            className="block w-full h-full rounded-full border border-black/10"
                            style={{ backgroundColor: color.hex }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size / Variant Selector */}
              {product.sizes.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#565e74]">
                      {product.sizeSectionLabel || 'Select Size'}:{' '}
                      <strong className="font-semibold text-[#006d2f]">
                        {selectedSize}
                        {activeSizeObj?.fitNote
                          ? ` (${activeSizeObj.fitNote})`
                          : ''}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSizeChart((v) => !v)}
                      className="inline-flex items-center gap-1 text-[#505f76] hover:text-[#191c1e] font-medium cursor-pointer"
                    >
                      <Ruler className="w-3.5 h-3.5" />
                      <span>{showSizeChart ? 'Hide Guide' : 'Size Chart'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {product.sizes.map((size) => {
                      const isSelected = size.label === selectedSize;
                      const isSingleShort = product.sizes.length >= 4;
                      return (
                        <button
                          key={size.label}
                          type="button"
                          disabled={!size.inStock}
                          onClick={() => setSelectedSize(size.label)}
                          className={`relative h-10 rounded-xl text-xs font-semibold transition-all whitespace-nowrap px-2 ${
                            !isSingleShort ? 'col-span-2 sm:col-span-2' : ''
                          } ${
                            !size.inStock
                              ? 'bg-[#f8fafc] border border-dashed border-[#cbd5e1] text-[#94a3b8] line-through cursor-not-allowed'
                              : isSelected
                                ? 'bg-[#191c1e] text-white border border-[#191c1e] cursor-pointer shadow-xs'
                                : 'bg-[#f2f4f6] text-[#191c1e] border border-[#e2e8f0] hover:border-[#64748b] cursor-pointer'
                          }`}
                        >
                          {size.label}
                          {size.inStock && size.stockLeft && (
                            <span className="absolute -top-2 right-1 rounded bg-[#f2f4f6] border border-[#cbd5e1] px-1 text-[9px] font-semibold text-[#505f76] leading-tight">
                              {size.stockLeft} left
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {showSizeChart && (
                    <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3 text-xs text-[#3c4a3d]">
                      <div className="font-semibold text-[#191c1e] mb-1">
                        Specifications &amp; Fit Dimensions
                      </div>
                      <p className="text-[#565e74]">
                        {product.whatsappDescription}. Relaxed modern cut — if
                        between sizes, choose your usual size for an effortless
                        fit. Free 7-day size exchange via WhatsApp chat.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Quantity Selector */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="text-xs font-semibold text-[#191c1e]">
                  Quantity
                  {quantity > 1 && (
                    <span className="ml-2 text-[#006d2f] font-bold tabular-nums">
                      ({formatINR(product.price * quantity)})
                    </span>
                  )}
                </div>
                <div className="inline-flex items-center rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] p-0.5">
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#191c1e] hover:bg-white disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span
                    aria-live="polite"
                    className="w-9 text-center text-xs font-bold text-[#191c1e] tabular-nums"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity >= 99}
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    aria-label="Increase quantity"
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#191c1e] hover:bg-white disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 3 Spec Highlights */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-[#3c4a3d]">
                {product.highlights.slice(0, 3).map((item) => (
                  <div key={item} className="inline-flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full border border-[#006d2f]/30 bg-[#25D366]/10 text-[#006d2f] inline-flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Conversion Block */}
            <div className="space-y-3 pt-2 border-t border-[#f1f5f9]">
              {isOutOfStock ? (
                <button
                  type="button"
                  disabled
                  className="w-full h-12 rounded-xl font-semibold text-sm text-[#64748b] inline-flex items-center justify-center gap-2 bg-[#f1f5f9] border border-[#e2e8f0] cursor-not-allowed"
                >
                  <PackageX className="w-4 h-4 text-[#93000a]" />
                  <span>Out of Stock — Check Back Soon</span>
                </button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {onAddToCart && (
                    <button
                      type="button"
                      onClick={() => {
                        onAddToCart(
                          product,
                          selectedColor,
                          selectedSize,
                          quantity,
                        );
                        setJustAddedToCart(true);
                        setTimeout(() => setJustAddedToCart(false), 1400);
                      }}
                      className={`h-12 rounded-xl border font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        justAddedToCart
                          ? 'bg-[#006d2f] border-[#006d2f] text-white'
                          : 'bg-white hover:bg-[#f2f4f6] border-[#cbd5e1] text-[#191c1e]'
                      }`}
                    >
                      {justAddedToCart ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Added to Cart</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-4 h-4 text-[#006d2f]" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onOrderWhatsApp(
                        product,
                        selectedColor,
                        selectedSize,
                        'Quick View Modal',
                        quantity,
                      )
                    }
                    className={`${onAddToCart ? '' : 'sm:col-span-2 '}h-12 rounded-xl font-semibold text-base text-white inline-flex items-center justify-center gap-2.5 transition-all bg-[#25D366] hover:bg-[#1EBE5D] active:scale-[0.99] shadow-sm cursor-pointer`}
                  >
                    <ShoppingBag className="w-5 h-5" />
                    <span>Order Now</span>
                  </button>
                </div>
              )}

              {/* Dynamic Pre-typed Message Preview */}
              <div className="rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] px-3.5 py-2.5 text-xs text-[#3c4a3d] flex items-start gap-2.5">
                <WhatsAppIcon className="w-4 h-4 text-[#006d2f] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Clicking Order Now opens the checkout panel with:{' '}
                  <strong className="font-semibold text-[#191c1e]">
                    {previewItemName} · {selectedSize} · {selectedColor}
                    {quantity > 1 ? ` · Qty: ${quantity}` : ''} (
                    {formatINR(product.price * quantity)})
                  </strong>{' '}
                  ready for Cash on Delivery confirmation.
                </p>
              </div>

              <span className="sr-only">
                {formatWhatsAppMessage(
                  product,
                  selectedColor,
                  selectedSize,
                  quantity,
                )}
              </span>

              {/* Reassurance Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#565e74] pt-0.5">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 border border-red-200 px-2.5 py-1 text-xs sm:text-sm font-extrabold text-red-600">
                  <Clock className="w-4 h-4 text-red-600" />
                  Delivery within 24 Hours
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <RefreshCw className="w-3.5 h-3.5 text-[#006d2f]" />
                  Easy 2-Day Return &amp; Replacement
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5 text-[#006d2f]" />
                  Cash on Delivery Only
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
