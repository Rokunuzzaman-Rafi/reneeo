export type Kind = 'phone' | 'laptop' | 'tablet' | 'watch' | 'buds' | 'headphones';
export type Cat = 'Phones' | 'Laptops' | 'Tablets' | 'Watches' | 'Audio';
export type Tone =
  | 'black'
  | 'silver'
  | 'purple'
  | 'gold'
  | 'blue'
  | 'titanium'
  | 'midnight'
  | 'starlight'
  | 'green'
  | 'pink'
  | 'red'
  | string;

const BASE_TONES: Record<string, [string, string]> = {
  black: ['#4a4a52', '#121216'],
  silver: ['#f2f2f6', '#aeb0bb'],
  purple: ['#8d77b3', '#33264a'],
  gold: ['#f6e3bf', '#b99a62'],
  blue: ['#6f9bc9', '#223b5c'],
  titanium: ['#cfc8bb', '#716a5f'],
  midnight: ['#3b4252', '#12151c'],
  starlight: ['#f4eee3', '#c7bba6'],
  green: ['#a7c4a0', '#3e5a44'],
  pink: ['#f6cdd6', '#c98a9a'],
  red: ['#e0485a', '#7a1422'],
  white: ['#fbfbfd', '#dcdce2'],
  natural: ['#d7d4ce', '#a09d96'],
  yellow: ['#fde047', '#ca8a04'],
  'space-grey': ['#64748b', '#334155'],
  'space-black': ['#1e293b', '#0f172a'],
  'desert-titanium': ['#d9cbbe', '#b5a494'],
  'cosmic-orange': ['#fb923c', '#ea580c'],
  'sierra-blue': ['#93c5fd', '#3b82f6'],
  'alpine-green': ['#4ade80', '#15803d'],
};

export const TONES: Record<string, [string, string]> = new Proxy(BASE_TONES, {
  get(target, prop: string) {
    if (prop in target) return target[prop];
    if (typeof prop === 'string' && prop.startsWith('#')) return [prop, prop];
    return ['#64748b', '#334155'];
  },
});

const BASE_TONE_NAMES: Record<string, string> = {
  black: 'Black',
  silver: 'Silver',
  purple: 'Purple',
  gold: 'Gold',
  blue: 'Blue',
  titanium: 'Titanium',
  midnight: 'Midnight',
  starlight: 'Starlight',
  green: 'Green',
  pink: 'Pink',
  red: 'Red',
  white: 'White',
  natural: 'Natural Titanium',
  yellow: 'Yellow',
  'space-grey': 'Space Grey',
  'space-black': 'Space Black',
  'desert-titanium': 'Desert Titanium',
  'cosmic-orange': 'Cosmic Orange',
  'sierra-blue': 'Sierra Blue',
  'alpine-green': 'Alpine Green',
};

export const TONE_NAMES: Record<string, string> = new Proxy(BASE_TONE_NAMES, {
  get(target, prop: string) {
    if (prop in target) return target[prop];
    if (typeof prop === 'string') {
      return prop.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
    return '';
  },
});

export function getToneGradient(c?: string): [string, string] {
  if (!c) return ['#4a4a52', '#121216'];
  return TONES[c] || ['#64748b', '#334155'];
}

export function getToneName(c?: string): string {
  if (!c) return 'Standard';
  return TONE_NAMES[c] || c;
}

const BASE_TONE_GLOW: Record<string, string> = {
  black: 'rgba(120,120,160,0.35)',
  silver: 'rgba(180,200,255,0.3)',
  purple: 'rgba(160,110,255,0.4)',
  gold: 'rgba(255,200,120,0.3)',
  blue: 'rgba(80,150,255,0.4)',
  titanium: 'rgba(210,190,150,0.3)',
  midnight: 'rgba(90,110,200,0.35)',
  starlight: 'rgba(255,230,190,0.3)',
  green: 'rgba(120,210,140,0.32)',
  pink: 'rgba(255,150,190,0.35)',
  red: 'rgba(255,70,90,0.35)',
  white: 'rgba(255,255,255,0.35)',
  natural: 'rgba(215,212,206,0.35)',
  yellow: 'rgba(253,224,71,0.35)',
  'space-grey': 'rgba(100,116,139,0.35)',
  'space-black': 'rgba(30,41,59,0.35)',
  'desert-titanium': 'rgba(217,203,190,0.35)',
  'cosmic-orange': 'rgba(251,146,60,0.35)',
  'sierra-blue': 'rgba(147,197,253,0.35)',
  'alpine-green': 'rgba(74,222,128,0.35)',
};

export const TONE_GLOW: Record<string, string> = new Proxy(BASE_TONE_GLOW, {
  get(target, prop: string) {
    if (prop in target) return target[prop];
    return 'rgba(56,189,248,0.3)';
  },
});

export interface Storage {
  label: string;
  add: number;
  storage?: string;
  ram?: string;
}

export type GradeId = 'like-new' | 'excellent' | 'good';

export interface Product {
  id: string;
  name: string;
  brand: string;
  cat: Cat;
  kind: Kind;
  year: number;
  colors: Tone[];
  price: number; // Excellent grade, base variant
  retail: number;
  storages: Storage[];
  grades: GradeId[];
  rating: number;
  reviews: number;
  chip: string;
  battery: number;
  features: string[];
  stock: number;
  warranty: number;
  badge?: string;
  co2: number;
  // legacy helper for components that expect a single tone
  tone: Tone;
  tagline?: string;
  description?: string;
  box?: string[];
  specs?: any[];
  featuredImage?: string;
  galleryImages?: string[];
  isPublished?: boolean;
  gradeTiers?: { id?: string; label: string; add: number; desc?: string }[];
  customColors?: { id: string; label: string; bg: string }[];
  createdAt?: string;
  updatedAt?: string;
}

const s = (label: string, add: number, storage?: string, ram?: string): Storage => ({
  label,
  add,
  storage,
  ram,
});

const ALL: GradeId[] = ['like-new', 'excellent', 'good'];

type Raw = Omit<Product, 'tone'>;

const RAW: Raw[] = [
  // ---------------- Phones
  {
    id: 'ip15pm', name: 'iPhone 15 Pro Max', brand: 'Apple', cat: 'Phones', kind: 'phone', year: 2023,
    colors: ['titanium', 'black', 'silver', 'blue'], price: 132000, retail: 205000,
    storages: [s('256 GB', 0, '256 GB', '8 GB'), s('512 GB', 16000, '512 GB', '8 GB'), s('1 TB', 34000, '1 TB', '8 GB')],
    grades: ALL, rating: 4.9, reviews: 241, chip: 'A17 Pro · 5× Telephoto', battery: 96,
    features: ['5G', 'Face ID', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera'],
    stock: 4, warranty: 12, badge: 'New in', co2: 75,
  },
  {
    id: 'ip15pro', name: 'iPhone 15 Pro', brand: 'Apple', cat: 'Phones', kind: 'phone', year: 2023,
    colors: ['titanium', 'black', 'blue'], price: 112000, retail: 175000,
    storages: [s('128 GB', 0, '128 GB', '8 GB'), s('256 GB', 10000, '256 GB', '8 GB'), s('512 GB', 26000, '512 GB', '8 GB')],
    grades: ALL, rating: 4.9, reviews: 312, chip: 'A17 Pro · Titanium', battery: 94,
    features: ['5G', 'Face ID', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera'],
    stock: 9, warranty: 12, badge: 'Best seller', co2: 70,
  },
  {
    id: 'ip15', name: 'iPhone 15', brand: 'Apple', cat: 'Phones', kind: 'phone', year: 2023,
    colors: ['pink', 'blue', 'black', 'green'], price: 78000, retail: 120000,
    storages: [s('128 GB', 0, '128 GB', '6 GB'), s('256 GB', 9000, '256 GB', '6 GB')],
    grades: ALL, rating: 4.8, reviews: 198, chip: 'A16 Bionic · Dynamic Island', battery: 95,
    features: ['5G', 'Face ID', 'USB-C', 'Wireless charging'],
    stock: 12, warranty: 12, co2: 68,
  },
  {
    id: 'ip14pro', name: 'iPhone 14 Pro', brand: 'Apple', cat: 'Phones', kind: 'phone', year: 2022,
    colors: ['purple', 'gold', 'black', 'silver'], price: 84500, retail: 145000,
    storages: [s('128 GB', 0, '128 GB', '6 GB'), s('256 GB', 9000, '256 GB', '6 GB')],
    grades: ALL, rating: 4.8, reviews: 486, chip: 'A16 Bionic · 120Hz', battery: 92,
    features: ['5G', 'Face ID', 'Wireless charging', '120Hz display', 'Telephoto camera'],
    stock: 7, warranty: 12, badge: 'Save 42%', co2: 70,
  },
  {
    id: 'ip13', name: 'iPhone 13', brand: 'Apple', cat: 'Phones', kind: 'phone', year: 2021,
    colors: ['blue', 'pink', 'midnight', 'starlight'], price: 52000, retail: 98000,
    storages: [s('128 GB', 0, '128 GB', '4 GB'), s('256 GB', 7000, '256 GB', '4 GB')],
    grades: ALL, rating: 4.8, reviews: 721, chip: 'A15 Bionic · OLED', battery: 90,
    features: ['5G', 'Face ID', 'Wireless charging'],
    stock: 18, warranty: 12, co2: 65,
  },
  {
    id: 'ip12', name: 'iPhone 12', brand: 'Apple', cat: 'Phones', kind: 'phone', year: 2020,
    colors: ['black', 'blue', 'green'], price: 36000, retail: 75000,
    storages: [s('64 GB', 0, '64 GB', '4 GB'), s('128 GB', 4500, '128 GB', '4 GB')],
    grades: ['excellent', 'good'], rating: 4.6, reviews: 534, chip: 'A14 Bionic · Super Retina', battery: 87,
    features: ['5G', 'Face ID', 'Wireless charging'],
    stock: 0, warranty: 6, co2: 60,
  },
  {
    id: 'ipse', name: 'iPhone SE · 3rd gen', brand: 'Apple', cat: 'Phones', kind: 'phone', year: 2022,
    colors: ['midnight', 'starlight', 'red'], price: 26000, retail: 52000,
    storages: [s('64 GB', 0, '64 GB', '4 GB'), s('128 GB', 4000, '128 GB', '4 GB')],
    grades: ALL, rating: 4.5, reviews: 263, chip: 'A15 Bionic · Touch ID', battery: 91,
    features: ['5G', 'Touch ID', 'Wireless charging'],
    stock: 11, warranty: 12, badge: 'Budget pick', co2: 55,
  },
  {
    id: 's24u', name: 'Galaxy S24 Ultra', brand: 'Samsung', cat: 'Phones', kind: 'phone', year: 2024,
    colors: ['titanium', 'black', 'purple'], price: 98000, retail: 165000,
    storages: [s('256 GB', 0, '256 GB', '12 GB'), s('512 GB', 13000, '512 GB', '12 GB')],
    grades: ALL, rating: 4.8, reviews: 132, chip: 'Snapdragon 8 Gen 3 · S Pen', battery: 97,
    features: ['5G', 'S Pen', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera', 'Fingerprint'],
    stock: 5, warranty: 12, badge: 'New in', co2: 74,
  },
  {
    id: 's23u', name: 'Galaxy S23 Ultra', brand: 'Samsung', cat: 'Phones', kind: 'phone', year: 2023,
    colors: ['black', 'green', 'purple'], price: 68000, retail: 135000,
    storages: [s('256 GB', 0, '256 GB', '12 GB'), s('512 GB', 12000, '512 GB', '12 GB')],
    grades: ALL, rating: 4.7, reviews: 204, chip: 'Snapdragon 8 Gen 2', battery: 91,
    features: ['5G', 'S Pen', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera', 'Fingerprint'],
    stock: 6, warranty: 12, badge: 'Save 50%', co2: 72,
  },
  {
    id: 'pixel8p', name: 'Pixel 8 Pro', brand: 'Google', cat: 'Phones', kind: 'phone', year: 2023,
    colors: ['black', 'blue', 'silver'], price: 72000, retail: 125000,
    storages: [s('128 GB', 0, '128 GB', '12 GB'), s('256 GB', 8000, '256 GB', '12 GB')],
    grades: ['like-new', 'excellent'], rating: 4.7, reviews: 89, chip: 'Tensor G3 · Magic Editor', battery: 93,
    features: ['5G', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera', 'Fingerprint'],
    stock: 3, warranty: 12, co2: 70,
  },
  {
    id: 'op12', name: 'OnePlus 12', brand: 'OnePlus', cat: 'Phones', kind: 'phone', year: 2024,
    colors: ['green', 'black'], price: 62000, retail: 95000,
    storages: [s('12 / 256 GB', 0, '256 GB', '12 GB'), s('16 / 512 GB', 11000, '512 GB', '16 GB')],
    grades: ['like-new', 'excellent'], rating: 4.6, reviews: 74, chip: 'Snapdragon 8 Gen 3 · 100W', battery: 98,
    features: ['5G', 'USB-C', 'Wireless charging', '120Hz display', 'Fast charging', 'Fingerprint'],
    stock: 8, warranty: 12, co2: 66,
  },
  // ---------------- Laptops
  {
    id: 'mba-m3', name: 'MacBook Air 15″ M3', brand: 'Apple', cat: 'Laptops', kind: 'laptop', year: 2024,
    colors: ['midnight', 'silver', 'starlight'], price: 128000, retail: 190000,
    storages: [s('8 / 256 GB', 0, '256 GB', '8 GB'), s('16 / 512 GB', 30000, '512 GB', '16 GB')],
    grades: ['like-new', 'excellent'], rating: 4.9, reviews: 61, chip: 'Apple M3 · 15.3″ Liquid Retina', battery: 99,
    features: ['Apple silicon', 'Touch ID', 'USB-C', 'Backlit keyboard', 'Fanless'],
    stock: 4, warranty: 12, badge: 'New in', co2: 360,
  },
  {
    id: 'mba-m2', name: 'MacBook Air M2', brand: 'Apple', cat: 'Laptops', kind: 'laptop', year: 2022,
    colors: ['midnight', 'silver', 'starlight'], price: 92000, retail: 145000,
    storages: [s('8 / 256 GB', 0, '256 GB', '8 GB'), s('8 / 512 GB', 14000, '512 GB', '8 GB'), s('16 / 512 GB', 28000, '512 GB', '16 GB')],
    grades: ALL, rating: 4.9, reviews: 158, chip: 'Apple M2 · 13.6″ Liquid Retina', battery: 96,
    features: ['Apple silicon', 'Touch ID', 'USB-C', 'Backlit keyboard', 'Fanless'],
    stock: 10, warranty: 12, badge: 'Editor’s pick', co2: 330,
  },
  {
    id: 'mbp14', name: 'MacBook Pro 14″ M1 Pro', brand: 'Apple', cat: 'Laptops', kind: 'laptop', year: 2021,
    colors: ['silver', 'black'], price: 148000, retail: 245000,
    storages: [s('16 / 512 GB', 0, '512 GB', '16 GB'), s('16 / 1 TB', 22000, '1 TB', '16 GB'), s('32 / 1 TB', 42000, '1 TB', '32 GB')],
    grades: ALL, rating: 4.9, reviews: 97, chip: 'M1 Pro · mini-LED 120Hz', battery: 93,
    features: ['Apple silicon', 'Touch ID', 'USB-C', 'Backlit keyboard', '120Hz display', 'HDMI'],
    stock: 3, warranty: 12, badge: 'Save 40%', co2: 380,
  },
  {
    id: 'xps13', name: 'Dell XPS 13 Plus', brand: 'Dell', cat: 'Laptops', kind: 'laptop', year: 2023,
    colors: ['silver', 'black'], price: 82000, retail: 150000,
    storages: [s('16 / 512 GB', 0, '512 GB', '16 GB'), s('32 / 1 TB', 26000, '1 TB', '32 GB')],
    grades: ['excellent', 'good'], rating: 4.5, reviews: 42, chip: 'Intel Core i7 13th gen · OLED', battery: 90,
    features: ['Windows', 'USB-C', 'Backlit keyboard', 'Fingerprint', 'OLED display'],
    stock: 2, warranty: 6, co2: 310,
  },
  {
    id: 'x1c', name: 'ThinkPad X1 Carbon Gen 10', brand: 'Lenovo', cat: 'Laptops', kind: 'laptop', year: 2022,
    colors: ['black'], price: 76000, retail: 160000,
    storages: [s('16 / 512 GB', 0, '512 GB', '16 GB'), s('16 / 1 TB', 12000, '1 TB', '16 GB')],
    grades: ALL, rating: 4.6, reviews: 57, chip: 'Intel Core i7 12th gen · 14″', battery: 88,
    features: ['Windows', 'USB-C', 'Backlit keyboard', 'Fingerprint', 'HDMI'],
    stock: 6, warranty: 6, badge: 'Save 52%', co2: 300,
  },
  // ---------------- Tablets
  {
    id: 'ipadpro11', name: 'iPad Pro 11″ M2', brand: 'Apple', cat: 'Tablets', kind: 'tablet', year: 2022,
    colors: ['silver', 'black'], price: 82000, retail: 125000,
    storages: [s('128 GB', 0, '128 GB', '8 GB'), s('256 GB', 10000, '256 GB', '8 GB'), s('512 GB', 22000, '512 GB', '8 GB')],
    grades: ALL, rating: 4.9, reviews: 76, chip: 'M2 · ProMotion 120Hz', battery: 95,
    features: ['Apple silicon', 'Face ID', 'USB-C', 'Pencil support', '120Hz display'],
    stock: 5, warranty: 12, co2: 140,
  },
  {
    id: 'ipad-air', name: 'iPad Air · 5th gen', brand: 'Apple', cat: 'Tablets', kind: 'tablet', year: 2022,
    colors: ['blue', 'purple', 'silver', 'starlight', 'pink'], price: 56000, retail: 85000,
    storages: [s('64 GB', 0, '64 GB', '8 GB'), s('256 GB', 14000, '256 GB', '8 GB')],
    grades: ALL, rating: 4.8, reviews: 143, chip: 'M1 · 10.9″ Liquid Retina', battery: 95,
    features: ['Apple silicon', 'Touch ID', 'USB-C', 'Pencil support'],
    stock: 9, warranty: 12, co2: 130,
  },
  {
    id: 'ipad10', name: 'iPad · 10th gen', brand: 'Apple', cat: 'Tablets', kind: 'tablet', year: 2022,
    colors: ['silver', 'blue', 'pink'], price: 38500, retail: 62000,
    storages: [s('64 GB', 0, '64 GB', '4 GB'), s('256 GB', 12000, '256 GB', '4 GB')],
    grades: ALL, rating: 4.7, reviews: 189, chip: 'A14 Bionic · USB-C', battery: 94,
    features: ['Touch ID', 'USB-C', 'Pencil support'],
    stock: 14, warranty: 12, co2: 120,
  },
  {
    id: 'tabs9', name: 'Galaxy Tab S9', brand: 'Samsung', cat: 'Tablets', kind: 'tablet', year: 2023,
    colors: ['black', 'silver'], price: 58000, retail: 98000,
    storages: [s('128 GB', 0, '128 GB', '8 GB'), s('256 GB', 9000, '256 GB', '12 GB')],
    grades: ['like-new', 'excellent'], rating: 4.7, reviews: 51, chip: 'Snapdragon 8 Gen 2 · AMOLED', battery: 96,
    features: ['S Pen', 'USB-C', '120Hz display', 'OLED display', 'Fingerprint'],
    stock: 4, warranty: 12, co2: 125,
  },
  // ---------------- Watches
  {
    id: 'awu2', name: 'Apple Watch Ultra 2', brand: 'Apple', cat: 'Watches', kind: 'watch', year: 2023,
    colors: ['titanium'], price: 62000, retail: 105000,
    storages: [s('49 mm', 0)],
    grades: ['like-new', 'excellent'], rating: 4.9, reviews: 48, chip: 'S9 SiP · Titanium · Cellular', battery: 97,
    features: ['Always-on display', 'ECG', 'GPS', 'Cellular', 'Water resistant'],
    stock: 3, warranty: 12, badge: 'Premium', co2: 45,
  },
  {
    id: 'aw9', name: 'Apple Watch Series 9', brand: 'Apple', cat: 'Watches', kind: 'watch', year: 2023,
    colors: ['starlight', 'midnight', 'pink', 'silver'], price: 31500, retail: 52000,
    storages: [s('41 mm', 0), s('45 mm', 3000)],
    grades: ALL, rating: 4.8, reviews: 116, chip: 'S9 SiP · Always-on', battery: 95,
    features: ['Always-on display', 'ECG', 'GPS', 'Water resistant'],
    stock: 8, warranty: 12, co2: 40,
  },
  {
    id: 'gw6', name: 'Galaxy Watch 6', brand: 'Samsung', cat: 'Watches', kind: 'watch', year: 2023,
    colors: ['black', 'silver', 'gold'], price: 18500, retail: 35000,
    storages: [s('40 mm', 0), s('44 mm', 2500)],
    grades: ALL, rating: 4.5, reviews: 67, chip: 'Exynos W930 · Sapphire', battery: 94,
    features: ['Always-on display', 'ECG', 'GPS', 'Water resistant'],
    stock: 7, warranty: 6, co2: 35,
  },
  // ---------------- Audio
  {
    id: 'app2', name: 'AirPods Pro 2', brand: 'Apple', cat: 'Audio', kind: 'buds', year: 2023,
    colors: ['silver'], price: 15500, retail: 29000,
    storages: [s('USB-C', 0), s('Lightning', -1500)],
    grades: ALL, rating: 4.8, reviews: 402, chip: 'H2 · Adaptive ANC', battery: 97,
    features: ['Noise cancelling', 'Spatial audio', 'Wireless charging', 'Water resistant'],
    stock: 20, warranty: 12, badge: 'Hot', co2: 20,
  },
  {
    id: 'apmax', name: 'AirPods Max', brand: 'Apple', cat: 'Audio', kind: 'headphones', year: 2020,
    colors: ['silver', 'blue', 'pink', 'midnight', 'green'], price: 42000, retail: 72000,
    storages: [s('Standard', 0)],
    grades: ALL, rating: 4.7, reviews: 93, chip: 'H1 · Computational audio', battery: 93,
    features: ['Noise cancelling', 'Spatial audio'],
    stock: 5, warranty: 12, co2: 30,
  },
  {
    id: 'xm5', name: 'Sony WH-1000XM5', brand: 'Sony', cat: 'Audio', kind: 'headphones', year: 2022,
    colors: ['black', 'silver'], price: 24500, retail: 45000,
    storages: [s('Standard', 0)],
    grades: ALL, rating: 4.9, reviews: 88, chip: '30h battery · Industry-best ANC', battery: 95,
    features: ['Noise cancelling', 'Fast charging'],
    stock: 9, warranty: 12, co2: 30,
  },
  {
    id: 'gbp2', name: 'Galaxy Buds2 Pro', brand: 'Samsung', cat: 'Audio', kind: 'buds', year: 2022,
    colors: ['black', 'purple', 'silver'], price: 9500, retail: 19000,
    storages: [s('Standard', 0)],
    grades: ['excellent', 'good'], rating: 4.5, reviews: 121, chip: '24-bit Hi-Fi · ANC', battery: 92,
    features: ['Noise cancelling', 'Spatial audio', 'Wireless charging', 'Water resistant'],
    stock: 0, warranty: 6, co2: 18,
  },
];

export const PRODUCTS: Product[] = RAW.map((p) => ({ ...p, tone: p.colors[0] }));

export const CATS: ('All' | Cat)[] = ['All', 'Phones', 'Laptops', 'Tablets', 'Watches', 'Audio'];

export interface Grade {
  id: GradeId;
  label: string;
  mult: number;
  desc: string;
}

export const GRADES: Grade[] = [
  { id: 'like-new', label: 'Like New', mult: 1.1, desc: 'Flawless. Indistinguishable from brand new.' },
  { id: 'excellent', label: 'Excellent', mult: 1, desc: 'Barely-there micro marks. Looks great.' },
  { id: 'good', label: 'Good', mult: 0.9, desc: 'Visible light wear. Works perfectly.' },
];

export const roundPrice = (n: number) => Math.round(n / 100) * 100;

export function registerCustomTone(id: string, label: string, hex: string) {
  BASE_TONE_NAMES[id] = label;
  BASE_TONES[id] = [hex, hex];
}

export const priceFor = (p: Product, storageIdx: number, grade: Grade) => {
  const st = p.storages[storageIdx] ?? p.storages[0] ?? { add: 0 };
  const customTier = p.gradeTiers?.find(
    (gt) =>
      gt.id === grade.id ||
      gt.label.toLowerCase() === grade.label.toLowerCase() ||
      gt.label.toLowerCase().includes(grade.id) ||
      (grade.id === 'like-new' && (gt.label.toLowerCase().includes('like') || gt.label.toLowerCase().includes('pristine'))) ||
      (grade.id === 'excellent' && gt.label.toLowerCase().includes('excellent')) ||
      (grade.id === 'good' && gt.label.toLowerCase().includes('good')),
  );
  if (customTier !== undefined) {
    return {
      price: roundPrice(p.price + st.add + customTier.add),
      retail: roundPrice(p.retail + (st.add + customTier.add) * 1.3),
    };
  }
  return {
    price: roundPrice((p.price + st.add) * grade.mult),
    retail: roundPrice(p.retail + st.add * 1.3),
  };
};

export const lowestPrice = (p: Product) => {
  const g = GRADES.filter((x) => p.grades.includes(x.id));
  const min = Math.min(...g.map((x) => x.mult));
  const minAdd = Math.min(...p.storages.map((x) => x.add));
  return roundPrice((p.price + minAdd) * min);
};

export const discountOf = (p: Product) => Math.round((1 - p.price / p.retail) * 100);

export const taka = (n: number) => `৳${n.toLocaleString('en-IN')}`;

export interface CartItem {
  key: string;
  product: Product;
  grade: Grade;
  storageIdx: number;
  qty: number;
  unit: number;
  plan?: boolean;
}

export const FREE_DELIVERY_AT = 20000;
export const DELIVERY_FEE = 120;

export interface AnnouncementSettings {
  enabled: boolean;
  text: string;
  badgeText?: string;
  highlight?: string;
  theme?: 'sky' | 'emerald' | 'amber' | 'purple' | 'stealth';
  ctaText?: string;
  ctaLink?: string;
  dismissible?: boolean;
}

export const SITE_SETTINGS = {
  announcement: {
    enabled: true,
    text: 'Certified Refurbished. 40-Point Inspection. 12-Month Warranty. Free Delivery nationwide on orders over ৳20,000.',
    badgeText: 'Free Delivery',
    highlight: 'Free Delivery',
    theme: 'sky' as 'sky' | 'emerald' | 'amber' | 'purple' | 'stealth',
    ctaText: 'Claim Offer →',
    ctaLink: '/products',
    dismissible: true,
  } as AnnouncementSettings,
  delivery: {
    fee: 120,
    freeThreshold: 20000,
  },
  contact: {
    whatsapp: '+880 1711 000000',
    phone: '+880 1711 000000',
    email: 'support@reneoo.com',
  },
  hero: {
    tag: 'Certified Refurbished Hardware',
    title: 'Raw Prices. Zero Compromise.',
    subtitle: 'Every device undergoes our 40-point diagnostic lab overhaul, 12-month replacement warranty, and nationwide door delivery.',
  },
};

export type ProductsListener = (products: Product[]) => void;
const productsListeners = new Set<ProductsListener>();

export function subscribeProducts(listener: ProductsListener): () => void {
  productsListeners.add(listener);
  return () => {
    productsListeners.delete(listener);
  };
}

export function notifyProductsChange() {
  for (const listener of productsListeners) {
    try {
      listener([...PRODUCTS]);
    } catch (e) {
      console.error(e);
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('reneoo:products-synced', { detail: [...PRODUCTS] }));
  }
}

export async function syncStorefrontDataFromBackend() {
  if (typeof window === 'undefined') return;

  try {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
    const res = await fetch(`${apiBase}/products`);
    if (res.ok) {
      const json = await res.json();
      const list = json?.data || json;
      if (Array.isArray(list) && list.length > 0) {
        PRODUCTS.length = 0;
        const sortedList = [...list].sort(
          (a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
        );
        for (const item of sortedList) {
          if (item.isPublished !== false) {
            if (Array.isArray(item.customColors)) {
              for (const cc of item.customColors) {
                if (cc && cc.id && cc.label && cc.bg) {
                  registerCustomTone(cc.id, cc.label, cc.bg);
                }
              }
            }
            PRODUCTS.push({
              ...item,
              cat: item.category || item.cat,
              tone: item.colors?.[0] || 'black',
              battery: item.batteryHealth ?? item.battery ?? 95,
              reviews: item.reviewsCount ?? item.reviews ?? 0,
              co2: item.co2Saved ?? item.co2 ?? 65,
              rating: Number(item.rating) || 4.8,
              featuredImage: item.featuredImage,
              galleryImages: item.galleryImages,
              gradeTiers: item.gradeTiers,
              customColors: item.customColors,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
            });
          }
        }
        notifyProductsChange();
      }
    }
  } catch {
    /* fallback */
  }

  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/settings`);
    if (res.ok) {
      const json = await res.json();
      const settings = json?.data || json;
      if (settings) {
        if (settings.announcement) Object.assign(SITE_SETTINGS.announcement, settings.announcement);
        if (settings.delivery) Object.assign(SITE_SETTINGS.delivery, settings.delivery);
        if (settings.contact) Object.assign(SITE_SETTINGS.contact, settings.contact);
        if (settings.hero) Object.assign(SITE_SETTINGS.hero, settings.hero);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('reneoo:settings-synced', { detail: SITE_SETTINGS }));
        }
      }
    }
  } catch {
    /* fallback */
  }

  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/settings/trade-in/models`);
    if (res.ok) {
      const json = await res.json();
      const models = json?.data || json;
      if (Array.isArray(models) && models.length > 0) {
        SELL_MODELS.length = 0;
        for (const m of models) {
          SELL_MODELS.push({
            id: m.id,
            name: m.name,
            brand: m.brand,
            cat: m.category,
            kind: m.kind,
            base: Number(m.basePrice),
            variants: m.variants,
          });
        }
      }
    }
  } catch {
    /* fallback */
  }
}

/* -------------------------------------------------- Sell / Exchange models */
export interface SellModel {
  id: string;
  name: string;
  brand: string;
  cat: Cat;
  kind: Kind;
  base: number;
  variants: { label: string; add: number }[];
}

export const SELL_MODELS: SellModel[] = [
  { id: 'm-ip15pm', name: 'iPhone 15 Pro Max', brand: 'Apple', cat: 'Phones', kind: 'phone', base: 108000, variants: [{ label: '256 GB', add: 0 }, { label: '512 GB', add: 10000 }, { label: '1 TB', add: 20000 }] },
  { id: 'm-ip15p', name: 'iPhone 15 Pro', brand: 'Apple', cat: 'Phones', kind: 'phone', base: 92000, variants: [{ label: '128 GB', add: 0 }, { label: '256 GB', add: 7000 }, { label: '512 GB', add: 15000 }] },
  { id: 'm-ip15', name: 'iPhone 15', brand: 'Apple', cat: 'Phones', kind: 'phone', base: 64000, variants: [{ label: '128 GB', add: 0 }, { label: '256 GB', add: 6000 }] },
  { id: 'm-ip14p', name: 'iPhone 14 Pro', brand: 'Apple', cat: 'Phones', kind: 'phone', base: 68000, variants: [{ label: '128 GB', add: 0 }, { label: '256 GB', add: 6000 }] },
  { id: 'm-ip14', name: 'iPhone 14', brand: 'Apple', cat: 'Phones', kind: 'phone', base: 50000, variants: [{ label: '128 GB', add: 0 }, { label: '256 GB', add: 5000 }] },
  { id: 'm-ip13', name: 'iPhone 13', brand: 'Apple', cat: 'Phones', kind: 'phone', base: 40000, variants: [{ label: '128 GB', add: 0 }, { label: '256 GB', add: 4000 }] },
  { id: 'm-ip12', name: 'iPhone 12', brand: 'Apple', cat: 'Phones', kind: 'phone', base: 27000, variants: [{ label: '64 GB', add: 0 }, { label: '128 GB', add: 3000 }] },
  { id: 'm-ip11', name: 'iPhone 11', brand: 'Apple', cat: 'Phones', kind: 'phone', base: 19000, variants: [{ label: '64 GB', add: 0 }, { label: '128 GB', add: 2500 }] },
  { id: 'm-s24u', name: 'Galaxy S24 Ultra', brand: 'Samsung', cat: 'Phones', kind: 'phone', base: 78000, variants: [{ label: '256 GB', add: 0 }, { label: '512 GB', add: 8000 }] },
  { id: 'm-s23u', name: 'Galaxy S23 Ultra', brand: 'Samsung', cat: 'Phones', kind: 'phone', base: 54000, variants: [{ label: '256 GB', add: 0 }, { label: '512 GB', add: 7000 }] },
  { id: 'm-s23', name: 'Galaxy S23', brand: 'Samsung', cat: 'Phones', kind: 'phone', base: 36000, variants: [{ label: '128 GB', add: 0 }, { label: '256 GB', add: 4000 }] },
  { id: 'm-p8p', name: 'Pixel 8 Pro', brand: 'Google', cat: 'Phones', kind: 'phone', base: 56000, variants: [{ label: '128 GB', add: 0 }, { label: '256 GB', add: 5000 }] },
  { id: 'm-op12', name: 'OnePlus 12', brand: 'OnePlus', cat: 'Phones', kind: 'phone', base: 48000, variants: [{ label: '256 GB', add: 0 }, { label: '512 GB', add: 6000 }] },
  { id: 'm-mbam2', name: 'MacBook Air M2', brand: 'Apple', cat: 'Laptops', kind: 'laptop', base: 74000, variants: [{ label: '8 / 256 GB', add: 0 }, { label: '8 / 512 GB', add: 9000 }, { label: '16 / 512 GB', add: 18000 }] },
  { id: 'm-mbam1', name: 'MacBook Air M1', brand: 'Apple', cat: 'Laptops', kind: 'laptop', base: 52000, variants: [{ label: '8 / 256 GB', add: 0 }, { label: '16 / 512 GB', add: 14000 }] },
  { id: 'm-mbp14', name: 'MacBook Pro 14″ M1 Pro', brand: 'Apple', cat: 'Laptops', kind: 'laptop', base: 118000, variants: [{ label: '16 / 512 GB', add: 0 }, { label: '16 / 1 TB', add: 14000 }] },
  { id: 'm-xps', name: 'Dell XPS 13', brand: 'Dell', cat: 'Laptops', kind: 'laptop', base: 58000, variants: [{ label: '16 / 512 GB', add: 0 }] },
  { id: 'm-ipadpro', name: 'iPad Pro 11″ M2', brand: 'Apple', cat: 'Tablets', kind: 'tablet', base: 64000, variants: [{ label: '128 GB', add: 0 }, { label: '256 GB', add: 7000 }] },
  { id: 'm-ipadair', name: 'iPad Air · 5th gen', brand: 'Apple', cat: 'Tablets', kind: 'tablet', base: 42000, variants: [{ label: '64 GB', add: 0 }, { label: '256 GB', add: 9000 }] },
  { id: 'm-ipad10', name: 'iPad · 10th gen', brand: 'Apple', cat: 'Tablets', kind: 'tablet', base: 29000, variants: [{ label: '64 GB', add: 0 }, { label: '256 GB', add: 8000 }] },
  { id: 'm-aw9', name: 'Apple Watch Series 9', brand: 'Apple', cat: 'Watches', kind: 'watch', base: 23000, variants: [{ label: '41 mm', add: 0 }, { label: '45 mm', add: 2000 }] },
  { id: 'm-awu', name: 'Apple Watch Ultra', brand: 'Apple', cat: 'Watches', kind: 'watch', base: 46000, variants: [{ label: '49 mm', add: 0 }] },
  { id: 'm-app2', name: 'AirPods Pro 2', brand: 'Apple', cat: 'Audio', kind: 'buds', base: 11000, variants: [{ label: 'USB-C', add: 0 }, { label: 'Lightning', add: -1000 }] },
  { id: 'm-xm5', name: 'Sony WH-1000XM5', brand: 'Sony', cat: 'Audio', kind: 'headphones', base: 17000, variants: [{ label: 'Standard', add: 0 }] },
];
