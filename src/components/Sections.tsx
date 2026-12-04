'use client';

import { useEffect, useState } from 'react';
import { PRODUCTS, priceFor, GRADES, taka } from '../data';
import { sortedPosts } from '../blog';
import { Link } from '../router';

/* ------------------------------------------------------------ services teaser */
export function ServicesTeaser() {
  return (
    <section className="px-5 py-28 sm:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow="More than a store"
          title={
            <>
              Repair it. Sell it. <span className="text-gradient">Upgrade it.</span>
            </>
          }
          sub="The full lifecycle of your tech, handled by one team you can trust."
        />
        <div className="grid gap-5 md:grid-cols-2">
          <Reveal>
            <Link to="/servicing" className="group block h-full">
              <Spot className="h-full">
                <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden p-8 sm:p-10">
                  <div className="pointer-events-none absolute -right-16 -bottom-16 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl transition duration-700 group-hover:scale-125" />
                  <div>
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-400/15 text-cyan-300">
                      <Icon name="wrench" className="h-6 w-6" />
                    </span>
                    <p className="mt-6 text-sm text-cyan-300">Servicing</p>
                    <h3 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                      Expert repairs in
                      <br />
                      <span className="text-zinc-500">as little as 45 minutes.</span>
                    </h3>
                    <p className="mt-4 max-w-sm text-zinc-400">
                      Screens, batteries, water damage and more. Genuine parts, 90-day warranty, doorstep pickup.
                    </p>
                  </div>
                  <span className="relative mt-8 inline-flex items-center gap-2 text-sm font-medium text-white">
                    Get an instant estimate
                    <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1.5" />
                  </span>
                </div>
              </Spot>
            </Link>
          </Reveal>
          <Reveal delay={120}>
            <Link to="/exchange" className="group block h-full">
              <Spot className="h-full">
                <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden p-8 sm:p-10">
                  <div className="pointer-events-none absolute -right-16 -bottom-16 h-72 w-72 rounded-full bg-fuchsia-500/20 blur-3xl transition duration-700 group-hover:scale-125" />
                  <div>
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-fuchsia-400/15 text-fuchsia-300">
                      <Icon name="swap" className="h-6 w-6" />
                    </span>
                    <p className="mt-6 text-sm text-fuchsia-300">Exchange / Sell</p>
                    <h3 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                      Turn your old device
                      <br />
                      <span className="text-zinc-500">into instant cash.</span>
                    </h3>
                    <p className="mt-4 max-w-sm text-zinc-400">
                      Fair quote in 60 seconds. Paid to bKash on pickup — or trade in with a 5% upgrade bonus.
                    </p>
                  </div>
                  <span className="relative mt-8 inline-flex items-center gap-2 text-sm font-medium text-white">
                    Get my quote
                    <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1.5" />
                  </span>
                </div>
              </Spot>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
import { Device } from './Devices';
import { CountUp, Icon, Reveal, SectionHead, Spot, Star } from './ui';

/* ------------------------------------------------------------ marquee */
export function Brands() {
  const brands = ['Apple', 'Samsung', 'Sony', 'Google Pixel', 'OnePlus', 'Xiaomi', 'Dell', 'Lenovo', 'Bose'];
  const row = [...brands, ...brands];
  return (
    <section className="relative border-y border-white/5 py-10">
      <p className="mb-6 text-center text-xs tracking-[0.25em] text-zinc-600 uppercase">
        Brands you love, re-certified
      </p>
      <div
        className="overflow-hidden"
        style={{
          maskImage: 'linear-gradient(90deg, transparent, black 15%, black 85%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, black 15%, black 85%, transparent)',
        }}
      >
        <div className="animate-marquee flex w-max gap-16 pr-16">
          {row.map((b, i) => (
            <span key={i} className="text-3xl font-semibold tracking-tight text-zinc-700 sm:text-4xl">
              {b}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ stats */
export function Stats() {
  const items = [
    { to: 50000, suffix: '+', label: 'Devices delivered' },
    { to: 40, suffix: '', label: 'Point inspection' },
    { to: 12, suffix: ' mo', label: 'Warranty included' },
    { to: 70, suffix: '%', label: 'Max savings vs. new' },
  ];
  return (
    <section className="px-5 py-24">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-12 lg:grid-cols-4">
        {items.map((s, i) => (
          <Reveal key={s.label} delay={i * 90} className="text-center">
            <p className="text-gradient text-5xl font-semibold tracking-tight tabular-nums sm:text-7xl">
              <CountUp to={s.to} suffix={s.suffix} />
            </p>
            <p className="mt-3 text-sm text-zinc-500 sm:text-base">{s.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ why (bento) */
export function Why() {
  return (
    <section id="why" className="scroll-mt-20 px-5 py-28 sm:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow="Why Reneoo"
          title={
            <>
              Refurbished, <span className="text-gradient">reimagined.</span>
            </>
          }
          sub="We obsess over the details so you never have to wonder what you’re getting."
        />

        <div className="grid auto-rows-[minmax(240px,auto)] gap-5 md:grid-cols-6">
          <Reveal className="md:col-span-4">
            <Spot className="h-full">
              <div className="relative flex h-full min-h-[360px] flex-col justify-between p-8 sm:p-10">
                <div>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-400/15 text-sky-300">
                    <Icon name="shield" className="h-6 w-6" />
                  </span>
                  <h3 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
                    12-month warranty.
                    <br />
                    <span className="text-zinc-500">Zero fine print.</span>
                  </h3>
                  <p className="mt-4 max-w-md text-zinc-400">
                    Hardware faults are on us. Add 24-month accidental &amp; liquid damage cover for
                    total peace of mind.
                  </p>
                </div>
                <div className="pointer-events-none absolute -right-10 -bottom-16 hidden sm:block">
                  <div className="relative grid h-72 w-72 place-items-center">
                    <span className="animate-spin-slow absolute inset-0 rounded-full border border-dashed border-sky-400/40" />
                    <span className="absolute inset-8 rounded-full border border-white/10" />
                    <span className="absolute inset-16 rounded-full bg-sky-500/20 blur-2xl" />
                    <span className="text-gradient text-7xl font-semibold">12</span>
                  </div>
                </div>
              </div>
            </Spot>
          </Reveal>

          <Reveal delay={100} className="md:col-span-2">
            <Spot className="h-full">
              <div className="flex h-full min-h-[300px] flex-col justify-between p-8">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                  <Icon name="battery" className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-6xl font-semibold tracking-tight text-white">
                    ≥<span className="text-gradient">85</span>%
                  </p>
                  <h3 className="mt-3 text-xl font-semibold">Battery guarantee</h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    Every phone ships with proven battery health. No tired cells.
                  </p>
                </div>
              </div>
            </Spot>
          </Reveal>

          <Reveal delay={0} className="md:col-span-2">
            <Spot className="h-full">
              <div className="flex h-full min-h-[260px] flex-col justify-between p-8">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-400/15 text-violet-300">
                  <Icon name="refresh" className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">7-day replacement</h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    Not in love? Swap it, no questions asked.
                  </p>
                </div>
              </div>
            </Spot>
          </Reveal>

          <Reveal delay={100} className="md:col-span-2">
            <Spot className="h-full">
              <div className="flex h-full min-h-[260px] flex-col justify-between p-8">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-400/15 text-amber-300">
                  <Icon name="truck" className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">24-hour delivery</h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    Dhaka in a day, nationwide in 2–3. Free over ৳20,000.
                  </p>
                </div>
              </div>
            </Spot>
          </Reveal>

          <Reveal delay={200} className="md:col-span-2">
            <Spot className="h-full">
              <div className="flex h-full min-h-[260px] flex-col justify-between p-8">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-400/15 text-rose-300">
                  <Icon name="swap" className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">Trade-in credit</h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    Hand over your old device, get instant credit toward the next.
                  </p>
                </div>
              </div>
            </Spot>
          </Reveal>

          <Reveal className="md:col-span-3">
            <Spot className="h-full">
              <div className="flex h-full min-h-[220px] items-center gap-6 p-8">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-teal-400/15 text-teal-300">
                  <Icon name="wallet" className="h-7 w-7" />
                </span>
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">Pay your way</h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    bKash, Nagad, cards, cash on delivery and 0% EMI up to 12 months.
                  </p>
                </div>
              </div>
            </Spot>
          </Reveal>

          <Reveal delay={100} className="md:col-span-3">
            <Spot className="h-full">
              <div className="flex h-full min-h-[220px] items-center gap-6 p-8">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-lime-400/15 text-lime-300">
                  <Icon name="leaf" className="h-7 w-7" />
                </span>
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">Better for the planet</h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    Every refurbished phone avoids ~70 kg of CO₂ and keeps e-waste out of landfill.
                  </p>
                </div>
              </div>
            </Spot>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ inspection */
const STEPS = [
  {
    icon: 'lock',
    title: 'Identity & lock check',
    body: 'IMEI, iCloud, Google FRP and carrier locks are verified clean. Never blacklisted, never stolen.',
    metric: '100%',
    label: 'Clean IMEI',
    checks: ['IMEI blacklist · clear', 'iCloud / FRP · unlocked', 'Carrier lock · none'],
  },
  {
    icon: 'battery',
    title: 'Battery health',
    body: 'Cycle count, charge curve and thermal behaviour measured under load. Anything under 85% is replaced.',
    metric: '94%',
    label: 'Capacity',
    checks: ['Cycle count · 212', 'Charge curve · optimal', 'Thermals · 31°C'],
  },
  {
    icon: 'phone',
    title: 'Display & touch',
    body: 'Dead pixels, burn-in, True Tone, brightness and multi-touch response tested panel-wide.',
    metric: '0',
    label: 'Dead pixels',
    checks: ['Multi-touch · 10 points', 'Brightness · 1000 nits', 'True Tone · working'],
  },
  {
    icon: 'camera',
    title: 'Cameras & sensors',
    body: 'Every lens, flash, Face ID, gyroscope and proximity sensor is calibrated and verified.',
    metric: '12/12',
    label: 'Sensors OK',
    checks: ['Main · 48 MP sharp', 'Face ID · enrolled', 'Gyro · calibrated'],
  },
  {
    icon: 'sound',
    title: 'Audio & radios',
    body: 'Speakers, microphones, haptics, Wi-Fi 6, 5G, Bluetooth and GPS — all signal-tested.',
    metric: '5G',
    label: 'Full band',
    checks: ['Speakers · stereo', 'Wi-Fi 6 · -42 dBm', 'GPS · locked'],
  },
  {
    icon: 'sparkle',
    title: 'Deep clean & grade',
    body: 'Sanitised, polished and graded by two technicians, then sealed with your warranty card.',
    metric: 'A+',
    label: 'Final grade',
    checks: ['Sanitised · UV-C', 'Polished · hand-finished', 'Sealed · tamper-proof'],
  },
];

export function Inspection() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setActive((a) => (a + 1) % STEPS.length), 5000);
    return () => clearTimeout(t);
  }, [active]);
  const step = STEPS[active];

  return (
    <section id="quality" className="relative scroll-mt-20 overflow-hidden px-5 py-28 sm:py-36">
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/10 blur-[140px]" />
      <div className="relative mx-auto max-w-6xl">
        <SectionHead
          eyebrow="Reneoo Certified"
          title={
            <>
              40 checks.
              <br />
              <span className="text-gradient">Zero compromises.</span>
            </>
          }
          sub="Before any device earns our badge, it goes through a lab-grade inspection."
        />

        <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_1.05fr]">
          <Reveal>
            <div className="space-y-2.5">
              {STEPS.map((s, i) => {
                const on = i === active;
                return (
                  <button
                    key={s.title}
                    onClick={() => setActive(i)}
                    className={`relative w-full overflow-hidden rounded-3xl border p-5 text-left transition-all duration-500 ${
                      on
                        ? 'border-white/20 bg-white/[.07]'
                        : 'border-transparent hover:bg-white/[.03]'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl transition-all duration-500 ${
                          on ? 'bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-[0_0_30px_rgba(99,102,241,0.6)]' : 'bg-white/5 text-zinc-500'
                        }`}
                      >
                        <Icon name={s.icon} />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-lg font-semibold transition-colors ${on ? 'text-white' : 'text-zinc-500'}`}>
                          {s.title}
                        </p>
                        <div
                          className={`grid transition-all duration-500 ${
                            on ? 'mt-1.5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                          }`}
                        >
                          <p className="overflow-hidden text-sm leading-relaxed text-zinc-400">{s.body}</p>
                        </div>
                      </div>
                    </div>
                    {on && (
                      <span
                        key={active}
                        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-sky-400 to-fuchsia-500"
                        style={{ animation: 'progress 5s linear forwards' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="relative flex h-full min-h-[480px] flex-col items-center justify-between overflow-hidden rounded-[36px] border border-white/10 bg-gradient-to-b from-white/[.07] to-white/[.01] p-8">
              <div
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(255,255,255,.12) 1px, transparent 1px)',
                  backgroundSize: '22px 22px',
                  maskImage: 'radial-gradient(circle at 50% 40%, black, transparent 70%)',
                  WebkitMaskImage: 'radial-gradient(circle at 50% 40%, black, transparent 70%)',
                }}
              />
              <div className="relative mt-2 grid h-64 w-64 place-items-center">
                <span className="animate-spin-slow absolute inset-0 rounded-full" style={{ background: 'conic-gradient(from 0deg, transparent 0 70%, rgba(56,189,248,.55) 100%)', maskImage: 'radial-gradient(circle, transparent 62%, black 63%)', WebkitMaskImage: 'radial-gradient(circle, transparent 62%, black 63%)' }} />
                <span className="absolute inset-3 rounded-full border border-white/10" />
                <span className="absolute inset-10 rounded-full border border-dashed border-white/10" />
                <div key={active} className="animate-pop text-center">
                  <p className="text-gradient text-6xl font-semibold tracking-tight">{step.metric}</p>
                  <p className="mt-1 text-sm text-zinc-400">{step.label}</p>
                </div>
                <div className="animate-scan absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-sky-300 to-transparent shadow-[0_0_20px_rgba(125,211,252,0.9)]" />
              </div>

              <div key={'c' + active} className="relative mt-6 w-full space-y-2.5">
                {step.checks.map((c, i) => (
                  <div
                    key={c}
                    className="animate-pop flex items-center gap-3 rounded-2xl bg-black/40 px-4 py-3 ring-1 ring-white/10"
                    style={{ animationDelay: `${i * 140 + 120}ms` }}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400/20 text-emerald-300">
                      <Icon name="check" className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-sm text-zinc-200">{c}</span>
                    <span className="ml-auto text-[11px] font-medium text-emerald-400">PASS</span>
                  </div>
                ))}
              </div>
              <p className="relative mt-5 text-xs text-zinc-600">
                Step {active + 1} of {STEPS.length}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ compare */
export function Compare() {
  const options = PRODUCTS.filter((p) => ['ip15pro', 'ip14pro', 'ip13', 'mba-m2', 'mbp14', 'ipad-air'].includes(p.id));
  const [id, setId] = useState(options[1].id);
  const p = options.find((o) => o.id === id) ?? options[0];
  const { price, retail } = priceFor(p, 0, GRADES[1]);
  const saved = retail - price;
  const pct = Math.round((saved / retail) * 100);
  const ratio = (price / retail) * 100;

  return (
    <section id="compare" className="scroll-mt-20 px-5 py-28 sm:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow="Savings calculator"
          title={
            <>
              See what you <span className="text-gradient">keep.</span>
            </>
          }
          sub="Pick a device and compare the brand-new price with its certified Reneoo price."
        />

        <Reveal>
          <div className="relative overflow-hidden rounded-[40px] border border-white/10 bg-gradient-to-br from-white/[.07] to-white/[.01] p-6 sm:p-12">
            <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-[110px]" />
            <div className="relative mb-10 flex flex-wrap justify-center gap-2">
              {options.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setId(o.id)}
                  className={`rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-300 ${
                    id === o.id ? 'bg-white text-black' : 'glass text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {o.name}
                </button>
              ))}
            </div>

            <div className="relative grid items-center gap-10 lg:grid-cols-[320px_1fr]">
              <div className="relative mx-auto grid h-72 w-72 place-items-center">
                <div className="absolute inset-0 rounded-full bg-indigo-500/20 blur-3xl" />
                {p.featuredImage || p.galleryImages?.[0] ? (
                  <img
                    key={p.id}
                    src={p.featuredImage || p.galleryImages?.[0]}
                    alt={p.name}
                    className="animate-pop animate-float relative h-64 w-64 object-contain p-2 drop-shadow-[0_20px_40px_rgba(0,0,0,.6)]"
                  />
                ) : (
                  <Device key={p.id} kind={p.kind} tone={p.tone} className="animate-pop animate-float relative h-64 w-64" />
                )}
              </div>

              <div className="space-y-8">
                <div>
                  <div className="mb-3 flex items-end justify-between">
                    <span className="text-sm text-zinc-400">Brand new</span>
                    <span className="text-xl font-medium text-zinc-300 tabular-nums">{taka(retail)}</span>
                  </div>
                  <div className="h-5 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-zinc-600 to-zinc-400" />
                  </div>
                </div>
                <div>
                  <div className="mb-3 flex items-end justify-between">
                    <span className="text-sm font-medium text-sky-300">Reneoo Certified</span>
                    <span className="text-3xl font-semibold text-white tabular-nums">{taka(price)}</span>
                  </div>
                  <div className="h-5 overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500 shadow-[0_0_30px_rgba(99,102,241,0.7)] transition-all duration-1000 ease-[cubic-bezier(.2,.8,.2,1)]"
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="rounded-3xl bg-black/40 p-5 ring-1 ring-white/10">
                    <p className="text-xs text-zinc-500">You save</p>
                    <p className="mt-1 text-xl font-semibold text-emerald-400 tabular-nums sm:text-2xl">{taka(saved)}</p>
                  </div>
                  <div className="rounded-3xl bg-black/40 p-5 ring-1 ring-white/10">
                    <p className="text-xs text-zinc-500">Discount</p>
                    <p className="text-gradient mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{pct}%</p>
                  </div>
                  <div className="rounded-3xl bg-black/40 p-5 ring-1 ring-white/10">
                    <p className="text-xs text-zinc-500">CO₂ avoided</p>
                    <p className="mt-1 text-xl font-semibold text-lime-300 tabular-nums sm:text-2xl">{p.co2} kg</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ reviews */
const REVIEWS = [
  {
    name: 'Rafi Ahmed',
    city: 'Dhaka',
    item: 'iPhone 14 Pro',
    text: 'Honestly looked and felt brand new. Battery at 92% and the box even had a warranty card. Saved more than ৳60,000 — unreal.',
  },
  {
    name: 'Nusrat Jahan',
    city: 'Chattogram',
    item: 'MacBook Air M2',
    text: 'I was nervous about buying refurbished. Reneoo’s inspection report convinced me, and the laptop is flawless. Delivery was next day.',
  },
  {
    name: 'Tanvir Hasan',
    city: 'Sylhet',
    item: 'AirPods Pro 2',
    text: 'Sound, ANC, case — everything perfect. Support replied within minutes on WhatsApp. Best gadget shop experience in BD.',
  },
];

export function Reviews() {
  return (
    <section className="px-5 py-28 sm:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow="Loved by thousands"
          title={<>Real stories. <span className="text-silver">Real savings.</span></>}
        />
        <div className="grid gap-5 md:grid-cols-3">
          {REVIEWS.map((r, i) => (
            <Reveal key={r.name} delay={i * 120}>
              <Spot className="h-full">
                <div className="flex h-full flex-col p-8">
                  <div className="flex gap-0.5 text-amber-400">
                    {[...Array(5)].map((_, k) => (
                      <Star key={k} className="h-4 w-4" />
                    ))}
                  </div>
                  <p className="mt-5 flex-1 text-[17px] leading-relaxed text-zinc-200">“{r.text}”</p>
                  <div className="mt-8 flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-fuchsia-500 text-sm font-semibold text-white">
                      {r.name[0]}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{r.name}</p>
                      <p className="text-xs text-zinc-500">
                        {r.city} · {r.item}
                      </p>
                    </div>
                  </div>
                </div>
              </Spot>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ FAQ */
const FAQS = [
  {
    q: 'What does “Certified Refurbished” actually mean?',
    a: 'Every device passes a 40-point inspection covering battery, display, cameras, sensors, audio and connectivity. Parts that fall short are replaced, then the device is deep-cleaned, graded and sealed with a warranty card.',
  },
  {
    q: 'What’s the difference between Like New, Excellent and Good?',
    a: 'Like New has no visible marks. Excellent may show micro-scratches only visible under bright light. Good has light cosmetic wear. All three grades are identical in performance and carry the same warranty.',
  },
  {
    q: 'How does the 12-month warranty work?',
    a: 'Any hardware fault that isn’t caused by misuse is repaired or replaced free of charge. You can upgrade to 24 months of accidental and liquid damage cover at checkout.',
  },
  {
    q: 'Can I return a device if I change my mind?',
    a: 'Yes. You have 7 days to swap or return the device if it doesn’t feel right — as long as it’s in the same condition you received it.',
  },
  {
    q: 'Which payment methods do you accept?',
    a: 'bKash, Nagad, Visa, Mastercard, bank transfer and cash on delivery. 0% EMI is available up to 12 months on selected cards.',
  },
  {
    q: 'Do you accept trade-ins?',
    a: 'Absolutely. Tell us your model and condition, get an instant quote and use the credit toward any device in the store.',
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="scroll-mt-20 px-5 py-28 sm:py-36">
      <div className="mx-auto max-w-3xl">
        <SectionHead eyebrow="Questions" title="Good to know." center />
        <Reveal>
          <div className="divide-y divide-white/10 overflow-hidden rounded-[32px] border border-white/10 bg-white/[.03]">
            {FAQS.map((f, i) => {
              const on = open === i;
              return (
                <div key={f.q}>
                  <button
                    onClick={() => setOpen(on ? null : i)}
                    className="flex w-full items-center justify-between gap-6 px-7 py-6 text-left transition hover:bg-white/[.03]"
                    aria-expanded={on}
                  >
                    <span className="text-lg font-medium">{f.q}</span>
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 transition-transform duration-500 ${
                        on ? 'rotate-45 bg-white text-black' : ''
                      }`}
                    >
                      <Icon name="plus" className="h-4 w-4" />
                    </span>
                  </button>
                  <div
                    className={`grid transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
                      on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <p className="overflow-hidden px-7 text-zinc-400">
                      <span className="block pb-6 leading-relaxed">{f.a}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ CTA + footer */
export function Cta() {
  const [email, setEmail] = useState('');
  const [ok, setOk] = useState(false);
  return (
    <section className="px-5 pb-28">
      <Reveal>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[44px] border border-white/10 px-6 py-20 text-center sm:py-28">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(60% 80% at 20% 0%, rgba(56,189,248,.35), transparent 60%), radial-gradient(60% 80% at 90% 100%, rgba(217,70,239,.35), transparent 60%), #08080d',
            }}
          />
          <div className="relative">
            <h2 className="mx-auto max-w-3xl text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
              Get first access to
              <br />
              <span className="text-gradient">every new drop.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-zinc-300">
              Join 30,000+ smart buyers. Be first to know when flagship stock lands — plus a
              ৳500 welcome credit.
            </p>
            {ok ? (
              <p className="animate-pop mx-auto mt-10 inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-6 py-4 text-emerald-300">
                <Icon name="check" /> You’re on the list. Check your inbox!
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (email.includes('@')) setOk(true);
                }}
                className="glass mx-auto mt-10 flex max-w-lg items-center gap-2 rounded-full p-1.5 pl-6"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-zinc-500"
                />
                <button className="h-12 shrink-0 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.03]">
                  Notify me
                </button>
              </form>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  const cols = [
    {
      h: 'Shop',
      l: [
        { t: 'All products', to: '/products' },
        { t: 'Phones', to: '/products?cat=Phones' },
        { t: 'Laptops', to: '/products?cat=Laptops' },
        { t: 'Tablets', to: '/products?cat=Tablets' },
        { t: 'Watches', to: '/products?cat=Watches' },
        { t: 'Audio', to: '/products?cat=Audio' },
      ],
    },
    {
      h: 'Services',
      l: [
        { t: 'Repair & servicing', to: '/servicing' },
        { t: 'Track a repair', to: '/servicing' },
        { t: 'Sell your device', to: '/exchange' },
        { t: 'Exchange & upgrade', to: '/exchange' },
      ],
    },
    {
      h: 'Brands',
      l: [
        { t: 'Apple', to: '/products?brand=Apple' },
        { t: 'Samsung', to: '/products?brand=Samsung' },
        { t: 'Google', to: '/products?brand=Google' },
        { t: 'Sony', to: '/products?brand=Sony' },
      ],
    },
    {
      h: 'Journal',
      l: sortedPosts()
        .slice(0, 4)
        .map((p) => ({
          t: p.title.length > 46 ? `${p.title.slice(0, 43).trimEnd()}…` : p.title,
          to: `/blog/${p.slug}`,
        })),
    },
    {
      h: 'My Profile',
      l: [
        { t: 'Dashboard', to: '/account' },
        { t: 'My Orders', to: '/account/orders' },
        { t: 'Account Details', to: '/account/details' },
        { t: 'Log in / Sign up', to: '/login' },
      ],
    },
  ];
  return (
    <footer className="border-t border-white/10 px-5 pt-16 pb-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_repeat(4,1fr)] xl:grid-cols-[1.3fr_repeat(5,1fr)] xl:gap-12">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-sky-400 via-indigo-500 to-fuchsia-500 text-[15px] font-bold">
                R
              </span>
              <span className="text-lg font-semibold">Reneoo</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-500">
              Premium certified refurbished tech for everyone in Bangladesh — inspected, warranted
              and delivered to your door.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {['bKash', 'Nagad', 'Visa', 'Mastercard', 'COD'].map((m) => (
                <span key={m} className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">
                  {m}
                </span>
              ))}
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.h}>
              <p className="mb-4 text-sm font-medium text-white">{c.h}</p>
              <ul className="space-y-3">
                {c.l.map((x) => (
                  <li key={x.t}>
                    <Link to={x.to} className="text-sm text-zinc-500 transition hover:text-white">
                      {x.t}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-white/5 pt-8 text-xs text-zinc-600 sm:flex-row">
          <p>© {new Date().getFullYear()} Reneoo. All rights reserved.</p>
          <p>Designed with care in Bangladesh 🇧🇩</p>
        </div>
      </div>
    </footer>
  );
}
