import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Images,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  PackageCheck,
  PackageX,
  Pencil,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Truck,
  Type,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  DeliveryZone,
  DeliveryZoneType,
  Product,
  ProductCategory,
  StockStatus,
  StoreSettings,
} from '../types';
import { formatINR } from '../data/initialCatalog';
import { BrandMark } from './BrandMark';

interface AdminDashboardViewProps {
  products: Product[];
  deliveryZones: DeliveryZone[];
  settings: StoreSettings;
  authUser: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAddProduct: (product: Product) => Promise<void>;
  onUpdateProductPrice: (
    productId: string,
    newPrice: number,
    newMrp?: number,
  ) => Promise<void>;
  onUpdateProductTitle: (
    productId: string,
    newTitle: string,
  ) => Promise<void>;
  onUpdateProductImages: (
    productId: string,
    image: string,
    gallery: string[],
  ) => Promise<void>;
  onUpdateProductStatus: (
    productId: string,
    nextStatus: StockStatus,
  ) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onAddDeliveryZone: (zone: DeliveryZone) => Promise<void>;
  onUpdateDeliveryZone: (
    zoneId: string,
    updates: {
      areaName: string;
      deliveryType: DeliveryZoneType;
      charge: number;
      estimatedDays?: string;
    },
  ) => Promise<void>;
  onDeleteDeliveryZone: (zoneId: string) => Promise<void>;
  onBackToStorefront: () => void;
}

const CATEGORIES: ProductCategory[] = [
  'Home & Kitchen',
  'Electronics',
  'Accessories',
  'Food',
  'Fertilizer',
  'Clothing',
];

const MAX_IMAGE_DATA_LENGTH = 180_000;

export function AdminDashboardView({
  products,
  deliveryZones,
  settings,
  authUser,
  isAdmin,
  authLoading,
  authError,
  onSignIn,
  onSignOut,
  onAddProduct,
  onUpdateProductPrice,
  onUpdateProductTitle,
  onUpdateProductImages,
  onUpdateProductStatus,
  onDeleteProduct,
  onAddDeliveryZone,
  onUpdateDeliveryZone,
  onDeleteDeliveryZone,
  onBackToStorefront,
}: AdminDashboardViewProps) {
  const [title, setTitle] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Home & Kitchen');
  const [stockStatus, setStockStatus] = useState<StockStatus>('in_stock');
  const [imageUrl, setImageUrl] = useState('');
  const [extraImageUrls, setExtraImageUrls] = useState<[string, string, string]>(
    ['', '', ''],
  );
  const [whatsappDesc, setWhatsappDesc] = useState('');
  const [publishFeedback, setPublishFeedback] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const extraFileRefs = useRef<(HTMLInputElement | null)[]>([null, null, null]);

  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [draftMrp, setDraftMrp] = useState('');
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [editingImagesId, setEditingImagesId] = useState<string | null>(null);
  const [draftGallery, setDraftGallery] = useState<
    [string, string, string, string]
  >(['', '', '', '']);
  const [imagesEditError, setImagesEditError] = useState<string | null>(null);
  const editGalleryFileRefs = useRef<(HTMLInputElement | null)[]>([
    null,
    null,
    null,
    null,
  ]);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [zoneAreaName, setZoneAreaName] = useState('');
  const [zoneDeliveryType, setZoneDeliveryType] =
    useState<DeliveryZoneType>('free');
  const [zoneCharge, setZoneCharge] = useState('');
  const [zoneEstimatedDays, setZoneEstimatedDays] = useState('');
  const [zoneFeedback, setZoneFeedback] = useState<string | null>(null);
  const [zoneError, setZoneError] = useState<string | null>(null);
  const [isSavingZone, setIsSavingZone] = useState(false);

  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [draftZoneName, setDraftZoneName] = useState('');
  const [draftZoneType, setDraftZoneType] = useState<DeliveryZoneType>('free');
  const [draftZoneCharge, setDraftZoneCharge] = useState('');
  const [draftZoneDays, setDraftZoneDays] = useState('');
  const [busyZoneId, setBusyZoneId] = useState<string | null>(null);

  const processImageFile = (
    file: File,
    onLoaded: (url: string) => void,
    onError: (msg: string) => void = setPublishError,
  ) => {
    onError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        const maxDim = 700;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          if (rawDataUrl.length <= MAX_IMAGE_DATA_LENGTH) {
            onLoaded(rawDataUrl);
          } else {
            onError(
              'Image is too large for database storage. Please choose a smaller image.',
            );
          }
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let quality = 0.78;
        let compressed = canvas.toDataURL('image/jpeg', quality);
        while (compressed.length > MAX_IMAGE_DATA_LENGTH && quality > 0.4) {
          quality = Math.max(0.4, Number((quality - 0.12).toFixed(2)));
          compressed = canvas.toDataURL('image/jpeg', quality);
          if (quality <= 0.4) break;
        }

        if (compressed.length > MAX_IMAGE_DATA_LENGTH) {
          onError(
            'Image file is too large even after compression. Please choose a smaller photo or paste an image URL.',
          );
          return;
        }

        onLoaded(compressed);
      };
      img.onerror = () => {
        if (rawDataUrl.length <= MAX_IMAGE_DATA_LENGTH) {
          onLoaded(rawDataUrl);
        } else {
          onError(
            'Could not optimize image. Please try a smaller PNG or JPG file.',
          );
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file, setImageUrl, (msg) =>
      setPublishError(msg || null),
    );
  };

  const handleExtraImageFileChange = (
    slotIndex: 0 | 1 | 2,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(
      file,
      (loaded) => {
        setExtraImageUrls((prev) => {
          const next: [string, string, string] = [...prev] as [
            string,
            string,
            string,
          ];
          next[slotIndex] = loaded;
          return next;
        });
      },
      (msg) => setPublishError(msg || null),
    );
  };

  const handleDropPhoto = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    processImageFile(file, setImageUrl, (msg) =>
      setPublishError(msg || null),
    );
  };

  const handleClearForm = () => {
    setTitle('');
    setSellingPrice('');
    setMrp('');
    setCategory('Home & Kitchen');
    setStockStatus('in_stock');
    setImageUrl('');
    setExtraImageUrls(['', '', '']);
    setWhatsappDesc('');
    setPublishError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    extraFileRefs.current.forEach((input) => {
      if (input) input.value = '';
    });
  };

  const openImagesEditor = (product: Product) => {
    setEditingPriceId(null);
    setImagesEditError(null);
    const existing = (
      product.gallery && product.gallery.length > 0
        ? product.gallery
        : [product.image]
    ).filter(Boolean);
    const slots: [string, string, string, string] = [
      existing[0] || product.image || '',
      existing[1] || product.image || '',
      existing[2] || product.image || '',
      existing[3] || product.image || '',
    ];
    setDraftGallery(slots);
    setEditingImagesId(product.id);
    editGalleryFileRefs.current.forEach((input) => {
      if (input) input.value = '';
    });
  };

  const handleEditGalleryFileChange = (
    slotIndex: 0 | 1 | 2 | 3,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(
      file,
      (loaded) => {
        setDraftGallery((prev) => {
          const next: [string, string, string, string] = [...prev] as [
            string,
            string,
            string,
            string,
          ];
          next[slotIndex] = loaded;
          return next;
        });
      },
      (msg) => setImagesEditError(msg || null),
    );
  };

  const handlePublishProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const parsedPrice = Number(sellingPrice) || 799;
    const parsedMrp = Number(mrp) || Math.round(parsedPrice * 1.35);

    setPublishError(null);
    setPublishFeedback(null);

    if (!cleanTitle) {
      setPublishError('Please enter a product title before adding.');
      return;
    }

    const prefix = category.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X');
    const code = String(Math.floor(10 + Math.random() * 89));
    const fallbackImg =
      products[0]?.image ||
      '/src/assets/images/product_ceramic_mug_set_1795165019579.jpg';
    const chosenImg = imageUrl.trim() || fallbackImg;
    const gallerySlots = [
      chosenImg,
      extraImageUrls[0].trim() || chosenImg,
      extraImageUrls[1].trim() || chosenImg,
      extraImageUrls[2].trim() || chosenImg,
    ];

    if (gallerySlots.some((img) => img.length > 750_000)) {
      setPublishError(
        'One of the product images exceeds database limits. Please upload a smaller image or use a direct URL.',
      );
      return;
    }

    const combinedLength = gallerySlots.reduce((sum, img) => sum + img.length, 0);
    if (combinedLength > 850_000) {
      setPublishError(
        'Combined size of the 4 images is too large for one product record. Please use smaller photos or image URLs.',
      );
      return;
    }

    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      sku: `SWF-${prefix}-${code}`,
      title: cleanTitle,
      shortTitle: cleanTitle.split(' ').slice(0, 3).join(' '),
      shortSpec:
        whatsappDesc.trim() ||
        'Crafted daily essential ready for instant dispatch',
      whatsappDescription:
        whatsappDesc.trim() ||
        `${cleanTitle} — verified maker stock ready for instant WhatsApp dispatch`,
      category,
      collectionTag: `${category.toUpperCase()} • NEW DROP`,
      price: parsedPrice,
      mrp: Math.max(parsedMrp, parsedPrice),
      status: stockStatus,
      isNewArrival: true,
      isTrending: category === 'Electronics',
      rating: 4.9,
      reviewCount: 14,
      image: chosenImg,
      gallery: gallerySlots,
      provenance: 'Small-batch verified artisan partner',
      colors: [
        { name: 'Signature', hex: '#3c4a3d', note: 'Studio Finish' },
        { name: 'Warm Sand', hex: '#ddd6c7' },
      ],
      sizeSectionLabel: 'Select Option',
      sizes: [
        { label: 'Standard', fitNote: 'Ready Stock', inStock: true },
        { label: 'Gift Box', fitNote: 'Wrapped', inStock: true },
      ],
      highlights: ['Quality Inspected', 'Ships Today', 'Cash on Delivery Only'],
      createdAt: new Date().toISOString(),
    };

    setIsPublishing(true);
    try {
      await onAddProduct(newProduct);
      handleClearForm();
      setPublishFeedback(
        `Saved "${cleanTitle}" to Firebase Firestore and ${settings.brandName} store.`,
      );
      setTimeout(() => setPublishFeedback(null), 4000);
    } catch {
      setPublishError(
        'Could not save product to Firebase Firestore. Please check your permissions and try again.',
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const handleAddZoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanArea = zoneAreaName.trim();
    const isFree = zoneDeliveryType === 'free';
    const parsedCharge = isFree ? 0 : Math.round(Number(zoneCharge));

    setZoneError(null);
    setZoneFeedback(null);

    if (!cleanArea) {
      setZoneError('Please enter a place or area name.');
      return;
    }

    if (!isFree && (!Number.isFinite(parsedCharge) || parsedCharge < 1)) {
      setZoneError(
        'Please enter a valid delivery charge (at least ₹1) for distant paid delivery.',
      );
      return;
    }

    const newZone: DeliveryZone = {
      id: `zone-${Date.now()}`,
      areaName: cleanArea.slice(0, 120),
      deliveryType: isFree ? 'free' : 'paid',
      charge: isFree ? 0 : parsedCharge,
      estimatedDays: zoneEstimatedDays.trim().slice(0, 60) || undefined,
      createdAt: new Date().toISOString(),
    };

    setIsSavingZone(true);
    try {
      await onAddDeliveryZone(newZone);
      setZoneAreaName('');
      setZoneCharge('');
      setZoneEstimatedDays('');
      setZoneDeliveryType('free');
      setZoneFeedback(
        isFree
          ? `Added "${cleanArea}" as a Special Free Delivery area.`
          : `Added "${cleanArea}" with ₹${parsedCharge} delivery charge.`,
      );
      setTimeout(() => setZoneFeedback(null), 4000);
    } catch {
      setZoneError(
        'Could not save delivery area to Firebase Firestore. Please try again.',
      );
    } finally {
      setIsSavingZone(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f9fb] text-[#191c1e]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#e2e8f0] px-4 sm:px-8">
        <div className="max-w-[1040px] mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-8 h-8" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#191c1e]">
              {settings.brandName} Admin
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {authUser && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#f2f4f6] border border-[#e2e8f0] text-xs font-semibold text-[#565e74] hover:text-[#191c1e] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToStorefront}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] border border-[#e2e8f0] text-xs font-semibold text-[#191c1e] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1040px] mx-auto px-4 sm:px-8 py-8 space-y-6">
        {authLoading ? (
          <div className="rounded-2xl bg-white border border-[#e2e8f0] p-10 text-center space-y-3 shadow-[0_1px_3px_0_rgba(15,23,42,0.03)]">
            <Loader2 className="w-6 h-6 text-[#006d2f] animate-spin mx-auto" />
            <p className="text-sm font-medium text-[#565e74]">
              Checking admin session...
            </p>
          </div>
        ) : !authUser ? (
          <section className="max-w-md mx-auto rounded-2xl bg-white border border-[#e2e8f0] p-7 text-center space-y-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.03)]">
            <div className="w-12 h-12 rounded-2xl bg-[#25D366]/15 text-[#006d2f] inline-flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-xl font-bold text-[#191c1e]">
                Admin Sign-In Required
              </h1>
              <p className="text-xs text-[#565e74] leading-relaxed">
                Sign in with your verified Google Admin account to add products,
                edit prices, or remove items from Firebase Firestore.
              </p>
            </div>

            {authError && (
              <p className="rounded-xl bg-[#ffdad6]/50 px-3 py-2 text-xs font-medium text-[#93000a]">
                {authError}
              </p>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => {
                  setIsSigningIn(true);
                  void onSignIn().finally(() => setIsSigningIn(false));
                }}
                className="w-full h-11 rounded-xl bg-[#006d2f] hover:bg-[#005523] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSigningIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Logging in...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Login with Google</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onBackToStorefront}
                className="w-full h-10 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] text-xs font-semibold text-[#191c1e] transition-colors cursor-pointer"
              >
                Return to Storefront
              </button>
            </div>
          </section>
        ) : !isAdmin ? (
          <section className="max-w-md mx-auto rounded-2xl bg-white border border-[#e2e8f0] p-7 text-center space-y-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.03)]">
            <div className="w-12 h-12 rounded-2xl bg-[#ffdad6]/60 text-[#93000a] inline-flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-xl font-bold text-[#191c1e]">
                Access Restricted
              </h1>
              <p className="text-xs text-[#565e74] leading-relaxed">
                Signed in as{' '}
                <strong className="text-[#191c1e]">{authUser.email}</strong>.
                This account does not have admin permission to modify catalog
                products.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="w-full h-10 rounded-xl bg-[#191c1e] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout &amp; Switch Account</span>
              </button>
              <button
                type="button"
                onClick={onBackToStorefront}
                className="w-full h-10 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] text-xs font-semibold text-[#191c1e] transition-colors cursor-pointer"
              >
                Back to Storefront
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Add Product Card */}
            <section className="rounded-2xl bg-white border border-[#e2e8f0] p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.03)]">
              <div className="mb-5">
                <h1 className="font-display text-lg font-bold text-[#191c1e]">
                  Add Product
                </h1>
                <p className="text-xs text-[#565e74] mt-0.5">
                  Products added here are saved in Firebase Firestore and
                  immediately appear in the {settings.brandName} storefront.
                </p>
              </div>

              <form onSubmit={handlePublishProduct} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  {/* Left Form Column */}
                  <div className="md:col-span-6 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                        Product Title
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Handcrafted Ceramic Dripper"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-sm text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:bg-white focus:border-[#191c1e] transition-colors"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                          Selling Price (₹)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#64748b]">
                            ₹
                          </span>
                          <input
                            type="number"
                            min="1"
                            value={sellingPrice}
                            onChange={(e) => setSellingPrice(e.target.value)}
                            placeholder="799"
                            className="w-full h-11 pl-8 pr-3 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-sm text-[#191c1e] placeholder:text-[#94a3b8] tabular-nums focus:outline-none focus:bg-white focus:border-[#191c1e]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                          Strike-through MRP (₹)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#64748b]">
                            ₹
                          </span>
                          <input
                            type="number"
                            min="1"
                            value={mrp}
                            onChange={(e) => setMrp(e.target.value)}
                            placeholder="1099"
                            className="w-full h-11 pl-8 pr-3 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-sm text-[#191c1e] placeholder:text-[#94a3b8] tabular-nums focus:outline-none focus:bg-white focus:border-[#191c1e]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                          Category
                        </label>
                        <select
                          value={category}
                          onChange={(e) =>
                            setCategory(e.target.value as ProductCategory)
                          }
                          className="w-full h-11 px-3.5 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-sm text-[#191c1e] focus:outline-none focus:bg-white focus:border-[#191c1e]"
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                          Availability
                        </label>
                        <select
                          value={stockStatus}
                          onChange={(e) =>
                            setStockStatus(e.target.value as StockStatus)
                          }
                          className="w-full h-11 px-3.5 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-sm text-[#191c1e] focus:outline-none focus:bg-white focus:border-[#191c1e]"
                        >
                          <option value="in_stock">In Stock</option>
                          <option value="low_stock">Low Stock</option>
                          <option value="out_of_stock">Out of Stock</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Right Form Column */}
                  <div className="md:col-span-6 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                        Product Image
                      </label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingPhoto(true);
                        }}
                        onDragLeave={() => setIsDraggingPhoto(false)}
                        onDrop={handleDropPhoto}
                        className={`w-full min-h-[112px] py-3 rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 text-center px-4 transition-colors cursor-pointer ${
                          isDraggingPhoto
                            ? 'bg-[#25D366]/10 border-[#006d2f]'
                            : 'bg-[#f2f4f6] hover:bg-[#eceef0] border-[#cbd5e1]'
                        }`}
                      >
                        {imageUrl ? (
                          <div className="flex items-center gap-4 w-full justify-center">
                            <div className="w-20 h-20 rounded-lg bg-white border border-[#e2e8f0] p-1 flex items-center justify-center shrink-0">
                              <img
                                src={imageUrl}
                                alt="Uploaded product preview"
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="text-left">
                              <div className="text-xs font-semibold text-[#006d2f]">
                                Image attached — full preview shown
                              </div>
                              <div className="text-[11px] text-[#565e74] mt-0.5">
                                Click or drag another file to replace
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <UploadCloud className="w-5 h-5 text-[#565e74]" />
                            <span className="text-xs font-semibold text-[#191c1e]">
                              Click to upload or drag photo
                            </span>
                            <span className="text-[11px] text-[#64748b]">
                              PNG, JPG, WebP up to 4MB (full aspect ratio
                              preserved)
                            </span>
                          </>
                        )}
                      </button>

                      <div className="mt-2.5 flex items-center gap-2">
                        <span className="text-xs text-[#565e74] whitespace-nowrap">
                          or Image 1 URL:
                        </span>
                        <input
                          type="text"
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                          placeholder="/src/assets/images/..."
                          className="flex-1 h-9 px-3 rounded-lg bg-[#f2f4f6] border border-[#e2e8f0] text-xs text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:bg-white focus:border-[#191c1e]"
                        />
                      </div>

                      {/* Additional Gallery Photos (2, 3, 4) */}
                      <div className="mt-3 pt-3 border-t border-[#f1f5f9]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-semibold text-[#191c1e]">
                            Additional Gallery Photos (2, 3, 4)
                          </span>
                          <span className="text-[11px] text-[#64748b]">
                            Shown when customer clicks product
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {([0, 1, 2] as const).map((slotIdx) => {
                            const slotUrl = extraImageUrls[slotIdx];
                            return (
                              <div
                                key={slotIdx}
                                className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-2 space-y-1.5"
                              >
                                <input
                                  ref={(el) => {
                                    extraFileRefs.current[slotIdx] = el;
                                  }}
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    handleExtraImageFileChange(slotIdx, e)
                                  }
                                  className="hidden"
                                />
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[10px] font-bold text-[#565e74]">
                                    Photo {slotIdx + 2}
                                  </span>
                                  {slotUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExtraImageUrls((prev) => {
                                          const next: [string, string, string] =
                                            [...prev] as [
                                              string,
                                              string,
                                              string,
                                            ];
                                          next[slotIdx] = '';
                                          return next;
                                        })
                                      }
                                      aria-label={`Clear photo ${slotIdx + 2}`}
                                      className="text-[#64748b] hover:text-[#93000a] cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    extraFileRefs.current[slotIdx]?.click()
                                  }
                                  className="w-full h-14 rounded-lg bg-white border border-dashed border-[#cbd5e1] hover:border-[#006d2f] flex items-center justify-center overflow-hidden cursor-pointer transition-colors"
                                >
                                  {slotUrl ? (
                                    <img
                                      src={slotUrl}
                                      alt={`Preview photo ${slotIdx + 2}`}
                                      className="w-full h-full object-contain p-0.5"
                                    />
                                  ) : (
                                    <span className="inline-flex flex-col items-center gap-0.5 text-[10px] font-medium text-[#565e74]">
                                      <UploadCloud className="w-3.5 h-3.5" />
                                      Upload
                                    </span>
                                  )}
                                </button>
                                <input
                                  type="text"
                                  value={slotUrl}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setExtraImageUrls((prev) => {
                                      const next: [string, string, string] = [
                                        ...prev,
                                      ] as [string, string, string];
                                      next[slotIdx] = val;
                                      return next;
                                    });
                                  }}
                                  placeholder="Paste URL..."
                                  className="w-full h-7 px-2 rounded-md bg-white border border-[#e2e8f0] text-[10px] text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#191c1e]"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                        Short Description
                      </label>
                      <textarea
                        rows={2}
                        value={whatsappDesc}
                        onChange={(e) => setWhatsappDesc(e.target.value)}
                        placeholder="Key specs (e.g. 100% matte stoneware, 350ml)"
                        className="w-full p-3 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-xs text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:bg-white focus:border-[#191c1e] resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs font-medium">
                    {publishError ? (
                      <span className="text-[#93000a]">{publishError}</span>
                    ) : (
                      <span className="text-[#006d2f]">{publishFeedback}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 ml-auto">
                    <button
                      type="button"
                      onClick={handleClearForm}
                      disabled={isPublishing}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-[#565e74] hover:text-[#191c1e] hover:bg-[#f2f4f6] transition-colors cursor-pointer"
                    >
                      Clear Form
                    </button>
                    <button
                      type="submit"
                      disabled={isPublishing}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#006d2f] hover:bg-[#005523] disabled:opacity-60 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
                    >
                      {isPublishing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <PlusCircle className="w-4 h-4" />
                          <span>Add Product</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </section>

            {/* Product List (Edit Price & Remove Products) */}
            <section className="rounded-2xl bg-white border border-[#e2e8f0] overflow-hidden shadow-[0_1px_3px_0_rgba(15,23,42,0.03)]">
              <div className="px-5 py-4 border-b border-[#e2e8f0] flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-[#191c1e]">
                  Products ({products.length})
                </h2>
              </div>

              {products.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#565e74]">
                  No products in catalog. Use the form above to add a product.
                </div>
              ) : (
                <div className="divide-y divide-[#f1f5f9]">
                  {products.map((product) => {
                    const isEditingThis = editingPriceId === product.id;
                    const isEditingTitle = editingTitleId === product.id;
                    const isEditingImages = editingImagesId === product.id;
                    const isBusy = busyProductId === product.id;

                    return (
                      <div
                        key={product.id}
                        className="px-5 py-3.5 flex flex-col gap-3.5 hover:bg-[#f8fafc] transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <img
                              src={product.image}
                              alt={product.title}
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-xl object-contain border border-[#e2e8f0] bg-white p-0.5 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#191c1e] truncate">
                                {product.title}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-[#565e74] mt-0.5">
                                <span>{product.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-display font-bold text-[#191c1e] tabular-nums">
                                  {formatINR(product.price)}
                                </span>
                                {product.mrp > product.price && (
                                  <span className="text-[11px] text-[#94a3b8] line-through tabular-nums">
                                    {formatINR(product.mrp)}
                                  </span>
                                )}
                                {product.status === 'out_of_stock' && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-semibold text-[#93000a]">
                                      Out of Stock
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {isEditingThis ? (
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                const parsed = Number(draftPrice);
                                const parsedMrp = Number(draftMrp);
                                if (parsed > 0) {
                                  setBusyProductId(product.id);
                                  try {
                                    await onUpdateProductPrice(
                                      product.id,
                                      parsed,
                                      parsedMrp > 0 ? parsedMrp : undefined,
                                    );
                                  } finally {
                                    setBusyProductId(null);
                                  }
                                }
                                setEditingPriceId(null);
                              }}
                              className="flex flex-wrap items-center gap-2 shrink-0"
                            >
                              <div className="flex items-center gap-1.5">
                                <label className="text-[11px] font-medium text-[#565e74]">
                                  Price ₹
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  autoFocus
                                  value={draftPrice}
                                  onChange={(e) => setDraftPrice(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape')
                                      setEditingPriceId(null);
                                  }}
                                  aria-label={`New selling price for ${product.title}`}
                                  className="w-24 h-9 px-2.5 rounded-xl bg-white border border-[#191c1e] text-xs font-semibold text-[#191c1e] tabular-nums focus:outline-none"
                                />
                              </div>

                              <div className="flex items-center gap-1.5">
                                <label className="text-[11px] font-medium text-[#565e74]">
                                  MRP ₹
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={draftMrp}
                                  onChange={(e) => setDraftMrp(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape')
                                      setEditingPriceId(null);
                                  }}
                                  aria-label={`New MRP for ${product.title}`}
                                  className="w-24 h-9 px-2.5 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-xs font-medium text-[#191c1e] tabular-nums focus:outline-none focus:bg-white focus:border-[#191c1e]"
                                />
                              </div>

                              <button
                                type="submit"
                                disabled={isBusy}
                                className="inline-flex items-center gap-1 px-3 h-9 rounded-xl bg-[#006d2f] hover:bg-[#005523] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>Save</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setEditingPriceId(null)}
                                aria-label="Cancel price edit"
                                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] text-[#565e74] transition-colors cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </form>
                          ) : isEditingTitle ? (
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                const clean = draftTitle.trim();
                                if (clean) {
                                  setBusyProductId(product.id);
                                  try {
                                    await onUpdateProductTitle(
                                      product.id,
                                      clean,
                                    );
                                  } finally {
                                    setBusyProductId(null);
                                  }
                                }
                                setEditingTitleId(null);
                              }}
                              className="flex flex-wrap items-center gap-2 shrink-0"
                            >
                              <div className="flex items-center gap-1.5">
                                <label className="text-[11px] font-medium text-[#565e74]">
                                  Title
                                </label>
                                <input
                                  type="text"
                                  maxLength={160}
                                  autoFocus
                                  value={draftTitle}
                                  onChange={(e) =>
                                    setDraftTitle(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape')
                                      setEditingTitleId(null);
                                  }}
                                  aria-label={`New title for ${product.title}`}
                                  className="w-56 sm:w-64 h-9 px-3 rounded-xl bg-white border border-[#191c1e] text-xs font-semibold text-[#191c1e] focus:outline-none"
                                />
                              </div>

                              <button
                                type="submit"
                                disabled={isBusy || !draftTitle.trim()}
                                className="inline-flex items-center gap-1 px-3 h-9 rounded-xl bg-[#006d2f] hover:bg-[#005523] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>Save</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setEditingTitleId(null)}
                                aria-label="Cancel title edit"
                                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] text-[#565e74] transition-colors cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </form>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-auto">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  if (isEditingImages) {
                                    setEditingImagesId(null);
                                    setImagesEditError(null);
                                  } else {
                                    setEditingTitleId(null);
                                    openImagesEditor(product);
                                  }
                                }}
                                aria-label={`Edit 4 images for ${product.title}`}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                                  isEditingImages
                                    ? 'bg-[#191c1e] text-white border-[#191c1e]'
                                    : 'bg-[#f2f4f6] hover:bg-[#e6e8ea] border-[#e2e8f0] text-[#191c1e]'
                                }`}
                              >
                                <Images
                                  className={`w-3.5 h-3.5 ${
                                    isEditingImages
                                      ? 'text-white'
                                      : 'text-[#565e74]'
                                  }`}
                                />
                                <span>4 Images</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingImagesId(null);
                                  setImagesEditError(null);
                                  setEditingPriceId(null);
                                  setEditingTitleId(product.id);
                                  setDraftTitle(product.title);
                                }}
                                aria-label={`Edit title for ${product.title}`}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] border border-[#e2e8f0] text-[#191c1e] text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Type className="w-3.5 h-3.5 text-[#565e74]" />
                                <span>Edit Title</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingImagesId(null);
                                  setImagesEditError(null);
                                  setEditingTitleId(null);
                                  setEditingPriceId(product.id);
                                  setDraftPrice(String(product.price));
                                  setDraftMrp(String(product.mrp));
                                }}
                                aria-label={`Edit price for ${product.title}`}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] border border-[#e2e8f0] text-[#191c1e] text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 text-[#565e74]" />
                                <span>Edit Price</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  const nextStatus: StockStatus =
                                    product.status === 'out_of_stock'
                                      ? 'in_stock'
                                      : 'out_of_stock';
                                  setBusyProductId(product.id);
                                  try {
                                    await onUpdateProductStatus(
                                      product.id,
                                      nextStatus,
                                    );
                                  } finally {
                                    setBusyProductId(null);
                                  }
                                }}
                                aria-label={
                                  product.status === 'out_of_stock'
                                    ? `Mark ${product.title} as In Stock`
                                    : `Mark ${product.title} as Out of Stock`
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                                  product.status === 'out_of_stock'
                                    ? 'bg-[#25D366]/15 hover:bg-[#25D366]/25 border-[#006d2f]/30 text-[#006d2f]'
                                    : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                                }`}
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : product.status === 'out_of_stock' ? (
                                  <PackageCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <PackageX className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {product.status === 'out_of_stock'
                                    ? 'In Stock'
                                    : 'Out of Stock'}
                                </span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyProductId(product.id);
                                  try {
                                    await onDeleteProduct(product.id);
                                  } finally {
                                    setBusyProductId(null);
                                  }
                                }}
                                aria-label={`Remove ${product.title}`}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#ffdad6]/50 hover:bg-[#ffdad6] disabled:opacity-60 text-[#93000a] text-xs font-semibold transition-colors cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>Remove</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditingImages && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              setImagesEditError(null);
                              const fallbackPrimary =
                                draftGallery[0].trim() || product.image;
                              const finalized: [
                                string,
                                string,
                                string,
                                string,
                              ] = [
                                fallbackPrimary,
                                draftGallery[1].trim() || fallbackPrimary,
                                draftGallery[2].trim() || fallbackPrimary,
                                draftGallery[3].trim() || fallbackPrimary,
                              ];
                              if (finalized.some((u) => u.length > 750_000)) {
                                setImagesEditError(
                                  'One of the selected images exceeds database limits. Please upload a smaller image or use a direct URL.',
                                );
                                return;
                              }
                              const totalLen = finalized.reduce(
                                (sum, u) => sum + u.length,
                                0,
                              );
                              if (totalLen > 850_000) {
                                setImagesEditError(
                                  'Combined size of the 4 images is too large. Please use smaller photos or URLs.',
                                );
                                return;
                              }
                              setBusyProductId(product.id);
                              try {
                                await onUpdateProductImages(
                                  product.id,
                                  finalized[0],
                                  finalized,
                                );
                                setEditingImagesId(null);
                              } catch {
                                setImagesEditError(
                                  'Could not save product images to Firebase Firestore. Please try again.',
                                );
                              } finally {
                                setBusyProductId(null);
                              }
                            }}
                            className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#191c1e]">
                                Edit 4 Product Photos ({product.title})
                              </span>
                              <span className="text-[11px] text-[#565e74]">
                                Upload photos or paste URLs for each angle
                              </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {([0, 1, 2, 3] as const).map((slotIdx) => {
                                const slotUrl = draftGallery[slotIdx];
                                return (
                                  <div
                                    key={slotIdx}
                                    className="rounded-xl bg-white border border-[#e2e8f0] p-2 space-y-1.5"
                                  >
                                    <input
                                      ref={(el) => {
                                        editGalleryFileRefs.current[slotIdx] =
                                          el;
                                      }}
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) =>
                                        handleEditGalleryFileChange(slotIdx, e)
                                      }
                                      className="hidden"
                                    />
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-[11px] font-semibold text-[#191c1e]">
                                        {slotIdx === 0
                                          ? 'Photo 1 (Main)'
                                          : `Photo ${slotIdx + 1}`}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          editGalleryFileRefs.current[
                                            slotIdx
                                          ]?.click()
                                        }
                                        className="text-[10px] font-semibold text-[#006d2f] hover:underline cursor-pointer"
                                      >
                                        Upload
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        editGalleryFileRefs.current[
                                          slotIdx
                                        ]?.click()
                                      }
                                      className="w-full h-20 rounded-lg bg-[#f8fafc] border border-dashed border-[#cbd5e1] hover:border-[#006d2f] flex items-center justify-center overflow-hidden cursor-pointer transition-colors"
                                    >
                                      {slotUrl ? (
                                        <img
                                          src={slotUrl}
                                          alt={`${product.title} photo ${slotIdx + 1}`}
                                          referrerPolicy="no-referrer"
                                          className="w-full h-full object-contain p-1"
                                        />
                                      ) : (
                                        <UploadCloud className="w-4 h-4 text-[#64748b]" />
                                      )}
                                    </button>
                                    <input
                                      type="text"
                                      value={slotUrl}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setDraftGallery((prev) => {
                                          const next: [
                                            string,
                                            string,
                                            string,
                                            string,
                                          ] = [...prev] as [
                                            string,
                                            string,
                                            string,
                                            string,
                                          ];
                                          next[slotIdx] = val;
                                          return next;
                                        });
                                      }}
                                      placeholder="Image URL..."
                                      aria-label={`Photo ${slotIdx + 1} URL for ${product.title}`}
                                      className="w-full h-8 px-2 rounded-lg bg-[#f2f4f6] border border-[#e2e8f0] text-[11px] text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:bg-white focus:border-[#191c1e]"
                                    />
                                  </div>
                                );
                              })}
                            </div>

                            {imagesEditError && (
                              <p className="text-xs font-medium text-[#93000a]">
                                {imagesEditError}
                              </p>
                            )}

                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingImagesId(null);
                                  setImagesEditError(null);
                                }}
                                className="px-3 h-9 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] text-xs font-semibold text-[#565e74] transition-colors cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={isBusy}
                                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#006d2f] hover:bg-[#005523] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>Save 4 Images</span>
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Delivery Areas & Charges (Special Free Places vs Distant Paid Places) */}
            <section className="rounded-2xl bg-white border border-[#e2e8f0] overflow-hidden shadow-[0_1px_3px_0_rgba(15,23,42,0.03)]">
              <div className="px-5 py-4 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#191c1e] inline-flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#006d2f]" />
                    <span>Delivery Areas &amp; Charges ({deliveryZones.length})</span>
                  </h2>
                  <p className="text-xs text-[#565e74] mt-0.5">
                    Set special places for Free Delivery (₹0) and distant places
                    with a custom delivery fee.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleAddZoneSubmit}
                className="p-5 border-b border-[#f1f5f9] bg-[#f8fafc]/60 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
                  <div className="md:col-span-4">
                    <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                      Place / Area Name
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={zoneAreaName}
                      onChange={(e) => setZoneAreaName(e.target.value)}
                      placeholder="e.g. Local Town / Kolkata"
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#e2e8f0] text-xs text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#191c1e]"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                      Delivery Type
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0]">
                      <button
                        type="button"
                        onClick={() => {
                          setZoneDeliveryType('free');
                          setZoneCharge('');
                          setZoneError(null);
                        }}
                        className={`h-8 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          zoneDeliveryType === 'free'
                            ? 'bg-[#006d2f] text-white shadow-2xs'
                            : 'text-[#565e74] hover:text-[#191c1e]'
                        }`}
                      >
                        Special · Free
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setZoneDeliveryType('paid');
                          if (!zoneCharge) setZoneCharge('60');
                          setZoneError(null);
                        }}
                        className={`h-8 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          zoneDeliveryType === 'paid'
                            ? 'bg-[#191c1e] text-white shadow-2xs'
                            : 'text-[#565e74] hover:text-[#191c1e]'
                        }`}
                      >
                        Distant · Paid
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                      Charge (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#64748b]">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={zoneDeliveryType === 'paid' ? 1 : 0}
                        max={100000}
                        disabled={zoneDeliveryType === 'free'}
                        value={zoneDeliveryType === 'free' ? '0' : zoneCharge}
                        onChange={(e) => setZoneCharge(e.target.value)}
                        placeholder="60"
                        className="w-full h-10 pl-7 pr-2.5 rounded-xl bg-white disabled:bg-[#f2f4f6] disabled:text-[#006d2f] disabled:font-bold border border-[#e2e8f0] text-xs text-[#191c1e] tabular-nums focus:outline-none focus:border-[#191c1e]"
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-[#191c1e] mb-1.5">
                      Est. Time
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={zoneEstimatedDays}
                      onChange={(e) => setZoneEstimatedDays(e.target.value)}
                      placeholder="1–3 Days"
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#e2e8f0] text-xs text-[#191c1e] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#191c1e]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-medium">
                    {zoneError ? (
                      <span className="text-[#93000a]">{zoneError}</span>
                    ) : (
                      <span className="text-[#006d2f]">{zoneFeedback}</span>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={isSavingZone}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#006d2f] hover:bg-[#005523] disabled:opacity-60 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer ml-auto"
                  >
                    {isSavingZone ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving Area...</span>
                      </>
                    ) : (
                      <>
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Add Delivery Area</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {deliveryZones.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#565e74]">
                  No delivery areas configured yet. Add a special free delivery
                  area or a distant paid delivery area above.
                </div>
              ) : (
                <div className="divide-y divide-[#f1f5f9]">
                  {deliveryZones.map((zone) => {
                    const isEditingZone = editingZoneId === zone.id;
                    const isBusyZone = busyZoneId === zone.id;
                    const isFree = zone.deliveryType === 'free';

                    return (
                      <div
                        key={zone.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#f8fafc] transition-colors"
                      >
                        {isEditingZone ? (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const cleanName = draftZoneName.trim();
                              const nextFree = draftZoneType === 'free';
                              const nextCharge = nextFree
                                ? 0
                                : Math.round(Number(draftZoneCharge));
                              if (!cleanName) return;
                              if (
                                !nextFree &&
                                (!Number.isFinite(nextCharge) || nextCharge < 1)
                              ) {
                                return;
                              }
                              setBusyZoneId(zone.id);
                              try {
                                await onUpdateDeliveryZone(zone.id, {
                                  areaName: cleanName,
                                  deliveryType: draftZoneType,
                                  charge: nextCharge,
                                  estimatedDays:
                                    draftZoneDays.trim() || undefined,
                                });
                                setEditingZoneId(null);
                              } finally {
                                setBusyZoneId(null);
                              }
                            }}
                            className="w-full flex flex-wrap items-center gap-2.5"
                          >
                            <input
                              type="text"
                              maxLength={120}
                              value={draftZoneName}
                              onChange={(e) => setDraftZoneName(e.target.value)}
                              aria-label="Edit area name"
                              className="flex-1 min-w-[160px] h-9 px-3 rounded-xl bg-white border border-[#191c1e] text-xs font-semibold text-[#191c1e] focus:outline-none"
                            />
                            <select
                              value={draftZoneType}
                              onChange={(e) => {
                                const nextType = e.target
                                  .value as DeliveryZoneType;
                                setDraftZoneType(nextType);
                                if (nextType === 'free') {
                                  setDraftZoneCharge('0');
                                } else if (
                                  !draftZoneCharge ||
                                  Number(draftZoneCharge) < 1
                                ) {
                                  setDraftZoneCharge('50');
                                }
                              }}
                              aria-label="Edit delivery type"
                              className="h-9 px-2.5 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-xs font-semibold text-[#191c1e] focus:outline-none"
                            >
                              <option value="free">Special (Free)</option>
                              <option value="paid">Distant (Paid)</option>
                            </select>
                            <input
                              type="number"
                              min={draftZoneType === 'paid' ? 1 : 0}
                              max={100000}
                              disabled={draftZoneType === 'free'}
                              value={
                                draftZoneType === 'free' ? '0' : draftZoneCharge
                              }
                              onChange={(e) =>
                                setDraftZoneCharge(e.target.value)
                              }
                              aria-label="Edit delivery charge"
                              className="w-24 h-9 px-2.5 rounded-xl bg-white disabled:bg-[#f2f4f6] border border-[#e2e8f0] text-xs font-semibold tabular-nums text-[#191c1e] focus:outline-none"
                            />
                            <input
                              type="text"
                              maxLength={60}
                              value={draftZoneDays}
                              onChange={(e) => setDraftZoneDays(e.target.value)}
                              placeholder="Est. days"
                              aria-label="Edit estimated delivery time"
                              className="w-28 h-9 px-2.5 rounded-xl bg-[#f2f4f6] border border-[#e2e8f0] text-xs text-[#191c1e] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={isBusyZone}
                              className="inline-flex items-center gap-1 px-3 h-9 rounded-xl bg-[#006d2f] hover:bg-[#005523] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                            >
                              {isBusyZone ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusyZone}
                              onClick={() => setEditingZoneId(null)}
                              aria-label="Cancel delivery area edit"
                              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] text-[#565e74] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </form>
                        ) : (
                          <>
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
                                  isFree
                                    ? 'bg-[#25D366]/15 text-[#006d2f]'
                                    : 'bg-[#eceef0] text-[#565e74]'
                                }`}
                              >
                                <MapPin className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#191c1e] truncate">
                                  {zone.areaName}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs mt-0.5">
                                  {isFree ? (
                                    <span className="px-2 py-0.5 rounded-md bg-[#25D366]/18 text-[#006d2f] text-[11px] font-bold">
                                      FREE DELIVERY (₹0)
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md bg-[#eceef0] text-[#191c1e] text-[11px] font-bold tabular-nums">
                                      {formatINR(zone.charge)} CHARGE
                                    </span>
                                  )}
                                  {zone.estimatedDays && (
                                    <span className="text-[#565e74]">
                                      · {zone.estimatedDays}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                              <button
                                type="button"
                                disabled={isBusyZone}
                                onClick={() => {
                                  setEditingZoneId(zone.id);
                                  setDraftZoneName(zone.areaName);
                                  setDraftZoneType(zone.deliveryType);
                                  setDraftZoneCharge(String(zone.charge));
                                  setDraftZoneDays(zone.estimatedDays || '');
                                }}
                                aria-label={`Edit ${zone.areaName}`}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#f2f4f6] hover:bg-[#e6e8ea] border border-[#e2e8f0] text-[#191c1e] text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 text-[#565e74]" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusyZone}
                                onClick={async () => {
                                  setBusyZoneId(zone.id);
                                  try {
                                    await onDeleteDeliveryZone(zone.id);
                                  } finally {
                                    setBusyZoneId(null);
                                  }
                                }}
                                aria-label={`Remove ${zone.areaName}`}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#ffdad6]/50 hover:bg-[#ffdad6] disabled:opacity-60 text-[#93000a] text-xs font-semibold transition-colors cursor-pointer"
                              >
                                {isBusyZone ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>Remove</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
