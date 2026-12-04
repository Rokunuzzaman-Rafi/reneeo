export interface StorageOption {
  add: number;
  ram?: string;
  label?: string;
  storage?: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  kind: string;
  year?: number;
  colors: string[];
  price: number;
  retail?: number;
  storages: StorageOption[];
  grades: string[];
  rating?: string | number;
  reviewsCount?: number;
  chip?: string;
  serialNumber?: string;
  batteryHealth?: number;
  features?: string[];
  stock: number;
  warranty?: number;
  badge?: string | null;
  co2Saved?: number;
  featuredImage?: string | null;
  galleryImages?: string[] | null;
  description?: string | null;
  tagline?: string | null;
  box?: string[] | null;
  specs?: Record<string, string> | null;
  isPublished?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  content?: string;
  coverImage?: string;
  category?: string;
  author?: string;
  readTime?: string;
  publishedAt?: string;
  createdAt?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  brand: string;
  kind: string;
  tone: string;
  grade: string;
  variant: string;
  quantity: number;
  unitPrice: number;
  retailPrice?: number;
  warrantyMonths?: number;
  co2Saved?: number;
  image?: string | null;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
}
