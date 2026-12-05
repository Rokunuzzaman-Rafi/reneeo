import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PRODUCTS, lowestPrice, priceFor, GRADES, type Product } from '@/data';
import { detailFor } from '@/productDetails';
import { ProductClient } from './ProductClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

async function fetchLiveProduct(id: string): Promise<Product | null> {
  let product = PRODUCTS.find((x) => x.id === id) || null;
  try {
    const apiBase = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
    const res = await fetch(`${apiBase}/products/${id}`, { cache: 'no-store' });
    if (res.ok) {
      const live = await res.json();
      const item = live?.data || live;
      if (item && item.id) {
        return {
          ...(product || {}),
          ...item,
          cat: item.category || item.cat || product?.cat || 'Phones',
          tone: item.colors?.[0] || product?.tone || 'black',
          battery: item.batteryHealth ?? item.battery ?? product?.battery ?? 95,
          reviews: item.reviewsCount ?? item.reviews ?? product?.reviews ?? 0,
          co2: item.co2Saved ?? item.co2 ?? product?.co2 ?? 65,
          rating: Number(item.rating) || product?.rating || 4.8,
          featuredImage: item.featuredImage || product?.featuredImage,
          galleryImages: item.galleryImages || product?.galleryImages || (item.featuredImage ? [item.featuredImage] : []),
          box: item.box || product?.box,
          tagline: item.tagline || product?.tagline,
          description: item.description || product?.description,
          specs: item.specs || product?.specs,
          features: item.features || product?.features || [],
          warranty: item.warranty ?? product?.warranty ?? 12,
          chip: item.chip || product?.chip || '',
          gradeTiers: item.gradeTiers || product?.gradeTiers,
          customColors: item.customColors || product?.customColors,
        } as Product;
      }
    }
  } catch {
    /* fallback to PRODUCTS */
  }
  return product;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await fetchLiveProduct(id);
  if (!p) return { title: 'Product Not Found — Reneoo' };

  const detail = detailFor(p);
  const minPrice = lowestPrice(p);
  const title = `${p.name} — Certified Refurbished | Reneoo`;
  const description = `${detail.tagline}. Certified refurbished with 40-point inspection, up to ${p.warranty || 12}-month warranty, and ${p.storages
    .map((s) => s.label)
    .join('/')} storage. Starting from ৳${minPrice.toLocaleString('en-IN')}.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://reneoo.com/product/${p.id}`,
    },
    openGraph: {
      title,
      description,
      url: `https://reneoo.com/product/${p.id}`,
      type: 'website',
      images: p.featuredImage ? [{ url: p.featuredImage }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: p.featuredImage ? [p.featuredImage] : [],
    },
  };
}

export default async function ProductRoute({ params }: Props) {
  const { id } = await params;
  const product = await fetchLiveProduct(id);

  if (!product) notFound();

  const detail = detailFor(product);
  const minPrice = lowestPrice(product);
  const topGrade = GRADES.find((g) => product.grades.includes(g.id)) ?? GRADES[0];
  const maxPrice = priceFor(product, product.storages.length - 1, topGrade).price;

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: detail.tagline,
    brand: {
      '@type': 'Brand',
      name: product.brand,
    },
    image: product.featuredImage || undefined,
    category: product.cat,
    itemCondition: 'https://schema.org/RefurbishedCondition',
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'BDT',
      lowPrice: minPrice,
      highPrice: maxPrice,
      offerCount: product.storages.length * product.grades.length,
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/PreOrder',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <ProductClient product={product} />
    </>
  );
}
