import { DeliveryZone, Product, StoreSettings, WhatsAppLead } from '../types';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  brandName: 'NAAZ PRODUCTION',
  heroTitle: 'Naaz Producation',
  heroSubtitle:
    'Browse curated lifestyle essentials & daily staples. Instant checkout via WhatsApp with personal customer assistance and instant tracking.',
  whatsappPhone: '+91 90936 55683',
  responseTimeLabel: 'Average response time: < 3 mins',
};

export const INITIAL_DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: 'zone-free-salika-maheshpur',
    areaName: 'Near Salika, Maheshpur, Dhamua, Magurpukur',
    deliveryType: 'free',
    charge: 0,
    estimatedDays: 'ডেলিভারি চার্জ FREE',
    createdAt: '2026-11-20T10:00:00Z',
  },
  {
    id: 'zone-paid-magrahat-743355',
    areaName: '743355 Pin Magrahat',
    deliveryType: 'paid',
    charge: 30,
    estimatedDays: 'Delivery Charge: ₹30 (30 Taka)',
    createdAt: '2026-11-20T09:00:00Z',
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-mug-04',
    sku: 'SWF-MUG-04',
    title: 'Minimalist Ceramic Coffee Mug Set',
    shortTitle: 'Ceramic Mug Set',
    shortSpec: 'Dual crafted 320ml artisan stoneware',
    whatsappDescription: 'Dual crafted 320ml matte stoneware coffee mug set, dishwasher safe',
    category: 'Home & Kitchen',
    collectionTag: 'HOME & KITCHEN • STUDIO CERAMICS',
    price: 649,
    mrp: 999,
    status: 'in_stock',
    isTrending: true,
    isNewArrival: true,
    rating: 4.8,
    reviewCount: 94,
    image: '/src/assets/images/product_ceramic_mug_set_1795165019579.jpg',
    gallery: [
      '/src/assets/images/product_ceramic_mug_set_1795165019579.jpg',
      '/src/assets/images/product_soy_wax_candle_1795165019407.jpg',
      '/src/assets/images/product_walnut_laptop_stand_1795165020802.jpg',
      '/src/assets/images/product_vacuum_flask_1795165020181.jpg',
    ],
    provenance: 'Hand-thrown & kiln-fired in Khurja, Uttar Pradesh',
    colors: [
      { name: 'Warm Cream', hex: '#EBE5D8', note: 'Matte Glaze' },
      { name: 'Stone Sand', hex: '#CBBFA9' },
      { name: 'Charcoal Clay', hex: '#3A3E42' },
    ],
    sizeSectionLabel: 'Select Pack',
    sizes: [
      { label: 'Set of 2', fitNote: '320ml Each', inStock: true },
      { label: 'Set of 4', fitNote: '320ml Each', stockLeft: 3, inStock: true },
    ],
    highlights: ['Lead-free stoneware', 'Microwave safe', 'Heat-retaining wall'],
    createdAt: '2026-11-18T10:00:00Z',
  },
  {
    id: 'prod-tee-01',
    sku: 'SWF-TEE-01',
    title: '100% Organic Pima Cotton Oversized Tee (240 GSM)',
    shortTitle: 'Tee',
    shortSpec: '240 GSM pre-shrunk breathable weave',
    whatsappDescription: '240 GSM pre-shrunk organic Pima cotton oversized boxy tee',
    category: 'Clothing',
    collectionTag: 'CLOTHING • AUTUMN CAPSULE',
    price: 899,
    mrp: 1499,
    status: 'in_stock',
    isTrending: true,
    isNewArrival: true,
    rating: 4.9,
    reviewCount: 128,
    image: '/src/assets/images/product_organic_pima_tee_1795165018163.jpg',
    gallery: [
      '/src/assets/images/product_organic_pima_tee_1795165018163.jpg',
      '/src/assets/images/product_tee_collar_detail_1795165019610.jpg',
      '/src/assets/images/product_tee_editorial_fit_1795165018732.jpg',
      '/src/assets/images/product_canvas_tote_bag_1795165018651.jpg',
    ],
    provenance: 'Ethically knit & tailored in Coimbatore, Tamil Nadu',
    colors: [
      { name: 'Desert Sage', hex: '#7F9176', note: 'Garment Washed' },
      { name: 'Warm Ecru', hex: '#EDE8DC' },
      { name: 'Ink Slate', hex: '#28313B' },
    ],
    sizeSectionLabel: 'Select Size',
    sizes: [
      { label: 'S', fitNote: 'Boxy Fit', inStock: true },
      { label: 'M', fitNote: 'Boxy Fit', inStock: true },
      { label: 'L', fitNote: 'Boxy Fit', inStock: true },
      { label: 'XL', fitNote: 'Boxy Fit', stockLeft: 2, inStock: true },
      { label: 'XXL', fitNote: 'Boxy Fit', inStock: false },
    ],
    highlights: ['Pre-shrunk', '0% Polyester', 'Cold Machine Wash'],
    createdAt: '2026-11-17T09:00:00Z',
  },
  {
    id: 'prod-pen-09',
    sku: 'SWF-PEN-09',
    title: 'Japanese Matte Black Mechanical Pen & Pencil Set',
    shortTitle: 'Matte Black Pen Set',
    shortSpec: 'Anodized aluminum with knurled grip',
    whatsappDescription: 'Anodized aluminum matte black precision pen and 0.5mm mechanical pencil set',
    category: 'Accessories',
    collectionTag: 'ACCESSORIES • DESK INSTRUMENTS',
    price: 449,
    mrp: 699,
    status: 'low_stock',
    lowStockCount: 3,
    isNewArrival: true,
    rating: 4.9,
    reviewCount: 76,
    image: '/src/assets/images/product_matte_pen_set_1795165018784.jpg',
    gallery: [
      '/src/assets/images/product_matte_pen_set_1795165018784.jpg',
      '/src/assets/images/product_walnut_laptop_stand_1795165020802.jpg',
      '/src/assets/images/product_leather_cardholder_1795165018070.jpg',
      '/src/assets/images/product_vacuum_flask_1795165020181.jpg',
    ],
    provenance: 'Precision CNC-machined & assembled in Osaka & Bengaluru',
    colors: [
      { name: 'Matte Obsidian', hex: '#1E2022', note: 'Anodized Alloy' },
      { name: 'Brushed Graphite', hex: '#52575D' },
    ],
    sizeSectionLabel: 'Select Tip',
    sizes: [
      { label: '0.5mm Fine', fitNote: 'Drafting Tip', inStock: true },
      { label: '0.7mm Bold', fitNote: 'Everyday Flow', stockLeft: 3, inStock: true },
    ],
    highlights: ['Balanced brass core', 'Refillable ink cartridge', 'Gift tin included'],
    createdAt: '2026-11-16T11:30:00Z',
  },
  {
    id: 'prod-crd-12',
    sku: 'SWF-CRD-12',
    title: 'Full-Grain Leather Minimalist Cardholder',
    shortTitle: 'Leather Cardholder',
    shortSpec: 'Slim profile holds 6 cards + currency',
    whatsappDescription: 'Full-grain vegetable-tanned leather cardholder with 6 slots & folded cash pocket',
    category: 'Accessories',
    collectionTag: 'ACCESSORIES • EVERYDAY CARRY',
    price: 799,
    mrp: 1199,
    status: 'in_stock',
    isTrending: true,
    rating: 4.8,
    reviewCount: 112,
    image: '/src/assets/images/product_leather_cardholder_1795165018070.jpg',
    gallery: [
      '/src/assets/images/product_leather_cardholder_1795165018070.jpg',
      '/src/assets/images/product_matte_pen_set_1795165018784.jpg',
      '/src/assets/images/product_canvas_tote_bag_1795165018651.jpg',
      '/src/assets/images/product_walnut_laptop_stand_1795165020802.jpg',
    ],
    provenance: 'Hand-stitched in Kanpur with waxed linen thread',
    colors: [
      { name: 'Chestnut Tan', hex: '#8B5434', note: 'Vegetable Tanned' },
      { name: 'Espresso Brown', hex: '#4B3225' },
      { name: 'Midnight Black', hex: '#202224' },
    ],
    sizeSectionLabel: 'Select Edition',
    sizes: [
      { label: '6-Slot Slim', fitNote: 'RFID Shielded', inStock: true },
      { label: '8-Slot Pro', fitNote: 'With Cash Sleeve', inStock: true },
    ],
    highlights: ['100% Full-grain hide', 'Hand-burnished edges', '2-year stitch warranty'],
    createdAt: '2026-11-15T14:20:00Z',
  },
  {
    id: 'prod-cnd-03',
    sku: 'SWF-CND-03',
    title: 'Hand-Poured Soy Wax Candle (Amber & Bergamot)',
    shortTitle: 'Soy Wax Candle',
    shortSpec: '45 hours clean burn with wooden wick',
    whatsappDescription: '226g small-batch soy wax candle with natural crackling cedarwood wick',
    category: 'Home & Kitchen',
    collectionTag: 'HOME & KITCHEN • APOTHECARY',
    price: 599,
    mrp: 850,
    status: 'in_stock',
    isNewArrival: true,
    rating: 4.9,
    reviewCount: 64,
    image: '/src/assets/images/product_soy_wax_candle_1795165019407.jpg',
    gallery: [
      '/src/assets/images/product_soy_wax_candle_1795165019407.jpg',
      '/src/assets/images/product_ceramic_mug_set_1795165019579.jpg',
      '/src/assets/images/product_walnut_laptop_stand_1795165020802.jpg',
      '/src/assets/images/product_vacuum_flask_1795165020181.jpg',
    ],
    provenance: 'Small-batch hand-poured in Jaipur, Rajasthan',
    colors: [
      { name: 'Amber & Bergamot', hex: '#8F5829', note: 'Warm & Woody' },
      { name: 'Cedar & Vetiver', hex: '#4A5945' },
    ],
    sizeSectionLabel: 'Select Jar Size',
    sizes: [
      { label: '226g Standard', fitNote: '45h Burn', inStock: true },
      { label: '340g Studio', fitNote: '70h Burn', inStock: true },
    ],
    highlights: ['100% Natural soy wax', 'Crackling cedar wick', 'Phthalate-free oils'],
    createdAt: '2026-11-14T08:45:00Z',
  },
  {
    id: 'prod-flk-08',
    sku: 'SWF-FLK-08',
    title: 'Stainless Steel Vacuum Flask (750ml)',
    shortTitle: 'Vacuum Flask',
    shortSpec: '24hr cold / 12hr hot thermal insulation',
    whatsappDescription: '750ml 18/8 food-grade double-walled insulated stainless steel flask',
    category: 'Home & Kitchen',
    collectionTag: 'HOME & KITCHEN • HYDRATION',
    price: 849,
    mrp: 1249,
    status: 'in_stock',
    isTrending: true,
    rating: 4.8,
    reviewCount: 141,
    image: '/src/assets/images/product_vacuum_flask_1795165020181.jpg',
    gallery: [
      '/src/assets/images/product_vacuum_flask_1795165020181.jpg',
      '/src/assets/images/product_canvas_tote_bag_1795165018651.jpg',
      '/src/assets/images/product_matte_pen_set_1795165018784.jpg',
      '/src/assets/images/product_ceramic_mug_set_1795165019579.jpg',
    ],
    provenance: 'Powder-coated 304 steel, quality checked in Pune',
    colors: [
      { name: 'Slate Olive', hex: '#555E53', note: 'Powder Coated' },
      { name: 'Deep Charcoal', hex: '#26292C' },
      { name: 'Brushed Silver', hex: '#C7CCD1' },
    ],
    sizeSectionLabel: 'Select Capacity',
    sizes: [
      { label: '500ml', fitNote: 'Cupholder Fit', inStock: true },
      { label: '750ml', fitNote: 'All-Day Carry', inStock: true },
      { label: '1000ml', fitNote: 'Trail Edition', stockLeft: 4, inStock: true },
    ],
    highlights: ['BPA-free leakproof cap', 'Copper-lined core', 'Sweat-free exterior'],
    createdAt: '2026-11-13T16:00:00Z',
  },
  {
    id: 'prod-tot-11',
    sku: 'SWF-TOT-11',
    title: 'Canvas Everyday Weekender Tote Bag',
    shortTitle: 'Weekender Tote Bag',
    shortSpec: 'Water-repellent 18oz rugged duck canvas',
    whatsappDescription: '18oz heavyweight duck canvas tote with YKK brass zipper & laptop sleeve',
    category: 'Accessories',
    collectionTag: 'ACCESSORIES • CARRYALLS',
    price: 1199,
    mrp: 1899,
    status: 'in_stock',
    isNewArrival: true,
    rating: 4.9,
    reviewCount: 88,
    image: '/src/assets/images/product_canvas_tote_bag_1795165018651.jpg',
    gallery: [
      '/src/assets/images/product_canvas_tote_bag_1795165018651.jpg',
      '/src/assets/images/product_organic_pima_tee_1795165018163.jpg',
      '/src/assets/images/product_leather_cardholder_1795165018070.jpg',
      '/src/assets/images/product_vacuum_flask_1795165020181.jpg',
    ],
    provenance: 'Cut & double-riveted in Mumbai Workshop',
    colors: [
      { name: 'Natural / Olive', hex: '#DDD6C7', note: '18oz Duck Canvas' },
      { name: 'Oatmeal / Charcoal', hex: '#B9B1A1' },
    ],
    sizeSectionLabel: 'Select Size',
    sizes: [
      { label: 'Everyday 18L', fitNote: 'Fits 14" Laptop', inStock: true },
      { label: 'Weekender 28L', fitNote: 'Cabin Carry-On', inStock: true },
    ],
    highlights: ['Water-repellent weave', 'Padded 16" sleeve', 'Reinforced webbing'],
    createdAt: '2026-11-12T12:15:00Z',
  },
  {
    id: 'prod-dsk-07',
    sku: 'SWF-DSK-07',
    title: 'Ergonomic Walnut Wood Laptop Stand',
    shortTitle: 'Walnut Laptop Stand',
    shortSpec: 'Carved solid American walnut, matte finish',
    whatsappDescription: 'Sculpted solid walnut wood ergonomic laptop riser with silicone pads',
    category: 'Electronics',
    collectionTag: 'ELECTRONICS • WORKSPACE',
    price: 1499,
    mrp: 2299,
    status: 'in_stock',
    isTrending: true,
    rating: 4.9,
    reviewCount: 157,
    image: '/src/assets/images/product_walnut_laptop_stand_1795165020802.jpg',
    gallery: [
      '/src/assets/images/product_walnut_laptop_stand_1795165020802.jpg',
      '/src/assets/images/product_matte_pen_set_1795165018784.jpg',
      '/src/assets/images/product_ceramic_mug_set_1795165019579.jpg',
      '/src/assets/images/product_leather_cardholder_1795165018070.jpg',
    ],
    provenance: 'Hand-oiled & finished in Jodhpur Woodworking Collective',
    colors: [
      { name: 'American Walnut', hex: '#5D402D', note: 'Natural Beeswax' },
      { name: 'Smoked Oak', hex: '#8A6B4D' },
    ],
    sizeSectionLabel: 'Select Compatibility',
    sizes: [
      { label: '13"–14" Air/Pro', fitNote: '18° Ergonomic Tilt', inStock: true },
      { label: '15"–16" Studio', fitNote: 'Wide Support', inStock: true },
    ],
    highlights: ['Solid hardwood grain', 'Anti-slip cork base', 'Optimal airflow'],
    createdAt: '2026-11-11T09:10:00Z',
  },
];

export const INITIAL_LEADS: WhatsAppLead[] = [
  {
    id: 'lead-1048',
    productId: 'prod-tee-01',
    sku: 'SWF-TEE-01',
    productTitle: '100% Organic Pima Cotton Oversized Tee (240 GSM)',
    variantSummary: 'Size L • Desert Sage',
    price: 899,
    message:
      'Hi NAAZ PRODUCTION! I would like to order: 100% Organic Pima Cotton Oversized Tee (SKU: SWF-TEE-01) • Size L • Desert Sage at ₹899. Payment: Cash on Delivery (COD). Please confirm.',
    waUrl:
      'https://wa.me/919093655683?text=Hi%20NAAZ%20PRODUCTION!%20I%20would%20like%20to%20order%3A%20100%25%20Organic%20Pima%20Cotton%20Oversized%20Tee%20(SKU%3A%20SWF-TEE-01)%20%E2%80%A2%20Size%20L%20%E2%80%A2%20Desert%20Sage%20at%20%E2%82%B9899.',
    timestamp: '2 mins ago',
    status: 'Pending Chat',
    channel: 'Quick View Modal',
  },
  {
    id: 'lead-1047',
    productId: 'prod-dsk-07',
    sku: 'SWF-DSK-07',
    productTitle: 'Ergonomic Walnut Wood Laptop Stand',
    variantSummary: '15"–16" Studio • American Walnut',
    price: 1499,
    message:
      'Hi NAAZ PRODUCTION! I would like to order: Ergonomic Walnut Wood Laptop Stand (SKU: SWF-DSK-07) • 15"–16" Studio • American Walnut at ₹1,499.',
    waUrl:
      'https://wa.me/919093655683?text=Hi%20NAAZ%20PRODUCTION!%20I%20would%20like%20to%20order%3A%20Ergonomic%20Walnut%20Wood%20Laptop%20Stand%20(SKU%3A%20SWF-DSK-07)%20at%20%E2%82%B91%2C499.',
    timestamp: '18 mins ago',
    status: 'Confirmed',
    channel: 'Storefront Card',
  },
  {
    id: 'lead-1046',
    productId: 'prod-mug-04',
    sku: 'SWF-MUG-04',
    productTitle: 'Minimalist Ceramic Coffee Mug Set',
    variantSummary: 'Set of 2 • Warm Cream',
    price: 649,
    message:
      'Hi NAAZ PRODUCTION! I would like to order: Minimalist Ceramic Coffee Mug Set (SKU: SWF-MUG-04) • Set of 2 • Warm Cream at ₹649.',
    waUrl:
      'https://wa.me/919093655683?text=Hi%20NAAZ%20PRODUCTION!%20I%20would%20like%20to%20order%3A%20Minimalist%20Ceramic%20Coffee%20Mug%20Set%20(SKU%3A%20SWF-MUG-04)%20at%20%E2%82%B9649.',
    timestamp: '1 hr ago',
    status: 'Dispatched',
    channel: 'Quick View Modal',
  },
  {
    id: 'lead-1045',
    productId: 'prod-crd-12',
    sku: 'SWF-CRD-12',
    productTitle: 'Full-Grain Leather Minimalist Cardholder',
    variantSummary: '6-Slot Slim • Chestnut Tan',
    price: 799,
    message:
      'Hi NAAZ PRODUCTION! I would like to order: Full-Grain Leather Minimalist Cardholder (SKU: SWF-CRD-12) • 6-Slot Slim • Chestnut Tan at ₹799.',
    waUrl:
      'https://wa.me/919093655683?text=Hi%20NAAZ%20PRODUCTION!%20I%20would%20like%20to%20order%3A%20Full-Grain%20Leather%20Minimalist%20Cardholder%20(SKU%3A%20SWF-CRD-12)%20at%20%E2%82%B9799.',
    timestamp: '3 hrs ago',
    status: 'Dispatched',
    channel: 'Storefront Card',
  },
];

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function calcDiscountPercent(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function sanitizePhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits.length > 10 ? digits : '919093655683';
}

export function formatWhatsAppMessage(
  product: Product,
  selectedColor?: string,
  selectedSize?: string,
  quantity = 1,
): string {
  const parts = [
    product.title,
    `SKU: ${product.sku}`,
    selectedSize || product.sizes[0]?.label,
    selectedColor || product.colors[0]?.name,
    quantity > 1 ? `Qty: ${quantity}` : null,
  ].filter(Boolean);

  const total = product.price * quantity;
  return `Hi NAAZ PRODUCTION! I want to order: ${parts.join(' • ')} (${formatINR(total)}). Payment: Cash on Delivery (COD). Please confirm.`;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = sanitizePhoneForWa(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
