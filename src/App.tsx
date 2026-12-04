import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { GRADES, PRODUCTS, TONE_NAMES, priceFor, roundPrice, type CartItem } from './data';
import { useRoute, Link } from './router';
import { StoreProvider, useStore, type Order, type Toast } from './store';
import { PreorderProvider } from './components/Preorder';
import type { AddFn } from './components/ProductCard';
import { Nav } from './components/Nav';
import { Assistant } from './components/Assistant';
import { Hero } from './components/Hero';
import { Shop } from './components/Shop';
import { CartDrawer } from './components/Cart';
import { Brands, Compare, Cta, Faq, Footer, Inspection, Reviews, ServicesTeaser, Stats, Why } from './components/Sections';
import { Icon } from './components/ui';
import { ProductsPage } from './views/Products';
import { ProductPage } from './views/Product';
import { ServicingPage } from './views/Servicing';
import { ExchangePage } from './views/Exchange';
import { LoginPage } from './views/Login';
import { AccountDetailsPage, DashboardPage, OrdersPage } from './views/Account';
import { BlogPage, JournalSection } from './views/Blog';
import { ArticlePage } from './views/Article';
import { bySlug } from './blog';

const TITLES: Record<string, string> = {
  '/': 'Reneoo — Premium Tech. Raw Prices. | Certified Refurbished Gadgets',
  '/products': 'Shop Certified Refurbished Devices — Reneoo',
  '/servicing': 'Repair & Servicing — Reneoo Care',
  '/exchange': 'Sell or Exchange Your Device — Reneoo',
  '/blog': 'The Reneoo Journal — Guides, Lab Notes & Market Prices',
  '/login': 'Log in or Create Account — Reneoo',
  '/account': 'Dashboard — My Reneoo',
  '/account/orders': 'My Orders — Reneoo',
  '/account/details': 'Account Details — Reneoo',
};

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

const readLikes = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem('reneoo-likes') ?? '[]');
  } catch {
    return [];
  }
};

function Shell() {
  const { path, query } = useRoute();
  const { user, toast, notify } = useStore();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [likes, setLikes] = useState<Set<string>>(() => new Set(readLikes()));
  const lastToast = useRef<Toast | null>(null);

  useEffect(() => {
    if (toast) lastToast.current = toast;
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem('reneoo-likes', JSON.stringify([...likes]));
    } catch {
      /* ignore */
    }
  }, [likes]);

  useEffect(() => {
    // product and article pages set their own titles
    if (!path.startsWith('/product/') && !path.startsWith('/blog/')) {
      document.title = TITLES[path] ?? 'Reneoo';
    }
  }, [path]);

  const add = useCallback<AddFn>(
    (p, grade, storageIdx, unit, opts) => {
      const color = opts?.color ?? p.tone;
      const plan = !!opts?.plan;
      const qty = opts?.qty ?? 1;
      const key = `${p.id}-${grade.id}-${storageIdx}-${color}-${plan ? 'care' : 'std'}`;
      const prod = { ...p, tone: color };
      setCart((c) => {
        const ex = c.find((i) => i.key === key);
        if (ex) return c.map((i) => (i.key === key ? { ...i, qty: i.qty + qty } : i));
        return [...c, { key, product: prod, grade, storageIdx, qty, unit, plan }];
      });
      notify(`${p.name} · ${TONE_NAMES[color]} added to your bag`, { label: 'View bag', run: () => setOpen(true) });
    },
    [notify],
  );

  /** The assistant’s "Add to bag" only knows a product id, so pick sensible defaults. */
  const quickAdd = useCallback(
    (id: string) => {
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p || p.stock === 0) return notify('That one is sold out — try pre-ordering it instead');
      const grade = GRADES.find((g) => p.grades.includes(g.id)) ?? GRADES[1];
      const { price } = priceFor(p, 0, grade);
      add(p, grade, 0, price, { color: p.colors[0] });
    },
    [add, notify],
  );

  const buyNow = useCallback<AddFn>(
    (p, grade, storageIdx, unit, opts) => {
      add(p, grade, storageIdx, unit, opts);
      notify(null);
      setOpen(true);
    },
    [add, notify],
  );

  const setQty = useCallback((key: string, qty: number) => {
    setCart((c) => (qty <= 0 ? c.filter((i) => i.key !== key) : c.map((i) => (i.key === key ? { ...i, qty } : i))));
  }, []);

  const toggleLike = useCallback((id: string) => {
    setLikes((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);

  const reorder = useCallback(
    (o: Order) => {
      let n = 0;
      o.items.forEach((it) => {
        const p = PRODUCTS.find((x) => x.id === it.productId);
        if (!p || p.stock === 0) return;
        const grade = GRADES.find((g) => g.label === it.grade && p.grades.includes(g.id)) ?? GRADES.find((g) => p.grades.includes(g.id)) ?? GRADES[1];
        const idx = Math.max(0, p.storages.findIndex((s) => s.label === it.variant));
        const { price } = priceFor(p, idx, grade);
        const unit = price + (it.plan ? roundPrice(price * 0.08) : 0);
        add(p, grade, idx, unit, { color: it.tone, plan: it.plan, qty: it.qty });
        n++;
      });
      if (n) {
        notify(`${n} ${n === 1 ? 'item' : 'items'} added to your bag`, { label: 'View bag', run: () => setOpen(true) });
        setOpen(true);
      } else notify('Those items are no longer available');
    },
    [add, notify],
  );

  const count = cart.reduce((s, i) => s + i.qty, 0);

  let page: ReactNode;
  if (path === '/') {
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
    const prod = PRODUCTS.find((x) => x.id === id);
    page = prod ? <ProductPage key={id} p={prod} onAdd={add} onBuyNow={buyNow} likes={likes} toggleLike={toggleLike} /> : <NotFound />;
  } else if (path === '/servicing') {
    page = <ServicingPage />;
  } else if (path === '/exchange') {
    page = <ExchangePage />;
  } else if (path === '/blog') {
    page = <BlogPage key={query.toString()} query={query} />;
  } else if (path.startsWith('/blog/')) {
    const post = bySlug(path.slice('/blog/'.length));
    page = post ? <ArticlePage key={post.slug} p={post} /> : <NotFound />;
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

  const shown = toast ?? lastToast.current;

  return (
    <div className="min-h-screen bg-black text-zinc-100 antialiased">
      <Nav count={count} onCart={() => setOpen(true)} path={path} />
      <main key={path}>{page}</main>
      <Footer />

      <CartDrawer open={open} onClose={() => setOpen(false)} items={cart} setQty={setQty} onOrdered={() => setCart([])} />

      <Assistant lifted={path.startsWith('/product/')} likes={likes} onAdd={quickAdd} />

      {/* toast */}
      <div
        className={`pointer-events-none fixed inset-x-0 z-[80] flex justify-center px-4 transition-all duration-500 sm:right-28 ${
          path.startsWith('/product/') ? 'bottom-24 lg:bottom-6' : 'bottom-6'
        } ${toast ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}
      >
        <div className={`glass flex items-center gap-3 rounded-full bg-zinc-900/80 py-2.5 pr-3 pl-4 text-sm shadow-[0_20px_60px_rgba(0,0,0,0.6)] ${toast ? 'pointer-events-auto' : ''}`}>
          <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400 text-black">
            <Icon name="check" className="h-3.5 w-3.5" />
          </span>
          {shown?.msg}
          {shown?.action ? (
            <button onClick={shown.action.run} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-black transition hover:scale-[1.03]">
              {shown.action.label}
            </button>
          ) : (
            <span className="w-1" />
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <PreorderProvider>
        <Shell />
      </PreorderProvider>
    </StoreProvider>
  );
}
