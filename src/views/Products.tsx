'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CATS,
  GRADES,
  PRODUCTS,
  TONES,
  TONE_NAMES,
  getToneGradient,
  getToneName,
  discountOf,
  lowestPrice,
  subscribeProducts,
  taka,
  type Cat,
  type GradeId,
  type Product,
  type Tone,
} from '../data';
import { Link } from '../router';
import { ProductCard, type AddFn } from '../components/ProductCard';
import { Icon } from '../components/ui';

/* ------------------------------------------------------------ filter model */
interface Filters {
  q: string;
  cats: Cat[];
  brands: string[];
  min: number;
  max: number;
  grades: GradeId[];
  storage: string[];
  ram: string[];
  battery: number;
  colors: Tone[];
  rating: number;
  years: number[];
  features: string[];
  warranty: number;
  discount: number;
  inStock: boolean;
  savedOnly: boolean;
}

const PRICE_MAX = Math.ceil(Math.max(...PRODUCTS.map(lowestPrice)) / 10000) * 10000;
const STEP = 1000;

const EMPTY: Filters = {
  q: '',
  cats: [],
  brands: [],
  min: 0,
  max: PRICE_MAX,
  grades: [],
  storage: [],
  ram: [],
  battery: 0,
  colors: [],
  rating: 0,
  years: [],
  features: [],
  warranty: 0,
  discount: 0,
  inStock: false,
  savedOnly: false,
};

const STORAGE_ORDER = ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB'];
const num = (s: string) => parseInt(s, 10) || 0;
const uniq = <T,>(a: T[]) => Array.from(new Set(a));

function apply(list: Product[], f: Filters, likes: Set<string>, skip?: keyof Filters) {
  const q = f.q.trim().toLowerCase();
  return list.filter((p) => {
    if (skip !== 'q' && q && !`${p.name} ${p.brand} ${p.chip} ${p.features.join(' ')}`.toLowerCase().includes(q)) return false;
    if (skip !== 'cats' && f.cats.length && !f.cats.includes(p.cat)) return false;
    if (skip !== 'brands' && f.brands.length && !f.brands.includes(p.brand)) return false;
    if (skip !== 'min' && skip !== 'max') {
      const lp = lowestPrice(p);
      if (lp < f.min || lp > f.max) return false;
    }
    if (skip !== 'grades' && f.grades.length && !p.grades.some((g) => f.grades.includes(g))) return false;
    if (skip !== 'storage' && f.storage.length && !p.storages.some((s) => s.storage && f.storage.includes(s.storage))) return false;
    if (skip !== 'ram' && f.ram.length && !p.storages.some((s) => s.ram && f.ram.includes(s.ram))) return false;
    if (skip !== 'battery' && p.battery < f.battery) return false;
    if (skip !== 'colors' && f.colors.length && !p.colors.some((c) => f.colors.includes(c))) return false;
    if (skip !== 'rating' && p.rating < f.rating) return false;
    if (skip !== 'years' && f.years.length && !f.years.includes(p.year)) return false;
    if (skip !== 'features' && f.features.length && !f.features.every((x) => p.features.includes(x))) return false;
    if (skip !== 'warranty' && p.warranty < f.warranty) return false;
    if (skip !== 'discount' && discountOf(p) < f.discount) return false;
    if (skip !== 'inStock' && f.inStock && p.stock === 0) return false;
    if (skip !== 'savedOnly' && f.savedOnly && !likes.has(p.id)) return false;
    return true;
  });
}

const SORTS = [
  { id: 'new', label: 'Newest first' },
  { id: 'feat', label: 'Featured' },
  { id: 'low', label: 'Price: Low to High' },
  { id: 'high', label: 'Price: High to Low' },
  { id: 'save', label: 'Biggest discount' },
  { id: 'rating', label: 'Top rated' },
  { id: 'battery', label: 'Best battery health' },
];

const CAT_ICON: Record<string, string> = {
  All: 'sparkle',
  Phones: 'phone',
  Laptops: 'laptop',
  Tablets: 'tablet',
  Watches: 'watch',
  Audio: 'headphones',
};

/* ------------------------------------------------------------ small UI */
function Group({
  title,
  active = 0,
  children,
  defaultOpen = true,
}: {
  title: string;
  active?: number;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-white/[.07] py-4 last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-sm font-medium text-white">
          {title}
          {active > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sky-500 px-1.5 text-[10px] font-semibold">
              {active}
            </span>
          )}
        </span>
        <Icon
          name="chevron"
          className={`h-4 w-4 text-zinc-500 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        className={`grid transition-all duration-400 ease-[cubic-bezier(.2,.8,.2,1)] ${
          open ? 'mt-3.5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

function Check({
  checked,
  onChange,
  label,
  count,
  swatch,
}: {
  checked: boolean;
  onChange: () => void;
  label: ReactNode;
  count?: number;
  swatch?: ReactNode;
}) {
  const disabled = count === 0 && !checked;
  return (
    <label
      className={`group flex items-center gap-3 rounded-xl px-2 py-1.5 transition ${
        disabled ? 'opacity-35' : 'hover:bg-white/5'
      }`}
    >
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} />
      <span
        className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-md border transition ${
          checked ? 'border-sky-400 bg-sky-500 text-white' : 'border-white/25 group-hover:border-white/50'
        } peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400`}
      >
        {checked && <Icon name="check" className="h-3 w-3" />}
      </span>
      {swatch}
      <span className="flex-1 text-[13px] text-zinc-300">{label}</span>
      {count !== undefined && <span className="text-[11px] text-zinc-600 tabular-nums">{count}</span>}
    </label>
  );
}

function Pills<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { v: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={String(o.v)}
          onClick={() => onChange(o.v)}
          className={`rounded-full border px-3 py-1.5 text-[12px] transition ${
            value === o.v
              ? 'border-sky-400 bg-sky-400/15 text-white'
              : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: () => void; label: string; sub?: string }) {
  return (
    <button onClick={onChange} className="flex w-full items-center justify-between gap-3 py-1.5 text-left" role="switch" aria-checked={on}>
      <span>
        <span className="block text-[13px] text-zinc-200">{label}</span>
        {sub && <span className="block text-[11px] text-zinc-500">{sub}</span>}
      </span>
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition ${on ? 'bg-sky-500' : 'bg-white/15'}`}>
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${
            on ? 'translate-x-4' : ''
          }`}
        />
      </span>
    </button>
  );
}

function PriceRange({ min, max, onChange }: { min: number; max: number; onChange: (a: number, b: number) => void }) {
  const l = (min / PRICE_MAX) * 100;
  const r = (max / PRICE_MAX) * 100;
  const presets = [
    { label: 'Under ৳20k', a: 0, b: 20000 },
    { label: '৳20k–50k', a: 20000, b: 50000 },
    { label: '৳50k–100k', a: 50000, b: 100000 },
    { label: '৳100k+', a: 100000, b: PRICE_MAX },
  ];
  return (
    <div>
      <div className="relative mx-2 h-6">
        <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-white/10" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-sky-400 to-indigo-500"
          style={{ left: `${l}%`, right: `${100 - r}%` }}
        />
        <input
          type="range"
          className="range-dual"
          min={0}
          max={PRICE_MAX}
          step={STEP}
          value={min}
          aria-label="Minimum price"
          onChange={(e) => onChange(Math.min(+e.target.value, max - STEP), max)}
        />
        <input
          type="range"
          className="range-dual"
          min={0}
          max={PRICE_MAX}
          step={STEP}
          value={max}
          aria-label="Maximum price"
          onChange={(e) => onChange(min, Math.max(+e.target.value, min + STEP))}
        />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {[
          { label: 'Min', v: min, set: (n: number) => onChange(Math.max(0, Math.min(n, max - STEP)), max) },
          { label: 'Max', v: max, set: (n: number) => onChange(min, Math.min(PRICE_MAX, Math.max(n, min + STEP))) },
        ].map((x) => (
          <label key={x.label} className="flex items-center gap-1 rounded-xl bg-black/40 px-3 py-2 ring-1 ring-white/10 focus-within:ring-sky-400/60">
            <span className="text-[11px] text-zinc-500">{x.label} ৳</span>
            <input
              type="number"
              value={x.v}
              step={STEP}
              onChange={(e) => x.set(+e.target.value || 0)}
              className="w-full min-w-0 bg-transparent text-[13px] text-white tabular-nums outline-none"
            />
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            onClick={() => onChange(p.a, p.b)}
            className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
              min === p.a && max === p.b
                ? 'border-sky-400 bg-sky-400/15 text-white'
                : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ panel */
function FilterPanel({
  f,
  set,
  likes,
  items,
}: {
  f: Filters;
  set: (patch: Partial<Filters>) => void;
  likes: Set<string>;
  items?: Product[];
}) {
  const allProds = items && items.length > 0 ? items : PRODUCTS;
  const scope = f.cats.length ? allProds.filter((p) => f.cats.includes(p.cat)) : allProds;
  const count = (key: keyof Filters, test: (p: Product) => boolean) =>
    apply(allProds, f, likes, key).filter(test).length;
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const brands = uniq(scope.map((p) => p.brand)).sort();
  const storages = STORAGE_ORDER.filter((s) => scope.some((p) => p.storages.some((x) => x.storage === s)));
  const rams = uniq(scope.flatMap((p) => p.storages.map((s) => s.ram).filter(Boolean) as string[])).sort((a, b) => num(a) - num(b));
  const colors = uniq(scope.flatMap((p) => p.colors));
  const years = uniq(scope.map((p) => p.year)).sort((a, b) => b - a);
  const features = uniq(scope.flatMap((p) => p.features)).sort();

  return (
    <div>
      <Group title="Availability" active={+f.inStock + +f.savedOnly}>
        <Toggle on={f.inStock} onChange={() => set({ inStock: !f.inStock })} label="In stock only" sub="Hide sold-out devices" />
        <Toggle
          on={f.savedOnly}
          onChange={() => set({ savedOnly: !f.savedOnly })}
          label="Saved items"
          sub={`${likes.size} in your wishlist`}
        />
      </Group>

      <Group title="Category" active={f.cats.length}>
        {(CATS.filter((c) => c !== 'All') as Cat[]).map((c) => (
          <Check
            key={c}
            checked={f.cats.includes(c)}
            onChange={() => set({ cats: toggle(f.cats, c) })}
            label={
              <span className="flex items-center gap-2">
                <Icon name={CAT_ICON[c]} className="h-4 w-4 text-zinc-500" />
                {c}
              </span>
            }
            count={count('cats', (p) => p.cat === c)}
          />
        ))}
      </Group>

      <Group title="Price" active={f.min > 0 || f.max < PRICE_MAX ? 1 : 0}>
        <PriceRange min={f.min} max={f.max} onChange={(a, b) => set({ min: a, max: b })} />
      </Group>

      <Group title="Brand" active={f.brands.length}>
        {brands.map((b) => (
          <Check
            key={b}
            checked={f.brands.includes(b)}
            onChange={() => set({ brands: toggle(f.brands, b) })}
            label={b}
            count={count('brands', (p) => p.brand === b)}
          />
        ))}
      </Group>

      <Group title="Condition" active={f.grades.length}>
        {GRADES.map((g) => (
          <Check
            key={g.id}
            checked={f.grades.includes(g.id)}
            onChange={() => set({ grades: toggle(f.grades, g.id) })}
            label={
              <span>
                {g.label}
                <span className="block text-[11px] text-zinc-500">{g.desc}</span>
              </span>
            }
            count={count('grades', (p) => p.grades.includes(g.id))}
          />
        ))}
      </Group>

      {storages.length > 0 && (
        <Group title="Storage" active={f.storage.length}>
          <div className="grid grid-cols-2 gap-1">
            {storages.map((s) => (
              <Check
                key={s}
                checked={f.storage.includes(s)}
                onChange={() => set({ storage: toggle(f.storage, s) })}
                label={s}
                count={count('storage', (p) => p.storages.some((x) => x.storage === s))}
              />
            ))}
          </div>
        </Group>
      )}

      {rams.length > 0 && (
        <Group title="RAM" active={f.ram.length}>
          <div className="grid grid-cols-2 gap-1">
            {rams.map((s) => (
              <Check
                key={s}
                checked={f.ram.includes(s)}
                onChange={() => set({ ram: toggle(f.ram, s) })}
                label={s}
                count={count('ram', (p) => p.storages.some((x) => x.ram === s))}
              />
            ))}
          </div>
        </Group>
      )}

      <Group title="Battery health" active={f.battery ? 1 : 0}>
        <Pills
          value={f.battery}
          onChange={(v) => set({ battery: v })}
          options={[
            { v: 0, label: 'Any' },
            { v: 85, label: '85%+' },
            { v: 90, label: '90%+' },
            { v: 95, label: '95%+' },
          ]}
        />
      </Group>

      <Group title="Colour" active={f.colors.length}>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => {
            const on = f.colors.includes(c);
            const n = count('colors', (p) => p.colors.includes(c));
            const toneGrad = getToneGradient(c);
            const toneName = getToneName(c);
            return (
              <button
                key={c}
                onClick={() => set({ colors: toggle(f.colors, c) })}
                title={`${toneName} (${n})`}
                className={`flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[12px] transition ${
                  on ? 'border-sky-400 bg-sky-400/15 text-white' : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
                } ${n === 0 && !on ? 'opacity-35' : ''}`}
              >
                <span
                  className="h-5 w-5 rounded-full ring-1 ring-white/25"
                  style={{ background: `linear-gradient(135deg, ${toneGrad[0]}, ${toneGrad[1]})` }}
                />
                {toneName}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Customer rating" active={f.rating ? 1 : 0}>
        <Pills
          value={f.rating}
          onChange={(v) => set({ rating: v })}
          options={[
            { v: 0, label: 'Any' },
            { v: 4.5, label: '4.5★ +' },
            { v: 4.7, label: '4.7★ +' },
            { v: 4.8, label: '4.8★ +' },
          ]}
        />
      </Group>

      <Group title="Discount" active={f.discount ? 1 : 0}>
        <Pills
          value={f.discount}
          onChange={(v) => set({ discount: v })}
          options={[
            { v: 0, label: 'Any' },
            { v: 30, label: '30%+ off' },
            { v: 40, label: '40%+ off' },
            { v: 50, label: '50%+ off' },
          ]}
        />
      </Group>

      <Group title="Release year" active={f.years.length} defaultOpen={false}>
        <div className="grid grid-cols-2 gap-1">
          {years.map((y) => (
            <Check
              key={y}
              checked={f.years.includes(y)}
              onChange={() => set({ years: toggle(f.years, y) })}
              label={String(y)}
              count={count('years', (p) => p.year === y)}
            />
          ))}
        </div>
      </Group>

      <Group title="Warranty" active={f.warranty ? 1 : 0} defaultOpen={false}>
        <Pills
          value={f.warranty}
          onChange={(v) => set({ warranty: v })}
          options={[
            { v: 0, label: 'Any' },
            { v: 6, label: '6 months+' },
            { v: 12, label: '12 months' },
          ]}
        />
      </Group>

      <Group title="Features" active={f.features.length} defaultOpen={false}>
        {features.map((x) => (
          <Check
            key={x}
            checked={f.features.includes(x)}
            onChange={() => set({ features: toggle(f.features, x) })}
            label={x}
            count={count('features', (p) => p.features.includes(x))}
          />
        ))}
      </Group>
    </div>
  );
}

/* ------------------------------------------------------------ page */
export function ProductsPage({
  onAdd,
  likes,
  toggleLike,
  query,
  initialProducts,
}: {
  onAdd: AddFn;
  likes: Set<string>;
  toggleLike: (id: string) => void;
  query: URLSearchParams;
  initialProducts?: Product[];
}) {
  const [items, setItems] = useState<Product[]>(() =>
    initialProducts && initialProducts.length > 0 ? initialProducts : [...PRODUCTS],
  );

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

  const [f, setF] = useState<Filters>(() => {
    const cat = query.get('cat') as Cat | null;
    const brand = query.get('brand');
    return {
      ...EMPTY,
      cats: cat && CATS.includes(cat) ? [cat] : [],
      brands: brand ? [brand] : [],
      q: query.get('q') ?? '',
      savedOnly: query.get('saved') === '1',
    };
  });
  const [sort, setSort] = useState('new');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [visible, setVisible] = useState(9);
  const [drawer, setDrawer] = useState(false);

  const set = (patch: Partial<Filters>) => {
    setF((prev) => ({ ...prev, ...patch }));
    setVisible(9);
  };

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawer]);

  const results = useMemo(() => {
    const l = apply(items, f, likes);
    const getTime = (p: Product) => (p.createdAt ? new Date(p.createdAt).getTime() : 0);
    const by: Record<string, (a: Product, b: Product) => number> = {
      new: (a, b) => getTime(b) - getTime(a) || (b.year - a.year),
      feat: (a, b) => getTime(b) - getTime(a) || +(b.stock > 0) - +(a.stock > 0) || b.reviews * b.rating - a.reviews * a.rating,
      low: (a, b) => lowestPrice(a) - lowestPrice(b),
      high: (a, b) => lowestPrice(b) - lowestPrice(a),
      save: (a, b) => discountOf(b) - discountOf(a),
      rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
      battery: (a, b) => b.battery - a.battery,
    };
    return [...l].sort(by[sort] || by.new);
  }, [items, f, sort, likes]);

  /* active chips */
  const chips: { label: string; remove: () => void }[] = [];
  const rm = <K extends keyof Filters>(k: K, v: Filters[K] extends (infer U)[] ? U : never) => () =>
    set({ [k]: (f[k] as unknown[]).filter((x) => x !== v) } as Partial<Filters>);
  if (f.q) chips.push({ label: `“${f.q}”`, remove: () => set({ q: '' }) });
  f.cats.forEach((c) => chips.push({ label: c, remove: rm('cats', c) }));
  f.brands.forEach((c) => chips.push({ label: c, remove: rm('brands', c) }));
  if (f.min > 0 || f.max < PRICE_MAX)
    chips.push({ label: `${taka(f.min)} – ${taka(f.max)}`, remove: () => set({ min: 0, max: PRICE_MAX }) });
  f.grades.forEach((g) => chips.push({ label: GRADES.find((x) => x.id === g)!.label, remove: rm('grades', g) }));
  f.storage.forEach((c) => chips.push({ label: c, remove: rm('storage', c) }));
  f.ram.forEach((c) => chips.push({ label: `${c} RAM`, remove: rm('ram', c) }));
  if (f.battery) chips.push({ label: `Battery ${f.battery}%+`, remove: () => set({ battery: 0 }) });
  f.colors.forEach((c) => chips.push({ label: getToneName(c), remove: rm('colors', c) }));
  if (f.rating) chips.push({ label: `${f.rating}★+`, remove: () => set({ rating: 0 }) });
  if (f.discount) chips.push({ label: `${f.discount}%+ off`, remove: () => set({ discount: 0 }) });
  f.years.forEach((c) => chips.push({ label: String(c), remove: rm('years', c) }));
  if (f.warranty) chips.push({ label: `${f.warranty}mo+ warranty`, remove: () => set({ warranty: 0 }) });
  f.features.forEach((c) => chips.push({ label: c, remove: rm('features', c) }));
  if (f.inStock) chips.push({ label: 'In stock', remove: () => set({ inStock: false }) });
  if (f.savedOnly) chips.push({ label: 'Saved', remove: () => set({ savedOnly: false }) });

  const reset = () => set({ ...EMPTY });
  const activeCat = f.cats.length === 1 ? f.cats[0] : f.cats.length === 0 ? 'All' : null;

  return (
    <div className="page-in">
      {/* header */}
      <section className="relative overflow-hidden px-5 pt-32 pb-10 sm:pt-40">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[130px]" />
        <div className="relative mx-auto max-w-7xl">
          <nav className="mb-6 flex items-center gap-2 text-xs text-zinc-500">
            <Link to="/" className="transition hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="text-zinc-300">Products</span>
          </nav>
          <h1 className="text-5xl font-semibold tracking-tight sm:text-7xl">
            <span className="text-silver">Shop </span>
            <span className="text-gradient">certified.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-zinc-400">
            {items.length} premium devices, each inspected on 40 points. Filter by exactly what you
            need.
          </p>

          {/* category quick tabs */}
          <div className="no-scrollbar -mx-5 mt-10 flex gap-2 overflow-x-auto px-5 pb-1">
            {CATS.map((c) => {
              const n = c === 'All' ? items.length : items.filter((p) => p.cat === c).length;
              const on = activeCat === c;
              return (
                <button
                  key={c}
                  onClick={() => set({ cats: c === 'All' ? [] : [c as Cat] })}
                  className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-medium transition-all duration-300 ${
                    on
                      ? 'bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.2)]'
                      : 'glass text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon name={CAT_ICON[c]} className="h-4 w-4" />
                  {c}
                  <span className={`text-xs ${on ? 'text-zinc-500' : 'text-zinc-600'}`}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-5 pb-28">
        <div className="mx-auto flex max-w-7xl gap-8">
          {/* sidebar */}
          <aside className="hidden w-[290px] shrink-0 lg:block">
            <div className="no-scrollbar sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-[28px] border border-white/10 bg-white/[.03] px-5 py-2">
              <div className="flex items-center justify-between border-b border-white/[.07] py-4">
                <p className="flex items-center gap-2 font-semibold">
                  <Icon name="filter" className="h-4 w-4" /> Filters
                </p>
                {chips.length > 0 && (
                  <button onClick={reset} className="text-xs text-sky-400 transition hover:text-sky-300">
                    Clear all ({chips.length})
                  </button>
                )}
              </div>
              <FilterPanel f={f} set={set} likes={likes} items={items} />
            </div>
          </aside>

          {/* results */}
          <div className="min-w-0 flex-1">
            <div className="glass sticky top-[76px] z-30 mb-5 flex flex-wrap items-center gap-3 rounded-[24px] p-2.5">
              <label className="flex h-11 min-w-[180px] flex-1 items-center gap-2.5 rounded-full bg-black/40 px-4 text-zinc-400 ring-1 ring-white/10 focus-within:text-white focus-within:ring-sky-400/60">
                <Icon name="search" className="h-4 w-4" />
                <input
                  value={f.q}
                  onChange={(e) => set({ q: e.target.value })}
                  placeholder="Search model, brand, feature…"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
                />
                {f.q && (
                  <button onClick={() => set({ q: '' })} aria-label="Clear search" className="text-zinc-500 hover:text-white">
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                )}
              </label>

              <button
                onClick={() => setDrawer(true)}
                className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-black lg:hidden"
              >
                <Icon name="filter" className="h-4 w-4" />
                Filters
                {chips.length > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sky-500 px-1 text-[10px] text-white">
                    {chips.length}
                  </span>
                )}
              </button>

              <div className="relative h-11 rounded-full bg-black/40 ring-1 ring-white/10">
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="h-full appearance-none rounded-full bg-transparent pr-10 pl-4 text-sm text-zinc-200 outline-none"
                  aria-label="Sort products"
                >
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id} className="bg-zinc-900">
                      {s.label}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              </div>

              <div className="hidden h-11 items-center gap-1 rounded-full bg-black/40 p-1 ring-1 ring-white/10 sm:flex">
                {(['grid', 'list'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    aria-label={`${v} view`}
                    className={`grid h-9 w-9 place-items-center rounded-full transition ${
                      view === v ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Icon name={v} className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6 flex flex-wrap items-center gap-2">
              <p className="mr-2 text-sm text-zinc-400">
                <span className="font-semibold text-white">{results.length}</span>{' '}
                {results.length === 1 ? 'device' : 'devices'} found
              </p>
              {chips.map((c) => (
                <button
                  key={c.label}
                  onClick={c.remove}
                  className="animate-pop group flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 py-1 pr-2 pl-3 text-xs text-sky-100 transition hover:border-sky-400/60"
                >
                  {c.label}
                  <Icon name="close" className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                </button>
              ))}
              {chips.length > 1 && (
                <button onClick={reset} className="text-xs text-zinc-500 underline-offset-4 hover:text-white hover:underline">
                  Clear all
                </button>
              )}
            </div>

            {results.length === 0 ? (
              <div className="rounded-[32px] border border-white/10 bg-white/[.03] px-6 py-24 text-center">
                <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-white/5 text-zinc-500">
                  <Icon name="search" className="h-7 w-7" />
                </div>
                <p className="text-xl font-medium">No devices match these filters.</p>
                <p className="mt-2 text-zinc-500">Try removing a filter or widening your price range.</p>
                <button onClick={reset} className="mt-6 rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition hover:scale-[1.03]">
                  Reset all filters
                </button>
              </div>
            ) : (
              <>
                <div className={view === 'grid' ? 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3' : 'flex flex-col gap-5'}>
                  {results.slice(0, visible).map((p, i) => (
                    <ProductCard
                      key={`${p.id}-${view}-${f.grades.join()}`}
                      p={p}
                      index={i % 9}
                      layout={view}
                      liked={likes.has(p.id)}
                      onLike={() => toggleLike(p.id)}
                      onAdd={onAdd}
                      defaultGrade={f.grades[0]}
                    />
                  ))}
                </div>
                {visible < results.length && (
                  <div className="mt-12 text-center">
                    <button
                      onClick={() => setVisible((v) => v + 9)}
                      className="glass inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-medium transition hover:bg-white/10"
                    >
                      Load more · {results.length - visible} remaining
                      <Icon name="chevron" className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* mobile drawer */}
      <div className={`fixed inset-0 z-[90] lg:hidden ${drawer ? '' : 'pointer-events-none'}`}>
        <div
          onClick={() => setDrawer(false)}
          className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-500 ${drawer ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          className={`absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-[32px] border-t border-white/10 bg-zinc-950/95 backdrop-blur-3xl transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
            drawer ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-white/20" />
          <div className="flex items-center justify-between px-6 py-4">
            <p className="text-lg font-semibold">Filters</p>
            <div className="flex items-center gap-3">
              {chips.length > 0 && (
                <button onClick={reset} className="text-sm text-sky-400">
                  Clear all
                </button>
              )}
              <button onClick={() => setDrawer(false)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10" aria-label="Close filters">
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-6">
            <FilterPanel f={f} set={set} likes={likes} items={items} />
          </div>
          <div className="border-t border-white/10 p-4">
            <button
              onClick={() => setDrawer(false)}
              className="h-14 w-full rounded-full bg-white text-[15px] font-medium text-black"
            >
              Show {results.length} {results.length === 1 ? 'result' : 'results'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
