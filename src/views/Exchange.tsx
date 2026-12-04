'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { GRADES, PRODUCTS, SELL_MODELS, priceFor, roundPrice, taka, type Cat } from '../data';
import { Link, scrollToId } from '../router';
import { Device } from '../components/Devices';
import { CountUp, Icon, Reveal, SectionHead, Spot } from '../components/ui';

type Mode = 'sell' | 'exchange';

const QUESTIONS: { id: string; q: string; opts: { label: string; sub?: string; m: number }[] }[] = [
  { id: 'power', q: 'Does it power on and work normally?', opts: [{ label: 'Yes, works fine', m: 1 }, { label: 'No / dead', m: 0.35 }] },
  {
    id: 'screen', q: 'Screen condition',
    opts: [
      { label: 'Flawless', sub: 'No scratches', m: 1 },
      { label: 'Minor scratches', sub: 'Visible in light', m: 0.92 },
      { label: 'Cracked / lines', sub: 'Damaged display', m: 0.68 },
    ],
  },
  {
    id: 'body', q: 'Body & frame',
    opts: [
      { label: 'Like new', m: 1 },
      { label: 'Light wear', sub: 'Small scuffs', m: 0.95 },
      { label: 'Dents / cracks', m: 0.84 },
    ],
  },
  {
    id: 'battery', q: 'Battery health',
    opts: [
      { label: '90% +', m: 1 },
      { label: '80 – 89%', m: 0.94 },
      { label: 'Below 80%', m: 0.86 },
    ],
  },
  {
    id: 'func', q: 'Cameras, Face ID, speakers, buttons',
    opts: [
      { label: 'Everything works', m: 1 },
      { label: 'One or more issues', m: 0.8 },
    ],
  },
  {
    id: 'acc', q: 'What’s included?',
    opts: [
      { label: 'Box + charger', m: 1.04 },
      { label: 'Device only', m: 1 },
    ],
  },
];

const CAT_ICON: Record<string, string> = { Phones: 'phone', Laptops: 'laptop', Tablets: 'tablet', Watches: 'watch', Audio: 'headphones' };
const PAYOUTS = [
  { id: 'bkash', label: 'bKash', sub: 'Instant' },
  { id: 'nagad', label: 'Nagad', sub: 'Instant' },
  { id: 'bank', label: 'Bank transfer', sub: 'Within 24h' },
  { id: 'cash', label: 'Cash', sub: 'On pickup' },
];

function Wizard({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  const [step, setStep] = useState(0);
  const [cat, setCat] = useState<Cat>('Phones');
  const [brand, setBrand] = useState('All');
  const [q, setQ] = useState('');
  const [modelId, setModelId] = useState<string | null>(null);
  const [variant, setVariant] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [targetId, setTargetId] = useState<string>('ip15pro');
  const [payout, setPayout] = useState('bkash');
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [quoteId, setQuoteId] = useState('');

  const model = SELL_MODELS.find((m) => m.id === modelId) ?? null;
  const brands = ['All', ...Array.from(new Set(SELL_MODELS.filter((m) => m.cat === cat).map((m) => m.brand)))];
  const models = SELL_MODELS.filter(
    (m) => m.cat === cat && (brand === 'All' || m.brand === brand) && m.name.toLowerCase().includes(q.toLowerCase()),
  );

  const mult = QUESTIONS.reduce((s, qq) => s * (answers[qq.id] !== undefined ? qq.opts[answers[qq.id]].m : 1), 1);
  const value = model ? roundPrice((model.base + (model.variants[variant]?.add ?? 0)) * mult) : 0;
  const bonus = mode === 'exchange' ? roundPrice(value * 0.05) : 0;
  const credit = value + bonus;

  const targets = useMemo(() => PRODUCTS.filter((p) => p.stock > 0), []);
  const target = targets.find((t) => t.id === targetId) ?? targets[0];
  const targetPrice = priceFor(target, 0, GRADES[1]).price;
  const toPay = Math.max(0, targetPrice - credit);

  const allAnswered = QUESTIONS.every((qq) => answers[qq.id] !== undefined);
  const STEPS = ['Device', 'Variant', 'Condition', mode === 'exchange' ? 'Upgrade' : 'Offer', 'Schedule'];
  const canNext = [!!model, true, allAnswered, true, false][step];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const qid = `RQ-${Math.floor(100000 + Math.random() * 899999)}`;
    setQuoteId(qid);
    setStep(5);

    if (typeof window !== 'undefined' && model) {
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/exchange`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          deviceCategory: model.cat,
          deviceBrand: model.brand,
          deviceModel: model.name,
          answers,
          estimatedValue: credit,
          customerName: form.name,
          customerPhone: form.phone,
          pickupAddress: form.address,
        }),
      }).catch(() => {});
    }
  };
  const restart = () => {
    setStep(0);
    setModelId(null);
    setVariant(0);
    setAnswers({});
    setForm({ name: '', phone: '', address: '' });
  };

  const input =
    'h-12 w-full rounded-2xl bg-black/40 px-4 text-sm text-white ring-1 ring-white/10 outline-none placeholder:text-zinc-600 focus:ring-sky-400/60';

  return (
    <section id="quote" className="scroll-mt-24 px-5 pb-28">
      <div className="mx-auto max-w-6xl">
        {/* mode switch */}
        <div className="mb-10 flex justify-center">
          <div className="glass relative grid grid-cols-2 rounded-full p-1.5">
            <span
              className="absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-full bg-white transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={{ transform: mode === 'exchange' ? 'translateX(100%)' : 'none' }}
            />
            {(['sell', 'exchange'] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`relative z-10 flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition-colors sm:px-10 ${
                  mode === m ? 'text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon name={m === 'sell' ? 'cash' : 'swap'} className="h-4 w-4" />
                {m === 'sell' ? 'Sell for cash' : 'Exchange & upgrade'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* main */}
          <div className="overflow-hidden rounded-[36px] border border-white/10 bg-white/[.03]">
            {/* stepper */}
            {step < 5 && (
              <div className="border-b border-white/10 px-6 pt-6 pb-5 sm:px-8">
                <div className="flex items-center justify-between gap-2">
                  {STEPS.map((s, i) => (
                    <button
                      key={s}
                      disabled={i > step}
                      onClick={() => setStep(i)}
                      className="flex flex-1 flex-col items-center gap-2 disabled:cursor-default"
                    >
                      <span
                        className={`grid h-8 w-8 place-items-center rounded-full text-xs font-semibold transition-all duration-500 ${
                          i < step ? 'bg-sky-500 text-white' : i === step ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.4)]' : 'bg-white/5 text-zinc-600'
                        }`}
                      >
                        {i < step ? <Icon name="check" className="h-4 w-4" /> : i + 1}
                      </span>
                      <span className={`hidden text-[11px] sm:block ${i <= step ? 'text-zinc-200' : 'text-zinc-600'}`}>{s}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-fuchsia-500 transition-all duration-700"
                    style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }}
                  />
                </div>
              </div>
            )}

            <div key={step} className="animate-pop p-6 sm:p-8">
              {step === 0 && (
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">What are you {mode === 'sell' ? 'selling' : 'trading in'}?</h3>
                  <div className="mt-6 grid grid-cols-5 gap-2">
                    {(Object.keys(CAT_ICON) as Cat[]).map((c) => (
                      <button
                        key={c}
                        onClick={() => {
                          setCat(c);
                          setBrand('All');
                          setModelId(null);
                        }}
                        className={`flex flex-col items-center gap-2 rounded-2xl border py-4 text-[12px] transition ${
                          cat === c ? 'border-sky-400 bg-sky-400/10 text-white' : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <Icon name={CAT_ICON[c]} className="h-6 w-6" />
                        <span className="hidden sm:block">{c}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="flex flex-wrap gap-1.5">
                      {brands.map((b) => (
                        <button
                          key={b}
                          onClick={() => setBrand(b)}
                          className={`rounded-full border px-3.5 py-1.5 text-[12px] transition ${
                            brand === b ? 'border-white bg-white text-black' : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                    <label className="flex h-10 flex-1 items-center gap-2 rounded-full bg-black/40 px-4 text-zinc-500 ring-1 ring-white/10 focus-within:ring-sky-400/60 sm:ml-auto sm:max-w-[220px]">
                      <Icon name="search" className="h-4 w-4" />
                      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search model" className="w-full bg-transparent text-sm text-white outline-none" />
                    </label>
                  </div>
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {models.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setModelId(m.id);
                          setVariant(0);
                        }}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                          modelId === m.id ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'
                        }`}
                      >
                        <Device kind={m.kind} tone="black" className="h-12 w-12 shrink-0" />
                        <span className="flex-1">
                          <span className="block text-sm font-medium">{m.name}</span>
                          <span className="block text-[11px] text-zinc-500">Up to {taka(roundPrice((m.base + Math.max(...m.variants.map((v) => v.add))) * 1.04))}</span>
                        </span>
                        {modelId === m.id && <Icon name="check" className="h-4 w-4 text-sky-300" />}
                      </button>
                    ))}
                    {models.length === 0 && <p className="text-sm text-zinc-500">No models found. Try another brand.</p>}
                  </div>
                </div>
              )}

              {step === 1 && model && (
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">Which {model.name}?</h3>
                  <p className="mt-2 text-sm text-zinc-500">Choose the storage / configuration.</p>
                  <div className="mt-6 grid gap-3 sm:grid-cols-3">
                    {model.variants.map((v, i) => (
                      <button
                        key={v.label}
                        onClick={() => setVariant(i)}
                        className={`rounded-2xl border p-5 text-left transition ${
                          variant === i ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'
                        }`}
                      >
                        <p className="text-lg font-semibold">{v.label}</p>
                        <p className="mt-1 text-xs text-zinc-500">Up to {taka(roundPrice((model.base + v.add) * 1.04))}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">Tell us about its condition</h3>
                  <p className="mt-2 text-sm text-zinc-500">Be honest — we verify at pickup, and accurate answers mean no surprises.</p>
                  <div className="mt-6 space-y-6">
                    {QUESTIONS.map((qq) => (
                      <div key={qq.id}>
                        <p className="mb-3 text-sm font-medium text-zinc-200">{qq.q}</p>
                        <div className={`grid gap-2 ${qq.opts.length === 3 ? 'sm:grid-cols-3' : 'grid-cols-2'}`}>
                          {qq.opts.map((o, i) => (
                            <button
                              key={o.label}
                              onClick={() => setAnswers((a) => ({ ...a, [qq.id]: i }))}
                              className={`rounded-2xl border px-4 py-3 text-left transition ${
                                answers[qq.id] === i ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'
                              }`}
                            >
                              <span className="block text-[13px] font-medium">{o.label}</span>
                              {o.sub && <span className="block text-[11px] text-zinc-500">{o.sub}</span>}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  {mode === 'sell' ? (
                    <>
                      <h3 className="text-2xl font-semibold tracking-tight">Your instant offer</h3>
                      <div className="relative mt-6 overflow-hidden rounded-[28px] bg-gradient-to-br from-sky-500/20 via-indigo-500/10 to-fuchsia-500/20 p-8 text-center ring-1 ring-white/10">
                        <p className="text-sm text-zinc-300">We’ll pay you</p>
                        <p className="text-gradient mt-2 text-6xl font-semibold tracking-tight tabular-nums sm:text-7xl">
                          <CountUp key={value} to={value} prefix="৳" duration={1200} />
                        </p>
                        <p className="mt-3 text-xs text-zinc-400">Offer valid for 7 days · Price locked at pickup if condition matches</p>
                      </div>
                      <p className="mt-8 mb-3 text-sm font-medium">How would you like to be paid?</p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {PAYOUTS.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => setPayout(p.id)}
                            className={`rounded-2xl border p-4 text-left transition ${payout === p.id ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'}`}
                          >
                            <p className="text-sm font-medium">{p.label}</p>
                            <p className="text-[11px] text-zinc-500">{p.sub}</p>
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <h3 className="text-2xl font-semibold tracking-tight">Pick your upgrade</h3>
                      <p className="mt-2 text-sm text-zinc-500">Your trade-in credit (incl. 5% exchange bonus) is applied instantly.</p>
                      <div className="no-scrollbar mt-6 grid max-h-[420px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                        {targets.map((t) => {
                          const tp = priceFor(t, 0, GRADES[1]).price;
                          return (
                            <button
                              key={t.id}
                              onClick={() => setTargetId(t.id)}
                              className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                                targetId === t.id ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'
                              }`}
                            >
                              <Device kind={t.kind} tone={t.tone} className="h-12 w-12 shrink-0" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium">{t.name}</span>
                                <span className="block text-[11px] text-zinc-500">
                                  {taka(tp)} → <span className="text-emerald-400">{taka(Math.max(0, tp - credit))}</span>
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {step === 4 && (
                <form onSubmit={submit} className="space-y-3">
                  <h3 className="text-2xl font-semibold tracking-tight">Schedule a free pickup</h3>
                  <p className="text-sm text-zinc-500">A Reneoo expert will verify your device at your door{mode === 'sell' ? ' and pay on the spot' : ' and hand over your upgrade'}.</p>
                  <div className="grid gap-3 pt-3 sm:grid-cols-2">
                    <input required className={input} placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    <input required type="tel" pattern="[0-9+ ]{10,15}" className={input} placeholder="Phone (01XXXXXXXXX)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <input required className={input} placeholder="Pickup address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  <label className="flex items-start gap-3 pt-2 text-xs text-zinc-400">
                    <input required type="checkbox" className="mt-0.5 accent-sky-500" />
                    I confirm the device is mine, not stolen, and I’ll remove iCloud / Google accounts before pickup.
                  </label>
                  <button className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-[15px] font-medium text-white shadow-[0_10px_40px_rgba(99,102,241,0.4)] transition hover:scale-[1.02]">
                    Confirm pickup <Icon name="arrow" className="h-4 w-4" />
                  </button>
                </form>
              )}

              {step === 5 && (
                <div className="py-10 text-center">
                  <div className="relative mx-auto mb-6 grid h-24 w-24 place-items-center">
                    <span className="animate-ping-soft absolute inset-0 rounded-full bg-emerald-400/30" />
                    <span className="grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 shadow-[0_0_60px_rgba(52,211,153,0.5)]">
                      <Icon name="check" className="h-10 w-10" />
                    </span>
                  </div>
                  <h3 className="text-3xl font-semibold tracking-tight">Pickup scheduled!</h3>
                  <p className="mx-auto mt-3 max-w-md text-zinc-400">
                    We’ll call {form.name.split(' ')[0] || 'you'} within 30 minutes to confirm a time. Quote ID{' '}
                    <span className="font-semibold text-white">{quoteId}</span>.
                  </p>
                  <div className="mx-auto mt-6 inline-flex flex-wrap justify-center gap-2">
                    <button onClick={restart} className="h-12 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.03]">
                      Get another quote
                    </button>
                    <Link to="/products" className="glass inline-flex h-12 items-center rounded-full px-6 text-sm font-medium transition hover:bg-white/10">
                      Browse products
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {step < 4 && (
              <div className="flex items-center justify-between border-t border-white/10 px-6 py-4 sm:px-8">
                <button
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                  className="flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white disabled:opacity-0"
                >
                  <Icon name="back" className="h-4 w-4" /> Back
                </button>
                <button
                  onClick={() => setStep((s) => s + 1)}
                  disabled={!canNext}
                  className="flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.03] disabled:opacity-30 disabled:hover:scale-100"
                >
                  {step === 2 ? 'See my offer' : 'Continue'} <Icon name="arrow" className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* summary */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="relative overflow-hidden rounded-[36px] border border-white/10 bg-gradient-to-b from-white/[.08] to-white/[.02] p-6">
              <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-fuchsia-500/25 blur-3xl" />
              <p className="relative text-xs tracking-widest text-zinc-500 uppercase">Live estimate</p>
              <div className="relative mt-4 grid h-40 place-items-center">
                <div className="absolute h-32 w-32 rounded-full bg-indigo-500/25 blur-2xl" />
                {model ? (
                  <Device key={model.id} kind={model.kind} tone="midnight" className="animate-pop animate-float relative h-40 w-40" />
                ) : (
                  <div className="relative grid h-24 w-24 place-items-center rounded-3xl border border-dashed border-white/20 text-zinc-600">
                    <Icon name="phone" className="h-8 w-8" />
                  </div>
                )}
              </div>
              <p className="relative mt-3 text-center font-semibold">{model ? model.name : 'Select a device'}</p>
              {model && <p className="relative text-center text-xs text-zinc-500">{model.variants[variant]?.label}</p>}

              <div className="relative mt-6 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Device value</span>
                  <span className="tabular-nums">{model ? taka(value) : '—'}</span>
                </div>
                {mode === 'exchange' && (
                  <>
                    <div className="flex justify-between text-emerald-400">
                      <span>Exchange bonus · 5%</span>
                      <span className="tabular-nums">+{taka(bonus)}</span>
                    </div>
                    {step >= 3 && (
                      <>
                        <div className="h-px bg-white/10" />
                        <div className="flex justify-between">
                          <span className="text-zinc-400">{target.name}</span>
                          <span className="tabular-nums">{taka(targetPrice)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400">Trade-in credit</span>
                          <span className="tabular-nums">−{taka(credit)}</span>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
              <div className="relative my-5 h-px bg-white/10" />
              <div className="relative flex items-end justify-between">
                <span className="text-sm text-zinc-400">{mode === 'sell' ? 'You get' : step >= 3 ? 'You pay' : 'Your credit'}</span>
                <span key={`${mode}-${value}-${toPay}-${step}`} className="animate-pop text-3xl font-semibold tracking-tight tabular-nums">
                  {model ? taka(mode === 'sell' ? value : step >= 3 ? toPay : credit) : '৳0'}
                </span>
              </div>
              {!allAnswered && model && <p className="relative mt-3 text-[11px] text-zinc-500">Answer condition questions for an exact price.</p>}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

export function ExchangePage() {
  const [mode, setMode] = useState<Mode>('sell');
  return (
    <div className="page-in">
      <section className="relative overflow-hidden px-5 pt-36 pb-16 sm:pt-44">
        <div className="pointer-events-none absolute inset-0">
          <div className="animate-drift absolute -top-32 left-[12%] h-[460px] w-[460px] rounded-full bg-fuchsia-600/20 blur-[130px]" />
          <div className="animate-drift absolute top-24 right-[10%] h-[420px] w-[420px] rounded-full bg-emerald-500/15 blur-[130px]" style={{ animationDelay: '-5s' }} />
        </div>
        <div className="relative mx-auto max-w-5xl text-center">
          <span className="glass animate-pop inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] text-zinc-300">
            <Icon name="swap" className="h-4 w-4 text-fuchsia-300" /> Sell · Exchange · Upgrade
          </span>
          <h1 className="animate-pop mt-8 text-5xl leading-[0.98] font-semibold tracking-tight sm:text-7xl lg:text-[104px]" style={{ animationDelay: '.08s' }}>
            <span className="text-silver">Old device.</span>
            <br />
            <span className="text-gradient">New value.</span>
          </h1>
          <p className="animate-pop mx-auto mt-7 max-w-2xl text-lg text-zinc-400 sm:text-xl" style={{ animationDelay: '.16s' }}>
            Get an instant, fair quote in 60 seconds. Cash out to bKash, or trade in toward a certified
            upgrade with a 5% bonus.
          </p>
          <div className="animate-pop mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row" style={{ animationDelay: '.24s' }}>
            <button
              onClick={() => {
                setMode('sell');
                scrollToId('quote');
              }}
              className="group inline-flex h-14 items-center gap-2 rounded-full bg-white px-8 font-medium text-black shadow-[0_0_60px_rgba(217,70,239,0.3)] transition hover:scale-[1.03]"
            >
              <Icon name="cash" className="h-4 w-4" /> Sell my device
            </button>
            <button
              onClick={() => {
                setMode('exchange');
                scrollToId('quote');
              }}
              className="glass inline-flex h-14 items-center gap-2 rounded-full px-8 font-medium transition hover:bg-white/10"
            >
              <Icon name="swap" className="h-4 w-4" /> Exchange & upgrade
            </button>
          </div>
        </div>
      </section>

      <Wizard mode={mode} setMode={setMode} />

      <section className="px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHead eyebrow="Why sell to Reneoo" title={<>Better than <span className="text-gradient">marketplaces.</span></>} />
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { i: 'zap', c: 'bg-amber-400/15 text-amber-300', t: 'Paid in minutes', d: 'Instant bKash or Nagad transfer the moment we verify your device. No waiting, no haggling.' },
              { i: 'shield', c: 'bg-sky-400/15 text-sky-300', t: 'Safe & secure', d: 'No strangers, no meetups. Verified Reneoo experts and certified data wiping included.' },
              { i: 'truck', c: 'bg-emerald-400/15 text-emerald-300', t: 'Free doorstep pickup', d: 'We come to you anywhere in Dhaka, at a time that suits you. Nationwide via courier.' },
              { i: 'wallet', c: 'bg-fuchsia-400/15 text-fuchsia-300', t: 'Best price promise', d: 'Found a higher verified quote? We’ll match it. Exchange adds another 5% on top.' },
              { i: 'lock', c: 'bg-violet-400/15 text-violet-300', t: 'Data wiped, certified', d: 'Military-grade erase with a certificate, so your personal data is gone for good.' },
              { i: 'leaf', c: 'bg-lime-400/15 text-lime-300', t: 'Second life, less waste', d: 'Your device gets refurbished and loved again — keeping e-waste out of landfills.' },
            ].map((x, k) => (
              <Reveal key={x.t} delay={(k % 3) * 100}>
                <Spot className="h-full">
                  <div className="p-8">
                    <span className={`grid h-12 w-12 place-items-center rounded-2xl ${x.c}`}>
                      <Icon name={x.i} className="h-6 w-6" />
                    </span>
                    <h3 className="mt-6 text-xl font-semibold">{x.t}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">{x.d}</p>
                  </div>
                </Spot>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-28">
        <Reveal>
          <div className="mx-auto grid max-w-6xl gap-8 rounded-[40px] border border-white/10 bg-gradient-to-br from-white/[.06] to-white/[.01] p-8 sm:p-12 md:grid-cols-3">
            {[
              { n: 1, t: 'Get a quote', d: 'Answer a few questions. 60 seconds, no sign-up.' },
              { n: 2, t: 'Free pickup', d: 'Our expert inspects your device at your door.' },
              { n: 3, t: 'Get paid / upgrade', d: 'Instant payout or walk away with your upgrade.' },
            ].map((x) => (
              <div key={x.n}>
                <p className="text-gradient text-6xl font-semibold">0{x.n}</p>
                <p className="mt-4 text-xl font-semibold">{x.t}</p>
                <p className="mt-2 text-sm text-zinc-400">{x.d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>
    </div>
  );
}
