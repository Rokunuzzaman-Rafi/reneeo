'use client';

import { useEffect, useMemo, useState } from 'react';
import { CATS, PRODUCTS, subscribeProducts, type Cat, type Product } from '../data';
import { Link } from '../router';
import { ProductCard, type AddFn } from './ProductCard';
import { Icon, Reveal, SectionHead } from './ui';

const CAT_ICON: Record<string, string> = {
  All: 'sparkle',
  Phones: 'phone',
  Laptops: 'laptop',
  Tablets: 'tablet',
  Watches: 'watch',
  Audio: 'headphones',
};

/** Home page featured preview — full catalogue lives on /products */
export function Shop({
  onAdd,
  likes,
  toggleLike,
}: {
  onAdd: AddFn;
  likes: Set<string>;
  toggleLike: (id: string) => void;
}) {
  const [items, setItems] = useState<Product[]>(() => [...PRODUCTS]);
  const [cat, setCat] = useState<'All' | Cat>('All');

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/products`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const list = json.data || json;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list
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
              featuredImage: p.featuredImage,
              galleryImages: p.galleryImages,
              createdAt: p.createdAt,
              updatedAt: p.updatedAt,
            }));
          setItems(mapped);
        }
      })
      .catch(() => {});

    const unsub = subscribeProducts((live) => {
      if (active && Array.isArray(live) && live.length > 0) {
        setItems([...live]);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const list = useMemo(
    () =>
      items
        .filter((p) => p.stock > 0 && (cat === 'All' || p.cat === cat))
        .sort((a, b) => {
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          if (timeB !== timeA) return timeB - timeA;
          return b.reviews * b.rating - a.reviews * a.rating;
        })
        .slice(0, 6),
    [items, cat],
  );

  return (
    <section id="shop" className="relative scroll-mt-20 px-5 py-28 sm:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow="Featured"
          title={
            <>
              Flagship quality.
              <br />
              <span className="text-silver">Fraction of the price.</span>
            </>
          }
          sub="Our most-loved devices right now. Choose condition, colour and storage — the price updates live."
        />

        <Reveal>
          <div className="no-scrollbar -mx-5 mb-10 flex justify-start gap-2 overflow-x-auto px-5 pb-1 sm:justify-center">
            {CATS.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-300 ${
                  cat === c
                    ? 'bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.25)]'
                    : 'glass text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon name={CAT_ICON[c]} className="h-4 w-4" />
                {c}
              </button>
            ))}
          </div>
        </Reveal>

        <div key={cat} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => (
            <ProductCard
              key={p.id}
              p={p}
              index={i}
              liked={likes.has(p.id)}
              onLike={() => toggleLike(p.id)}
              onAdd={onAdd}
            />
          ))}
        </div>

        <div className="mt-14 text-center">
          <Link
            to={cat === 'All' ? '/products' : `/products?cat=${cat}`}
            className="group glass inline-flex h-14 items-center gap-2 rounded-full px-8 text-[15px] font-medium text-white transition hover:bg-white/10"
          >
            View all {cat === 'All' ? 'products' : cat.toLowerCase()}
            <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
