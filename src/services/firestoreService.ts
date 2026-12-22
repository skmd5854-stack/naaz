import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CustomerProfile,
  DeliveryZone,
  Product,
  StockStatus,
  WhatsAppLead,
} from '../types';

const PRODUCTS_COLLECTION = 'products';
const DELIVERY_ZONES_COLLECTION = 'deliveryZones';
const ORDERS_COLLECTION = 'whatsappOrders';
const CUSTOMERS_COLLECTION = 'customers';
export const BOOTSTRAPPED_ADMIN_EMAIL = 'skmd5854@gmail.com';

function sanitizeId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `item-${Date.now()}`;
}

function clampString(value: string, maxLen: number, fallback = ''): string {
  const trimmed = (value || fallback).trim();
  return trimmed.slice(0, maxLen) || fallback.slice(0, maxLen);
}

function buildSanitizedProductPayload(product: Product) {
  const safeId = sanitizeId(product.id);
  const safePrice = Math.max(1, Math.min(10000000, Math.round(product.price)));
  const safeMrp = Math.max(
    safePrice,
    Math.min(10000000, Math.round(product.mrp)),
  );
  const safeGallery = (
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [product.image]
  )
    .slice(0, 5)
    .map((u) => clampString(u, 750000, product.image));

  const payload: Record<string, unknown> = {
    id: safeId,
    sku: clampString(product.sku, 64, `SWF-${Date.now()}`),
    title: clampString(product.title, 160, 'Untitled Product'),
    shortSpec: clampString(
      product.shortSpec,
      240,
      'Handcrafted daily essential',
    ),
    whatsappDescription: clampString(
      product.whatsappDescription,
      500,
      product.title,
    ),
    category: product.category,
    collectionTag: clampString(
      product.collectionTag,
      100,
      `${product.category.toUpperCase()} • COLLECTION`,
    ),
    price: safePrice,
    mrp: safeMrp,
    status: product.status,
    rating: Math.max(0, Math.min(5, Number(product.rating) || 4.9)),
    reviewCount: Math.max(0, Math.round(Number(product.reviewCount) || 0)),
    image: clampString(
      product.image,
      750000,
      '/src/assets/images/product_ceramic_mug_set_1795165019579.jpg',
    ),
    gallery: safeGallery,
    provenance: clampString(
      product.provenance,
      200,
      'Verified artisan partner',
    ),
    colors: (product.colors && product.colors.length > 0
      ? product.colors
      : [{ name: 'Signature', hex: '#3c4a3d' }]
    ).slice(0, 10),
    sizes: (product.sizes && product.sizes.length > 0
      ? product.sizes
      : [{ label: 'Standard', inStock: true }]
    ).slice(0, 10),
    highlights: (product.highlights && product.highlights.length > 0
      ? product.highlights
      : ['Quality Inspected']
    )
      .slice(0, 10)
      .map((h) => clampString(h, 80, 'Verified')),
    createdAt: serverTimestamp(),
  };

  if (product.shortTitle) {
    payload.shortTitle = clampString(product.shortTitle, 80);
  }
  if (typeof product.lowStockCount === 'number') {
    payload.lowStockCount = Math.max(
      0,
      Math.min(10000, Math.round(product.lowStockCount)),
    );
  }
  if (typeof product.isTrending === 'boolean') {
    payload.isTrending = product.isTrending;
  }
  if (typeof product.isNewArrival === 'boolean') {
    payload.isNewArrival = product.isNewArrival;
  }
  if (product.sizeSectionLabel) {
    payload.sizeSectionLabel = clampString(product.sizeSectionLabel, 60);
  }

  return { safeId, payload };
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  return user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
}

export function subscribeToProducts(
  onData: (products: Product[]) => void,
  onError: (error: unknown) => void,
) {
  const q = query(
    collection(db, PRODUCTS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Product[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        return {
          ...(data as unknown as Product),
          id: docSnap.id,
          createdAt:
            typeof data.createdAt === 'string'
              ? data.createdAt
              : new Date().toISOString(),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export async function seedInitialProductsIfEmpty(
  initialProducts: Product[],
): Promise<boolean> {
  try {
    const existingSnap = await getDocs(collection(db, PRODUCTS_COLLECTION));
    if (!existingSnap.empty) return false;

    for (const product of initialProducts) {
      const { safeId, payload } = buildSanitizedProductPayload(product);
      await setDoc(doc(db, PRODUCTS_COLLECTION, safeId), payload);
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PRODUCTS_COLLECTION);
  }
}

export async function createProductInFirestore(product: Product): Promise<void> {
  const { safeId, payload } = buildSanitizedProductPayload(product);
  const path = `${PRODUCTS_COLLECTION}/${safeId}`;
  try {
    await setDoc(doc(db, PRODUCTS_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductPriceInFirestore(
  productId: string,
  price: number,
  mrp: number,
): Promise<void> {
  const safeId = sanitizeId(productId);
  const safePrice = Math.max(1, Math.min(10000000, Math.round(price)));
  const safeMrp = Math.max(safePrice, Math.min(10000000, Math.round(mrp)));
  const path = `${PRODUCTS_COLLECTION}/${safeId}`;
  try {
    await updateDoc(doc(db, PRODUCTS_COLLECTION, safeId), {
      price: safePrice,
      mrp: safeMrp,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProductTitleInFirestore(
  productId: string,
  title: string,
): Promise<void> {
  const safeId = sanitizeId(productId);
  const safeTitle = clampString(title, 160, 'Untitled Product');
  const safeShortTitle = clampString(
    safeTitle.split(/\s+/).slice(0, 3).join(' '),
    80,
    safeTitle.slice(0, 80),
  );
  const path = `${PRODUCTS_COLLECTION}/${safeId}`;
  try {
    await updateDoc(doc(db, PRODUCTS_COLLECTION, safeId), {
      title: safeTitle,
      shortTitle: safeShortTitle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProductGalleryInFirestore(
  productId: string,
  image: string,
  gallery: string[],
): Promise<void> {
  const safeId = sanitizeId(productId);
  const safePrimary = clampString(
    image,
    750000,
    '/src/assets/images/product_ceramic_mug_set_1795165019579.jpg',
  );
  const cleaned = gallery
    .map((u) => clampString(u, 750000, safePrimary))
    .filter(Boolean)
    .slice(0, 4);
  while (cleaned.length < 4) {
    cleaned.push(safePrimary);
  }
  const path = `${PRODUCTS_COLLECTION}/${safeId}`;
  try {
    await updateDoc(doc(db, PRODUCTS_COLLECTION, safeId), {
      image: cleaned[0] || safePrimary,
      gallery: cleaned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProductStatusInFirestore(
  productId: string,
  status: StockStatus,
): Promise<void> {
  const safeId = sanitizeId(productId);
  const safeStatus: StockStatus =
    status === 'out_of_stock' || status === 'low_stock' ? status : 'in_stock';
  const path = `${PRODUCTS_COLLECTION}/${safeId}`;
  try {
    await updateDoc(doc(db, PRODUCTS_COLLECTION, safeId), {
      status: safeStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductInFirestore(productId: string): Promise<void> {
  const safeId = sanitizeId(productId);
  const path = `${PRODUCTS_COLLECTION}/${safeId}`;
  try {
    await deleteDoc(doc(db, PRODUCTS_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SaveOrderInput extends WhatsAppLead {
  customerName?: string;
  customerNote?: string;
  deliveryArea?: string;
  deliveryCharge?: number;
}

export async function saveWhatsappOrderToFirestore(
  order: SaveOrderInput,
): Promise<void> {
  const safeId = sanitizeId(order.id);
  const safeProductId = sanitizeId(order.productId || 'header-direct');
  const path = `${ORDERS_COLLECTION}/${safeId}`;

  const payload: Record<string, unknown> = {
    id: safeId,
    productId: safeProductId,
    sku: clampString(order.sku, 64, 'DIRECT-CHAT'),
    productTitle: clampString(order.productTitle, 160, 'Direct WhatsApp Inquiry'),
    variantSummary: clampString(order.variantSummary, 160, 'General Chat'),
    price: Math.max(1, Math.min(10000000, Math.round(order.price || 1))),
    message: clampString(order.message, 1200, 'Customer WhatsApp Inquiry'),
    waUrl: clampString(order.waUrl, 2000, 'https://wa.me/919093655683'),
    status: 'Pending Chat',
    channel: order.channel,
    createdAt: serverTimestamp(),
  };

  if (order.customerName?.trim()) {
    payload.customerName = clampString(order.customerName, 100);
  }
  if (order.customerNote?.trim()) {
    payload.customerNote = clampString(order.customerNote, 500);
  }
  if (order.deliveryArea?.trim()) {
    payload.deliveryArea = clampString(order.deliveryArea, 120);
  }
  if (typeof order.deliveryCharge === 'number' && !Number.isNaN(order.deliveryCharge)) {
    payload.deliveryCharge = Math.max(
      0,
      Math.min(100000, Math.round(order.deliveryCharge)),
    );
  }

  try {
    await setDoc(doc(db, ORDERS_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function buildSanitizedDeliveryZonePayload(zone: DeliveryZone) {
  const safeId = sanitizeId(zone.id);
  const isFree = zone.deliveryType === 'free';
  const safeCharge = isFree
    ? 0
    : Math.max(1, Math.min(100000, Math.round(zone.charge || 50)));

  const payload: Record<string, unknown> = {
    id: safeId,
    areaName: clampString(zone.areaName, 120, 'Delivery Area'),
    deliveryType: isFree ? 'free' : 'paid',
    charge: safeCharge,
    createdAt: serverTimestamp(),
  };

  if (zone.estimatedDays?.trim()) {
    payload.estimatedDays = clampString(zone.estimatedDays, 60);
  }

  return { safeId, payload };
}

export function subscribeToDeliveryZones(
  onData: (zones: DeliveryZone[]) => void,
  onError: (error: unknown) => void,
) {
  const q = query(
    collection(db, DELIVERY_ZONES_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: DeliveryZone[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const deliveryType = data.deliveryType === 'free' ? 'free' : 'paid';
        const charge =
          deliveryType === 'free'
            ? 0
            : typeof data.charge === 'number'
              ? Math.max(1, Math.round(data.charge))
              : 50;
        return {
          id: docSnap.id,
          areaName:
            typeof data.areaName === 'string' ? data.areaName : 'Delivery Zone',
          deliveryType,
          charge,
          estimatedDays:
            typeof data.estimatedDays === 'string'
              ? data.estimatedDays
              : undefined,
          createdAt:
            typeof data.createdAt === 'string'
              ? data.createdAt
              : new Date().toISOString(),
        };
      });
      const sorted = items.sort((a, b) => {
        if (a.deliveryType !== b.deliveryType) {
          return a.deliveryType === 'free' ? -1 : 1;
        }
        return a.charge - b.charge;
      });
      onData(sorted);
    },
    (error) => {
      try {
        handleFirestoreError(
          error,
          OperationType.LIST,
          DELIVERY_ZONES_COLLECTION,
        );
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

const LEGACY_PLACEHOLDER_ZONE_IDS = [
  'zone-special-local',
  'zone-nearby-suburb',
  'zone-distant-outstation',
];

export async function seedInitialDeliveryZonesIfEmpty(
  initialZones: DeliveryZone[],
): Promise<boolean> {
  try {
    const existingSnap = await getDocs(
      collection(db, DELIVERY_ZONES_COLLECTION),
    );
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const hasLegacyPlaceholders = LEGACY_PLACEHOLDER_ZONE_IDS.some((id) =>
      existingIds.has(id),
    );

    if (existingSnap.empty || hasLegacyPlaceholders) {
      for (const legacyId of LEGACY_PLACEHOLDER_ZONE_IDS) {
        if (existingIds.has(legacyId)) {
          await deleteDoc(doc(db, DELIVERY_ZONES_COLLECTION, legacyId));
        }
      }
      for (const zone of initialZones) {
        const { safeId, payload } = buildSanitizedDeliveryZonePayload(zone);
        if (!existingIds.has(safeId)) {
          await setDoc(doc(db, DELIVERY_ZONES_COLLECTION, safeId), payload);
        }
      }
      return true;
    }

    const migrationKey = 'nshop_delivery_zones_local_v2';
    const alreadyMigrated =
      typeof window !== 'undefined' &&
      window.localStorage.getItem(migrationKey) === '1';

    if (!alreadyMigrated) {
      for (const zone of initialZones) {
        const { safeId, payload } = buildSanitizedDeliveryZonePayload(zone);
        if (!existingIds.has(safeId)) {
          await setDoc(doc(db, DELIVERY_ZONES_COLLECTION, safeId), payload);
        }
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(migrationKey, '1');
      }
      return true;
    }

    return false;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      DELIVERY_ZONES_COLLECTION,
    );
  }
}

export async function createDeliveryZoneInFirestore(
  zone: DeliveryZone,
): Promise<void> {
  const { safeId, payload } = buildSanitizedDeliveryZonePayload(zone);
  const path = `${DELIVERY_ZONES_COLLECTION}/${safeId}`;
  try {
    await setDoc(doc(db, DELIVERY_ZONES_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDeliveryZoneInFirestore(
  zoneId: string,
  updates: {
    areaName: string;
    deliveryType: 'free' | 'paid';
    charge: number;
    estimatedDays?: string;
  },
): Promise<void> {
  const safeId = sanitizeId(zoneId);
  const isFree = updates.deliveryType === 'free';
  const safeCharge = isFree
    ? 0
    : Math.max(1, Math.min(100000, Math.round(updates.charge || 50)));
  const path = `${DELIVERY_ZONES_COLLECTION}/${safeId}`;
  const payload: Record<string, unknown> = {
    areaName: clampString(updates.areaName, 120, 'Delivery Area'),
    deliveryType: isFree ? 'free' : 'paid',
    charge: safeCharge,
    estimatedDays: updates.estimatedDays?.trim()
      ? clampString(updates.estimatedDays, 60)
      : '',
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, DELIVERY_ZONES_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDeliveryZoneInFirestore(
  zoneId: string,
): Promise<void> {
  const safeId = sanitizeId(zoneId);
  const path = `${DELIVERY_ZONES_COLLECTION}/${safeId}`;
  try {
    await deleteDoc(doc(db, DELIVERY_ZONES_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CustomerRegistrationExtras {
  fullName?: string;
  phone?: string;
  address?: string;
}

export async function upsertCustomerProfileOnAuth(
  user: User,
  extras?: CustomerRegistrationExtras,
): Promise<void> {
  const path = `${CUSTOMERS_COLLECTION}/${user.uid}`;
  const ref = doc(db, CUSTOMERS_COLLECTION, user.uid);
  try {
    const existingSnap = await getDoc(ref);
    const email = clampString(user.email || '', 254, 'customer@nshop.local');
    const fallbackName = email.split('@')[0] || 'NAAZ PRODUCTION Customer';
    const resolvedName = clampString(
      extras?.fullName || user.displayName || fallbackName,
      100,
      fallbackName,
    );

    if (!existingSnap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        fullName: resolvedName,
        email,
        role: 'customer',
        createdAt: serverTimestamp(),
      };
      if (extras?.phone?.trim()) {
        payload.phone = clampString(extras.phone, 24);
      }
      if (extras?.address?.trim()) {
        payload.address = clampString(extras.address, 300);
      }
      await setDoc(ref, payload);
      return;
    }

    if (
      extras &&
      (extras.fullName?.trim() ||
        extras.phone?.trim() ||
        extras.address?.trim())
    ) {
      const updatePayload: Record<string, unknown> = {
        fullName: resolvedName,
        updatedAt: serverTimestamp(),
      };
      if (extras.phone?.trim()) {
        updatePayload.phone = clampString(extras.phone, 24);
      }
      if (extras.address?.trim()) {
        updatePayload.address = clampString(extras.address, 300);
      }
      await updateDoc(ref, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToCustomerProfile(
  uid: string,
  onData: (profile: CustomerProfile | null) => void,
  onError: (error: unknown) => void,
) {
  const path = `${CUSTOMERS_COLLECTION}/${uid}`;
  return onSnapshot(
    doc(db, CUSTOMERS_COLLECTION, uid),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      const data = docSnap.data() as Record<string, unknown>;
      onData({
        uid: docSnap.id,
        fullName: typeof data.fullName === 'string' ? data.fullName : '',
        email: typeof data.email === 'string' ? data.email : '',
        phone: typeof data.phone === 'string' ? data.phone : undefined,
        address: typeof data.address === 'string' ? data.address : undefined,
        role: 'customer',
        createdAt:
          typeof data.createdAt === 'string' ? data.createdAt : undefined,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}
