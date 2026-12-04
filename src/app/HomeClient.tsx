'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRoute, Link } from '@/router';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/store';
import { Hero } from '@/components/Hero';
import { Shop } from '@/components/Shop';
import {
  Brands,
  Compare,
  Cta,
  Faq,
  Inspection,
  Reviews,
  ServicesTeaser,
  Stats,
  Why,
} from '@/components/Sections';
import { JournalSection, BlogPage } from '@/views/Blog';
import { ServicingPage } from '@/views/Servicing';
import { ExchangePage } from '@/views/Exchange';
import { ProductsPage } from '@/views/Products';
import { ProductPage } from '@/views/Product';
import { LoginPage } from '@/views/Login';
import { DashboardPage, OrdersPage, AccountDetailsPage } from '@/views/Account';
import { ArticlePage } from '@/views/Article';
import { PRODUCTS, type Product } from '@/data';
import { bySlug, type Post, mapBackendArticleToPost } from '@/blog';

function ClientArticleLoader({ slug }: { slug: string }) {
  const [post, setPost] = useState<Post | null>(() => bySlug(slug) || null);
  const [loading, setLoading] = useState(!post);

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/blog/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const item = json.data || json;
        if (item && item.slug) {
          setPost(mapBackendArticleToPost(item));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  return post ? <ArticlePage key={post.slug} p={post} /> : <NotFound />;
}

function ClientProductLoader({
  id,
  onAdd,
  onBuyNow,
  likes,
  toggleLike,
}: {
  id: string;
  onAdd: any;
  onBuyNow: any;
  likes: Set<string>;
  toggleLike: (id: string) => void;
}) {
  const [product, setProduct] = useState<Product | null>(() => PRODUCTS.find((x) => x.id === id) || null);
  const [loading, setLoading] = useState(!product);

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/products/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const item = json.data || json;
        if (item && item.id) {
          const mapped: Product = {
            ...item,
            cat: item.category || item.cat || 'Phones',
            tone: item.colors?.[0] || 'black',
            battery: item.batteryHealth ?? item.battery ?? 95,
            reviews: item.reviewsCount ?? item.reviews ?? 0,
            co2: item.co2Saved ?? item.co2 ?? 65,
            rating: Number(item.rating) || 4.8,
            colors: Array.isArray(item.colors) && item.colors.length > 0 ? item.colors : ['black', 'silver'],
            grades: Array.isArray(item.grades) && item.grades.length > 0 ? item.grades : ['like-new', 'excellent', 'good'],
            storages:
              Array.isArray(item.storages) && item.storages.length > 0
                ? item.storages
                : [{ label: 'Standard', add: 0, storage: '256 GB', ram: '8 GB' }],
            features: Array.isArray(item.features) ? item.features : [],
          };
          setProduct(mapped);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-zinc-400">
        Loading certified device...
      </div>
    );
  }
  if (!product) return <NotFound />;
  return (
    <ProductPage
      key={product.id}
      p={product}
      onAdd={onAdd}
      onBuyNow={onBuyNow}
      likes={likes}
      toggleLike={toggleLike}
    />
  );
}

function NotFound() {
  return (
    <div className="page-in grid min-h-[80vh] place-items-center px-5 pt-24 text-center">
      <div>
        <p className="text-gradient text-8xl font-semibold">404</p>
        <p className="mt-4 text-xl">This page took a different route.</p>
        <Link to="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-white px-6 text-sm font-medium text-black">
          Back home
        </Link>
      </div>
    </div>
  );
}

export function HomeClient() {
  const { path, query } = useRoute();
  const { add, buyNow, likes, toggleLike, reorder } = useCart();
  const { user } = useStore();

  let page: ReactNode;

  if (path === '/' || path === '') {
    page = (
      <div className="page-in">
        <Hero />
        <Brands />
        <Shop onAdd={add} likes={likes} toggleLike={toggleLike} />
        <Stats />
        <Why />
        <Inspection />
        <ServicesTeaser />
        <Compare />
        <Reviews />
        <JournalSection />
        <Faq />
        <Cta />
      </div>
    );
  } else if (path === '/products') {
    page = <ProductsPage key={query.toString()} query={query} onAdd={add} likes={likes} toggleLike={toggleLike} />;
  } else if (path.startsWith('/product/')) {
    const id = path.slice('/product/'.length);
    page = <ClientProductLoader key={id} id={id} onAdd={add} onBuyNow={buyNow} likes={likes} toggleLike={toggleLike} />;
  } else if (path === '/servicing') {
    page = <ServicingPage />;
  } else if (path === '/exchange') {
    page = <ExchangePage />;
  } else if (path === '/blog') {
    page = <BlogPage key={query.toString()} query={query} />;
  } else if (path.startsWith('/blog/')) {
    const slug = path.slice('/blog/'.length);
    page = <ClientArticleLoader key={slug} slug={slug} />;
  } else if (path === '/login') {
    page = <LoginPage key="login" next={query.get('next') ?? undefined} initialMode={query.get('mode') === 'signup' ? 'signup' : 'login'} />;
  } else if (path === '/account' || path.startsWith('/account/')) {
    if (!user) page = <LoginPage key="gate" next={path} />;
    else if (path === '/account') page = <DashboardPage likes={likes} toggleLike={toggleLike} />;
    else if (path === '/account/orders') page = <OrdersPage onReorder={reorder} />;
    else if (path === '/account/details') page = <AccountDetailsPage initial={query.get('tab') ?? undefined} />;
    else page = <NotFound />;
  } else {
    page = <NotFound />;
  }

  return page;
}
