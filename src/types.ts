export type ProductCategory =
  | 'Home & Kitchen'
  | 'Electronics'
  | 'Accessories'
  | 'Food'
  | 'Fertilizer'
  | 'Clothing';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface ProductColorOption {
  name: string;
  hex: string;
  note?: string;
}

export interface ProductSizeOption {
  label: string;
  fitNote?: string;
  stockLeft?: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  shortTitle?: string;
  shortSpec: string;
  whatsappDescription: string;
  category: ProductCategory;
  collectionTag: string;
  price: number;
  mrp: number;
  status: StockStatus;
  lowStockCount?: number;
  isTrending?: boolean;
  isNewArrival?: boolean;
  rating: number;
  reviewCount: number;
  image: string;
  gallery: string[];
  provenance: string;
  colors: ProductColorOption[];
  sizes: ProductSizeOption[];
  sizeSectionLabel?: string;
  highlights: string[];
  createdAt: string;
}

export type LeadStatus = 'Pending Chat' | 'Confirmed' | 'Dispatched';

export interface CartItem {
  key: string;
  product: Product;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
}

export interface WhatsAppLead {
  id: string;
  productId: string;
  sku: string;
  productTitle: string;
  productImage?: string;
  variantSummary: string;
  baseVariant?: string;
  unitPrice?: number;
  quantity?: number;
  price: number;
  cartItems?: CartItem[];
  message: string;
  waUrl: string;
  timestamp: string;
  status: LeadStatus;
  channel: 'Storefront Card' | 'Quick View Modal' | 'Header Direct';
}

export interface StoreSettings {
  brandName: string;
  heroTitle: string;
  heroSubtitle: string;
  whatsappPhone: string;
  responseTimeLabel: string;
}

export interface CustomerProfile {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'customer';
  createdAt?: string;
}

export type DeliveryZoneType = 'free' | 'paid';

export interface DeliveryZone {
  id: string;
  areaName: string;
  deliveryType: DeliveryZoneType;
  charge: number;
  estimatedDays?: string;
  createdAt?: string;
}

export type ActiveScreen = 'storefront' | 'admin';
export type AdminTab = 'overview' | 'skus' | 'inbound';
