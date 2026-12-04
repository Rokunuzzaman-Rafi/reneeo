'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { taka } from '../data';
import { scrollToId } from '../router';
import { CountUp, Icon, Reveal, SectionHead, Spot } from '../components/ui';

/* ------------------------------------------------------------ data */
type TypeId = 'iphone' | 'samsung' | 'android' | 'macbook' | 'windows' | 'tablet' | 'watch';

const TYPES: { id: TypeId; label: string; icon: string; mult: number; models: string[] }[] = [
  { id: 'iphone', label: 'iPhone', icon: 'phone', mult: 1.4, models: ['iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 13', 'iPhone 12', 'iPhone 11', 'iPhone XR / XS', 'iPhone SE'] },
  { id: 'samsung', label: 'Samsung', icon: 'phone', mult: 1.2, models: ['Galaxy S24 Ultra', 'Galaxy S24', 'Galaxy S23 Ultra', 'Galaxy S23', 'Galaxy Z Flip / Fold', 'Galaxy A-series'] },
  { id: 'android', label: 'Other Android', icon: 'phone', mult: 0.85, models: ['Google Pixel', 'OnePlus', 'Xiaomi / Redmi', 'Realme', 'Oppo / Vivo', 'Other'] },
  { id: 'macbook', label: 'MacBook', icon: 'laptop', mult: 2.2, models: ['MacBook Pro 16″', 'MacBook Pro 14″', 'MacBook Air 15″', 'MacBook Air 13″ M2/M3', 'MacBook Air M1', 'Intel MacBook'] },
  { id: 'windows', label: 'Windows laptop', icon: 'laptop', mult: 1.3, models: ['Dell XPS', 'Lenovo ThinkPad', 'HP Spectre / Envy', 'ASUS ROG / Zenbook', 'Other'] },
  { id: 'tablet', label: 'iPad / Tablet', icon: 'tablet', mult: 1.5, models: ['iPad Pro', 'iPad Air', 'iPad', 'iPad mini', 'Galaxy Tab'] },
  { id: 'watch', label: 'Smartwatch', icon: 'watch', mult: 0.9, models: ['Apple Watch Ultra', 'Apple Watch Series 7–9', 'Apple Watch SE', 'Galaxy Watch'] },
];

type IssueId = 'screen' | 'battery' | 'port' | 'camera' | 'back' | 'audio' | 'water' | 'software' | 'faceid' | 'keyboard' | 'board';

const ISSUES: { id: IssueId; label: string; icon: string; base: number; hours: number; for: TypeId[] | 'all' }[] = [
  { id: 'screen', label: 'Screen / display', icon: 'phone', base: 6000, hours: 1, for: 'all' },
  { id: 'battery', label: 'Battery replacement', icon: 'battery', base: 3200, hours: 0.75, for: 'all' },
  { id: 'port', label: 'Charging port', icon: 'zap', base: 2000, hours: 1, for: ['iphone', 'samsung', 'android', 'macbook', 'windows', 'tablet'] },
  { id: 'camera', label: 'Camera', icon: 'camera', base: 4200, hours: 1, for: ['iphone', 'samsung', 'android', 'tablet'] },
  { id: 'back', label: 'Back glass', icon: 'sparkle', base: 3500, hours: 2, for: ['iphone', 'samsung', 'android'] },
  { id: 'audio', label: 'Speaker / mic', icon: 'sound', base: 1800, hours: 1, for: 'all' },
  { id: 'water', label: 'Water damage', icon: 'drop', base: 3000, hours: 24, for: 'all' },
  { id: 'software', label: 'Software / OS', icon: 'refresh', base: 800, hours: 0.5, for: 'all' },
  { id: 'faceid', label: 'Face ID / Touch ID', icon: 'lock', base: 5000, hours: 3, for: ['iphone', 'tablet'] },
  { id: 'keyboard', label: 'Keyboard / trackpad', icon: 'laptop', base: 5500, hours: 4, for: ['macbook', 'windows'] },
  { id: 'board', label: 'Motherboard repair', icon: 'chip', base: 8000, hours: 48, for: 'all' },
];

const MODES = [
  { id: 'walkin', label: 'Walk-in', sub: 'Visit our Dhanmondi lab', icon: 'home', fee: 0 },
  { id: 'pickup', label: 'Doorstep pickup', sub: 'We collect & return', icon: 'truck', fee: 300 },
  { id: 'express', label: 'Express', sub: 'Same-day priority', icon: 'zap', fee: 700 },
];

const SLOTS = ['10:00 – 12:00', '12:00 – 14:00', '14:00 – 16:00', '16:00 – 18:00', '18:00 – 20:00'];

const SERVICES = [
  { icon: 'phone', name: 'Screen replacement', from: 3500, time: '45 min', color: 'sky' },
  { icon: 'battery', name: 'Battery replacement', from: 2200, time: '30 min', color: 'emerald' },
  { icon: 'camera', name: 'Camera repair', from: 2800, time: '1 hour', color: 'violet' },
  { icon: 'zap', name: 'Charging port', from: 1500, time: '1 hour', color: 'amber' },
  { icon: 'drop', name: 'Water damage', from: 2500, time: '24 hours', color: 'cyan' },
  { icon: 'laptop', name: 'MacBook & laptop', from: 3000, time: '1–2 days', color: 'indigo' },
  { icon: 'chip', name: 'Motherboard / IC', from: 6000, time: '2 days', color: 'rose' },
  { icon: 'refresh', name: 'Software & data recovery', from: 800, time: '30 min', color: 'lime' },
];

const COLOR: Record<string, string> = {
  sky: 'bg-sky-400/15 text-sky-300',
  emerald: 'bg-emerald-400/15 text-emerald-300',
  violet: 'bg-violet-400/15 text-violet-300',
  amber: 'bg-amber-400/15 text-amber-300',
  cyan: 'bg-cyan-400/15 text-cyan-300',
  indigo: 'bg-indigo-400/15 text-indigo-300',
  rose: 'bg-rose-400/15 text-rose-300',
  lime: 'bg-lime-400/15 text-lime-300',
};

const fmtTime = (h: number) => (h < 1 ? `${Math.round(h * 60)} min` : h < 24 ? `${h} hr${h > 1 ? 's' : ''}` : `${Math.round(h / 24)} day${h >= 48 ? 's' : ''}`);

/* ------------------------------------------------------------ estimator */
function Estimator() {
  const [type, setType] = useState<TypeId>('iphone');
  const [model, setModel] = useState(0);
  const [issues, setIssues] = useState<IssueId[]>(['screen']);
  const [mode, setMode] = useState('walkin');
  const [stage, setStage] = useState<'est' | 'form' | 'done'>('est');
  const [ticket, setTicket] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', date: '', slot: SLOTS[0], address: '', notes: '' });

  const t = TYPES.find((x) => x.id === type)!;
  const avail = ISSUES.filter((i) => i.for === 'all' || i.for.includes(type));
  const modelFactor = 1 + (t.models.length - 1 - model) * 0.07;
  const m = MODES.find((x) => x.id === mode)!;

  const lines = useMemo(
    () =>
      issues
        .map((id) => avail.find((a) => a.id === id))
        .filter(Boolean)
        .map((i) => ({ ...i!, price: Math.round((i!.base * t.mult * modelFactor) / 50) * 50 })),
    [issues, avail, t.mult, modelFactor],
  );
  const multiDiscount = lines.length >= 2 ? Math.round(lines.reduce((s, l) => s + l.price, 0) * 0.1) : 0;
  const total = lines.reduce((s, l) => s + l.price, 0) - multiDiscount + m.fee;
  const hours = Math.max(0, ...lines.map((l) => l.hours)) * (mode === 'express' ? 0.5 : 1);

  const pickType = (id: TypeId) => {
    setType(id);
    setModel(0);
    const ok = ISSUES.filter((i) => i.for === 'all' || i.for.includes(id)).map((i) => i.id);
    setIssues((prev) => {
      const keep = prev.filter((p) => ok.includes(p));
      return keep.length ? keep : ['screen'];
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const tid = `RN-${Math.floor(10000 + Math.random() * 89999)}`;
    setTicket(tid);
    setStage('done');

    if (typeof window !== 'undefined') {
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/servicing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceModel: `${t.models[model]} (${t.label})`,
          problemDescription: `${lines.map((l) => l.label).join(', ')} | Mode: ${m.label} | Slot: ${form.slot}`,
          customerName: form.name,
          customerPhone: form.phone,
          customerEmail: `${form.phone.replace(/[^0-9]/g, '')}@customer.reneoo.com`,
          estimatedCostBDT: total,
        }),
      }).catch(() => {});
    }
  };

  const input =
    'h-12 w-full rounded-2xl bg-black/40 px-4 text-sm text-white ring-1 ring-white/10 outline-none placeholder:text-zinc-600 focus:ring-sky-400/60';

  return (
    <section id="estimate" className="scroll-mt-24 px-5 py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow="Instant estimate"
          title={
            <>
              Know the price <span className="text-gradient">before we start.</span>
            </>
          }
          sub="Transparent, upfront pricing. No hidden fees, no surprises. Select multiple issues to save 10%."
        />

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          {/* left: config */}
          <Reveal>
            <div className="space-y-6 rounded-[36px] border border-white/10 bg-white/[.03] p-6 sm:p-8">
              <div>
                <p className="mb-4 flex items-center gap-3 text-sm font-medium">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-semibold text-black">1</span>
                  Choose your device
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TYPES.map((x) => (
                    <button
                      key={x.id}
                      onClick={() => pickType(x.id)}
                      className={`flex flex-col items-center gap-2 rounded-2xl border px-3 py-4 text-[13px] transition ${
                        type === x.id
                          ? 'border-sky-400 bg-sky-400/10 text-white shadow-[0_0_30px_rgba(56,189,248,0.2)]'
                          : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <Icon name={x.icon} className="h-6 w-6" />
                      {x.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-4 flex items-center gap-3 text-sm font-medium">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-semibold text-black">2</span>
                  Select model
                </p>
                <div className="flex flex-wrap gap-2">
                  {t.models.map((x, i) => (
                    <button
                      key={x}
                      onClick={() => setModel(i)}
                      className={`rounded-full border px-4 py-2 text-[13px] transition ${
                        model === i ? 'border-white bg-white text-black' : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-4 flex items-center gap-3 text-sm font-medium">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-semibold text-black">3</span>
                  What needs fixing? <span className="text-xs font-normal text-zinc-500">(select all that apply)</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {avail.map((i) => {
                    const on = issues.includes(i.id);
                    return (
                      <button
                        key={i.id}
                        onClick={() => setIssues((p) => (on ? p.filter((x) => x !== i.id) : [...p, i.id]))}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                          on ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'
                        }`}
                      >
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${on ? 'bg-sky-400 text-black' : 'bg-white/5 text-zinc-400'}`}>
                          <Icon name={i.icon} className="h-4 w-4" />
                        </span>
                        <span className="flex-1">
                          <span className="block text-[13px] font-medium text-white">{i.label}</span>
                          <span className="block text-[11px] text-zinc-500">~{fmtTime(i.hours)}</span>
                        </span>
                        <span className={`grid h-5 w-5 place-items-center rounded-md border ${on ? 'border-sky-400 bg-sky-500' : 'border-white/20'}`}>
                          {on && <Icon name="check" className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-4 flex items-center gap-3 text-sm font-medium">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-semibold text-black">4</span>
                  How would you like service?
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {MODES.map((x) => (
                    <button
                      key={x.id}
                      onClick={() => setMode(x.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        mode === x.id ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'
                      }`}
                    >
                      <Icon name={x.icon} className={`h-5 w-5 ${mode === x.id ? 'text-sky-300' : 'text-zinc-500'}`} />
                      <p className="mt-3 text-sm font-medium">{x.label}</p>
                      <p className="text-[11px] text-zinc-500">{x.sub}</p>
                      <p className="mt-2 text-xs text-zinc-300">{x.fee ? `+${taka(x.fee)}` : 'Free'}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          {/* right: summary / booking */}
          <Reveal delay={100}>
            <div className="sticky top-24 overflow-hidden rounded-[36px] border border-white/10 bg-gradient-to-b from-white/[.08] to-white/[.02] p-6 sm:p-7">
              <div className="pointer-events-none absolute -top-24 -right-24 h-60 w-60 rounded-full bg-sky-500/25 blur-3xl" />

              {stage === 'est' && (
                <div className="relative">
                  <p className="text-xs tracking-widest text-zinc-500 uppercase">Your estimate</p>
                  <p className="mt-1 text-lg font-semibold">{t.models[model]}</p>
                  <div className="mt-5 space-y-2.5">
                    {lines.length === 0 && <p className="text-sm text-zinc-500">Select at least one issue.</p>}
                    {lines.map((l) => (
                      <div key={l.id} className="animate-pop flex justify-between text-sm">
                        <span className="text-zinc-300">{l.label}</span>
                        <span className="tabular-nums">{taka(l.price)}</span>
                      </div>
                    ))}
                    {multiDiscount > 0 && (
                      <div className="flex justify-between text-sm text-emerald-400">
                        <span>Multi-repair saving · 10%</span>
                        <span className="tabular-nums">−{taka(multiDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-300">{m.label}</span>
                      <span className="tabular-nums">{m.fee ? taka(m.fee) : 'Free'}</span>
                    </div>
                  </div>
                  <div className="my-5 h-px bg-white/10" />
                  <div className="flex items-end justify-between">
                    <span className="text-sm text-zinc-400">Estimated total</span>
                    <span key={total} className="animate-pop text-4xl font-semibold tracking-tight tabular-nums">
                      {taka(Math.max(0, total))}
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-black/40 p-3 ring-1 ring-white/10">
                      <Icon name="clock" className="h-4 w-4 text-sky-300" />
                      <p className="mt-2 text-[11px] text-zinc-500">Ready in</p>
                      <p className="text-sm font-medium">{lines.length ? fmtTime(hours) : '—'}</p>
                    </div>
                    <div className="rounded-2xl bg-black/40 p-3 ring-1 ring-white/10">
                      <Icon name="shield" className="h-4 w-4 text-emerald-300" />
                      <p className="mt-2 text-[11px] text-zinc-500">Repair warranty</p>
                      <p className="text-sm font-medium">90 days</p>
                    </div>
                  </div>
                  <button
                    disabled={!lines.length}
                    onClick={() => setStage('form')}
                    className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-white text-[15px] font-medium text-black transition hover:scale-[1.02] disabled:opacity-40 disabled:hover:scale-100"
                  >
                    Book this repair <Icon name="arrow" className="h-4 w-4" />
                  </button>
                  <p className="mt-3 text-center text-[11px] text-zinc-500">Free diagnosis · Pay only after repair</p>
                </div>
              )}

              {stage === 'form' && (
                <form onSubmit={submit} className="animate-pop relative space-y-3">
                  <button type="button" onClick={() => setStage('est')} className="mb-2 flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
                    <Icon name="back" className="h-3.5 w-3.5" /> Back to estimate
                  </button>
                  <p className="text-lg font-semibold">Book your slot</p>
                  <p className="text-xs text-zinc-500">
                    {t.models[model]} · {lines.length} issue{lines.length > 1 ? 's' : ''} · {taka(total)}
                  </p>
                  <input required className={input} placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <input required type="tel" pattern="[0-9+ ]{10,15}" className={input} placeholder="Phone (01XXXXXXXXX)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  <input required type="date" className={`${input} [color-scheme:dark]`} min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                  <div className="grid grid-cols-2 gap-1.5">
                    {SLOTS.map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => setForm({ ...form, slot: s })}
                        className={`rounded-xl border py-2 text-[11px] transition ${
                          form.slot === s ? 'border-sky-400 bg-sky-400/15 text-white' : 'border-white/10 text-zinc-400 hover:border-white/30'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  {mode !== 'walkin' && (
                    <input required className={input} placeholder="Pickup address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  )}
                  <textarea
                    className={`${input} h-20 resize-none py-3`}
                    placeholder="Anything else we should know? (optional)"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                  <button className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-[15px] font-medium text-white shadow-[0_10px_40px_rgba(99,102,241,0.4)] transition hover:scale-[1.02]">
                    Confirm booking
                  </button>
                </form>
              )}

              {stage === 'done' && (
                <div className="animate-pop relative py-6 text-center">
                  <div className="relative mx-auto mb-5 grid h-20 w-20 place-items-center">
                    <span className="animate-ping-soft absolute inset-0 rounded-full bg-emerald-400/30" />
                    <span className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 shadow-[0_0_50px_rgba(52,211,153,0.5)]">
                      <Icon name="check" className="h-9 w-9" />
                    </span>
                  </div>
                  <p className="text-xl font-semibold">Repair booked!</p>
                  <p className="mt-2 text-sm text-zinc-400">
                    {form.date} · {form.slot}
                  </p>
                  <div className="mx-auto mt-5 rounded-2xl bg-black/40 p-4 ring-1 ring-white/10">
                    <p className="text-[11px] text-zinc-500">Your ticket ID</p>
                    <p className="text-2xl font-semibold tracking-widest text-gradient">{ticket}</p>
                  </div>
                  <p className="mt-4 text-xs text-zinc-500">Use it below to track your repair in real time.</p>
                  <button
                    onClick={() => {
                      setStage('est');
                      setForm({ name: '', phone: '', date: '', slot: SLOTS[0], address: '', notes: '' });
                    }}
                    className="mt-5 text-sm text-sky-400 hover:text-sky-300"
                  >
                    Book another repair
                  </button>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ tracker */
const STATUSES = [
  { label: 'Booking received', icon: 'ticket' },
  { label: 'Device collected', icon: 'truck' },
  { label: 'Diagnosis complete', icon: 'search' },
  { label: 'Repair in progress', icon: 'wrench' },
  { label: 'Quality check', icon: 'shield' },
  { label: 'Ready for delivery', icon: 'check' },
];

function Tracker() {
  const [id, setId] = useState('');
  const [result, setResult] = useState<{ id: string; step: number } | null>(null);
  const [err, setErr] = useState('');

  const track = (e: FormEvent) => {
    e.preventDefault();
    const v = id.trim().toUpperCase();
    if (!/^RN-\d{5}$/.test(v)) {
      setErr('Ticket IDs look like RN-12345');
      setResult(null);
      return;
    }
    setErr('');
    const n = v.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
    setResult({ id: v, step: n % STATUSES.length });
  };

  return (
    <section id="track" className="scroll-mt-24 px-5 py-28">
      <div className="mx-auto max-w-3xl">
        <SectionHead eyebrow="Track repair" title={<>Where’s my <span className="text-gradient">device?</span></>} sub="Enter your ticket ID for live status updates." />
        <Reveal>
          <form onSubmit={track} className="glass mx-auto flex max-w-lg items-center gap-2 rounded-full p-1.5 pl-6">
            <Icon name="ticket" className="h-5 w-5 text-zinc-500" />
            <input
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="RN-48213"
              className="min-w-0 flex-1 bg-transparent tracking-wider text-white uppercase outline-none placeholder:text-zinc-600 placeholder:normal-case"
            />
            <button className="h-12 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.03]">Track</button>
          </form>
          {err && <p className="mt-3 text-center text-sm text-rose-400">{err}</p>}
          <p className="mt-3 text-center text-xs text-zinc-600">
            Try{' '}
            <button onClick={() => setId('RN-48213')} className="text-zinc-400 underline underline-offset-2 hover:text-white">
              RN-48213
            </button>
          </p>

          {result && (
            <div key={result.id} className="animate-pop mt-10 rounded-[32px] border border-white/10 bg-white/[.03] p-6 sm:p-8">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-500">Ticket</p>
                  <p className="text-lg font-semibold tracking-wider">{result.id}</p>
                </div>
                <span className="rounded-full bg-sky-400/15 px-3 py-1 text-xs text-sky-300">{STATUSES[result.step].label}</span>
              </div>
              <ol className="relative space-y-5">
                {STATUSES.map((s, i) => {
                  const done = i < result.step;
                  const cur = i === result.step;
                  return (
                    <li key={s.label} className="relative flex items-center gap-4">
                      {i < STATUSES.length - 1 && (
                        <span className={`absolute top-10 left-[19px] h-5 w-0.5 ${done ? 'bg-sky-400' : 'bg-white/10'}`} />
                      )}
                      <span
                        className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                          done ? 'bg-sky-500 text-white' : cur ? 'bg-white text-black' : 'bg-white/5 text-zinc-600'
                        }`}
                      >
                        {cur && <span className="animate-ping-soft absolute inset-0 rounded-full bg-white/40" />}
                        <Icon name={done ? 'check' : s.icon} className="h-4 w-4" />
                      </span>
                      <span className={`text-sm ${done || cur ? 'text-white' : 'text-zinc-600'}`}>{s.label}</span>
                      {cur && <span className="ml-auto text-xs text-zinc-500">Now</span>}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ page */
const SFAQ = [
  { q: 'Do you use genuine parts?', a: 'We use original (OEM) or certified premium-grade parts, and always tell you which before we start. Every part is covered by our 90-day repair warranty.' },
  { q: 'Is my data safe?', a: 'Yes. Most repairs don’t touch your data, and our technicians follow a strict privacy policy. We still recommend a backup before any repair.' },
  { q: 'What if you can’t fix it?', a: 'Diagnosis is free. If we can’t repair your device, you pay nothing — and we can offer a fair trade-in price instead.' },
  { q: 'How does doorstep pickup work?', a: 'A Reneoo rider collects your device in a sealed, tamper-proof bag, and returns it after repair. Available across Dhaka city.' },
];

export function ServicingPage() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="page-in">
      {/* hero */}
      <section className="relative overflow-hidden px-5 pt-36 pb-20 sm:pt-44">
        <div className="pointer-events-none absolute inset-0">
          <div className="animate-drift absolute -top-32 left-[10%] h-[460px] w-[460px] rounded-full bg-cyan-500/20 blur-[130px]" />
          <div className="animate-drift absolute top-20 right-[8%] h-[420px] w-[420px] rounded-full bg-indigo-600/25 blur-[130px]" style={{ animationDelay: '-7s' }} />
        </div>
        <div className="relative mx-auto max-w-5xl text-center">
          <span className="glass animate-pop inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] text-zinc-300">
            <Icon name="wrench" className="h-4 w-4 text-sky-300" /> Reneoo Care · Repair lab
          </span>
          <h1 className="animate-pop mt-8 text-5xl leading-[0.98] font-semibold tracking-tight sm:text-7xl lg:text-[104px]" style={{ animationDelay: '.08s' }}>
            <span className="text-silver">Repairs,</span>
            <br />
            <span className="text-gradient">reimagined.</span>
          </h1>
          <p className="animate-pop mx-auto mt-7 max-w-2xl text-lg text-zinc-400 sm:text-xl" style={{ animationDelay: '.16s' }}>
            Certified technicians, genuine parts and a 90-day warranty on every fix. Most repairs done
            while you sip a coffee.
          </p>
          <div className="animate-pop mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row" style={{ animationDelay: '.24s' }}>
            <button
              onClick={() => scrollToId('estimate')}
              className="group inline-flex h-14 items-center gap-2 rounded-full bg-white px-8 font-medium text-black shadow-[0_0_60px_rgba(125,170,255,0.35)] transition hover:scale-[1.03]"
            >
              Get instant estimate <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
            </button>
            <button onClick={() => scrollToId('track')} className="glass inline-flex h-14 items-center gap-2 rounded-full px-8 font-medium transition hover:bg-white/10">
              <Icon name="ticket" className="h-4 w-4" /> Track a repair
            </button>
          </div>

          <div className="mt-16 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              { to: 15000, s: '+', l: 'Devices repaired' },
              { to: 45, s: ' min', l: 'Avg. screen fix' },
              { to: 90, s: ' days', l: 'Repair warranty' },
              { to: 98, s: '%', l: 'First-time fix rate' },
            ].map((x) => (
              <div key={x.l}>
                <p className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  <CountUp to={x.to} suffix={x.s} />
                </p>
                <p className="mt-1 text-sm text-zinc-500">{x.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* services */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHead eyebrow="What we fix" title={<>Every device. <span className="text-silver">Every issue.</span></>} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s, i) => (
              <Reveal key={s.name} delay={(i % 4) * 80}>
                <button onClick={() => scrollToId('estimate')} className="block h-full w-full text-left">
                  <Spot className="h-full">
                    <div className="flex h-full flex-col p-6">
                      <span className={`grid h-12 w-12 place-items-center rounded-2xl ${COLOR[s.color]}`}>
                        <Icon name={s.icon} className="h-6 w-6" />
                      </span>
                      <p className="mt-6 text-lg font-semibold">{s.name}</p>
                      <div className="mt-auto flex items-end justify-between pt-6">
                        <div>
                          <p className="text-[11px] text-zinc-500">From</p>
                          <p className="text-xl font-semibold">{taka(s.from)}</p>
                        </div>
                        <span className="flex items-center gap-1 text-xs text-zinc-400">
                          <Icon name="clock" className="h-3.5 w-3.5" /> {s.time}
                        </span>
                      </div>
                    </div>
                  </Spot>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Estimator />

      {/* process */}
      <section className="px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHead eyebrow="How it works" title={<>Four steps. <span className="text-gradient">Zero hassle.</span></>} />
          <div className="relative grid gap-6 md:grid-cols-4">
            <div className="absolute top-8 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-sky-400/0 via-sky-400/50 to-fuchsia-400/0 md:block" />
            {[
              { i: 'ticket', t: 'Book online', d: 'Get a quote and pick a slot in under a minute.' },
              { i: 'search', t: 'Free diagnosis', d: 'Our techs confirm the issue and the final price.' },
              { i: 'wrench', t: 'Expert repair', d: 'Genuine parts, anti-static lab, live updates.' },
              { i: 'shield', t: '90-day warranty', d: 'Pick up or get it delivered, fully covered.' },
            ].map((s, k) => (
              <Reveal key={s.t} delay={k * 100} className="text-center">
                <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-zinc-950 text-sky-300 shadow-[0_0_40px_rgba(56,189,248,0.2)]">
                  <Icon name={s.i} className="h-7 w-7" />
                  <span className="absolute -top-2 -right-2 grid h-6 w-6 place-items-center rounded-full bg-white text-[11px] font-semibold text-black">{k + 1}</span>
                </span>
                <p className="mt-5 text-lg font-semibold">{s.t}</p>
                <p className="mt-2 text-sm text-zinc-400">{s.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Tracker />

      {/* faq */}
      <section className="px-5 pt-10 pb-28">
        <div className="mx-auto max-w-3xl">
          <SectionHead eyebrow="Repair FAQ" title="Questions, answered." />
          <div className="divide-y divide-white/10 overflow-hidden rounded-[32px] border border-white/10 bg-white/[.03]">
            {SFAQ.map((f, i) => {
              const on = open === i;
              return (
                <div key={f.q}>
                  <button onClick={() => setOpen(on ? null : i)} className="flex w-full items-center justify-between gap-6 px-7 py-6 text-left hover:bg-white/[.03]" aria-expanded={on}>
                    <span className="text-lg font-medium">{f.q}</span>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 transition-transform duration-500 ${on ? 'rotate-45 bg-white text-black' : ''}`}>
                      <Icon name="plus" className="h-4 w-4" />
                    </span>
                  </button>
                  <div className={`grid transition-all duration-500 ${on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <p className="overflow-hidden px-7 text-zinc-400">
                      <span className="block pb-6 leading-relaxed">{f.a}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
