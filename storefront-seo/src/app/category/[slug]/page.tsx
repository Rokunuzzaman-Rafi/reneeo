import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { fetchProducts, SITE_NAME, SITE_URL, slugifyCategory } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    title: `Certified Refurbished ${label}`,
    description: `Shop lab-verified refurbished ${label} with battery health guarantee and up to 24-month warranty at ${SITE_NAME}.`,
    alternates: { canonical: `${SITE_URL}/category/${slug}` },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const products = await fetchProducts(60);
  const matched = products.filter((p) => slugifyCategory(p.category) === slug.toLowerCase());
  const displayName =
    matched[0]?.category ||
    slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Devices', item: `${SITE_URL}/products` },
      { '@type': 'ListItem', position: 3, name: displayName, item: `${SITE_URL}/category/${slug}` },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="border-b border-slate-200 pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 mb-2">
          <Link href="/" className="hover:text-slate-900">Home</Link> /{' '}
          <Link href="/products" className="hover:text-slate-900">Devices</Link> /{' '}
          <span className="font-semibold text-slate-900">{displayName}</span>
        </nav>
        <h1 className="text-3xl font-black tracking-tight text-slate-950">
          Certified {displayName}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {matched.length} lab-tested {displayName.toLowerCase()} in stock
        </p>
      </div>

      {matched.length === 0 ? (
        <div className="p-16 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
          <p className="font-bold text-slate-700">No devices currently listed in this category.</p>
          <Link href="/products" className="inline-block text-xs font-bold text-emerald-700 hover:underline">
            Browse All Devices &rarr;
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {matched.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
