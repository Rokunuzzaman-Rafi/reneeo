import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Star, CheckCircle2 } from 'lucide-react';
import {
  fetchProductById,
  getProductImage,
  SITE_NAME,
  SITE_URL,
  slugifyCategory,
} from '@/lib/api';
import { ProductConfigurator } from '@/components/ProductConfigurator';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await fetchProductById(id, 60);
  if (!product) {
    return { title: 'Device Not Found' };
  }

  const image = getProductImage(product);
  const title = `${product.brand} ${product.name} (${product.warranty || 12}m Warranty)`;
  const description =
    product.description ||
    `Buy certified refurbished ${product.brand} ${product.name} starting at ৳${product.price.toLocaleString('en-IN')}. 40-point lab verified with ${product.batteryHealth || 90}%+ battery health at ${SITE_NAME}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/products/${encodeURIComponent(product.id)}`,
      images: image.startsWith('http') ? [{ url: image, alt: product.name }] : undefined,
    },
    alternates: {
      canonical: `${SITE_URL}/products/${encodeURIComponent(product.id)}`,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await fetchProductById(id, 60);
  if (!product) notFound();

  const mainImage = getProductImage(product);
  const gallery = [mainImage, ...(product.galleryImages || [])].filter(
    (v, i, a) => v && a.indexOf(v) === i,
  );

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${product.brand} ${product.name}`,
    image: gallery.filter((g) => g.startsWith('http')),
    description:
      product.description ||
      `40-point lab certified refurbished ${product.brand} ${product.name} with ${product.warranty || 12}-month warranty.`,
    brand: { '@type': 'Brand', name: product.brand },
    sku: product.serialNumber || product.id,
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products/${encodeURIComponent(product.id)}`,
      priceCurrency: 'BDT',
      price: product.price,
      itemCondition: 'https://schema.org/RefurbishedCondition',
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/PreOrder',
    },
    ...(product.rating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(product.rating),
            reviewCount: product.reviewsCount || 24,
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.category,
        item: `${SITE_URL}/category/${slugifyCategory(product.category)}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `${SITE_URL}/products/${encodeURIComponent(product.id)}`,
      },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900">Home</Link> /{' '}
        <Link href={`/category/${slugifyCategory(product.category)}`} className="hover:text-slate-900">
          {product.category}
        </Link>{' '}
        / <span className="font-semibold text-slate-900">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Product Media */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square rounded-3xl bg-white border border-slate-200 overflow-hidden">
            <img
              src={mainImage}
              alt={`${product.brand} ${product.name}`}
              className="w-full h-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {gallery.slice(0, 4).map((img, i) => (
                <div key={i} className="aspect-square rounded-2xl border border-slate-200 overflow-hidden bg-white">
                  <img src={img} alt={`${product.name} view ${i + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Details & Configurator */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-2.5 text-xs font-bold text-emerald-700">
              <span>{product.brand}</span>
              <span>&bull;</span>
              <span>{product.stock > 0 ? `${product.stock} Units Ready` : 'Pre-Order'}</span>
              {product.rating && (
                <>
                  <span>&bull;</span>
                  <span className="inline-flex items-center gap-1 text-slate-800">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {product.rating} ({product.reviewsCount || 0} reviews)
                  </span>
                </>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 mt-2">
              {product.name}
            </h1>
            {product.chip && (
              <p className="text-sm font-medium text-slate-500 mt-1">{product.chip}</p>
            )}
          </div>

          <ProductConfigurator product={product} />

          {product.description && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <h2 className="text-sm font-bold text-slate-950">Device Overview</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>
            </div>
          )}

          {product.features && product.features.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <h2 className="text-sm font-bold text-slate-950">Verified Highlights</h2>
              <ul className="grid grid-cols-2 gap-2 text-xs text-slate-700 font-medium">
                {product.features.map((f) => (
                  <li key={f} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
