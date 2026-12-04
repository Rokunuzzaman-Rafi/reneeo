import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { fetchProducts, SITE_NAME, SITE_URL, slugifyCategory } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';

export const metadata: Metadata = {
  title: 'All Certified Devices',
  description:
    'Browse 40-point inspected, warranty-backed refurbished iPhones, MacBooks, iPads, and flagship gadgets.',
  alternates: { canonical: `${SITE_URL}/products` },
};

export const revalidate = 60;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; brand?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || '').trim().toLowerCase();
  const brandFilter = sp.brand || '';
  const sort = sp.sort || 'featured';

  const allProducts = await fetchProducts(60);
  const categories = Array.from(new Set(allProducts.map((p) => p.category).filter(Boolean)));
  const brands = Array.from(new Set(allProducts.map((p) => p.brand).filter(Boolean)));

  let filtered = allProducts.filter((p) => {
    if (brandFilter && p.brand.toLowerCase() !== brandFilter.toLowerCase()) return false;
    if (q) {
      const hay = `${p.name} ${p.brand} ${p.category} ${p.chip || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (sort === 'price_asc') {
    filtered = [...filtered].sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    filtered = [...filtered].sort((a, b) => b.price - a.price);
  } else if (sort === 'rating') {
    filtered = [...filtered].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <nav aria-label="Breadcrumb" className="text-xs text-slate-500 mb-2">
            <Link href="/" className="hover:text-slate-900">Home</Link> /{' '}
            <span className="font-semibold text-slate-900">All Devices</span>
          </nav>
          <h1 className="text-3xl font-black tracking-tight text-slate-950">
            {q ? `Search: "${sp.q}"` : `Certified Devices Catalog`}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Showing {filtered.length} verified devices at {SITE_NAME}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href={`/products?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(brandFilter ? { brand: brandFilter } : {}), sort: 'price_asc' })}`}
            className={`px-3 py-1.5 rounded-xl font-bold border ${sort === 'price_asc' ? 'bg-slate-950 text-white border-slate-950' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            Price: Low to High
          </Link>
          <Link
            href={`/products?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(brandFilter ? { brand: brandFilter } : {}), sort: 'price_desc' })}`}
            className={`px-3 py-1.5 rounded-xl font-bold border ${sort === 'price_desc' ? 'bg-slate-950 text-white border-slate-950' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            Price: High to Low
          </Link>
          <Link
            href={`/products?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(brandFilter ? { brand: brandFilter } : {}), sort: 'rating' })}`}
            className={`px-3 py-1.5 rounded-xl font-bold border ${sort === 'rating' ? 'bg-slate-950 text-white border-slate-950' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            Top Rated
          </Link>
        </div>
      </div>

      {/* Category & Brand Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/products"
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${!brandFilter && !q ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
        >
          All ({allProducts.length})
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat}
            href={`/category/${slugifyCategory(cat)}`}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-emerald-500"
          >
            {cat}
          </Link>
        ))}
        {brands.map((b) => (
          <Link
            key={b}
            href={`/products?brand=${encodeURIComponent(b)}`}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${brandFilter === b ? 'bg-slate-950 text-white border-slate-950' : 'bg-slate-100 border-transparent text-slate-700 hover:bg-slate-200'}`}
          >
            {b}
          </Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-16 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
          <p className="font-bold text-slate-700">No devices match your current filter.</p>
          <Link href="/products" className="inline-block text-xs font-bold text-emerald-700 hover:underline">
            Reset Filters &rarr;
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
