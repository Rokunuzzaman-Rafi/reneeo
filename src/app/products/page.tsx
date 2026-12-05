import type { Metadata } from 'next';
import { ProductsClient } from './ProductsClient';
import { PRODUCTS, registerCustomTone, type Product } from '@/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop Certified Refurbished Devices — iPhones, MacBooks, iPads',
  description:
    'Browse our full catalog of certified refurbished tech in Bangladesh. Filter by grade (Pristine, Excellent, Good), category, price, and specs. 40-point inspection included.',
  alternates: {
    canonical: 'https://reneoo.com/products',
  },
  openGraph: {
    title: 'Shop Certified Refurbished Devices — Reneoo',
    description:
      'Pristine, Excellent & Good condition iPhones, MacBooks, iPads, and audio gear with warranty.',
    url: 'https://reneoo.com/products',
  },
};

async function getLiveProducts(): Promise<Product[]> {
  try {
    const apiBase = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
    const res = await fetch(`${apiBase}/products`, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      const list = json.data || json;
      if (Array.isArray(list) && list.length > 0) {
        for (const item of list) {
          if (Array.isArray(item.customColors)) {
            for (const cc of item.customColors) {
              if (cc && cc.id && cc.label && cc.bg) {
                registerCustomTone(cc.id, cc.label, cc.bg);
              }
            }
          }
        }
        return list
          .filter((p: any) => p.isPublished !== false)
          .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
          .map((p: any) => ({
            ...p,
            cat: p.category || p.cat || 'Phones',
            tone: p.colors?.[0] || 'black',
            battery: p.batteryHealth ?? p.battery ?? 95,
            reviews: p.reviewsCount ?? p.reviews ?? 0,
            co2: p.co2Saved ?? p.co2 ?? 65,
            rating: Number(p.rating) || 4.8,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
            colors: Array.isArray(p.colors) && p.colors.length > 0 ? p.colors : ['black', 'silver'],
            grades: Array.isArray(p.grades) && p.grades.length > 0 ? p.grades : ['like-new', 'excellent', 'good'],
            storages:
              Array.isArray(p.storages) && p.storages.length > 0
                ? p.storages
                : [{ label: 'Standard', add: 0, storage: '256 GB', ram: '8 GB' }],
            features: Array.isArray(p.features) ? p.features : [],
          }));
      }
    }
  } catch {}
  return PRODUCTS;
}

export default async function ProductsRoute() {
  const initialProducts = await getLiveProducts();
  return <ProductsClient initialProducts={initialProducts} />;
}
