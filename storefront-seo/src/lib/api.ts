import { Product, BlogPost } from './types';

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3002';

export const SITE_NAME =
  process.env.NEXT_PUBLIC_SITE_NAME || 'Reneoo Select';

export const SITE_TAGLINE =
  process.env.NEXT_PUBLIC_SITE_TAGLINE ||
  'Certified Refurbished Apple & Flagship Tech';

async function unwrap<T>(res: Response): Promise<T | null> {
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  if (!json) return null;
  return (json.data !== undefined ? json.data : json) as T;
}

export async function fetchProducts(revalidate = 60): Promise<Product[]> {
  try {
    const res = await fetch(`${API_URL}/products`, {
      next: { revalidate },
    });
    const data = await unwrap<Product[]>(res);
    return Array.isArray(data) ? data.filter((p) => p.isPublished !== false) : [];
  } catch {
    return [];
  }
}

export async function fetchProductById(
  id: string,
  revalidate = 60,
): Promise<Product | null> {
  try {
    const res = await fetch(`${API_URL}/products/${encodeURIComponent(id)}`, {
      next: { revalidate },
    });
    return await unwrap<Product>(res);
  } catch {
    return null;
  }
}

export async function fetchBlogPosts(revalidate = 120): Promise<BlogPost[]> {
  try {
    const res = await fetch(`${API_URL}/blog?published=true`, {
      next: { revalidate },
    });
    const data = await unwrap<BlogPost[]>(res);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function fetchBlogBySlug(
  slug: string,
  revalidate = 120,
): Promise<BlogPost | null> {
  try {
    const res = await fetch(`${API_URL}/blog/${encodeURIComponent(slug)}`, {
      next: { revalidate },
    });
    return await unwrap<BlogPost>(res);
  } catch {
    return null;
  }
}

export async function fetchAnnouncement(): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/settings/announcement`, {
      next: { revalidate: 120 },
    });
    const data = await unwrap<{ text?: string; value?: string } | string>(res);
    if (typeof data === 'string') return data;
    return data?.text || data?.value || null;
  } catch {
    return null;
  }
}

export function formatBDT(amount: number): string {
  return `৳${Math.round(amount || 0).toLocaleString('en-IN')}`;
}

export function getProductImage(product: Product): string {
  if (product.featuredImage) return product.featuredImage;
  if (product.galleryImages && product.galleryImages.length > 0) {
    return product.galleryImages[0];
  }
  return 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80';
}

export function slugifyCategory(cat: string): string {
  return cat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
