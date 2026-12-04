'use client';

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import {
  FREE_DELIVERY_AT,
  GRADES,
  PRODUCTS,
  TONES,
  TONE_GLOW,
  TONE_NAMES,
  getToneName,
  lowestPrice,
  priceFor,
  roundPrice,
  taka,
  type GradeId,
  type Product,
  type Tone,
} from '../data';
import { detailFor, hash, inspectionFor, ratingSplit, reviewsFor, type Review } from '../productDetails';
import { Link, scrollToId } from '../router';
import { Device } from '../components/Devices';
import { Icon, Reveal, Star, WhatsAppButton } from '../components/ui';
import { usePreorder } from '../components/Preorder';
import { depositFor } from '../store';
import { waProduct } from '../whatsapp';
import type { AddFn } from '../components/ProductCard';

type Tab = 'overview' | 'specs' | 'report' | 'reviews';

const KIND_LABEL: Record<string, string> = {
  phone: 'Smartphone',
  laptop: 'Laptop',
  tablet: 'Tablet',
  watch: 'Smartwatch',
  buds: 'Earbuds',
  headphones: 'Headphones',
};
const GROUP_ICON: Record<string, string> = {
  Display: 'phone',
  Performance: 'chip',
  Camera: 'camera',
  Audio: 'sound',
  Battery: 'battery',
  Connectivity: 'zap',
  Design: 'sparkle',
  Health: 'heart',
};
const iconFor = (group: string) => GROUP_ICON[Object.keys(GROUP_ICON).find((k) => group.startsWith(k)) ?? ''] ?? 'sparkle';

/* ------------------------------------------------------------ stage */
function Stage({ p, color, setColor, grade }: { p: Product; color: Tone; setColor: (c: Tone) => void; grade: string }) {
  const inner = useRef<HTMLDivElement>(null);

  const allImages = useMemo(() => {
    const list: string[] = [];
    if (p.featuredImage && typeof p.featuredImage === 'string' && p.featuredImage.trim()) {
      list.push(p.featuredImage.trim());
    }
    if (Array.isArray(p.galleryImages)) {
      p.galleryImages.forEach((img) => {
        if (img && typeof img === 'string' && img.trim() && !list.includes(img.trim())) {
          list.push(img.trim());
        }
      });
    }
    return list;
  }, [p.featuredImage, p.galleryImages]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveIdx(0);
  }, [p.id]);

  const activePhoto = allImages[activeIdx];
  const hasValidPhoto = activePhoto && !failedImgs[activePhoto];

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    const el = inner.current;
    if (!el) return;
    el.style.transition = 'transform .15s ease-out';
    el.style.transform = `rotateY(${x * 26}deg) rotateX(${-y * 18}deg)`;
    e.currentTarget.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
    e.currentTarget.style.setProperty('--my', `${(y + 0.5) * 100}%`);
  };
  const reset = () => {
    const el = inner.current;
    if (!el) return;
    el.style.transition = 'transform 1s cubic-bezier(.2,.8,.2,1)';
    el.style.transform = 'none';
  };
  return (
    <div>
      <div
        onMouseMove={onMove}
        onMouseLeave={reset}
        className="group relative aspect-square overflow-hidden rounded-[40px] border border-white/10 bg-gradient-to-b from-white/[.07] to-white/[.01]"
        style={{ perspective: '1200px' }}
      >
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{ background: `radial-gradient(circle at 50% 62%, ${TONE_GLOW[color] || 'rgba(56,189,248,0.3)'}, transparent 62%)` }}
        />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,.14) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
            maskImage: 'radial-gradient(circle at 50% 50%, black, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black, transparent 72%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100"
          style={{ background: 'radial-gradient(320px circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,.09), transparent 60%)' }}
        />
        <div ref={inner} className="absolute inset-0 grid place-items-center" style={{ transformStyle: 'preserve-3d' }}>
          {hasValidPhoto ? (
            <img
              key={activePhoto}
              src={activePhoto}
              alt={p.name}
              onError={() => setFailedImgs((prev) => ({ ...prev, [activePhoto]: true }))}
              className="animate-pop h-[82%] w-[82%] object-contain drop-shadow-[0_40px_60px_rgba(0,0,0,.6)] transition-all duration-300"
            />
          ) : (
            <Device key={color} kind={p.kind} tone={color} className="animate-pop h-[74%] w-[74%] drop-shadow-[0_40px_60px_rgba(0,0,0,.6)]" />
          )}
        </div>
        <div className="absolute top-5 left-5 flex flex-col gap-2">
          <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-white">
            <Icon name="shield" className="h-3.5 w-3.5 text-sky-300" /> Reneoo Certified
          </span>
          <span className="glass w-fit rounded-full px-3 py-1.5 text-[11px] font-medium text-emerald-300">Grade · {grade}</span>
        </div>
        {p.badge && <span className="glass absolute top-5 right-5 rounded-full px-3 py-1.5 text-[11px] font-medium">{p.badge}</span>}
        <p className="pointer-events-none absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 text-[11px] text-zinc-500 opacity-0 transition group-hover:opacity-100">
          <Icon name="refresh" className="h-3 w-3" /> Move to rotate
        </p>
      </div>

      <div className="mt-4 flex gap-3 overflow-x-auto pb-1 no-scrollbar">
        {allImages.length > 1 ? (
          allImages.map((img, idx) => (
            <button
              key={img + idx}
              onClick={() => setActiveIdx(idx)}
              aria-label={`View photo angle ${idx + 1}`}
              className={`relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border transition ${
                activeIdx === idx ? 'border-white bg-white/10 shadow-lg ring-2 ring-white/40' : 'border-white/10 bg-white/[.03] hover:border-white/30'
              }`}
            >
              <img src={img} alt={`Angle ${idx + 1}`} className="relative h-14 w-14 object-contain" />
              <span className="absolute bottom-1 right-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-mono text-zinc-300">
                {idx + 1}
              </span>
            </button>
          ))
        ) : (
          p.colors.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              aria-label={getToneName(c)}
              className={`relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border transition ${
                color === c ? 'border-white bg-white/10' : 'border-white/10 bg-white/[.03] hover:border-white/30'
              }`}
            >
              <span className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(circle at 50% 70%, ${TONE_GLOW[c]}, transparent 65%)` }} />
              <Device kind={p.kind} tone={c} className="relative h-14 w-14" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ gauge */
function Gauge({ value }: { value: number }) {
  const id = useId().replace(/:/g, '');
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="h-32 w-32">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r={r} stroke="rgba(255,255,255,.08)" strokeWidth="8" fill="none" />
      <circle
        cx="50"
        cy="50"
        r={r}
        stroke={`url(#${id})`}
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${(value / 100) * c} ${c}`}
        transform="rotate(-90 50 50)"
        style={{ transition: 'stroke-dasharray 1s ease' }}
      />
      <text x="50" y="47" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="600">
        {value}%
      </text>
      <text x="50" y="62" textAnchor="middle" fill="#a1a1aa" fontSize="8">
        battery health
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------ mini card */
function MiniCard({ p }: { p: Product }) {
  const { openPreorder } = usePreorder();
  const out = p.stock === 0;
  return (
    <div className="group flex h-full flex-col rounded-[28px] border border-white/10 bg-gradient-to-b from-white/[.06] to-white/[.015] p-5 transition duration-500 hover:-translate-y-1 hover:border-white/25">
      <Link to={`/product/${p.id}`} className="block">
        <div className="relative grid h-40 place-items-center overflow-hidden rounded-2xl">
          <span className="absolute inset-0 opacity-70 transition duration-700 group-hover:scale-125" style={{ background: `radial-gradient(circle at 50% 65%, ${TONE_GLOW[p.tone]}, transparent 62%)` }} />
          {p.featuredImage || p.galleryImages?.[0] ? (
            <img
              src={p.featuredImage || p.galleryImages?.[0]}
              alt={p.name}
              className={`relative h-32 w-32 object-contain p-2 drop-shadow-[0_15px_30px_rgba(0,0,0,.5)] transition duration-700 group-hover:scale-110 ${out ? 'opacity-60 grayscale' : ''}`}
            />
          ) : (
            <Device kind={p.kind} tone={p.tone} className={`relative h-32 w-32 transition duration-700 group-hover:scale-110 ${out ? 'opacity-60 grayscale' : ''}`} />
          )}
          {out && <span className="glass absolute top-3 left-3 rounded-full px-2.5 py-1 text-[10px] text-zinc-300">Sold out</span>}
        </div>
        <p className="mt-3 text-[11px] tracking-wider text-zinc-500 uppercase">{p.brand}</p>
        <p className="mt-1 truncate font-semibold transition group-hover:text-sky-300">{p.name}</p>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-zinc-300">From {taka(lowestPrice(p))}</span>
          <span className="flex items-center gap-1 text-amber-400">
            <Star /> <span className="text-zinc-300">{p.rating}</span>
          </span>
        </div>
      </Link>
      <div className="mt-4 flex gap-2">
        <button
          onClick={() => openPreorder({ product: p })}
          className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-medium transition ${
            out ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white hover:scale-[1.02]' : 'border border-white/10 text-zinc-300 hover:border-white/30 hover:text-white'
          }`}
        >
          <Icon name="calendar" className="h-3.5 w-3.5" /> Pre-order
        </button>
        <WhatsAppButton href={waProduct(p)} size="sm" title={`Ask about ${p.name} on WhatsApp`} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ reviews */
function ReviewsTab({ p }: { p: Product }) {
  const [list, setList] = useState<Review[]>(() => reviewsFor(p));
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', rating: 5, text: '' });
  const [hover, setHover] = useState(0);
  const split = ratingSplit(p.rating);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setList((l) => [{ name: form.name, city: 'Dhaka', rating: form.rating, date: 'Just now', text: form.text, grade: 'Excellent' }, ...l]);
    setForm({ name: '', rating: 5, text: '' });
    setOpen(false);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="rounded-[32px] border border-white/10 bg-white/[.03] p-7 lg:sticky lg:top-40 lg:self-start">
        <p className="text-6xl font-semibold tracking-tight">{p.rating}</p>
        <div className="mt-2 flex gap-0.5 text-amber-400">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`h-4 w-4 ${i < Math.round(p.rating) ? '' : 'opacity-25'}`} />
          ))}
        </div>
        <p className="mt-2 text-sm text-zinc-500">Based on {p.reviews} verified reviews</p>
        <div className="mt-6 space-y-2">
          {split.map((pct, i) => (
            <div key={i} className="flex items-center gap-3 text-xs">
              <span className="w-6 text-zinc-400">{5 - i}★</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-8 text-right text-zinc-500 tabular-nums">{pct}%</span>
            </div>
          ))}
        </div>
        <button onClick={() => setOpen((o) => !o)} className="mt-7 h-12 w-full rounded-full bg-white text-sm font-medium text-black transition hover:scale-[1.02]">
          {open ? 'Cancel' : 'Write a review'}
        </button>
      </div>

      <div className="space-y-4">
        {open && (
          <form onSubmit={submit} className="animate-pop space-y-3 rounded-[28px] border border-sky-400/30 bg-sky-400/5 p-6">
            <p className="font-semibold">Your review of {p.name}</p>
            <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setForm({ ...form, rating: n })}
                  onMouseEnter={() => setHover(n)}
                  aria-label={`${n} stars`}
                  className={`transition hover:scale-110 ${n <= (hover || form.rating) ? 'text-amber-400' : 'text-zinc-700'}`}
                >
                  <Star className="h-7 w-7" />
                </button>
              ))}
            </div>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name"
              className="h-12 w-full rounded-2xl bg-black/40 px-4 text-sm text-white ring-1 ring-white/10 outline-none placeholder:text-zinc-600 focus:ring-sky-400/60"
            />
            <textarea
              required
              minLength={20}
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
              placeholder="What did you think? (min. 20 characters)"
              className="h-28 w-full resize-none rounded-2xl bg-black/40 px-4 py-3 text-sm text-white ring-1 ring-white/10 outline-none placeholder:text-zinc-600 focus:ring-sky-400/60"
            />
            <button className="h-12 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.02]">Post review</button>
          </form>
        )}
        {list.map((r, i) => (
          <div key={`${r.name}-${i}`} className="animate-pop rounded-[28px] border border-white/10 bg-white/[.03] p-6" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-fuchsia-500 text-sm font-semibold text-white">{r.name[0]}</span>
                <div>
                  <p className="text-sm font-medium">{r.name}</p>
                  <p className="text-xs text-zinc-500">
                    {r.city} · {r.date}
                  </p>
                </div>
              </div>
              <div className="flex gap-0.5 text-amber-400">
                {[...Array(5)].map((_, k) => (
                  <Star key={k} className={`h-3.5 w-3.5 ${k < r.rating ? '' : 'opacity-25'}`} />
                ))}
              </div>
            </div>
            <p className="mt-4 leading-relaxed text-zinc-200">“{r.text}”</p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
              <span className="flex items-center gap-1 rounded-full bg-emerald-400/10 px-2.5 py-1 text-emerald-300">
                <Icon name="check" className="h-3 w-3" /> Verified purchase
              </span>
              <span className="rounded-full bg-white/5 px-2.5 py-1 text-zinc-400">Grade: {r.grade}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ page */
export function ProductPage({
  p: initialProduct,
  onAdd,
  onBuyNow,
  likes,
  toggleLike,
}: {
  p: Product;
  onAdd: AddFn;
  onBuyNow: AddFn;
  likes: Set<string>;
  toggleLike: (id: string) => void;
}) {
  const [p, setP] = useState<Product>(initialProduct);

  useEffect(() => {
    setP(initialProduct);
  }, [initialProduct]);

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/products/${initialProduct.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const item = json.data || json;
        if (item && item.id) {
          setP((prev) => ({
            ...prev,
            ...item,
            cat: item.category || item.cat || prev.cat,
            tone: item.colors?.[0] || prev.tone,
            battery: item.batteryHealth ?? item.battery ?? prev.battery,
            reviews: item.reviewsCount ?? item.reviews ?? prev.reviews,
            co2: item.co2Saved ?? item.co2 ?? prev.co2,
            rating: Number(item.rating) || prev.rating,
            featuredImage: item.featuredImage || prev.featuredImage,
            galleryImages: item.galleryImages || prev.galleryImages || (item.featuredImage ? [item.featuredImage] : []),
            box: item.box || prev.box,
            tagline: item.tagline || prev.tagline,
            description: item.description || prev.description,
            specs: item.specs || prev.specs,
            features: item.features || prev.features,
            warranty: item.warranty ?? prev.warranty ?? 12,
            chip: item.chip || prev.chip,
            gradeTiers: item.gradeTiers || prev.gradeTiers,
            customColors: item.customColors || prev.customColors,
          }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialProduct.id]);

  useEffect(() => {
    if (p.colors && p.colors.length > 0 && !p.colors.includes(color)) {
      setColor(p.colors[0]);
    }
  }, [p.colors]);

  const detail = useMemo(() => detailFor(p), [p]);
  const [gradeId, setGradeId] = useState<GradeId>(p.grades.includes('excellent') ? 'excellent' : p.grades[0]);
  const [st, setSt] = useState(0);
  const [color, setColor] = useState<Tone>(p.colors[0]);
  const [qty, setQty] = useState(1);
  const [plan, setPlan] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [copied, setCopied] = useState(false);
  const [added, setAdded] = useState(false);
  const [recent, setRecent] = useState<Product[]>([]);

  const { openPreorder } = usePreorder();
  const grade = GRADES.find((g) => g.id === gradeId) ?? GRADES[1];
  const { price, retail } = priceFor(p, st, grade);
  const deposit = depositFor(price);
  const wa = waProduct(p, { grade: grade.label, variant: p.storages[st].label, color, price });
  const preorder = () => openPreorder({ product: p, gradeId, storageIdx: st, color });
  const planPrice = roundPrice(price * 0.08);
  const unit = price + (plan ? planPrice : 0);
  const save = Math.round((1 - price / retail) * 100);
  const emi = Math.ceil(unit / 12 / 10) * 10;
  const out = p.stock === 0;
  const liked = likes.has(p.id);
  const freeDel = unit >= FREE_DELIVERY_AT;
  const report = useMemo(() => inspectionFor(p, gradeId), [p, gradeId]);
  const points = report.reduce((s, g) => s + g.items.length, 0);
  const related = useMemo(
    () =>
      PRODUCTS.filter((x) => x.id !== p.id && x.cat === p.cat)
        .sort((a, b) => +(b.stock > 0) - +(a.stock > 0) || b.reviews - a.reviews)
        .slice(0, 4),
    [p],
  );

  useEffect(() => {
    document.title = `${p.name} — Certified Refurbished | Reneoo`;
    try {
      if (typeof window !== 'undefined') {
        const prev: string[] = JSON.parse(localStorage.getItem('reneoo-recent') ?? '[]');
        setRecent(prev.filter((id) => id !== p.id).map((id) => PRODUCTS.find((x) => x.id === id)).filter(Boolean).slice(0, 4) as Product[]);
        localStorage.setItem('reneoo-recent', JSON.stringify([p.id, ...prev.filter((id) => id !== p.id)].slice(0, 8)));
      }
    } catch {
      /* ignore */
    }
  }, [p]);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.name, text: detail.tagline, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }
    } catch {
      /* cancelled */
    }
  };

  const doAdd = () => {
    onAdd(p, grade, st, unit, { color, plan, qty });
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  const label = (t: string) => <p className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">{t}</p>;
  const TABS: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'specs', label: 'Tech specs' },
    { id: 'report', label: `${points}-point report` },
    { id: 'reviews', label: `Reviews (${p.reviews})` },
  ];
  const GUIDE: [string, string, string, string][] = [
    ['Screen', 'Flawless', 'Micro-scratches, invisible when on', 'Light scratches'],
    ['Body & frame', 'No marks', 'Faint marks', 'Visible wear, no cracks'],
    ['Battery health', '≥ 90%', '≥ 85%', '≥ 85%'],
    ['Functionality', '100% tested', '100% tested', '100% tested'],
    ['Warranty', `${p.warranty} months`, `${p.warranty} months`, `${p.warranty} months`],
    ['Price', '+10%', 'Base price', '−10%'],
  ];
  const reportId = `RC-${10000 + (hash(p.id) % 89999)}`;

  return (
    <div className="page-in pb-24 lg:pb-0">
      {/* ---------------- top */}
      <section className="relative overflow-hidden px-5 pt-28 sm:pt-32">
        <div
          className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full opacity-60 blur-[150px] transition-all duration-1000"
          style={{ background: TONE_GLOW[color] }}
        />
        <div className="relative mx-auto max-w-7xl">
          <nav className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <Link to="/" className="transition hover:text-white">Home</Link>
            <span>/</span>
            <Link to="/products" className="transition hover:text-white">Products</Link>
            <span>/</span>
            <Link to={`/products?cat=${p.cat}`} className="transition hover:text-white">{p.cat}</Link>
            <span>/</span>
            <span className="text-zinc-300">{p.name}</span>
          </nav>

          <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
            {/* left */}
            <div className="lg:sticky lg:top-24 lg:self-start">
              <Stage p={p} color={color} setColor={setColor} grade={grade.label} />
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { i: 'search', t: `${points}-point`, s: 'inspection' },
                  { i: 'shield', t: `${p.warranty}-month`, s: 'warranty' },
                  { i: 'refresh', t: '7-day', s: 'replacement' },
                  { i: 'truck', t: '24h', s: 'Dhaka delivery' },
                ].map((x) => (
                  <div key={x.s} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] px-4 py-3">
                    <Icon name={x.i} className="h-5 w-5 shrink-0 text-sky-300" />
                    <div>
                      <p className="text-sm font-medium leading-tight">{x.t}</p>
                      <p className="text-[11px] text-zinc-500">{x.s}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* right */}
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs tracking-widest text-zinc-500 uppercase">
                  {p.brand} · {KIND_LABEL[p.kind]} · {p.year}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleLike(p.id)}
                    aria-label="Save to wishlist"
                    className={`glass grid h-10 w-10 place-items-center rounded-full transition hover:scale-110 ${liked ? 'text-rose-400' : 'text-zinc-300'}`}
                  >
                    <Icon name="heart" className="h-4 w-4" fill={liked} />
                  </button>
                  <button onClick={share} aria-label="Share" className="glass relative grid h-10 w-10 place-items-center rounded-full text-zinc-300 transition hover:scale-110">
                    <Icon name="share" className="h-4 w-4" />
                    {copied && (
                      <span className="animate-pop absolute -bottom-9 right-0 rounded-full bg-white px-3 py-1 text-[11px] font-medium whitespace-nowrap text-black">
                        Link copied
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{p.name}</h1>
              <p className="mt-3 text-lg text-zinc-400">{detail.tagline}</p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <button onClick={() => { setTab('reviews'); scrollToId('tabs'); }} className="flex items-center gap-1.5">
                  <span className="flex text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`h-3.5 w-3.5 ${i < Math.round(p.rating) ? '' : 'opacity-25'}`} />
                    ))}
                  </span>
                  <span className="font-medium">{p.rating}</span>
                  <span className="text-zinc-500 underline-offset-4 hover:underline">({p.reviews} reviews)</span>
                </button>
                <span className="hidden h-4 w-px bg-white/10 sm:block" />
                {out ? (
                  <span className="flex items-center gap-1.5 text-zinc-500">
                    <span className="h-2 w-2 rounded-full bg-zinc-600" /> Sold out
                  </span>
                ) : p.stock <= 4 ? (
                  <span className="flex items-center gap-1.5 text-amber-300">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-amber-300" /> Only {p.stock} left
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" /> In stock
                  </span>
                )}
              </div>

              {/* price */}
              <div className="mt-7 flex flex-wrap items-end gap-x-4 gap-y-1">
                <p key={unit} className="animate-pop text-5xl font-semibold tracking-tight tabular-nums">{taka(unit)}</p>
                <div className="pb-1.5">
                  <p className="text-sm text-zinc-500 line-through">{taka(retail)}</p>
                  <p className="text-sm font-medium text-emerald-400">
                    Save {save}% · {taka(retail - price)}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-sm text-zinc-400">
                or <span className="font-medium text-white">{taka(emi)}/mo</span> with 12-month 0% EMI
              </p>

              {/* grade */}
              <div className="mt-8">
                <div className="flex items-center justify-between">
                  {label('Condition')}
                  <button onClick={() => { setTab('overview'); setTimeout(() => scrollToId('grade-guide'), 50); }} className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300">
                    <Icon name="info" className="h-3.5 w-3.5" /> Grade guide
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {GRADES.map((g) => {
                    const ok = p.grades.includes(g.id);
                    const on = gradeId === g.id;
                    return (
                      <button
                        key={g.id}
                        disabled={!ok}
                        onClick={() => setGradeId(g.id)}
                        className={`rounded-2xl border p-3 text-left transition ${
                          on ? 'border-sky-400 bg-sky-400/10 shadow-[0_0_30px_rgba(56,189,248,0.15)]' : ok ? 'border-white/10 hover:border-white/30' : 'border-white/5 opacity-40'
                        }`}
                      >
                        <p className="text-sm font-medium">{g.label}</p>
                        <p className="mt-0.5 line-clamp-2 min-h-[2rem] text-[11px] leading-4 text-zinc-500">{g.desc}</p>
                        <p className={`mt-2 text-xs tabular-nums ${on ? 'text-white' : 'text-zinc-400'}`}>{ok ? taka(priceFor(p, st, g).price) : 'Unavailable'}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* storage */}
              <div className="mt-6">
                {label(p.kind === 'watch' ? 'Case size' : p.kind === 'buds' ? 'Charging case' : p.kind === 'headphones' ? 'Edition' : 'Configuration')}
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.storages.map((s, i) => {
                    const diff = priceFor(p, i, grade).price - priceFor(p, 0, grade).price;
                    return (
                      <button
                        key={s.label}
                        onClick={() => setSt(i)}
                        className={`rounded-2xl border px-4 py-2.5 text-left transition ${
                          st === i ? 'border-sky-400 bg-sky-400/10 text-white' : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
                        }`}
                      >
                        <span className="block text-sm font-medium">{s.label}</span>
                        <span className="block text-[11px] opacity-70">{diff === 0 ? 'Base' : `${diff > 0 ? '+' : '−'}${taka(Math.abs(diff))}`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* color */}
              <div className="mt-6">
                <div className="flex items-center gap-2">
                  {label('Colour')}
                  <span className="text-xs text-zinc-300">
                    — {TONE_NAMES[color] || p.customColors?.find((x) => x.id === color)?.label || color}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {p.colors.map((c) => {
                    const customMatch = p.customColors?.find((x) => x.id === c);
                    const bgStyle = customMatch?.bg
                      ? { backgroundColor: customMatch.bg }
                      : TONES[c]
                      ? { background: `linear-gradient(135deg, ${TONES[c][0]}, ${TONES[c][1]})` }
                      : { backgroundColor: c.startsWith('#') ? c : '#64748b' };
                    const titleName = TONE_NAMES[c] || customMatch?.label || c;
                    return (
                      <button
                        key={c}
                        onClick={() => setColor(c)}
                        title={titleName}
                        aria-label={titleName}
                        className={`h-9 w-9 rounded-full ring-offset-2 ring-offset-black transition hover:scale-110 ${color === c ? 'ring-2 ring-white' : 'ring-1 ring-white/20'}`}
                        style={bgStyle}
                      />
                    );
                  })}
                </div>
              </div>

              {/* care+ */}
              <button
                onClick={() => setPlan((v) => !v)}
                role="switch"
                aria-checked={plan}
                className={`mt-7 flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${plan ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'}`}
              >
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${plan ? 'bg-sky-400 text-black' : 'bg-white/5 text-sky-300'}`}>
                  <Icon name="shield" className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-medium">Add Reneoo Care+ · 24 months</span>
                  <span className="block text-xs text-zinc-500">Accidental &amp; liquid damage cover, up to 2 incidents</span>
                </span>
                <span className="text-sm font-medium tabular-nums">+{taka(planPrice)}</span>
                <span className={`relative h-6 w-10 shrink-0 rounded-full transition ${plan ? 'bg-sky-500' : 'bg-white/15'}`}>
                  <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${plan ? 'translate-x-4' : ''}`} />
                </span>
              </button>

              {/* actions */}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <div className="glass flex h-12 items-center justify-between rounded-full px-1.5 sm:w-32">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-white/10 disabled:opacity-30" aria-label="Decrease quantity">
                    <Icon name="minus" className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-medium tabular-nums">{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(Math.max(1, Math.min(3, p.stock)), q + 1))} disabled={out || qty >= Math.min(3, p.stock)} className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-white/10 disabled:opacity-30" aria-label="Increase quantity">
                    <Icon name="plus" className="h-4 w-4" />
                  </button>
                </div>
                <button
                  onClick={doAdd}
                  disabled={out}
                  className={`flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap transition active:scale-[.98] ${
                    out ? 'bg-white/10 text-zinc-500' : added ? 'bg-emerald-400 text-black' : 'bg-white text-black hover:bg-zinc-100 hover:shadow-[0_0_32px_rgba(255,255,255,0.22)]'
                  }`}
                >
                  <Icon name={out ? 'close' : added ? 'check' : 'bag'} className="h-4 w-4 shrink-0" />
                  {out ? 'Sold out' : added ? 'Added' : 'Add to bag'}
                </button>
                <button
                  onClick={() => onBuyNow(p, grade, st, unit, { color, plan, qty })}
                  disabled={out}
                  className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 px-4 text-sm font-medium whitespace-nowrap text-white shadow-[0_10px_40px_rgba(99,102,241,0.4)] transition hover:brightness-110 active:scale-[.98] disabled:opacity-40"
                >
                  Buy now <Icon name="arrow" className="h-4 w-4 shrink-0" />
                </button>
              </div>
              {/* pre-order + WhatsApp */}
              <div className="mt-3 grid grid-cols-[1fr_auto] gap-3">
                <button
                  onClick={preorder}
                  className={`flex h-12 min-w-0 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition active:scale-[.98] ${
                    out
                      ? 'bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500 text-white shadow-[0_10px_40px_rgba(217,70,239,0.35)] hover:scale-[1.02]'
                      : 'glass text-white hover:bg-white/10'
                  }`}
                >
                  <Icon name="calendar" className="h-4 w-4 shrink-0" />
                  {out ? 'Pre-order now' : 'Pre-order'}
                  <span className={`truncate text-xs font-normal ${out ? 'text-white/75' : 'text-zinc-400'}`}>· {taka(deposit)} refundable deposit</span>
                </button>
                <WhatsAppButton href={wa} label="WhatsApp" size="lg" title={`Ask about ${p.name} on WhatsApp`} />
              </div>
              <p className="mt-2 text-center text-[11px] text-zinc-500">
                {out ? `Sold out — pre-order to lock today’s price. Expected in 7–14 days.` : 'Pre-order reserves this exact configuration · Chat with us for bulk or EMI queries'}
              </p>
              {out && (
                <button onClick={() => toggleLike(p.id)} className="mt-2 w-full text-center text-sm text-sky-400 hover:text-sky-300">
                  {liked ? 'Saved — we’ll notify you on restock' : 'Notify me when back in stock'}
                </button>
              )}

              {/* delivery */}
              <div className="mt-6 divide-y divide-white/[.06] rounded-3xl border border-white/10 bg-white/[.03]">
                {[
                  { i: 'truck', t: freeDel ? 'Free delivery' : 'Delivery ৳120', s: 'Order before 6 PM for next-day delivery in Dhaka · 2–3 days nationwide' },
                  { i: 'refresh', t: '7-day replacement', s: 'Changed your mind? Swap or return, no questions asked' },
                  { i: 'shield', t: `${p.warranty}-month Reneoo warranty`, s: 'Hardware faults repaired or replaced free' },
                  { i: 'lock', t: 'Clean & unlocked', s: 'Verified serial, no activation locks, works with any SIM' },
                ].map((x) => (
                  <div key={x.t} className="flex items-start gap-3 px-5 py-3.5">
                    <Icon name={x.i} className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                    <div>
                      <p className="text-sm font-medium">{x.t}</p>
                      <p className="text-xs text-zinc-500">{x.s}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                Pay with
                {['bKash', 'Nagad', 'Visa', 'Mastercard', 'COD', '0% EMI'].map((m) => (
                  <span key={m} className="rounded-full border border-white/10 px-2.5 py-1 text-zinc-300">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- tabs */}
      <section id="tabs" className="scroll-mt-28 px-5 pt-20">
        <div className="mx-auto max-w-7xl">
          <div className="glass sticky top-[76px] z-30 flex gap-1 overflow-x-auto rounded-full p-1.5 no-scrollbar">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-300 ${tab === t.id ? 'bg-white text-black shadow-lg' : 'text-zinc-400 hover:text-white'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div key={tab} className="animate-pop mt-8">
            {tab === 'overview' && (
              <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
                <div className="rounded-[32px] border border-white/10 bg-white/[.03] p-7 sm:p-10">
                  <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{detail.tagline}</h2>
                  {detail.desc.map((d) => (
                    <p key={d} className="mt-5 text-lg leading-relaxed text-zinc-400">{d}</p>
                  ))}
                  <div className="mt-10 grid gap-3 sm:grid-cols-2">
                    {detail.specs.slice(0, 4).map((g) => (
                      <div key={g.group} className="rounded-2xl bg-black/40 p-5 ring-1 ring-white/10">
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-400/15 text-sky-300">
                          <Icon name={iconFor(g.group)} className="h-5 w-5" />
                        </span>
                        <p className="mt-4 text-[11px] tracking-wider text-zinc-500 uppercase">{g.group}</p>
                        <p className="mt-1 text-sm leading-snug text-zinc-200">{g.rows[0][1]}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="rounded-[32px] border border-white/10 bg-white/[.03] p-7">
                    <p className="flex items-center gap-2 font-semibold">
                      <Icon name="box" className="h-5 w-5 text-sky-300" /> What’s in the box
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      {detail.box.map((b) => (
                        <li key={b} className="flex items-center gap-3 text-sm text-zinc-300">
                          <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
                            <Icon name="check" className="h-3 w-3" />
                          </span>
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div id="grade-guide" className="scroll-mt-40 overflow-hidden rounded-[32px] border border-white/10 bg-white/[.03]">
                    <div className="p-7 pb-4">
                      <p className="flex items-center gap-2 font-semibold">
                        <Icon name="info" className="h-5 w-5 text-sky-300" /> Grade guide
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">Tap a column to switch your selection.</p>
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-y border-white/[.06]">
                          <th className="px-5 py-3 font-medium text-zinc-500" />
                          {GRADES.map((g) => (
                            <th key={g.id} className="px-2 py-3">
                              <button
                                disabled={!p.grades.includes(g.id)}
                                onClick={() => setGradeId(g.id)}
                                className={`w-full rounded-full px-2 py-1.5 font-medium transition ${gradeId === g.id ? 'bg-white text-black' : 'text-zinc-300 hover:bg-white/10'} disabled:opacity-30`}
                              >
                                {g.label}
                              </button>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[.06]">
                        {GUIDE.map(([k, ...vals]) => (
                          <tr key={k}>
                            <td className="px-5 py-3 text-zinc-500">{k}</td>
                            {vals.map((v, i) => (
                              <td key={i} className={`px-3 py-3 ${GRADES[i].id === gradeId ? 'bg-sky-400/10 text-white' : 'text-zinc-400'}`}>
                                {v}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'specs' && (
              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-[28px] border border-sky-400/30 bg-sky-400/5 p-6">
                  <p className="flex items-center gap-2 text-sm font-medium text-sky-300">
                    <Icon name="sparkle" className="h-4 w-4" /> This unit
                  </p>
                  <dl className="mt-4 divide-y divide-white/[.06]">
                    {[
                      ['Condition', grade.label],
                      ['Configuration', p.storages[st].label],
                      ['Colour', getToneName(color)],
                      ['Battery health', `${p.battery}%`],
                      ['Warranty', `${p.warranty} months`],
                      ['Certification', reportId],
                    ].map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[130px_1fr] gap-4 py-3 text-sm">
                        <dt className="text-zinc-500">{k}</dt>
                        <dd className="text-zinc-100">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                {detail.specs.map((g) => (
                  <div key={g.group} className="rounded-[28px] border border-white/10 bg-white/[.03] p-6">
                    <p className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                      <Icon name={iconFor(g.group)} className="h-4 w-4 text-sky-300" /> {g.group}
                    </p>
                    <dl className="mt-4 divide-y divide-white/[.06]">
                      {g.rows.map(([k, v]) => (
                        <div key={k} className="grid grid-cols-[130px_1fr] gap-4 py-3 text-sm">
                          <dt className="text-zinc-500">{k}</dt>
                          <dd className="text-zinc-200">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            )}

            {tab === 'report' && (
              <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
                <div className="rounded-[32px] border border-white/10 bg-gradient-to-b from-white/[.08] to-white/[.02] p-7 lg:sticky lg:top-40 lg:self-start">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs tracking-widest text-zinc-500 uppercase">Certification report</p>
                      <p className="mt-1 text-xl font-semibold tracking-wider">{reportId}</p>
                    </div>
                    <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-300">Certified</span>
                  </div>
                  <div className="mt-6 flex items-center justify-center">
                    <Gauge value={p.battery} />
                  </div>
                  <div className="mt-6 grid grid-cols-3 gap-2 text-center">
                    {[
                      { v: `${points}/${points}`, l: 'Checks passed' },
                      { v: grade.label, l: 'Final grade' },
                      { v: `${60 + (hash(p.id) % 240)}`, l: 'Cycles' },
                    ].map((x) => (
                      <div key={x.l} className="rounded-2xl bg-black/40 p-3 ring-1 ring-white/10">
                        <p className="text-sm font-semibold">{x.v}</p>
                        <p className="text-[10px] text-zinc-500">{x.l}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 space-y-2 text-xs text-zinc-400">
                    <p className="flex items-center gap-2">
                      <Icon name="user" className="h-3.5 w-3.5" /> Double-verified by two technicians
                    </p>
                    <p className="flex items-center gap-2">
                      <Icon name="clock" className="h-3.5 w-3.5" /> Inspected this week · Dhanmondi lab
                    </p>
                    <p className="flex items-center gap-2">
                      <Icon name="lock" className="h-3.5 w-3.5" /> Serial sealed with tamper-proof label
                    </p>
                  </div>
                  <button onClick={() => window.print()} className="glass mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-medium transition hover:bg-white/10">
                    <Icon name="print" className="h-4 w-4" /> Print report
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {report.map((g, gi) => (
                    <div key={g.group} className="animate-pop rounded-[28px] border border-white/10 bg-white/[.03] p-5" style={{ animationDelay: `${gi * 60}ms` }}>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">{g.group}</p>
                        <span className="text-[11px] text-zinc-500">{g.items.length} checks</span>
                      </div>
                      <ul className="mt-3 space-y-1.5">
                        {g.items.map((it) => (
                          <li key={it.name} className="flex items-center gap-3 rounded-xl bg-black/30 px-3 py-2 text-[13px]">
                            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${it.warn ? 'bg-amber-400/20 text-amber-300' : 'bg-emerald-400/15 text-emerald-300'}`}>
                              <Icon name={it.warn ? 'info' : 'check'} className="h-3 w-3" />
                            </span>
                            <span className="flex-1 text-zinc-300">{it.name}</span>
                            <span className={`text-xs ${it.warn ? 'text-amber-300' : 'text-zinc-400'}`}>{it.result}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'reviews' && <ReviewsTab p={p} />}
          </div>
        </div>
      </section>

      {/* ---------------- compare */}
      <section className="px-5 pt-24">
        <Reveal>
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[40px] border border-white/10 bg-gradient-to-br from-white/[.07] to-white/[.01] p-8 sm:p-12">
            <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-[110px]" />
            <div className="relative grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
              <div>
                <p className="text-sm font-medium tracking-[0.2em] text-sky-400 uppercase">Why refurbished</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
                  Same {p.name}.
                  <br />
                  <span className="text-gradient">{save}% less.</span>
                </h2>
                <p className="mt-4 text-zinc-400">
                  Identical hardware, verified performance and a warranty — without the brand-new price tag. Plus about {p.co2} kg of CO₂ kept out of the atmosphere.
                </p>
              </div>
              <div className="space-y-6">
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-zinc-400">Brand new</span>
                    <span className="tabular-nums">{taka(retail)}</span>
                  </div>
                  <div className="h-4 rounded-full bg-gradient-to-r from-zinc-600 to-zinc-400" />
                </div>
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium text-sky-300">Reneoo · {grade.label}</span>
                    <span className="font-semibold tabular-nums">{taka(price)}</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500 shadow-[0_0_30px_rgba(99,102,241,0.7)] transition-all duration-1000" style={{ width: `${(price / retail) * 100}%` }} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { l: 'You save', v: taka(retail - price), c: 'text-emerald-400' },
                    { l: 'Discount', v: `${save}%`, c: 'text-gradient' },
                    { l: 'CO₂ avoided', v: `${p.co2} kg`, c: 'text-lime-300' },
                  ].map((x) => (
                    <div key={x.l} className="rounded-3xl bg-black/40 p-4 ring-1 ring-white/10">
                      <p className="text-xs text-zinc-500">{x.l}</p>
                      <p className={`mt-1 text-lg font-semibold tabular-nums sm:text-2xl ${x.c}`}>{x.v}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------------- related */}
      {related.length > 0 && (
        <section className="px-5 pt-24">
          <div className="mx-auto max-w-7xl">
            <Reveal className="mb-8 flex items-end justify-between">
              <div>
                <p className="text-sm font-medium tracking-[0.2em] text-sky-400 uppercase">You may also like</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">More {p.cat.toLowerCase()}</h2>
              </div>
              <Link to={`/products?cat=${p.cat}`} className="group hidden items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white sm:flex">
                View all <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r, i) => (
                <Reveal key={r.id} delay={i * 80}>
                  <MiniCard p={r} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------- recently viewed */}
      {recent.length > 0 && (
        <section className="px-5 pt-20 pb-28">
          <div className="mx-auto max-w-7xl">
            <Reveal className="mb-8">
              <p className="flex items-center gap-2 text-sm font-medium tracking-[0.2em] text-zinc-500 uppercase">
                <Icon name="eye" className="h-4 w-4" /> Recently viewed
              </p>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recent.map((r, i) => (
                <Reveal key={r.id} delay={i * 80}>
                  <MiniCard p={r} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
      {recent.length === 0 && <div className="pb-28" />}

      {/* ---------------- mobile sticky bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black/80 px-4 py-3 backdrop-blur-2xl lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[11px] text-zinc-500">
              {grade.label} · {p.storages[st].label} · {getToneName(color)}
            </p>
            <p className="text-lg font-semibold tabular-nums">{taka(unit)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <WhatsAppButton href={wa} size="lg" title={`Ask about ${p.name} on WhatsApp`} />
            {out ? (
              <button onClick={preorder} className="h-12 rounded-full bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-5 text-sm font-medium text-white shadow-[0_8px_30px_rgba(217,70,239,0.35)]">
                Pre-order
              </button>
            ) : (
              <button onClick={doAdd} className={`h-12 rounded-full px-5 text-sm font-medium transition ${added ? 'bg-emerald-400 text-black' : 'bg-white text-black'}`}>
                {added ? 'Added ✓' : 'Add to bag'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
