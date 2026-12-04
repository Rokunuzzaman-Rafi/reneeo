'use client';

import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { GRADES, TONES, TONE_GLOW, TONE_NAMES, getToneGradient, getToneName, priceFor, taka, type GradeId, type Product, type Tone } from '../data';
import { Link } from '../router';
import { CITIES, depositFor, fmtDate, sourcingDays, useStore, type Order, type OrderItem } from '../store';
import { waProduct } from '../whatsapp';
import { Device } from './Devices';
import { Field, Icon, WhatsAppButton, inputCls } from './ui';

export interface PreorderReq {
  product: Product;
  gradeId?: GradeId;
  storageIdx?: number;
  color?: Tone;
}
type Req = PreorderReq & { nonce: number };

const Ctx = createContext<{ openPreorder: (r: PreorderReq) => void } | null>(null);

export function usePreorder() {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePreorder must be used inside PreorderProvider');
  return c;
}

const METHODS = [
  { id: 'bKash', sub: 'Instant', icon: 'wallet' },
  { id: 'Nagad', sub: 'Instant', icon: 'wallet' },
  { id: 'Card', sub: 'Visa · Mastercard', icon: 'card' },
];

export function PreorderProvider({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<Req | null>(null);
  const [shown, setShown] = useState<Req | null>(null);

  useEffect(() => {
    if (req) {
      setShown(req);
      return;
    }
    const t = window.setTimeout(() => setShown(null), 450);
    return () => window.clearTimeout(t);
  }, [req]);

  useEffect(() => {
    if (!req) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setReq(null);
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [req]);

  const close = () => setReq(null);

  return (
    <Ctx.Provider value={{ openPreorder: (r) => setReq({ ...r, nonce: Date.now() }) }}>
      {children}
      <div
        className={`fixed inset-0 z-[92] flex items-end justify-center sm:items-center sm:p-6 ${req ? '' : 'pointer-events-none'}`}
        role="dialog"
        aria-modal="true"
        aria-label="Pre-order"
        aria-hidden={!req}
      >
        <div onClick={close} className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-500 ${req ? 'opacity-100' : 'opacity-0'}`} />
        <div
          className={`relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[32px] border border-white/10 bg-zinc-950/95 shadow-[0_-30px_100px_rgba(0,0,0,.7)] backdrop-blur-3xl transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:max-h-[88vh] sm:rounded-[36px] ${
            req ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
          }`}
        >
          {shown && <Sheet key={shown.nonce} req={shown} onClose={close} />}
        </div>
      </div>
    </Ctx.Provider>
  );
}

function Sheet({ req, onClose }: { req: Req; onClose: () => void }) {
  const { user, placeOrder, notify } = useStore();
  const p = req.product;
  const avail = GRADES.filter((g) => p.grades.includes(g.id));
  const [gradeId, setGradeId] = useState<GradeId>(
    req.gradeId && p.grades.includes(req.gradeId) ? req.gradeId : p.grades.includes('excellent') ? 'excellent' : avail[0].id,
  );
  const [st, setSt] = useState(Math.min(req.storageIdx ?? 0, p.storages.length - 1));
  const [color, setColor] = useState<Tone>(req.color && p.colors.includes(req.color) ? req.color : p.colors[0]);
  const [method, setMethod] = useState('bKash');
  const def = user?.addresses.find((a) => a.isDefault) ?? user?.addresses[0];
  const [form, setForm] = useState({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    line1: def ? `${def.line1}, ${def.area}` : '',
    city: def?.city ?? 'Dhaka',
    note: '',
  });
  const [done, setDone] = useState<Order | null>(null);

  const grade = GRADES.find((g) => g.id === gradeId) ?? GRADES[1];
  const { price, retail } = priceFor(p, st, grade);
  const deposit = depositFor(price);
  const soldOut = p.stock === 0;
  const [dMin, dMax] = sourcingDays(soldOut);
  const now = Date.now();
  const wa = waProduct(p, { grade: grade.label, variant: p.storages[st].label, color, price, intent: 'preorder' });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const item: OrderItem = {
      productId: p.id,
      name: p.name,
      kind: p.kind,
      tone: color,
      grade: grade.label,
      variant: p.storages[st].label,
      qty: 1,
      unit: price,
      price,
      retail,
      plan: false,
      warranty: p.warranty,
      co2: p.co2,
    };
    const o = placeOrder({
      items: [item],
      payment: `${method} · ${taka(deposit)} deposit`,
      address: { name: form.name.trim(), phone: form.phone.trim(), line1: form.line1.trim(), area: '', city: form.city },
      delivery: 0,
      note: form.note,
      preorder: { deposit, expectedAt: new Date(now + Math.round((dMin + dMax) / 2) * 864e5).toISOString() },
    });
    setDone(o);
    notify(`Pre-order ${o.id} confirmed · ${taka(deposit)} deposit`);
  };

  const label = (t: string) => <p className="mb-2 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">{t}</p>;

  return (
    <>
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-fuchsia-400/15 text-fuchsia-300">
            <Icon name="calendar" className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] tracking-widest text-zinc-500 uppercase">Pre-order</p>
            <p className="leading-tight font-semibold">{p.name}</p>
          </div>
        </div>
        <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>

      {done ? (
        <div className="animate-pop flex flex-col items-center overflow-y-auto px-6 py-10 text-center">
          <div className="relative mb-6 grid h-24 w-24 place-items-center">
            <span className="animate-ping-soft absolute inset-0 rounded-full bg-fuchsia-400/30" />
            <span className="grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-fuchsia-500 to-indigo-500 text-white shadow-[0_0_60px_rgba(217,70,239,0.5)]">
              <Icon name="check" className="h-10 w-10" />
            </span>
          </div>
          <h3 className="text-2xl font-semibold">Pre-order confirmed</h3>
          <p className="mt-2 max-w-md text-zinc-400">
            We’ll call {done.address.phone} to confirm, and message you the moment your {p.name} passes inspection.
          </p>
          <div className="mt-6 w-full max-w-sm space-y-2 rounded-3xl bg-white/5 p-5 text-left text-sm ring-1 ring-white/10">
            <div className="flex justify-between">
              <span className="text-zinc-500">Pre-order ID</span>
              <span className="font-semibold tracking-wider">{done.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Expected</span>
              <span>
                {fmtDate(now + dMin * 864e5)} – {fmtDate(now + dMax * 864e5)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Deposit paid</span>
              <span className="tabular-nums">{taka(deposit)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Balance on delivery</span>
              <span className="font-medium tabular-nums">{taka(price - deposit)}</span>
            </div>
          </div>
          <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
            {user ? (
              <Link to="/account/orders" onClick={onClose} className="flex h-12 items-center justify-center gap-2 rounded-full bg-white text-sm font-medium text-black transition hover:scale-[1.02]">
                <Icon name="box" className="h-4 w-4" /> Track in My Orders
              </Link>
            ) : (
              <Link to="/login?mode=signup" onClick={onClose} className="flex h-12 items-center justify-center gap-2 rounded-full bg-white text-sm font-medium text-black transition hover:scale-[1.02]">
                <Icon name="user" className="h-4 w-4" /> Create account to track
              </Link>
            )}
            <WhatsAppButton href={wa} label="Questions? Chat on WhatsApp" size="lg" className="w-full" />
            <button onClick={onClose} className="mt-1 text-sm text-zinc-400 transition hover:text-white">
              Continue shopping
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="grid gap-6 p-6 sm:grid-cols-[250px_1fr]">
              {/* left: visual + money */}
              <div className="space-y-4">
                <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[28px] border border-white/10 bg-white/[.03]">
                  <span className="absolute inset-0 transition-all duration-700" style={{ background: `radial-gradient(circle at 50% 65%, ${TONE_GLOW[color]}, transparent 62%)` }} />
                  {p.featuredImage || p.galleryImages?.[0] ? (
                    <img
                      src={p.featuredImage || p.galleryImages?.[0]}
                      alt={p.name}
                      className="animate-pop relative h-[72%] w-[72%] object-contain p-2 drop-shadow-[0_20px_40px_rgba(0,0,0,.6)]"
                    />
                  ) : (
                    <Device key={color} kind={p.kind} tone={color} className="animate-pop relative h-[72%] w-[72%]" />
                  )}
                  <span className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[10px] font-medium ${soldOut ? 'bg-amber-400/15 text-amber-300' : 'bg-emerald-400/15 text-emerald-300'}`}>
                    {soldOut ? 'Sold out · we’ll source it' : 'In stock · reserve yours'}
                  </span>
                </div>
                <div className="rounded-[24px] bg-black/40 p-4 text-sm ring-1 ring-white/10">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Price today</span>
                    <span key={price} className="animate-pop tabular-nums">{taka(price)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-zinc-500">
                    <span>Brand new</span>
                    <span className="line-through tabular-nums">{taka(retail)}</span>
                  </div>
                  <div className="my-3 h-px bg-white/10" />
                  <div className="flex justify-between font-medium">
                    <span>Deposit now · 10%</span>
                    <span className="tabular-nums">{taka(deposit)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Balance on delivery</span>
                    <span className="tabular-nums">{taka(price - deposit)}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-fuchsia-400/10 px-3 py-2 text-xs text-fuchsia-200">
                    <Icon name="clock" className="h-3.5 w-3.5 shrink-0" /> Expected in {dMin}–{dMax} days
                  </div>
                </div>
              </div>

              {/* right: config + contact */}
              <div className="space-y-5">
                <p className="text-sm leading-relaxed text-zinc-400">
                  {soldOut
                    ? 'This device is sold out right now. Lock today’s price with a small refundable deposit and we’ll source your exact configuration.'
                    : 'Reserve this exact configuration with a refundable deposit — we’ll hold it for you and deliver on your schedule.'}
                </p>

                <div>
                  {label('Condition')}
                  <div className="grid grid-cols-3 gap-1 rounded-full bg-black/40 p-1 ring-1 ring-white/10">
                    {GRADES.map((g) => {
                      const ok = p.grades.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          disabled={!ok}
                          onClick={() => setGradeId(g.id)}
                          className={`rounded-full py-1.5 text-[12px] font-medium transition-all duration-300 ${
                            gradeId === g.id ? 'bg-white text-black shadow-lg' : ok ? 'text-zinc-400 hover:text-white' : 'text-zinc-700 line-through'
                          }`}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  {label(p.kind === 'watch' ? 'Size' : p.kind === 'buds' ? 'Port' : p.kind === 'headphones' ? 'Edition' : 'Configuration')}
                  <div className="flex flex-wrap gap-2">
                    {p.storages.map((s, i) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setSt(i)}
                        className={`rounded-full border px-3.5 py-1.5 text-[12px] transition ${
                          st === i ? 'border-sky-400 bg-sky-400/10 text-white' : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    {label('Colour')}
                    <span className="mb-2 text-xs text-zinc-300">— {getToneName(color)}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {p.colors.map((c) => {
                      const toneGrad = getToneGradient(c);
                      const toneName = getToneName(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColor(c)}
                          title={toneName}
                          aria-label={toneName}
                          className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-zinc-950 transition hover:scale-110 ${color === c ? 'ring-2 ring-white' : 'ring-1 ring-white/20'}`}
                          style={{ background: `linear-gradient(135deg, ${toneGrad[0]}, ${toneGrad[1]})` }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Full name">
                    <input required autoComplete="name" className={inputCls} placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </Field>
                  <Field label="Phone">
                    <input required type="tel" autoComplete="tel" pattern="[0-9+ \-]{10,15}" className={inputCls} placeholder="01XXXXXXXXX" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </Field>
                  <Field label="Delivery address">
                    <input required className={inputCls} placeholder="House, road, area" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
                  </Field>
                  <Field label="City">
                    <select className={`${inputCls} appearance-none`} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                      {CITIES.map((c) => (
                        <option key={c} value={c} className="bg-zinc-900">
                          {c}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Field label="Note (optional)">
                  <input className={inputCls} placeholder="e.g. prefer delivery after 6 PM" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                </Field>

                <div>
                  {label('Pay deposit with')}
                  <div className="grid grid-cols-3 gap-2">
                    {METHODS.map((m) => {
                      const on = method === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMethod(m.id)}
                          className={`rounded-2xl border p-3 text-left transition ${on ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'}`}
                        >
                          <Icon name={m.icon} className={`h-4 w-4 ${on ? 'text-sky-300' : 'text-zinc-500'}`} />
                          <p className="mt-2 text-sm font-medium">{m.id}</p>
                          <p className="text-[11px] text-zinc-500">{m.sub}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 p-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row">
              <button className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500 text-[15px] font-medium text-white shadow-[0_10px_40px_rgba(217,70,239,0.4)] transition hover:scale-[1.02] active:scale-[.98]">
                <Icon name="lock" className="h-4 w-4" /> Confirm pre-order · {taka(deposit)} deposit
              </button>
              <WhatsAppButton href={wa} label="Pre-order via WhatsApp" size="xl" />
            </div>
            <p className="mt-2.5 text-center text-[11px] text-zinc-500">
              100% refundable if we can’t source your device or you cancel before dispatch · Price locked for the full window
            </p>
          </div>
        </form>
      )}
    </>
  );
}
