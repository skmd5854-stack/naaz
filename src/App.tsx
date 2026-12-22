/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  ActiveScreen,
  CartItem,
  CustomerProfile,
  DeliveryZone,
  DeliveryZoneType,
  Product,
  ProductCategory,
  StockStatus,
  StoreSettings,
  WhatsAppLead,
} from './types';
import {
  buildWhatsAppUrl,
  DEFAULT_STORE_SETTINGS,
  formatINR,
  formatWhatsAppMessage,
  INITIAL_DELIVERY_ZONES,
} from './data/initialCatalog';
import { auth, googleProvider } from './firebase';
import {
  checkIsAdminUser,
  createDeliveryZoneInFirestore,
  createProductInFirestore,
  deleteDeliveryZoneInFirestore,
  deleteProductInFirestore,
  saveWhatsappOrderToFirestore,
  seedInitialDeliveryZonesIfEmpty,
  subscribeToCustomerProfile,
  subscribeToDeliveryZones,
  subscribeToProducts,
  updateDeliveryZoneInFirestore,
  updateProductGalleryInFirestore,
  updateProductPriceInFirestore,
  updateProductStatusInFirestore,
  updateProductTitleInFirestore,
  upsertCustomerProfileOnAuth,
} from './services/firestoreService';
import { StorefrontView } from './components/StorefrontView';
import { ProductQuickViewModal } from './components/ProductQuickViewModal';
import { AdminDashboardView } from './components/AdminDashboardView';
import { WhatsAppDispatchModal } from './components/WhatsAppDispatchModal';
import { CartDrawerModal } from './components/CartDrawerModal';
import { CustomerAuthModal } from './components/CustomerAuthModal';

const CART_STORAGE_KEY = 'nshop_cart_items_v1';

function loadInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const LEGACY_CATEGORY_MAP: Record<string, ProductCategory> = {
  'Home & Living': 'Home & Kitchen',
  Apparel: 'Clothing',
  Essentials: 'Accessories',
  Trending: 'Electronics',
};

const VALID_CATEGORIES = new Set<ProductCategory>([
  'Home & Kitchen',
  'Electronics',
  'Accessories',
  'Food',
  'Fertilizer',
  'Clothing',
]);

function normalizeProductCategory(product: Product): Product {
  const mapped =
    LEGACY_CATEGORY_MAP[product.category as string] || product.category;
  return {
    ...product,
    category: VALID_CATEGORIES.has(mapped) ? mapped : 'Home & Kitchen',
  };
}

function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console yet. Enable Email/Password under Authentication > Sign-in method, or use Continue with Google above.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please switch to Customer Login.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error
        ? error.message
        : 'Authentication failed. Please try again.';
  }
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('storefront');
  const [settings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [hasLoadedFirestore, setHasLoadedFirestore] = useState(false);
  const [firestoreDeliveryZones, setFirestoreDeliveryZones] = useState<
    DeliveryZone[]
  >([]);
  const [hasLoadedZones, setHasLoadedZones] = useState(false);
  const [fatalFirestoreError, setFatalFirestoreError] = useState<Error | null>(
    null,
  );

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [customerProfile, setCustomerProfile] =
    useState<CustomerProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const hasSeededZonesRef = useRef(false);

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null,
  );
  const [cartItems, setCartItems] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [dispatchLead, setDispatchLead] = useState<WhatsAppLead | null>(null);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [orderSavedInFirestore, setOrderSavedInFirestore] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setCustomerProfile(null);
        setIsAdmin(false);
        setAuthLoading(false);
        return;
      }
      try {
        const adminStatus = await checkIsAdminUser(user);
        setIsAdmin(adminStatus);
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAdmin && activeScreen === 'admin') {
      setActiveScreen('storefront');
    }
  }, [isAdmin, activeScreen]);

  useEffect(() => {
    if (!authUser) {
      setCustomerProfile(null);
      return;
    }

    const unsubscribe = subscribeToCustomerProfile(
      authUser.uid,
      (profile) => {
        setCustomerProfile(profile);
      },
      (err) => {
        console.error('Customer profile listener error:', err);
      },
    );
    return () => unsubscribe();
  }, [authUser]);

  useEffect(() => {
    if (!isAdmin || hasSeededZonesRef.current) return;
    hasSeededZonesRef.current = true;
    void seedInitialDeliveryZonesIfEmpty(INITIAL_DELIVERY_ZONES).catch(
      (err) => {
        console.error(
          'Failed to seed initial delivery zones to Firestore:',
          err,
        );
      },
    );
  }, [isAdmin]);

  useEffect(() => {
    const unsubscribe = subscribeToProducts(
      (items) => {
        setFirestoreProducts(items.map(normalizeProductCategory));
        setHasLoadedFirestore(true);
      },
      (err) => {
        setFatalFirestoreError(
          err instanceof Error
            ? err
            : new Error('Unable to load catalog from Firebase Firestore.'),
        );
      },
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToDeliveryZones(
      (zones) => {
        setFirestoreDeliveryZones(zones);
        setHasLoadedZones(true);
      },
      (err) => {
        console.error('Delivery zones listener error:', err);
        setHasLoadedZones(true);
      },
    );
    return () => unsubscribe();
  }, []);

  if (fatalFirestoreError) {
    throw fatalFirestoreError;
  }

  const products = firestoreProducts;

  const deliveryZones = useMemo(() => {
    if (!hasLoadedZones) return INITIAL_DELIVERY_ZONES;
    const legacyIds = new Set([
      'zone-special-local',
      'zone-nearby-suburb',
      'zone-distant-outstation',
    ]);
    const activeZones = firestoreDeliveryZones.filter(
      (z) => !legacyIds.has(z.id),
    );
    if (activeZones.length === 0) {
      return INITIAL_DELIVERY_ZONES;
    }
    return activeZones;
  }, [hasLoadedZones, firestoreDeliveryZones]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await upsertCustomerProfileOnAuth(cred.user);
      setAuthNotice(
        `Welcome, ${cred.user.displayName || cred.user.email || 'Customer'}!`,
      );
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const handleEmailLogin = async (email: string, password: string) => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await upsertCustomerProfileOnAuth(cred.user);
      setAuthNotice(
        `Logged in as ${cred.user.displayName || cred.user.email}.`,
      );
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      throw new Error(msg);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice(
        `Verification email sent to ${auth.currentUser.email}. Please check your inbox.`,
      );
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setAuthNotice(null);
    await signOut(auth);
  };

  const persistLeadToFirestore = async (
    lead: WhatsAppLead,
    customerName?: string,
    customerNote?: string,
  ) => {
    setIsSavingOrder(true);
    try {
      await saveWhatsappOrderToFirestore({
        ...lead,
        customerName,
        customerNote,
      });
      setOrderSavedInFirestore(true);
    } catch (err) {
      console.error('Failed to save WhatsApp chat intent to Firestore:', err);
    } finally {
      setIsSavingOrder(false);
    }
  };

  const handleOrderWhatsApp = (
    product: Product,
    selectedColor: string,
    selectedSize: string,
    channel: 'Storefront Card' | 'Quick View Modal',
    quantity = 1,
  ) => {
    const safeQty = Math.max(1, Math.min(99, Math.round(quantity)));
    const baseVariant = `${selectedSize} • ${selectedColor}`;
    const variantSummary =
      safeQty > 1 ? `${baseVariant} • Qty: ${safeQty}` : baseVariant;
    const message = formatWhatsAppMessage(
      product,
      selectedColor,
      selectedSize,
      safeQty,
    );
    const waUrl = buildWhatsAppUrl(settings.whatsappPhone, message);
    const newLead: WhatsAppLead = {
      id: `lead-${Date.now()}`,
      productId: product.id,
      sku: product.sku,
      productTitle: product.title,
      productImage: product.image,
      variantSummary,
      baseVariant,
      unitPrice: product.price,
      quantity: safeQty,
      price: product.price * safeQty,
      message,
      waUrl,
      timestamp: 'Just now',
      status: 'Pending Chat',
      channel,
    };

    setOrderSavedInFirestore(false);
    setQuickViewProduct(null);
    setDispatchLead(newLead);
    void persistLeadToFirestore(newLead);
  };

  const handleDirectHeaderWhatsApp = () => {
    const message = `Hi ${settings.brandName}! I would like assistance placing an order from ${settings.heroTitle}.`;
    const waUrl = buildWhatsAppUrl(settings.whatsappPhone, message);
    const newLead: WhatsAppLead = {
      id: `lead-${Date.now()}`,
      productId: 'header-direct',
      sku: 'DIRECT-CHAT',
      productTitle: 'Direct WhatsApp Inquiry',
      variantSummary: 'General Store Chat',
      price: 1,
      message,
      waUrl,
      timestamp: 'Just now',
      status: 'Pending Chat',
      channel: 'Header Direct',
    };

    setOrderSavedInFirestore(false);
    setDispatchLead(newLead);
    void persistLeadToFirestore(newLead);
  };

  const handleAddToCart = (
    product: Product,
    selectedColor: string,
    selectedSize: string,
    quantity = 1,
  ) => {
    if (product.status === 'out_of_stock') return;
    const safeQty = Math.max(1, Math.min(99, Math.round(quantity)));
    const key = `${product.id}__${selectedColor}__${selectedSize}`;
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.key === key);
      if (existingIndex >= 0) {
        return prev.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: Math.min(99, item.quantity + safeQty) }
            : item,
        );
      }
      return [
        ...prev,
        {
          key,
          product,
          selectedColor,
          selectedSize,
          quantity: safeQty,
        },
      ];
    });
  };

  const handleUpdateCartQuantity = (key: string, nextQuantity: number) => {
    if (nextQuantity <= 0) {
      setCartItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    const clamped = Math.max(1, Math.min(99, Math.round(nextQuantity)));
    setCartItems((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, quantity: clamped } : item,
      ),
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handleCheckoutCart = () => {
    if (cartItems.length === 0) return;
    const totalUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cartItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    );
    const summaryTitle =
      cartItems.length === 1
        ? cartItems[0].product.title
        : `Cart Order (${totalUnits} items)`;
    const variantSummary = cartItems
      .map((item) => `${item.product.shortTitle || item.product.title} x${item.quantity}`)
      .join(', ')
      .slice(0, 155);
    const message = `Hi NAAZ PRODUCTION! I want to order (${totalUnits} items): ${cartItems
      .map(
        (item) =>
          `${item.product.title} (${item.selectedSize}/${item.selectedColor}) x${item.quantity} = ${formatINR(item.product.price * item.quantity)}`,
      )
      .join('; ')} | Items Subtotal: ${formatINR(subtotal)}. Payment: Cash on Delivery (COD).`;
    const waUrl = buildWhatsAppUrl(settings.whatsappPhone, message);

    const cartLead: WhatsAppLead = {
      id: `lead-${Date.now()}`,
      productId: cartItems[0].product.id,
      sku: cartItems.length === 1 ? cartItems[0].product.sku : `CART-${totalUnits}`,
      productTitle: summaryTitle,
      productImage: cartItems[0].product.image,
      variantSummary: variantSummary || 'Cart Checkout',
      unitPrice: subtotal,
      quantity: totalUnits,
      price: subtotal,
      cartItems: [...cartItems],
      message,
      waUrl,
      timestamp: 'Just now',
      status: 'Pending Chat',
      channel: 'Storefront Card',
    };

    setIsCartOpen(false);
    setOrderSavedInFirestore(false);
    setDispatchLead(cartLead);
    void persistLeadToFirestore(cartLead);
  };

  const handleSaveChatDetails = async (
    lead: WhatsAppLead,
    customerName: string,
    customerNote: string,
    deliveryArea?: string,
    deliveryCharge?: number,
    quantity?: number,
    paymentMethod = 'Cash on Delivery (COD)',
    transactionId?: string,
  ) => {
    const isGeneralInquiry = lead.productId === 'header-direct';
    const cartList =
      lead.cartItems && lead.cartItems.length > 0 ? lead.cartItems : null;
    const effectiveQty = isGeneralInquiry
      ? 1
      : cartList
        ? cartList.reduce((sum, item) => sum + item.quantity, 0)
        : Math.max(1, Math.min(99, Math.round(quantity ?? lead.quantity ?? 1)));
    const unitPrice = lead.unitPrice ?? lead.price;
    const itemSubtotal = isGeneralInquiry
      ? lead.price
      : cartList
        ? cartList.reduce(
            (sum, item) => sum + item.product.price * item.quantity,
            0,
          )
        : unitPrice * effectiveQty;
    const activeBaseVariant = lead.baseVariant || lead.variantSummary;
    const activeVariantSummary =
      isGeneralInquiry || cartList
        ? lead.variantSummary
        : `${activeBaseVariant}${effectiveQty > 1 ? ` • Qty: ${effectiveQty}` : ''}`;

    const totalAmount = isGeneralInquiry
      ? (deliveryCharge ?? 0)
      : itemSubtotal + (deliveryCharge ?? 0);

    const resolvedTransactionId =
      transactionId ||
      `TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const baseMessage = isGeneralInquiry
      ? lead.message
      : cartList
        ? `Hi NAAZ PRODUCTION! I want to order (${effectiveQty} items): ${cartList
            .map(
              (item) =>
                `${item.product.title} (${item.selectedSize}/${item.selectedColor}) x${item.quantity} = ${formatINR(item.product.price * item.quantity)}`,
            )
            .join('; ')} | Items Subtotal: ${formatINR(itemSubtotal)}. Payment: ${paymentMethod}.`
        : `Hi NAAZ PRODUCTION! I want to order: ${lead.productTitle} • SKU: ${lead.sku} • ${activeBaseVariant}${effectiveQty > 1 ? ` • Qty: ${effectiveQty}` : ''} (${formatINR(itemSubtotal)}). Payment: ${paymentMethod}. Please confirm.`;

    const extras: string[] = [];
    if (deliveryArea) {
      const feeText =
        typeof deliveryCharge === 'number' && deliveryCharge > 0
          ? `Delivery Fee: ${formatINR(deliveryCharge)}`
          : 'FREE Delivery';
      extras.push(`Delivery Area: ${deliveryArea} (${feeText})`);
      if (!isGeneralInquiry) {
        extras.push(`Total: ${formatINR(totalAmount)}`);
      }
    }
    if (customerName) extras.push(`Name: ${customerName}`);
    if (customerNote) extras.push(customerNote);
    extras.push(`Payment: ${paymentMethod}`);
    extras.push(`Txn ID: ${resolvedTransactionId}`);

    const updatedMessage =
      extras.length > 0 ? `${baseMessage} | ${extras.join(' | ')}` : baseMessage;
    const updatedWaUrl = buildWhatsAppUrl(settings.whatsappPhone, updatedMessage);

    const enrichedCustomerNote = [
      customerNote,
      `Payment: ${paymentMethod}`,
      `Txn ID: ${resolvedTransactionId}`,
    ]
      .filter(Boolean)
      .join(' | ');

    const chatEntry: WhatsAppLead = {
      ...lead,
      id: `chat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      variantSummary: activeVariantSummary,
      quantity: isGeneralInquiry ? undefined : effectiveQty,
      price: itemSubtotal,
      message: updatedMessage,
      waUrl: updatedWaUrl,
    };

    // Extract phone & address from customerNote
    const phoneMatch = customerNote.match(/Phone:\s*([^|]+)/i);
    const addressMatch = customerNote.match(/Address:\s*([\s\S]+)$/i);
    const parsedPhone = phoneMatch ? phoneMatch[1].trim() : '';
    const parsedAddress = addressMatch ? addressMatch[1].trim() : '';

    const firestoreTask = saveWhatsappOrderToFirestore({
      ...chatEntry,
      customerName,
      customerNote: enrichedCustomerNote,
      deliveryArea,
      deliveryCharge,
    });

    const telegramTask =
      customerName && parsedPhone && parsedAddress
        ? fetch('/api/orders/telegram', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              customerName,
              customerPhone: parsedPhone,
              customerAddress: parsedAddress,
              productTitle: lead.productTitle,
              variantSummary: activeVariantSummary,
              quantity: effectiveQty,
              paymentMethod,
              transactionId: resolvedTransactionId,
              deliveryArea,
              deliveryCharge,
              totalAmount,
              items: cartList
                ? cartList.map((item) => ({
                    title: item.product.title,
                    variant: `${item.selectedSize}/${item.selectedColor}`,
                    quantity: item.quantity,
                    price: item.product.price * item.quantity,
                  }))
                : undefined,
            }),
          }).then((tgRes) => {
            if (!tgRes.ok) {
              console.warn('Telegram notification not delivered:', tgRes.status);
              return false;
            }
            return true;
          })
        : Promise.resolve(false);

    const [firestoreResult, telegramResult] = await Promise.allSettled([
      firestoreTask,
      telegramTask,
    ]);

    const savedInFirestore = firestoreResult.status === 'fulfilled';
    const sentToTelegram =
      telegramResult.status === 'fulfilled' && telegramResult.value === true;

    if (!savedInFirestore) {
      console.warn('Firestore order save failed:', firestoreResult.reason);
    }
    if (telegramResult.status === 'rejected') {
      console.warn('Telegram notification request failed:', telegramResult.reason);
    }
    if (!savedInFirestore && !sentToTelegram) {
      throw firestoreResult.status === 'rejected'
        ? firestoreResult.reason
        : new Error('Could not submit order.');
    }

    if (cartList) {
      setCartItems([]);
    }
    setOrderSavedInFirestore(savedInFirestore);
    setDispatchLead((current) =>
      current && current.id === lead.id
        ? {
            ...current,
            variantSummary: activeVariantSummary,
            quantity: isGeneralInquiry ? undefined : effectiveQty,
            price: itemSubtotal,
            message: updatedMessage,
            waUrl: updatedWaUrl,
          }
        : current,
    );
  };

  const handleAddProduct = async (newProduct: Product) => {
    await createProductInFirestore(normalizeProductCategory(newProduct));
  };

  const handleDeleteProduct = async (productId: string) => {
    await deleteProductInFirestore(productId);
  };

  const handleUpdateProductPrice = async (
    productId: string,
    newPrice: number,
    newMrp?: number,
  ) => {
    const existing = products.find((item) => item.id === productId);
    const safePrice = Math.max(1, Math.round(newPrice));
    const safeMrp =
      typeof newMrp === 'number' && newMrp > 0
        ? Math.max(safePrice, Math.round(newMrp))
        : Math.max(existing?.mrp || safePrice, safePrice);
    await updateProductPriceInFirestore(productId, safePrice, safeMrp);
  };

  const handleUpdateProductImages = async (
    productId: string,
    image: string,
    gallery: string[],
  ) => {
    await updateProductGalleryInFirestore(productId, image, gallery);
  };

  const handleUpdateProductTitle = async (
    productId: string,
    newTitle: string,
  ) => {
    const clean = newTitle.trim();
    if (!clean) return;
    await updateProductTitleInFirestore(productId, clean);
  };

  const handleUpdateProductStatus = async (
    productId: string,
    nextStatus: StockStatus,
  ) => {
    await updateProductStatusInFirestore(productId, nextStatus);
  };

  const handleAddDeliveryZone = async (newZone: DeliveryZone) => {
    await createDeliveryZoneInFirestore(newZone);
  };

  const handleUpdateDeliveryZone = async (
    zoneId: string,
    updates: {
      areaName: string;
      deliveryType: DeliveryZoneType;
      charge: number;
      estimatedDays?: string;
    },
  ) => {
    await updateDeliveryZoneInFirestore(zoneId, updates);
  };

  const handleDeleteDeliveryZone = async (zoneId: string) => {
    await deleteDeliveryZoneInFirestore(zoneId);
  };

  const defaultCustomerName =
    customerProfile?.fullName || authUser?.displayName || '';
  const defaultCustomerPhone = customerProfile?.phone || '';
  const defaultCustomerAddress = customerProfile?.address || '';

  return (
    <>
      {activeScreen === 'admin' && isAdmin ? (
        <AdminDashboardView
          products={products}
          deliveryZones={deliveryZones}
          settings={settings}
          authUser={authUser}
          isAdmin={isAdmin}
          authLoading={authLoading}
          authError={authError}
          onSignIn={async () => {
            try {
              await handleGoogleSignIn();
            } catch {
              // Error already captured in authError state for Admin view
            }
          }}
          onSignOut={handleSignOut}
          onAddProduct={handleAddProduct}
          onUpdateProductPrice={handleUpdateProductPrice}
          onUpdateProductTitle={handleUpdateProductTitle}
          onUpdateProductImages={handleUpdateProductImages}
          onUpdateProductStatus={handleUpdateProductStatus}
          onDeleteProduct={handleDeleteProduct}
          onAddDeliveryZone={handleAddDeliveryZone}
          onUpdateDeliveryZone={handleUpdateDeliveryZone}
          onDeleteDeliveryZone={handleDeleteDeliveryZone}
          onBackToStorefront={() => {
            setActiveScreen('storefront');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <StorefrontView
          products={products}
          isLoadingProducts={!hasLoadedFirestore}
          deliveryZones={deliveryZones}
          settings={settings}
          authUser={authUser}
          customerProfile={customerProfile}
          isAdmin={isAdmin}
          authLoading={authLoading}
          authError={authError}
          authNotice={authNotice}
          onOpenCustomerAuth={() => {
            setAuthError(null);
            setIsLoginModalOpen(true);
          }}
          onSignOut={handleSignOut}
          onResendVerification={handleResendVerification}
          onClearAuthError={() => setAuthError(null)}
          onClearAuthNotice={() => setAuthNotice(null)}
          cartCount={cartCount}
          onOpenCart={() => setIsCartOpen(true)}
          onAddToCart={handleAddToCart}
          onSelectProduct={(product) => setQuickViewProduct(product)}
          onOrderWhatsApp={handleOrderWhatsApp}
          onDirectHeaderWhatsApp={handleDirectHeaderWhatsApp}
          onOpenAdmin={() => {
            if (!isAdmin) return;
            setActiveScreen('admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      <CustomerAuthModal
        isOpen={isLoginModalOpen}
        brandName={settings.brandName}
        onClose={() => {
          setIsLoginModalOpen(false);
          setAuthError(null);
        }}
        onGoogleLogin={handleGoogleSignIn}
        onEmailLogin={handleEmailLogin}
      />

      <ProductQuickViewModal
        product={quickViewProduct}
        whatsappPhone={settings.whatsappPhone}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        onOrderWhatsApp={handleOrderWhatsApp}
      />

      <CartDrawerModal
        isOpen={isCartOpen}
        items={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onCheckout={handleCheckoutCart}
        onClose={() => setIsCartOpen(false)}
      />

      <WhatsAppDispatchModal
        lead={dispatchLead}
        merchantPhone={settings.whatsappPhone}
        deliveryZones={deliveryZones}
        defaultCustomerName={defaultCustomerName}
        defaultCustomerPhone={defaultCustomerPhone}
        defaultCustomerAddress={defaultCustomerAddress}
        isSavingToFirestore={isSavingOrder}
        firestoreSaved={orderSavedInFirestore}
        onSaveChatDetails={handleSaveChatDetails}
        onClose={() => setDispatchLead(null)}
      />
    </>
  );
}
