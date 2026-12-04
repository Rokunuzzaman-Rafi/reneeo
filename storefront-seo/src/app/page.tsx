import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { fetchProducts, fetchBlogPosts, slugifyCategory, getProductImage } from '@/lib/api';
import { HeroShowcase } from '@/components/HeroShowcase';
import { ProductCard } from '@/components/ProductCard';
import { Reveal } from '@/components/Reveal';
import { CareLabBento } from '@/components/CareLabBento';
import { GradeExplorer } from '@/components/GradeExplorer';

export const revalidate = 60;

export default async function HomePage() {
  const [products, posts] = await Promise.all([
    fetchProducts(60),
    fetchBlogPosts(120),
  ]);

  const collection = products.slice(0, 8);
  const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
  const showcaseSecond = products[1] || products[0];
  const latestPosts = posts.slice(0, 3);

  return (
    <div className="space-y-24 pb-12">
      {/* 1. LUXURY MINIMAL HERO SHOWCASE */}
      <HeroShowcase products={products} />

      {/* 2. APPLE-STYLE INTERACTIVE 40-POINT CARE LAB BENTO */}
      <div id="care-lab">
        <Reveal>
          <CareLabBento />
        </Reveal>
      </div>

      {/* 3. ARCHITECTURAL COMPOSITION & FEATURE CALLOUT CARD */}
      <Reveal>
        <section id="composition" className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              {showcaseSecond && (
                <div className="aspect-[4/5] rounded-[32px] bg-[#f5f6f8] border border-slate-200/70 overflow-hidden relative group">
                  <img
                    src={getProductImage(showcaseSecond)}
                    alt={showcaseSecond.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-4">
                <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-light tracking-[-0.03em] text-[#0a0a0a] leading-[1.15]">
                  A radically original <br />
                  composition.
                </h2>
                <p className="text-sm sm:text-base text-slate-500 font-light max-w-xl leading-relaxed">
                  Every device passes our 40-point Care Lab protocol — verifying TrueTone calibration,
                  Face ID sensors, chassis tolerances, and genuine battery cycle longevity before it
                  ever reaches your hands.
                </p>
              </div>

              {/* Soft Lavender-Mist Callout Card */}
              <div className="rounded-[28px] bg-[#eef0fb] p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:shadow-md transition-shadow duration-500">
                <div className="space-y-4 max-w-md">
                  <h3 className="text-2xl font-normal tracking-tight text-[#0a0a0a]">
                    40-Point Standard
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 font-light leading-relaxed">
                    Authenticated pre-owned hardware backed by up to 24-month warranty and 7-day
                    instant replacement from our Dhanmondi Central Hub.
                  </p>

                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 group pt-1"
                  >
                    <span className="px-5 py-2.5 rounded-full border border-[#0a0a0a] text-xs font-medium text-[#0a0a0a] group-hover:bg-[#0a0a0a] group-hover:text-white transition-colors">
                      Learn More
                    </span>
                    <span className="w-9 h-9 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                      <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </span>
                  </Link>
                </div>

                <div className="flex sm:flex-col items-center gap-3 shrink-0">
                  <div className="flex -space-x-2 sm:space-x-0 sm:-space-y-2 sm:flex-col">
                    <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#eef0fb]">
                      4.9
                    </div>
                    <div className="w-9 h-9 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#eef0fb]">
                      98%
                    </div>
                    <div className="w-9 h-9 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#eef0fb]">
                      Lab
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600">Reviews</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* 4. INTERACTIVE COSMETIC GRADE EXPLORER */}
      <Reveal>
        <GradeExplorer />
      </Reveal>

      {/* 5. MINIMALIST CATEGORY STRIP */}
      {categories.length > 0 && (
        <Reveal>
          <section className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex items-end justify-between border-b border-slate-200 pb-4 mb-6">
              <h2 className="text-xl font-normal tracking-tight text-[#0a0a0a]">
                Browse Categories
              </h2>
              <Link href="/products" className="text-xs font-medium text-slate-500 hover:text-[#0a0a0a]">
                View all &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {categories.map((cat) => {
                const count = products.filter((p) => p.category === cat).length;
                return (
                  <Link
                    key={cat}
                    href={`/category/${slugifyCategory(cat)}`}
                    className="group p-5 rounded-2xl bg-[#f8f9fb] border border-slate-200/70 hover:border-[#0a0a0a] hover:-translate-y-0.5 transition-all duration-300 flex items-center justify-between"
                  >
                    <div>
                      <h3 className="font-medium text-sm text-[#0a0a0a]">{cat}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">{count} models</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 group-hover:text-[#0a0a0a] transition-all" />
                  </Link>
                );
              })}
            </div>
          </section>
        </Reveal>
      )}

      {/* 6. CURATED COLLECTION GRID */}
      <Reveal>
        <section id="collection" className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-end justify-between border-b border-slate-200 pb-4 mb-8">
            <div>
              <h2 className="text-2xl font-light tracking-tight text-[#0a0a0a]">
                Curated Collection
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Live inventory synchronized with Central Hub
              </p>
            </div>
            <Link
              href="/products"
              className="text-xs font-medium px-4 py-2 border border-[#0a0a0a] text-[#0a0a0a] hover:bg-[#0a0a0a] hover:text-white transition-colors"
            >
              All {products.length} Devices
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {collection.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </Reveal>

      {/* 7. EDITORIAL JOURNAL */}
      {latestPosts.length > 0 && (
        <Reveal>
          <section className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex items-end justify-between border-b border-slate-200 pb-4 mb-8">
              <h2 className="text-2xl font-light tracking-tight text-[#0a0a0a]">
                Lab Journal
              </h2>
              <Link href="/journal" className="text-xs font-medium text-slate-500 hover:text-[#0a0a0a]">
                All notes &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestPosts.map((post) => (
                <article
                  key={post.id}
                  className="group p-6 rounded-2xl bg-[#f8f9fb] border border-slate-200/70 hover:border-[#0a0a0a]/40 hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    {post.category && (
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                        {post.category}
                      </span>
                    )}
                    <Link href={`/journal/${encodeURIComponent(post.slug)}`}>
                      <h3 className="font-medium text-base text-[#0a0a0a] group-hover:underline">
                        {post.title}
                      </h3>
                    </Link>
                    {post.excerpt && (
                      <p className="text-xs text-slate-500 font-light line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/journal/${encodeURIComponent(post.slug)}`}
                    className="text-xs font-medium text-[#0a0a0a] inline-flex items-center gap-1"
                  >
                    <span>Read</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </article>
              ))}
            </div>
          </section>
        </Reveal>
      )}
    </div>
  );
}
