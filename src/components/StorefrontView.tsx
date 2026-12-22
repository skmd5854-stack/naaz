import React, { useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  LayoutGrid,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  Minus,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Truck,
  User,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  CustomerProfile,
  DeliveryZone,
  Product,
  ProductCategory,
  StoreSettings,
} from '../types';
import { calcDiscountPercent, formatINR } from '../data/initialCatalog';
import { BrandMark, WhatsAppIcon } from './BrandMark';
import { InfoDrawerModal, InfoModalType } from './InfoDrawerModal';

interface StorefrontViewProps {
  products: Product[];
  isLoadingProducts?: boolean;
  deliveryZones: DeliveryZone[];
  settings: StoreSettings;
  authUser: FirebaseUser | null;
  customerProfile: CustomerProfile | null;
  isAdmin: boolean;
  authLoading: boolean;
  authError: string | null;
  authNotice: string | null;
  onOpenCustomerAuth: () => void;
  onSignOut: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onClearAuthError: () => void;
  onClearAuthNotice: () => void;
  cartCount: number;
  onOpenCart: () => void;
  onAddToCart: (
    product: Product,
    selectedColor: string,
    selectedSize: string,
    quantity?: number,
  ) => void;
  onSelectProduct: (product: Product) => void;
  onOrderWhatsApp: (
    product: Product,
    selectedColor: string,
    selectedSize: string,
    channel: 'Storefront Card',
    quantity?: number,
  ) => void;
  onDirectHeaderWhatsApp: () => void;
  onOpenAdmin: () => void;
}

type FilterOption = 'All Items' | ProductCategory;

const FILTER_OPTIONS: FilterOption[] = [
  'All Items',
  'Home & Kitchen',
  'Electronics',
  'Accessories',
  'Food',
  'Fertilizer',
  'Clothing',
];

export function StorefrontView({
  products,
  isLoadingProducts = false,
  deliveryZones,
  settings,
  authUser,
  customerProfile,
  isAdmin,
  authLoading,
  authError,
  authNotice,
  onOpenCustomerAuth,
  onSignOut,
  onResendVerification,
  onClearAuthError,
  onClearAuthNotice,
  cartCount,
  onOpenCart,
  onAddToCart,
  onSelectProduct,
  onOrderWhatsApp,
  onDirectHeaderWhatsApp,
  onOpenAdmin,
}: StorefrontViewProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All Items');
  const [searchQuery, setSearchQuery] = useState('');
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [cardQuantities, setCardQuantities] = useState<Record<string, number>>(
    {},
  );

  const getCardQuantity = (productId: string) => cardQuantities[productId] || 1;
  const setCardQuantity = (productId: string, nextQty: number) => {
    const clamped = Math.max(1, Math.min(99, nextQty));
    setCardQuantities((prev) => ({ ...prev, [productId]: clamped }));
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesFilter =
        activeFilter === 'All Items'
          ? true
          : product.category === activeFilter;

      if (!matchesFilter) return false;
      if (!query) return true;

      return (
        product.title.toLowerCase().includes(query) ||
        product.shortSpec.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query)
      );
    });
  }, [products, activeFilter, searchQuery]);

  const scrollToCatalog = (filter?: FilterOption) => {
    if (filter) setActiveFilter(filter);
    const el = document.getElementById('catalog-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f9fb] text-[#191c1e]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#e2e8f0]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Primary Links */}
          <div className="flex items-center gap-6 lg:gap-8 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveFilter('All Items');
                setSearchQuery('');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
            >
              <BrandMark className="w-8 h-8" />
              <span className="font-display text-lg font-extrabold tracking-tight text-[#191c1e]">
                {settings.brandName}
              </span>
            </button>

            <nav
              aria-label="Primary catalog navigation"
              className="hidden md:flex items-center gap-5 text-[13px] font-medium text-[#565e74]"
            >
              <button
                type="button"
                onClick={() => scrollToCatalog('All Items')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeFilter === 'All Items'
                    ? 'text-[#006d2f] font-semibold'
                    : 'hover:text-[#191c1e]'
                }`}
              >
                Shop All
              </button>
              <button
                type="button"
                onClick={() => scrollToCatalog('Home & Kitchen')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeFilter === 'Home & Kitchen'
                    ? 'text-[#006d2f] font-semibold'
                    : 'hover:text-[#191c1e]'
                }`}
              >
                Home &amp; Kitchen
              </button>
              <button
                type="button"
                onClick={() => scrollToCatalog('Clothing')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeFilter === 'Clothing'
                    ? 'text-[#006d2f] font-semibold'
                    : 'hover:text-[#191c1e]'
                }`}
              >
                Clothing
              </button>
            </nav>
          </div>

          {/* Center Search */}
          <div className="hidden lg:flex flex-1 max-w-sm">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search handcrafted products, apparel, essentials..."
                aria-label="Search storefront products"
                className="w-full h-9 pl-9 pr-8 rounded-full bg-[#f2f4f6] border border-[#e2e8f0] text-xs text-[#191c1e] placeholder:text-[#64748b] focus:outline-none focus:border-[#191c1e] focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#191c1e] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 relative">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-semibold text-[#565e74] hover:text-[#191c1e] hover:bg-[#f2f4f6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={onDirectHeaderWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-semibold transition-colors shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp Order</span>
              <span className="sm:hidden">Order</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping cart (${cartCount} items)`}
              className="relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-[#f2f4f6] hover:bg-[#e6e8ea] border border-[#e2e8f0] text-[#191c1e] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-[#006d2f]" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#006d2f] text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {authLoading ? (
              <div
                aria-label="Checking login status"
                className="w-8 h-8 rounded-full bg-[#f2f4f6] border border-[#e2e8f0] inline-flex items-center justify-center shrink-0"
              >
                <Loader2 className="w-3.5 h-3.5 text-[#006d2f] animate-spin" />
              </div>
            ) : authUser ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAccountMenu((prev) => !prev)}
                  aria-expanded={showAccountMenu}
                  aria-label="Account details"
                  className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-[#f2f4f6] hover:bg-[#e6e8ea] border border-[#e2e8f0] transition-colors cursor-pointer"
                >
                  {authUser.photoURL ? (
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName || 'User profile'}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-[#006d2f] text-white inline-flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span className="hidden md:inline text-xs font-semibold text-[#191c1e] max-w-[110px] truncate">
                    {(
                      customerProfile?.fullName ||
                      authUser.displayName ||
                      authUser.email?.split('@')[0] ||
                      'Account'
                    ).split(' ')[0]}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSigningOut}
                  onClick={() => {
                    setShowAccountMenu(false);
                    setIsSigningOut(true);
                    void onSignOut().finally(() => setIsSigningOut(false));
                  }}
                  aria-label="Customer Logout"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-[#ffdad6]/55 hover:bg-[#ffdad6] disabled:opacity-60 text-[#93000a] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSigningOut ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogOut className="w-3.5 h-3.5" />
                  )}
                  <span>Logout</span>
                </button>

                {showAccountMenu && (
                  <div className="absolute right-0 top-12 w-72 rounded-2xl bg-white border border-[#e2e8f0] shadow-xl p-4 space-y-3 z-40">
                    <div className="flex items-center gap-2.5">
                      {authUser.photoURL ? (
                        <img
                          src={authUser.photoURL}
                          alt={authUser.displayName || 'Account'}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-[#e2e8f0] shrink-0"
                        />
                      ) : (
                        <span className="w-9 h-9 rounded-full bg-[#006d2f] text-white inline-flex items-center justify-center shrink-0">
                          <User className="w-4 h-4" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#191c1e] truncate">
                          {customerProfile?.fullName ||
                            authUser.displayName ||
                            'Customer Account'}
                        </div>
                        <div className="text-[11px] text-[#565e74] truncate">
                          {authUser.email}
                        </div>
                      </div>
                    </div>

                    {(customerProfile?.phone || customerProfile?.address) && (
                      <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-2.5 space-y-1 text-[11px] text-[#565e74]">
                        {customerProfile.phone && (
                          <div className="truncate">
                            Phone:{' '}
                            <span className="font-medium text-[#191c1e]">
                              {customerProfile.phone}
                            </span>
                          </div>
                        )}
                        {customerProfile.address && (
                          <div className="line-clamp-2">
                            Address:{' '}
                            <span className="font-medium text-[#191c1e]">
                              {customerProfile.address}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {!authUser.emailVerified && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-amber-900">
                        <span>Email not verified</span>
                        <button
                          type="button"
                          onClick={() => void onResendVerification()}
                          className="font-semibold text-[#006d2f] hover:underline cursor-pointer shrink-0"
                        >
                          Verify now
                        </button>
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#f1f5f9] flex items-center justify-between gap-2">
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            setShowAccountMenu(false);
                            onOpenAdmin();
                          }}
                          className="text-xs font-semibold text-[#006d2f] hover:underline cursor-pointer"
                        >
                          Admin Panel
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-[#565e74]">
                          Customer Account
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={isSigningOut}
                        onClick={() => {
                          setShowAccountMenu(false);
                          setIsSigningOut(true);
                          void onSignOut().finally(() =>
                            setIsSigningOut(false),
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#ffdad6]/55 hover:bg-[#ffdad6] text-[#93000a] text-xs font-semibold cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenCustomerAuth}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-[#f2f4f6] hover:bg-[#e6e8ea] border border-[#e2e8f0] text-[#191c1e] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
        {authError && (
          <div className="bg-[#ffdad6]/60 border-t border-[#ffdad6] px-4 py-2 text-xs text-[#93000a]">
            <div className="max-w-[1240px] mx-auto flex items-center justify-between gap-3">
              <span>{authError}</span>
              <button
                type="button"
                onClick={onClearAuthError}
                aria-label="Dismiss login error"
                className="text-[#93000a] hover:opacity-75 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        {authNotice && (
          <div className="bg-[#25D366]/12 border-t border-[#25D366]/30 px-4 py-2 text-xs text-[#006d2f] font-medium">
            <div className="max-w-[1240px] mx-auto flex items-center justify-between gap-3">
              <span>{authNotice}</span>
              <button
                type="button"
                onClick={onClearAuthNotice}
                aria-label="Dismiss account notice"
                className="text-[#006d2f] hover:opacity-75 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="max-w-[1240px] mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-12 space-y-8">
          {/* Mobile Search Bar */}
          <div className="lg:hidden">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search handcrafted products, apparel, essentials..."
                aria-label="Search storefront products"
                className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-[#e2e8f0] text-sm text-[#191c1e] placeholder:text-[#64748b] focus:outline-none focus:border-[#191c1e]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Hero Banner */}
          <section className="hero-emerald-glow rounded-2xl border border-[#e2e8f0] px-6 py-8 sm:px-10 sm:py-10 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="max-w-xl space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#eceef0] px-3 py-1 text-xs font-medium text-[#3c4a3d]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#006d2f]" />
                  <span>Live Maker Inventory · Zero Cart Friction</span>
                </div>

                <h1 className="font-display text-3xl sm:text-[44px] font-extrabold tracking-tight text-[#191c1e] leading-[1.1] text-balance">
                  {settings.heroTitle}
                </h1>

                <div className="space-y-1 text-sm sm:text-base text-[#565e74] leading-relaxed max-w-xl">
                  <p>
                    Quality Products | Great value Smart &amp; Useful Products
                    for Everyday Life
                  </p>
                  <p>
                    Fast &amp; Safe Delivery Customer satisfaction is our
                    priority
                  </p>
                  <p className="font-semibold text-[#006d2f]">
                    Your Trust, Our Priority
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => scrollToCatalog()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#191c1e] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Shop Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-sm sm:text-base font-extrabold text-red-600 whitespace-nowrap shadow-2xs">
                    <Clock className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Delivery within 24 Hours</span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-xs font-medium text-[#3c4a3d] whitespace-nowrap">
                    <Zap className="w-3.5 h-3.5 text-[#006d2f]" />
                    <span>{settings.responseTimeLabel}</span>
                  </div>
                </div>
              </div>

              <div className="flex-1 flex items-center justify-center">
                <div className="relative w-44 h-44 sm:w-52 sm:h-52 md:w-56 md:h-56 rounded-full overflow-hidden bg-white shadow-[0_8px_24px_-6px_rgba(15,23,42,0.08)] border border-[#e2e8f0]/80 shrink-0">
                  <img
                    src="/assets/aistudio/NAAZ_LOGO_2afce265.png"
                    alt="Naaz Production Logo"
                    className="w-full h-full object-cover object-[50%_29%] scale-[1.48]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Category Filter Toolbar */}
          <section id="catalog-section" className="space-y-6 scroll-mt-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Filter products by category"
                className="flex flex-wrap items-center gap-2"
              >
                {FILTER_OPTIONS.map((filter) => {
                  const isActive = activeFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveFilter(filter)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#191c1e] text-white shadow-2xs'
                          : 'bg-[#eceef0] text-[#565e74] hover:bg-[#e0e3e5] hover:text-[#191c1e]'
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs text-[#565e74] whitespace-nowrap shrink-0">
                <span className="tabular-nums">
                  {isLoadingProducts
                    ? 'Loading products...'
                    : `Showing ${filteredProducts.length} curated ${
                        filteredProducts.length === 1 ? 'product' : 'products'
                      }`}
                </span>
                <span aria-hidden="true" className="text-[#cbd5e1]">
                  |
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#006d2f]">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Verified Makers
                </span>
              </div>
            </div>

            {/* Product Grid */}
            {isLoadingProducts ? (
              <div
                aria-busy="true"
                aria-label="Loading products"
                className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5"
              >
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl sm:rounded-2xl bg-white border border-[#e2e8f0] p-2.5 sm:p-3.5 animate-pulse flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-full aspect-square rounded-lg sm:rounded-xl bg-[#f1f5f9] mb-2.5 sm:mb-3.5" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 sm:h-4 w-4/5 rounded bg-[#e2e8f0]" />
                        <div className="h-3 w-3/5 rounded bg-[#f1f5f9]" />
                      </div>
                    </div>
                    <div className="pt-3 sm:pt-4 mt-2 sm:mt-3 space-y-2">
                      <div className="h-5 sm:h-6 w-20 rounded bg-[#e2e8f0]" />
                      <div className="h-8 sm:h-9 w-full rounded-lg sm:rounded-xl bg-[#f1f5f9]" />
                      <div className="h-9 sm:h-10 w-full rounded-lg sm:rounded-xl bg-[#e2e8f0]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#e2e8f0] p-12 text-center space-y-2">
                <p className="font-display text-lg font-bold text-[#191c1e]">
                  No products available yet
                </p>
                <p className="text-sm text-[#565e74]">
                  New products added in the Admin Panel will appear here right away.
                </p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#e2e8f0] p-12 text-center space-y-3">
                <p className="font-display text-lg font-bold text-[#191c1e]">
                  No products match your filter
                </p>
                <p className="text-sm text-[#565e74]">
                  Try clearing your search query or viewing all curated items.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFilter('All Items');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center px-4 py-2 rounded-xl bg-[#191c1e] text-white text-xs font-semibold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
                {filteredProducts.map((product) => {
                  const discount = calcDiscountPercent(
                    product.price,
                    product.mrp,
                  );
                  const isOutOfStock = product.status === 'out_of_stock';
                  const defaultColor = product.colors[0]?.name || 'Standard';
                  const defaultSize =
                    product.sizes.find((s) => s.inStock)?.label ||
                    product.sizes[0]?.label ||
                    'Standard';
                  const cardQty = getCardQuantity(product.id);

                  return (
                    <article
                      key={product.id}
                      className="group min-w-0 rounded-xl sm:rounded-2xl bg-white border border-[#e2e8f0] p-2.5 sm:p-3.5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-6px_rgba(15,23,42,0.08)]"
                    >
                      <div>
                        {/* Clickable Image Box */}
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="relative block w-full aspect-square rounded-lg sm:rounded-xl bg-[#f2f4f6] overflow-hidden mb-2.5 sm:mb-3.5 cursor-pointer text-left"
                        >
                          <img
                            src={product.image}
                            alt={product.title}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03] ${
                              isOutOfStock ? 'opacity-60 grayscale-[35%]' : ''
                            }`}
                          />
                          <span className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 max-w-[85%] truncate rounded-md bg-white/92 backdrop-blur-xs border border-[#e2e8f0] px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[11px] font-medium text-[#3c4a3d]">
                            {product.category}
                          </span>
                          {product.status === 'low_stock' && (
                            <span className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 rounded-md bg-[#ffdad6]/95 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold text-[#93000a]">
                              {product.lowStockCount || 3} left
                            </span>
                          )}
                          {isOutOfStock && (
                            <div className="absolute inset-0 bg-white/55 flex items-center justify-center">
                              <span className="rounded-lg bg-[#93000a] text-white text-[10px] sm:text-xs font-bold px-2.5 sm:px-3.5 py-1 sm:py-1.5 shadow-sm">
                                Out of Stock
                              </span>
                            </div>
                          )}
                        </button>

                        {/* Product Title & Spec */}
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="block w-full text-left cursor-pointer space-y-0.5 sm:space-y-1"
                        >
                          <h2 className="font-display text-[13px] sm:text-[17px] font-bold text-[#191c1e] leading-snug line-clamp-2 group-hover:text-[#006d2f] transition-colors">
                            {product.title}
                          </h2>
                          <p className="text-[11px] sm:text-xs text-[#565e74] line-clamp-1">
                            {product.shortSpec}
                          </p>
                        </button>
                      </div>

                      {/* Price, Quantity & WhatsApp CTA */}
                      <div className="pt-2.5 sm:pt-4 mt-2 sm:mt-3 space-y-2 sm:space-y-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-1 sm:gap-2">
                            <span className="font-display text-[16px] sm:text-[22px] font-extrabold text-[#191c1e] tabular-nums">
                              {formatINR(product.price * cardQty)}
                            </span>
                            {product.mrp > product.price && (
                              <span className="text-[10px] sm:text-xs text-[#94a3b8] line-through tabular-nums">
                                {formatINR(product.mrp * cardQty)}
                              </span>
                            )}
                          </div>
                          {discount > 0 && (
                            <span className="text-[10px] sm:text-xs font-bold text-[#006d2f] tabular-nums whitespace-nowrap">
                              {discount}% OFF
                            </span>
                          )}
                        </div>

                        {isOutOfStock ? (
                          <button
                            type="button"
                            disabled
                            className="w-full h-9 sm:h-10 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold text-[#64748b] inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#f1f5f9] border border-[#e2e8f0] cursor-not-allowed"
                          >
                            <PackageX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#93000a] shrink-0" />
                            <span>Out of Stock</span>
                          </button>
                        ) : (
                          <div className="space-y-1.5 sm:space-y-2">
                            <div className="flex items-center gap-1.5 sm:gap-2">
                              <div
                                aria-label={`Quantity for ${product.title}`}
                                className="inline-flex items-center h-8 sm:h-9 rounded-lg sm:rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] px-0.5 shrink-0"
                              >
                                <button
                                  type="button"
                                  disabled={cardQty <= 1}
                                  onClick={() =>
                                    setCardQuantity(product.id, cardQty - 1)
                                  }
                                  aria-label={`Decrease quantity of ${product.title}`}
                                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg inline-flex items-center justify-center text-[#191c1e] hover:bg-white disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                </button>
                                <span className="w-4 sm:w-6 text-center text-[11px] sm:text-xs font-bold text-[#191c1e] tabular-nums">
                                  {cardQty}
                                </span>
                                <button
                                  type="button"
                                  disabled={cardQty >= 99}
                                  onClick={() =>
                                    setCardQuantity(product.id, cardQty + 1)
                                  }
                                  aria-label={`Increase quantity of ${product.title}`}
                                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg inline-flex items-center justify-center text-[#191c1e] hover:bg-white disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  onAddToCart(
                                    product,
                                    defaultColor,
                                    defaultSize,
                                    cardQty,
                                  );
                                  setRecentlyAddedId(product.id);
                                  setTimeout(() => {
                                    setRecentlyAddedId((curr) =>
                                      curr === product.id ? null : curr,
                                    );
                                  }, 1400);
                                }}
                                className={`flex-1 min-w-0 h-8 sm:h-9 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer px-1.5 sm:px-2.5 whitespace-nowrap ${
                                  recentlyAddedId === product.id
                                    ? 'bg-[#006d2f] border-[#006d2f] text-white'
                                    : 'bg-white hover:bg-[#f2f4f6] border-[#cbd5e1] text-[#191c1e]'
                                }`}
                              >
                                {recentlyAddedId === product.id ? (
                                  <>
                                    <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                    <span className="sm:hidden">Added</span>
                                    <span className="hidden sm:inline">Added to Cart</span>
                                  </>
                                ) : (
                                  <>
                                    <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-[#006d2f]" />
                                    <span className="sm:hidden">Add</span>
                                    <span className="hidden sm:inline">Add to Cart</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                onOrderWhatsApp(
                                  product,
                                  defaultColor,
                                  defaultSize,
                                  'Storefront Card',
                                  cardQty,
                                )
                              }
                              className="w-full h-9 sm:h-10 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold text-white inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-all bg-[#25D366] hover:bg-[#1EBE5D] active:scale-[0.98] cursor-pointer shadow-2xs px-2 sm:px-2.5 whitespace-nowrap"
                            >
                              <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              <span>Order Now</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* How WhatsApp Ordering Works Section */}
        <section className="bg-[#f2f4f6] border-y border-[#e2e8f0] py-14 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1240px] mx-auto space-y-9">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#006d2f]">
                Conversational Commerce
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#191c1e]">
                How WhatsApp Ordering Works
              </h2>
              <p className="text-xs sm:text-sm text-[#565e74]">
                No complicated cart pages or password registrations. Just swift,
                verified buying.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Step 1 */}
              <div className="relative rounded-2xl bg-white border border-[#e2e8f0] p-6 overflow-hidden">
                <div className="w-9 h-9 rounded-xl bg-[#dae2fd]/60 text-[#3f465c] inline-flex items-center justify-center mb-4">
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <h3 className="font-display text-base font-bold text-[#191c1e] mb-1.5">
                  1. Browse &amp; Pick
                </h3>
                <p className="text-xs text-[#565e74] leading-relaxed pr-6">
                  Explore handcrafted artisan lifestyle products with
                  transparent pricing, honest specifications, and guaranteed
                  craftsmanship.
                </p>
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none font-display text-5xl font-extrabold text-[#eceef0] absolute bottom-2 right-4"
                >
                  01
                </span>
              </div>

              {/* Step 2 */}
              <div className="relative rounded-2xl bg-white border border-[#e2e8f0] p-6 overflow-hidden">
                <div className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#006d2f] inline-flex items-center justify-center mb-4">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <h3 className="font-display text-base font-bold text-[#191c1e] mb-1.5">
                  2. Click &lsquo;Order Now&rsquo;
                </h3>
                <p className="text-xs text-[#565e74] leading-relaxed pr-6">
                  Opens the Place Your Order panel with your selected product,
                  quantity, and price ready to confirm or send via WhatsApp.
                </p>
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none font-display text-5xl font-extrabold text-[#25D366]/15 absolute bottom-2 right-4"
                >
                  02
                </span>
              </div>

              {/* Step 3 */}
              <div className="relative rounded-2xl bg-white border border-[#e2e8f0] p-6 overflow-hidden">
                <div className="w-9 h-9 rounded-xl bg-[#dae2fd]/60 text-[#3f465c] inline-flex items-center justify-center mb-4">
                  <Truck className="w-4 h-4" />
                </div>
                <h3 className="font-display text-base font-bold text-[#191c1e] mb-1.5">
                  3. Confirm &amp; Dispatch
                </h3>
                <p className="text-xs text-[#565e74] leading-relaxed pr-6">
                  Send your delivery address right inside the chat. Pay
                  conveniently via Cash on Delivery (COD) when your order
                  arrives.
                </p>
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none font-display text-5xl font-extrabold text-[#eceef0] absolute bottom-2 right-4"
                >
                  03
                </span>
              </div>
            </div>

            {/* Horizontal Payment & Security Bar */}
            <div className="rounded-xl bg-[#e6e8ea]/80 border border-[#e2e8f0] px-5 py-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-center text-xs font-semibold text-[#191c1e]">
              <div className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-1.5 text-sm text-red-600 font-extrabold">
                <Clock className="w-4 h-4 text-red-600 shrink-0" />
                <span>Delivery within 24 Hours</span>
              </div>
              <div className="inline-flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#006d2f]" />
                <span>End-to-End Chat Encryption</span>
              </div>
              <div className="inline-flex items-center justify-center gap-2">
                <Wallet className="w-4 h-4 text-[#006d2f]" />
                <span>Cash on Delivery (COD) Only</span>
              </div>
              <button
                type="button"
                onClick={() => setInfoModal('returns')}
                className="inline-flex items-center justify-center gap-2 hover:text-[#006d2f] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-[#006d2f]" />
                <span>Easy 2-Day Replacement &amp; Return Policy</span>
              </button>
            </div>
          </div>
        </section>

        {/* Bottom 3-Card Trust Row */}
        <section className="bg-white border-b border-[#e2e8f0] py-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1240px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] p-4 flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#25D366] text-white inline-flex items-center justify-center shrink-0">
                <WhatsAppIcon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#191c1e]">
                  Direct WhatsApp Support
                </div>
                <div className="text-[11px] text-[#565e74]">
                  Instant chat with founders for sizes &amp; queries
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] p-4 flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#e6e8ea] text-[#565e74] inline-flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#191c1e]">
                  Secure Orders
                </div>
                <div className="text-[11px] text-[#565e74]">
                  Zero friction, direct confirmations &amp; Cash on Delivery
                  only
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setInfoModal('shipping')}
              className="rounded-xl bg-[#f2f4f6] hover:bg-[#eceef0] border border-[#e2e8f0] p-4 flex items-center gap-3.5 text-left transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#006d2f] inline-flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-[#191c1e]">
                    ডেলিভারি চার্জ &amp; এরিয়া
                  </span>
                  <span className="px-2 py-0.5 rounded bg-red-50 border border-red-200 text-xs font-extrabold text-red-600">
                    Delivery within 24 Hours
                  </span>
                </div>
                <div className="text-[11px] text-[#565e74] line-clamp-2">
                  {deliveryZones.length > 0
                    ? deliveryZones
                        .map((z) =>
                          z.deliveryType === 'free'
                            ? `${z.areaName}: FREE`
                            : `${z.areaName}: ${formatINR(z.charge)}`,
                        )
                        .join(' · ')
                    : 'Free delivery in special areas · Click to view area charges'}
                </div>
              </div>
            </button>
          </div>
        </section>
      </main>

      {/* Site Footer */}
      <footer className="bg-white py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1240px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-[#191c1e]">
              {settings.brandName}
            </span>
            <span className="text-[#64748b]">
              © 2026 {settings.brandName} D2C. All rights reserved.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[#565e74] font-medium">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-[#006d2f] font-semibold cursor-pointer"
            >
              Storefront
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('shipping')}
              className="hover:text-[#191c1e] transition-colors cursor-pointer"
            >
              Shipping &amp; Delivery
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('returns')}
              className="hover:text-[#191c1e] transition-colors cursor-pointer"
            >
              2-Day Return Policy
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('guide')}
              className="hover:text-[#191c1e] transition-colors cursor-pointer"
            >
              WhatsApp Ordering Guide
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-[#191c1e] transition-colors cursor-pointer"
              >
                Merchant Admin
              </button>
            )}
          </div>
        </div>
      </footer>

      <InfoDrawerModal
        type={infoModal}
        merchantPhone={settings.whatsappPhone}
        deliveryZones={deliveryZones}
        onClose={() => setInfoModal(null)}
      />
    </div>
  );
}
