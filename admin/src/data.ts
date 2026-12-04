export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  kind: string;
  year: number;
  colors: string[];
  price: number;
  retail: number;
  storages: { label: string; add: number; storage?: string; ram?: string }[];
  grades: string[];
  rating: string | number;
  reviewsCount: number;
  chip?: string;
  serialNumber?: string;
  batteryHealth?: number;
  features: string[];
  stock: number;
  warranty: number;
  badge?: string;
  co2Saved?: number;
  isPublished?: boolean;
  featuredImage?: string;
  galleryImages?: string[];
  description?: string;
  tagline?: string;
  box?: string[];
  specs?: { group: string; rows: [string, string][] }[];
  gradeTiers?: { id?: string; label: string; add: number; desc?: string }[];
  customColors?: { id: string; label: string; bg: string }[];
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  name: string;
  kind?: string;
  tone?: string;
  grade?: string;
  variant?: string;
  quantity: number;
  unitPrice: number;
  retailPrice?: number;
  warrantyMonths?: number;
  co2Saved?: number;
  image?: string;
}

export interface Order {
  id: string;
  userId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  status: 'Pre-order' | 'Processing' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: 'Pending' | 'Paid' | 'Refunded';
  transactionId?: string;
  shippingAddress: {
    name: string;
    phone: string;
    email?: string;
    line1: string;
    area: string;
    city: string;
  };
  note?: string;
  isPreorder?: boolean;
  depositAmount?: number;
  expectedDate?: string;
  courierName?: string;
  trackingNumber?: string;
  courierStatus?: string;
  assignedDeviceUnitId?: string;
  codCollectedBDT?: number;
  codSettled?: boolean;
  codSettledAt?: string;
  createdAt: string;
  items?: OrderItem[];
}

export interface SparePartItem {
  id: string;
  partNumber: string;
  name: string;
  category: string;
  compatibleModels: string[];
  stockQuantity: number;
  minStockAlert: number;
  costPriceBDT: number;
  sellingPriceBDT: number;
  supplierName?: string | null;
  qualityGrade: string;
}

export interface ServicingSummary {
  tickets: {
    total: number;
    active: number;
    received: number;
    inDiagnosis: number;
    waitingForParts: number;
    repairInProgress: number;
    readyForPickup: number;
    completedHandedOver: number;
  };
  spareParts: {
    totalSKUs: number;
    lowStockAlerts: number;
  };
  warranty: {
    activeWarranties: number;
    totalClaims: number;
    totalCoverageValueBDT: number;
  };
}

export interface ServicingTicketPartEntry {
  ticketPart: {
    id: string;
    ticketId: string;
    sparePartId: string;
    quantityUsed: number;
    unitCostBDT: number;
    unitPriceBDT: number;
    installedByTechnician?: string | null;
    installedAt?: string;
  };
  sparePart: SparePartItem | null;
}

export interface ServicingTicket {
  id: string;
  ticketNumber?: string;
  deviceUnitId?: string | null;
  serialNumber?: string | null;
  imei?: string | null;
  deviceType: string;
  modelName: string;
  issues: string[];
  issueDescription?: string | null;
  serviceMode: 'walkin' | 'pickup' | 'express' | string;
  preferredSlot?: string | null;
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerAddress?: string | null;
  notes?: string;
  estimatedCost?: number;
  partsCostBDT?: number;
  laborChargeBDT?: number;
  totalCostBDT?: number;
  warrantyCoveredAmountBDT?: number;
  customerPayableBDT?: number;
  isPaid?: boolean;
  warrantyStatus?: string;
  warrantyAbuseFlag?: boolean;
  benchNumber?: string | null;
  technicianNotes?: string | null;
  status:
    | 'received'
    | 'diagnosis'
    | 'waiting_for_parts'
    | 'repair_in_progress'
    | 'ready'
    | 'handed_over'
    | 'cancelled'
    | 'Pending'
    | 'Diagnosing'
    | 'In-Repair'
    | 'Ready'
    | 'Delivered'
    | 'Cancelled'
    | string;
  assignedTechnician?: string | null;
  partsUsedCount?: number;
  partsUsed?: ServicingTicketPartEntry[];
  createdAt: string;
  updatedAt?: string;
  completedAt?: string | null;
}

export interface ExchangeTicket {
  id: string;
  mode: 'sell' | 'exchange';
  deviceCategory: string;
  deviceBrand: string;
  deviceModel: string;
  answers: Record<string, any>;
  targetProductId?: string;
  estimatedValue: number;
  finalPayoutAmount?: number;
  payoutMethod: 'bkash' | 'nagad' | 'bank' | 'cash';
  payoutAccount?: string;
  customerName: string;
  customerPhone: string;
  pickupAddress?: string;
  status: 'Submitted' | 'Device Received' | 'Lab Inspected' | 'Approved' | 'Payout Complete' | 'Rejected';
  createdAt: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  standfirst: string;
  category: string;
  author: string;
  readTime: number;
  coverImageUrl?: string;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    focusKeyword?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
    structuredDataType?: string;
  };
  tags: string[];
  art: {
    kind: string;
    tone: string;
    a: string;
    b: string;
    num: string;
    coverImageUrl?: string;
    coverImageAlt?: string;
    coverImageCaption?: string;
  };
  blocks: any[];
  featured?: boolean;
  isPublished?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'ip15pm',
    name: 'iPhone 15 Pro Max',
    brand: 'Apple',
    category: 'Phones',
    kind: 'phone',
    year: 2023,
    colors: ['titanium', 'black', 'silver', 'blue'],
    price: 132000,
    retail: 205000,
    storages: [
      { label: '256 GB', add: 0, storage: '256 GB', ram: '8 GB' },
      { label: '512 GB', add: 16000, storage: '512 GB', ram: '8 GB' },
      { label: '1 TB', add: 34000, storage: '1 TB', ram: '8 GB' },
    ],
    grades: ['like-new', 'excellent', 'good'],
    rating: 4.9,
    reviewsCount: 241,
    chip: 'A17 Pro · 5× Telephoto',
    batteryHealth: 96,
    features: ['5G', 'Face ID', 'USB-C', 'Wireless charging', '120Hz display'],
    stock: 4,
    warranty: 12,
    badge: 'New in',
    co2Saved: 75,
    featuredImage: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=800&q=80',
    ],
    description: 'Flagship Grade-A+ certified iPhone 15 Pro Max in Natural Titanium. 96% original battery health with 12-month direct warranty.',
  },
  {
    id: 'ip15pro',
    name: 'iPhone 15 Pro',
    brand: 'Apple',
    category: 'Phones',
    kind: 'phone',
    year: 2023,
    colors: ['titanium', 'black', 'blue'],
    price: 112000,
    retail: 175000,
    storages: [
      { label: '128 GB', add: 0, storage: '128 GB', ram: '8 GB' },
      { label: '256 GB', add: 10000, storage: '256 GB', ram: '8 GB' },
    ],
    grades: ['like-new', 'excellent', 'good'],
    rating: 4.9,
    reviewsCount: 312,
    chip: 'A17 Pro · Titanium',
    batteryHealth: 94,
    features: ['5G', 'Face ID', 'USB-C', 'Wireless charging'],
    stock: 9,
    warranty: 12,
    badge: 'Best seller',
    co2Saved: 70,
    featuredImage: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1565849904461-04a58ad377e0?auto=format&fit=crop&w=800&q=80',
    ],
    description: 'Compact aerospace titanium body with A17 Pro performance. 100% genuine parts verified by Dhanmondi Lab.',
  },
  {
    id: 'mba-m3',
    name: 'MacBook Air 15″ M3',
    brand: 'Apple',
    category: 'Laptops',
    kind: 'laptop',
    year: 2024,
    colors: ['midnight', 'silver', 'starlight'],
    price: 128000,
    retail: 190000,
    storages: [
      { label: '8 / 256 GB', add: 0, storage: '256 GB', ram: '8 GB' },
      { label: '16 / 512 GB', add: 30000, storage: '512 GB', ram: '16 GB' },
    ],
    grades: ['like-new', 'excellent'],
    rating: 4.9,
    reviewsCount: 61,
    chip: 'Apple M3 · 15.3″ Liquid Retina',
    batteryHealth: 99,
    features: ['Apple silicon', 'Touch ID', 'USB-C', 'Backlit keyboard'],
    stock: 3,
    warranty: 12,
    badge: 'New in',
    co2Saved: 360,
    featuredImage: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=800&q=80',
    ],
    description: 'Supercharged by M3 chip, razor-thin design with up to 18 hours battery life. 99% battery health.',
  },
  {
    id: 'mbp14',
    name: 'MacBook Pro 14″ M1 Pro',
    brand: 'Apple',
    category: 'Laptops',
    kind: 'laptop',
    year: 2021,
    colors: ['silver', 'black'],
    price: 148000,
    retail: 245000,
    storages: [
      { label: '16 / 512 GB', add: 0, storage: '512 GB', ram: '16 GB' },
      { label: '32 / 1 TB', add: 42000, storage: '1 TB', ram: '32 GB' },
    ],
    grades: ['like-new', 'excellent', 'good'],
    rating: 4.9,
    reviewsCount: 97,
    chip: 'M1 Pro · mini-LED 120Hz',
    batteryHealth: 93,
    features: ['Apple silicon', 'Touch ID', 'HDMI', 'MagSafe 3'],
    stock: 2,
    warranty: 12,
    badge: 'Save 40%',
    co2Saved: 380,
    featuredImage: 'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=800&q=80',
    ],
    description: 'Pro performance machine for creators. Liquid Retina XDR display with HDMI and SD card reader.',
  },
  {
    id: 's23u',
    name: 'Galaxy S23 Ultra',
    brand: 'Samsung',
    category: 'Phones',
    kind: 'phone',
    year: 2023,
    colors: ['black', 'green', 'purple'],
    price: 68000,
    retail: 135000,
    storages: [
      { label: '256 GB', add: 0, storage: '256 GB', ram: '12 GB' },
      { label: '512 GB', add: 12000, storage: '512 GB', ram: '12 GB' },
    ],
    grades: ['like-new', 'excellent', 'good'],
    rating: 4.7,
    reviewsCount: 204,
    chip: 'Snapdragon 8 Gen 2',
    batteryHealth: 91,
    features: ['5G', 'S Pen', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera', 'Fingerprint'],
    stock: 6,
    warranty: 12,
    badge: 'Save 50%',
    co2Saved: 72,
    tagline: 'A Dynamic AMOLED canvas with the S Pen included.',
    description: 'Flagship Snapdragon 8 Gen 2 for Galaxy with 200 MP quad camera, built-in S Pen, and 5000 mAh battery.',
    box: ['Device', 'S Pen', 'USB-C charging cable', 'SIM ejector tool', 'Reneoo certification report', 'Warranty card'],
    featuredImage: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
    ],
    isPublished: true,
  },
  {
    id: 'ipadpro11',
    name: 'iPad Pro 11″ M2',
    brand: 'Apple',
    category: 'Tablets',
    kind: 'tablet',
    year: 2022,
    colors: ['silver', 'black'],
    price: 82000,
    retail: 125000,
    storages: [{ label: '128 GB', add: 0, storage: '128 GB', ram: '8 GB' }],
    grades: ['like-new', 'excellent', 'good'],
    rating: 4.9,
    reviewsCount: 76,
    chip: 'M2 · ProMotion 120Hz',
    batteryHealth: 95,
    features: ['Apple silicon', 'Face ID', 'USB-C', 'Pencil support'],
    stock: 5,
    warranty: 12,
    co2Saved: 140,
    featuredImage: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1561154464-82e9adf32764?auto=format&fit=crop&w=800&q=80',
    ],
    description: 'Astonishing performance, incredibly advanced displays, and superfast wireless connectivity.',
  },
  {
    id: 'awu2',
    name: 'Apple Watch Ultra 2',
    brand: 'Apple',
    category: 'Watches',
    kind: 'watch',
    year: 2023,
    colors: ['titanium'],
    price: 62000,
    retail: 105000,
    storages: [{ label: '49 mm', add: 0 }],
    grades: ['like-new', 'excellent'],
    rating: 4.9,
    reviewsCount: 48,
    chip: 'S9 SiP · Titanium · Cellular',
    batteryHealth: 97,
    features: ['Always-on display', 'ECG', 'GPS', 'Cellular'],
    stock: 2,
    warranty: 12,
    badge: 'Premium',
    co2Saved: 45,
    featuredImage: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80',
    ],
    description: 'Rugged and capable 49mm titanium case with 3000 nits brightness and precision dual-frequency GPS.',
  },
  {
    id: 'app2',
    name: 'AirPods Pro 2',
    brand: 'Apple',
    category: 'Audio',
    kind: 'buds',
    year: 2023,
    colors: ['silver'],
    price: 15500,
    retail: 29000,
    storages: [{ label: 'USB-C', add: 0 }],
    grades: ['like-new', 'excellent', 'good'],
    rating: 4.8,
    reviewsCount: 402,
    chip: 'H2 · Adaptive ANC',
    batteryHealth: 97,
    features: ['Active Noise Cancellation', 'Transparency Mode', 'Spatial Audio'],
    stock: 14,
    warranty: 6,
    badge: 'Popular',
    co2Saved: 18,
    featuredImage: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=800&q=80',
    ],
    description: 'Up to 2x more Active Noise Cancellation with Adaptive Audio and Personalized Spatial Audio.',
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'RN-84920',
    customerName: 'Tanvir Hossain',
    customerEmail: 'tanvir.dev@gmail.com',
    customerPhone: '+880 1711 223344',
    status: 'Processing',
    subtotal: 132000,
    deliveryFee: 0,
    total: 132000,
    paymentMethod: 'bKash',
    paymentStatus: 'Paid',
    transactionId: 'BK9A87X21',
    shippingAddress: {
      name: 'Tanvir Hossain',
      phone: '+880 1711 223344',
      email: 'tanvir.dev@gmail.com',
      line1: 'House 42, Road 7A',
      area: 'Dhanmondi',
      city: 'Dhaka',
    },
    createdAt: '2026-10-27T10:15:00Z',
    items: [
      {
        id: 'item_1',
        orderId: 'RN-84920',
        productId: 'ip15pm',
        name: 'iPhone 15 Pro Max',
        kind: 'phone',
        tone: 'titanium',
        grade: 'excellent',
        variant: '256 GB',
        quantity: 1,
        unitPrice: 132000,
        retailPrice: 205000,
        warrantyMonths: 12,
        co2Saved: 75,
      },
    ],
  },
  {
    id: 'RN-91042',
    customerName: 'Samira Akter',
    customerEmail: 'samira@example.com',
    customerPhone: '+880 1819 887766',
    status: 'Pre-order',
    subtotal: 128000,
    deliveryFee: 0,
    total: 128000,
    paymentMethod: 'Nagad',
    paymentStatus: 'Paid',
    transactionId: 'NG64710Q',
    shippingAddress: {
      name: 'Samira Akter',
      phone: '+880 1819 887766',
      email: 'samira@example.com',
      line1: 'Plot 12, Gulshan Avenue',
      area: 'Gulshan 1',
      city: 'Dhaka',
    },
    isPreorder: true,
    depositAmount: 15000,
    expectedDate: 'In 5-7 business days',
    createdAt: '2026-10-27T08:30:00Z',
    items: [
      {
        id: 'item_2',
        orderId: 'RN-91042',
        productId: 'mba-m3',
        name: 'MacBook Air 15″ M3',
        kind: 'laptop',
        tone: 'midnight',
        grade: 'like-new',
        variant: '8 / 256 GB',
        quantity: 1,
        unitPrice: 128000,
        retailPrice: 190000,
        warrantyMonths: 12,
        co2Saved: 360,
      },
    ],
  },
  {
    id: 'RN-76511',
    customerName: 'Nusrat Jahan',
    customerPhone: '+880 1612 334455',
    status: 'Shipped',
    subtotal: 15500,
    deliveryFee: 0,
    total: 15500,
    paymentMethod: 'Cash on delivery',
    paymentStatus: 'Pending',
    shippingAddress: {
      name: 'Nusrat Jahan',
      phone: '+880 1612 334455',
      line1: 'Sector 4, Road 11',
      area: 'Uttara',
      city: 'Dhaka',
    },
    createdAt: '2026-10-26T16:00:00Z',
    items: [
      {
        id: 'item_3',
        orderId: 'RN-76511',
        productId: 'app2',
        name: 'AirPods Pro 2',
        kind: 'buds',
        tone: 'silver',
        grade: 'excellent',
        variant: 'USB-C',
        quantity: 1,
        unitPrice: 15500,
        retailPrice: 29000,
        warrantyMonths: 12,
        co2Saved: 20,
      },
    ],
  },
  {
    id: 'RN-65239',
    customerName: 'Kazi Mahbub',
    customerPhone: '+880 1712 998877',
    customerEmail: 'mahbub.kazi@outlook.com',
    status: 'Packed',
    subtotal: 104000,
    deliveryFee: 0,
    total: 104000,
    paymentMethod: 'bKash',
    paymentStatus: 'Paid',
    transactionId: 'BK882103P',
    shippingAddress: {
      name: 'Kazi Mahbub',
      phone: '+880 1712 998877',
      line1: 'Road 27, Banani',
      area: 'Banani',
      city: 'Dhaka',
    },
    createdAt: '2026-10-28T11:20:00Z',
    items: [
      {
        id: 'item_4',
        orderId: 'RN-65239',
        productId: 's24u',
        name: 'Samsung Galaxy S24 Ultra',
        kind: 'phone',
        tone: 'titanium grey',
        grade: 'like-new',
        variant: '12 / 256 GB',
        quantity: 1,
        unitPrice: 104000,
        retailPrice: 165000,
        warrantyMonths: 12,
        co2Saved: 70,
        image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
      },
    ],
  },
  {
    id: 'RN-55821',
    customerName: 'Farhana Kabir',
    customerPhone: '+880 1914 443322',
    customerEmail: 'farhana.k@gmail.com',
    status: 'Delivered',
    subtotal: 118000,
    deliveryFee: 0,
    total: 118000,
    paymentMethod: 'Card (0% EMI)',
    paymentStatus: 'Paid',
    transactionId: 'TXN-99431',
    shippingAddress: {
      name: 'Farhana Kabir',
      phone: '+880 1914 443322',
      line1: 'Chittagong GEC Circle',
      area: 'GEC',
      city: 'Chittagong',
    },
    createdAt: '2026-10-25T14:10:00Z',
    items: [
      {
        id: 'item_5',
        orderId: 'RN-55821',
        productId: 'ip15pro',
        name: 'iPhone 15 Pro',
        kind: 'phone',
        tone: 'natural titanium',
        grade: 'like-new',
        variant: '128 GB',
        quantity: 1,
        unitPrice: 118000,
        retailPrice: 180000,
        warrantyMonths: 12,
        co2Saved: 70,
        image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=800&q=80',
      },
    ],
  },
  {
    id: 'RN-44102',
    customerName: 'Siam Ahmed',
    customerPhone: '+880 1515 889900',
    customerEmail: 'siam.ahmed@yahoo.com',
    status: 'Cancelled',
    subtotal: 78000,
    deliveryFee: 150,
    total: 78150,
    paymentMethod: 'Cash on delivery',
    paymentStatus: 'Refunded',
    shippingAddress: {
      name: 'Siam Ahmed',
      phone: '+880 1515 889900',
      line1: 'Zindabazar',
      area: 'Zindabazar',
      city: 'Sylhet',
    },
    createdAt: '2026-10-24T09:45:00Z',
    items: [
      {
        id: 'item_6',
        orderId: 'RN-44102',
        productId: 'mbp14-m1',
        name: 'MacBook Pro 14″ M1 Pro',
        kind: 'laptop',
        tone: 'space grey',
        grade: 'excellent',
        variant: '16 / 512 GB',
        quantity: 1,
        unitPrice: 78000,
        retailPrice: 140000,
        warrantyMonths: 12,
        co2Saved: 340,
        image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
      },
    ],
  },
];

export const INITIAL_SERVICING: ServicingTicket[] = [
  {
    id: 'SR-1024',
    deviceType: 'iphone',
    modelName: 'iPhone 13 Pro',
    issues: ['screen', 'battery'],
    serviceMode: 'pickup',
    preferredSlot: '14:00 – 16:00',
    customerName: 'Rahim Chowdhury',
    customerPhone: '+880 1819 554433',
    customerAddress: 'Banani Block C, Road 11, Dhaka',
    notes: 'Green line on Super Retina XDR display after dropping. Battery health 74%.',
    estimatedCost: 11200,
    status: 'Diagnosing',
    assignedTechnician: 'Tanvir Hasan (Lab Lead)',
    createdAt: '2026-10-27T09:00:00Z',
  },
  {
    id: 'SR-1025',
    deviceType: 'macbook',
    modelName: 'MacBook Pro 14″ M1 Pro',
    issues: ['keyboard'],
    serviceMode: 'walkin',
    preferredSlot: '10:00 – 12:00',
    customerName: 'Afsana Mimi',
    customerPhone: '+880 1712 998877',
    customerAddress: 'Dhanmondi Lab Walk-in',
    notes: 'Spacebar sticking after tea drop. Needs ultrasonic keyboard cleaning.',
    estimatedCost: 5500,
    status: 'In-Repair',
    assignedTechnician: 'Tanvir Hasan',
    createdAt: '2026-10-26T14:20:00Z',
  },
];

export const INITIAL_EXCHANGE: ExchangeTicket[] = [
  {
    id: 'EX-5821',
    mode: 'exchange',
    deviceCategory: 'Phones',
    deviceBrand: 'Apple',
    deviceModel: 'iPhone 12 128GB',
    answers: {
      power: 'Yes, works fine',
      screen: 'Minor scratches',
      body: 'Light wear',
      battery: '80 – 89%',
      func: 'Everything works',
      acc: 'Device only',
    },
    targetProductId: 'ip15pro',
    estimatedValue: 32000,
    finalPayoutAmount: 31500,
    payoutMethod: 'bkash',
    payoutAccount: '+880 1711 002233',
    customerName: 'Mahmudul Hasan',
    customerPhone: '+880 1711 002233',
    pickupAddress: 'Uttara Sector 7, Road 4',
    status: 'Lab Inspected',
    createdAt: '2026-10-27T11:00:00Z',
  },
  {
    id: 'EX-5822',
    mode: 'sell',
    deviceCategory: 'Laptops',
    deviceBrand: 'Dell',
    deviceModel: 'Dell XPS 13 9310',
    answers: {
      power: 'Yes, works fine',
      screen: 'Flawless',
      body: 'Like new',
      battery: '90% +',
      func: 'Everything works',
      acc: 'Box + charger',
    },
    estimatedValue: 65000,
    payoutMethod: 'bank',
    payoutAccount: 'City Bank AC: 11029481920',
    customerName: 'Farhan Zahed',
    customerPhone: '+880 1911 445566',
    pickupAddress: 'Bashundhara R/A Block C',
    status: 'Submitted',
    createdAt: '2026-10-27T12:45:00Z',
  },
];

export const INITIAL_ARTICLES: Article[] = [
  {
    id: 'art_1',
    slug: 'refurbished-vs-used-phone-bangladesh',
    title: 'Refurbished vs Used Phone: The Real Difference in Bangladesh',
    standfirst: 'Why buying directly from classifieds leaves you exposed, and what actually happens when a phone goes through a certified lab overhaul.',
    category: 'Buying Guides',
    author: 'Sadia Islam',
    readTime: 6,
    tags: ['iPhone', 'Refurbished', 'Dhaka Market', 'Warranty'],
    art: { kind: 'phone', tone: 'titanium', a: '#716a5f', b: '#cfc8bb', num: '01' },
    featured: true,
    blocks: [],
    createdAt: '2026-10-20T00:00:00Z',
  },
  {
    id: 'art_2',
    slug: 'battery-health-truth-cycles-capacity',
    title: 'Battery Health Truth: Cycles, Percentage & When to Replace',
    standfirst: 'That 100% battery reading on your pre-owned phone might be reprogrammed. Here is how lab diagnostic cycles reveal the honest story.',
    category: 'Lab Notes',
    author: 'Tanvir Hasan',
    readTime: 7,
    tags: ['Battery', 'Lab Inspection', 'iPhone', 'Maintenance'],
    art: { kind: 'phone', tone: 'silver', a: '#aeb0bb', b: '#f2f2f6', num: '02' },
    featured: false,
    blocks: [],
    createdAt: '2026-10-22T00:00:00Z',
  },
];

export interface CustomerOrderHistory {
  id: string;
  date: string;
  amount: number;
  status: string;
  payment: string;
  itemsSummary: string;
}

export interface CustomerWarrantyPortfolioItem {
  id: string;
  orderId: string;
  deviceName: string;
  variant?: string;
  grade?: string;
  purchaseDate: string;
  warrantyMonths: number;
  expiryDate: string;
  daysRemaining: number;
  hoursRemaining?: number;
  status: 'active' | 'expiring_soon' | 'expired';
  isCarePlus?: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  avatar?: string;
  city: string;
  area: string;
  address: string;
  tier: 'VIP Platinum' | 'Gold Member' | 'Silver Member' | 'Verified Buyer';
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
  memberSince: string;
  status: 'VIP' | 'Active' | 'New';
  devicesOwned: string[];
  warranties?: CustomerWarrantyPortfolioItem[];
  orders: CustomerOrderHistory[];
  servicingCount: number;
  exchangeCount: number;
  notes: string;
  preferredPayment: string;
}

export const INITIAL_CUSTOMERS: CustomerProfile[] = [
  {
    id: 'RN-CUST-1001',
    name: 'Arif Chowdhury',
    phone: '+880 1711-234567',
    email: 'arif.chowdhury@primeholding.com',
    city: 'Dhaka',
    area: 'Gulshan 2',
    address: 'House 42, Road 71, Gulshan 2, Dhaka 1212',
    tier: 'VIP Platinum',
    totalOrders: 4,
    totalSpent: 385000,
    lastOrderDate: '2026-10-28',
    memberSince: 'Jan 2024',
    status: 'VIP',
    devicesOwned: ['iPhone 15 Pro Max (1TB)', 'MacBook Pro 16" M3 Max', 'Apple Watch Ultra 2'],
    orders: [
      { id: 'RN-88120', date: '2026-10-28', amount: 185000, status: 'Delivered', payment: 'City Bank Amex', itemsSummary: 'Google Pixel 9 Pro Fold · 256GB' },
      { id: 'RN-74019', date: '2026-08-15', amount: 145000, status: 'Delivered', payment: 'bKash (Instant)', itemsSummary: 'iPhone 15 Pro Max · Natural Titanium' },
      { id: 'RN-61902', date: '2026-05-10', amount: 55000, status: 'Delivered', payment: 'Nagad', itemsSummary: 'Apple Watch Ultra 2' },
    ],
    servicingCount: 0,
    exchangeCount: 1,
    notes: 'Premium corporate customer. Preferred showroom delivery: Dhaka Flagship Hub (Gulshan 2). Always requests pristine cosmetic grade.',
    preferredPayment: 'Card / Amex 0% EMI',
  },
  {
    id: 'RN-CUST-1002',
    name: 'Sultana Razia',
    phone: '+880 1819-876543',
    email: 'sultana.razia@gmail.com',
    city: 'Dhaka',
    area: 'Dhanmondi',
    address: 'Apartment 5B, Road 8/A, Dhanmondi, Dhaka',
    tier: 'Gold Member',
    totalOrders: 2,
    totalSpent: 182000,
    lastOrderDate: '2026-10-25',
    memberSince: 'Mar 2024',
    status: 'Active',
    devicesOwned: ['iPhone 14 Pro (256GB)', 'iPad Air M2 (128GB)'],
    orders: [
      { id: 'RN-83902', date: '2026-10-25', amount: 112000, status: 'Delivered', payment: 'bKash', itemsSummary: 'iPhone 14 Pro · Deep Purple' },
      { id: 'RN-69123', date: '2026-06-12', amount: 70000, status: 'Delivered', payment: 'Nagad', itemsSummary: 'iPad Air M2 · Space Grey' },
    ],
    servicingCount: 1,
    exchangeCount: 0,
    notes: 'Architect & designer. Requested 12-month extended replacement warranty certification.',
    preferredPayment: 'bKash',
  },
  {
    id: 'RN-CUST-1003',
    name: 'Mahmudul Hasan',
    phone: '+880 1912-345678',
    email: 'm.hasan.ctg@gmail.com',
    city: 'Chittagong',
    area: 'Panchlaish',
    address: 'Holding 18, Road 2, Nasirabad Housing, Panchlaish, Chittagong',
    tier: 'VIP Platinum',
    totalOrders: 3,
    totalSpent: 268000,
    lastOrderDate: '2026-10-27',
    memberSince: 'Feb 2024',
    status: 'VIP',
    devicesOwned: ['MacBook Air M2 (16GB RAM)', 'Galaxy S23 Ultra (512GB)'],
    orders: [
      { id: 'RN-85910', date: '2026-10-27', amount: 135000, status: 'Shipped', payment: 'Bank Transfer (EBL)', itemsSummary: 'MacBook Air M2 · Midnight' },
      { id: 'RN-71204', date: '2026-07-20', amount: 133000, status: 'Delivered', payment: 'bKash', itemsSummary: 'Galaxy S23 Ultra · Phantom Black' },
    ],
    servicingCount: 0,
    exchangeCount: 2,
    notes: 'Regular exchange client. Traded in iPhone 12 Pro and S21 Ultra for certified upgrades with instant bank payout.',
    preferredPayment: 'Bank Transfer',
  },
  {
    id: 'RN-CUST-1004',
    name: 'Nusrat Jahan',
    phone: '+880 1623-456789',
    email: 'nusrat.jahan.du@gmail.com',
    city: 'Dhaka',
    area: 'Uttara',
    address: 'Sector 7, Road 4, House 12, Uttara, Dhaka',
    tier: 'Silver Member',
    totalOrders: 1,
    totalSpent: 132000,
    lastOrderDate: '2026-10-22',
    memberSince: 'Jul 2024',
    status: 'Active',
    devicesOwned: ['iPhone 15 (128GB - Blue)'],
    orders: [
      { id: 'RN-76511', date: '2026-10-22', amount: 132000, status: 'Delivered', payment: 'Cash on delivery', itemsSummary: 'iPhone 15 · Blue (Like-New)' },
    ],
    servicingCount: 0,
    exchangeCount: 0,
    notes: 'First-time buyer. Verified student ID for Reneoo Campus Care bonus voucher.',
    preferredPayment: 'Cash on delivery',
  },
  {
    id: 'RN-CUST-1005',
    name: 'Kamrul Islam',
    phone: '+880 1734-567890',
    email: 'kamrul.sylhet@yahoo.com',
    city: 'Sylhet',
    area: 'Sylhet Sadar',
    address: 'Zindabazar Point, Sylhet Sadar, Sylhet 3100',
    tier: 'Gold Member',
    totalOrders: 2,
    totalSpent: 148000,
    lastOrderDate: '2026-10-18',
    memberSince: 'May 2024',
    status: 'Active',
    devicesOwned: ['ThinkPad X1 Carbon Gen 10', 'Galaxy Buds2 Pro'],
    orders: [
      { id: 'RN-68201', date: '2026-10-18', amount: 135000, status: 'Delivered', payment: 'bKash', itemsSummary: 'ThinkPad X1 Carbon Gen 10 · 16GB RAM' },
      { id: 'RN-59124', date: '2026-04-05', amount: 13000, status: 'Delivered', payment: 'bKash', itemsSummary: 'Galaxy Buds2 Pro · Graphite' },
    ],
    servicingCount: 0,
    exchangeCount: 0,
    notes: 'Long-distance shipping via Sundarban Courier with fragile tech insurance.',
    preferredPayment: 'bKash',
  },
  {
    id: 'RN-CUST-1006',
    name: 'Tanvir Hossain',
    phone: '+880 1711 223344',
    email: 'tanvir.dev@gmail.com',
    city: 'Dhaka',
    area: 'Gulshan 1',
    address: 'Road 128, House 5, Gulshan 1, Dhaka',
    tier: 'VIP Platinum',
    totalOrders: 2,
    totalSpent: 227000,
    lastOrderDate: '2026-10-27',
    memberSince: 'Jan 2024',
    status: 'VIP',
    devicesOwned: ['MacBook Pro 14" M2 Pro', 'iPad Mini 6'],
    orders: [
      { id: 'RN-84920', date: '2026-10-27', amount: 132000, status: 'Processing', payment: 'bKash', itemsSummary: 'MacBook Pro 14" M2 Pro (Space Grey)' },
      { id: 'RN-71022', date: '2026-08-01', amount: 95000, status: 'Delivered', payment: 'Card (0% EMI)', itemsSummary: 'iPad Mini 6 + Apple Pencil' },
    ],
    servicingCount: 1,
    exchangeCount: 0,
    notes: 'Lead Software Architect. Prefers express doorstep diagnostics & battery health >= 96%.',
    preferredPayment: 'bKash',
  },
  {
    id: 'RN-CUST-1007',
    name: 'Samira Akter',
    phone: '+880 1819 887766',
    email: 'samira@example.com',
    city: 'Dhaka',
    area: 'Dhanmondi',
    address: 'Road 27, House 34, Dhanmondi, Dhaka',
    tier: 'Gold Member',
    totalOrders: 1,
    totalSpent: 128000,
    lastOrderDate: '2026-10-27',
    memberSince: 'Aug 2024',
    status: 'Active',
    devicesOwned: ['Galaxy S24 Ultra (Pre-order deposit)'],
    orders: [
      { id: 'RN-91042', date: '2026-10-27', amount: 128000, status: 'Pre-order', payment: 'Nagad', itemsSummary: 'Galaxy S24 Ultra 512GB (Titanium Gray)' },
    ],
    servicingCount: 0,
    exchangeCount: 0,
    notes: 'Pre-order deposit placed for flagship allocation with guaranteed delivery date.',
    preferredPayment: 'Nagad',
  },
  {
    id: 'RN-CUST-1008',
    name: 'Farhana Kabir',
    phone: '+880 1914 443322',
    email: 'farhana.k@gmail.com',
    city: 'Dhaka',
    area: 'Banani',
    address: 'Block E, Road 19/A, Banani, Dhaka',
    tier: 'Gold Member',
    totalOrders: 2,
    totalSpent: 198000,
    lastOrderDate: '2026-10-26',
    memberSince: 'Feb 2024',
    status: 'Active',
    devicesOwned: ['iPhone 14 Pro Max', 'Apple AirPods Pro 2'],
    orders: [
      { id: 'RN-55821', date: '2026-10-26', amount: 118000, status: 'Delivered', payment: 'Card (0% EMI)', itemsSummary: 'iPhone 14 Pro Max (Space Black)' },
      { id: 'RN-49120', date: '2026-05-14', amount: 80000, status: 'Delivered', payment: 'bKash', itemsSummary: 'Apple Watch Series 9 · Starlight' },
    ],
    servicingCount: 0,
    exchangeCount: 1,
    notes: 'Medical Doctor. Traded in iPhone 11 with seamless trade-in price credit.',
    preferredPayment: 'Card (0% EMI)',
  },
];
