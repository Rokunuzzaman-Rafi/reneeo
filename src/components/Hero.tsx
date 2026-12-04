'use client';

import { useRef } from 'react';
import { Link, scrollToId } from '../router';
import { CountUp, Icon } from './ui';

function HeroPhone() {
  const wrap = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLDivElement>(null);

  const move = (clientX: number, clientY: number) => {
    const el = wrap.current;
    const ph = phone.current;
    if (!el || !ph) return;
    const r = el.getBoundingClientRect();
    const x = (clientX - r.left) / r.width - 0.5;
    const y = (clientY - r.top) / r.height - 0.5;
    ph.style.transition = 'transform .12s ease-out';
    ph.style.transform = `rotateY(${x * 26 - 14}deg) rotateX(${-y * 18 + 6}deg)`;
  };
  const reset = () => {
    const ph = phone.current;
    if (!ph) return;
    ph.style.transition = 'transform 1s cubic-bezier(.2,.8,.2,1)';
    ph.style.transform = 'rotateY(-14deg) rotateX(6deg)';
  };

  return (
    <div
      ref={wrap}
      onMouseMove={(e) => move(e.clientX, e.clientY)}
      onMouseLeave={reset}
      onTouchMove={(e) => move(e.touches[0].clientX, e.touches[0].clientY)}
      className="relative mx-auto mt-12 flex h-[600px] w-full max-w-4xl items-start justify-center sm:h-[640px]"
      style={{ perspective: '1400px' }}
    >
      {/* glow behind */}
      <div className="absolute top-24 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-indigo-500/40 blur-[110px]" />
      <div className="absolute top-40 left-1/2 h-[260px] w-[520px] -translate-x-[10%] rounded-full bg-fuchsia-500/20 blur-[100px]" />

      <div
        ref={phone}
        className="relative"
        style={{
          transformStyle: 'preserve-3d',
          transform: 'rotateY(-14deg) rotateX(6deg)',
        }}
      >
        <div className="animate-float" style={{ transformStyle: 'preserve-3d' }}>
          {/* frame */}
          <div className="relative h-[540px] w-[262px] rounded-[48px] bg-gradient-to-br from-zinc-300 via-zinc-500 to-zinc-800 p-[3px] shadow-[0_60px_120px_-20px_rgba(99,102,241,0.55),0_0_0_1px_rgba(255,255,255,0.15)]">
            <div className="h-full w-full rounded-[45px] bg-black p-[9px]">
              {/* screen */}
              <div
                className="relative h-full w-full overflow-hidden rounded-[37px]"
                style={{
                  background:
                    'radial-gradient(120% 80% at 15% 8%, #7c5cff 0%, transparent 55%), radial-gradient(100% 70% at 95% 30%, #00c8ff 0%, transparent 52%), radial-gradient(120% 90% at 50% 105%, #ff4fa3 0%, transparent 55%), #0b0b1a',
                }}
              >
                <div className="absolute top-2.5 left-1/2 h-[26px] w-[84px] -translate-x-1/2 rounded-full bg-black" />
                <div className="flex items-center justify-between px-6 pt-3.5 text-[11px] font-semibold text-white/90">
                  <span>9:41</span>
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-3 rounded-[2px] bg-white" />
                  </span>
                </div>
                <div className="mt-12 text-center">
                  <p className="text-[12px] font-medium text-white/70">Reneoo Certified</p>
                  <p className="text-[68px] leading-none font-semibold tracking-tight text-white">9:41</p>
                </div>

                <div className="absolute inset-x-4 bottom-5 space-y-2.5">
                  <div className="rounded-[22px] bg-white/15 p-3.5 backdrop-blur-xl ring-1 ring-white/20">
                    <div className="flex items-center justify-between text-[11px] text-white/80">
                      <span>Battery health</span>
                      <span className="font-semibold text-white">94%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20">
                      <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-emerald-300 to-emerald-400" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-[22px] bg-white/15 p-3.5 backdrop-blur-xl ring-1 ring-white/20">
                      <p className="text-[10px] text-white/70">Grade</p>
                      <p className="text-[15px] font-semibold text-white">Like New</p>
                    </div>
                    <div className="rounded-[22px] bg-white/15 p-3.5 backdrop-blur-xl ring-1 ring-white/20">
                      <p className="text-[10px] text-white/70">Warranty</p>
                      <p className="text-[15px] font-semibold text-white">12 mo</p>
                    </div>
                  </div>
                </div>
                {/* glare */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent" />
              </div>
            </div>
          </div>

          {/* floating chips */}
          <div
            className="glass animate-float-slow absolute top-20 -left-40 hidden items-center gap-3 rounded-2xl px-4 py-3 sm:flex"
            style={{ transform: 'translateZ(90px)' }}
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-400/20 text-emerald-300">
              <Icon name="check" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-white">40-point check</p>
              <p className="text-[11px] text-zinc-400">Passed · 40 / 40</p>
            </div>
          </div>
          <div
            className="glass animate-float absolute top-56 -right-44 hidden items-center gap-3 rounded-2xl px-4 py-3 sm:flex"
            style={{ transform: 'translateZ(120px)', animationDelay: '-2s' }}
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-400/20 text-sky-300">
              <Icon name="shield" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-white">12-month warranty</p>
              <p className="text-[11px] text-zinc-400">Full coverage</p>
            </div>
          </div>
          <div
            className="glass animate-float-slow absolute bottom-24 -left-32 hidden items-center gap-3 rounded-2xl px-4 py-3 sm:flex"
            style={{ transform: 'translateZ(70px)', animationDelay: '-4s' }}
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-fuchsia-400/20 text-fuchsia-300">
              <Icon name="wallet" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-white">You save</p>
              <p className="text-[11px] text-zinc-400">৳ 62,500 vs. new</p>
            </div>
          </div>
        </div>
      </div>

      {/* bottom fade */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black via-black/90 to-transparent" />
    </div>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-32 sm:pt-40">
      {/* aurora */}
      <div className="pointer-events-none absolute inset-0 -z-0">
        <div className="animate-drift absolute -top-40 left-[8%] h-[520px] w-[520px] rounded-full bg-sky-500/20 blur-[130px]" />
        <div className="animate-drift absolute top-10 right-[6%] h-[480px] w-[480px] rounded-full bg-fuchsia-600/20 blur-[130px]" style={{ animationDelay: '-6s' }} />
        <div
          className="absolute inset-x-0 top-0 h-[700px] opacity-60"
          style={{
            background:
              'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(99,102,241,0.25), transparent 70%)',
          }}
        />
        <div
          className="grid-floor absolute inset-x-0 top-[360px] h-[600px] opacity-40"
          style={{
            transform: 'perspective(600px) rotateX(62deg)',
            maskImage: 'linear-gradient(to top, transparent, black 40%, transparent)',
            WebkitMaskImage: 'linear-gradient(to top, transparent, black 40%, transparent)',
          }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 text-center">
        <Link
          to="/products"
          className="glass animate-pop group mx-auto inline-flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 text-[13px] text-zinc-300 transition hover:text-white"
        >
          <span className="rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 px-2.5 py-1 text-[11px] font-semibold text-white">
            New
          </span>
          Fresh certified drops every Friday
          <Icon name="arrow" className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
        </Link>

        <h1
          className="animate-pop mt-8 text-[44px] leading-[0.98] font-semibold tracking-tight sm:text-7xl lg:text-[112px]"
          style={{ animationDelay: '.08s' }}
        >
          <span className="text-silver">Premium tech.</span>
          <br />
          <span className="text-gradient">Raw prices.</span>
        </h1>

        <p
          className="animate-pop mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-zinc-400 sm:text-2xl"
          style={{ animationDelay: '.16s' }}
        >
          Certified refurbished iPhones, MacBooks &amp; more — inspected on 40 points, backed by a
          12-month warranty.
        </p>

        <div
          className="animate-pop mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          style={{ animationDelay: '.26s' }}
        >
          <Link
            to="/products"
            className="group relative inline-flex h-14 items-center gap-2 overflow-hidden rounded-full bg-white px-8 text-[16px] font-medium text-black shadow-[0_0_60px_rgba(125,170,255,0.35)] transition hover:scale-[1.03]"
          >
            Explore the collection
            <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
          <button
            onClick={() => scrollToId('quality')}
            className="glass inline-flex h-14 items-center gap-2 rounded-full px-8 text-[16px] font-medium text-white transition hover:bg-white/10"
          >
            How we certify
          </button>
        </div>

        <div className="animate-pop mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-zinc-500" style={{ animationDelay: '.32s' }}>
          <span className="flex items-center gap-2">
            <span className="text-amber-400">★★★★★</span> 4.9 from <CountUp to={12400} suffix="+" /> reviews
          </span>
          <span className="hidden h-4 w-px bg-white/10 sm:block" />
          <span className="flex items-center gap-2">
            <Icon name="truck" className="h-4 w-4" /> 24h delivery in Dhaka
          </span>
        </div>
      </div>

      <HeroPhone />
    </section>
  );
}
