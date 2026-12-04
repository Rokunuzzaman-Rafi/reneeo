'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { Product } from '@/lib/types';
import { formatBDT, getProductImage } from '@/lib/api';

export function HeroShowcase({ products }: { products: Product[] }) {
  const featured = products.slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState<'chip' | 'battery' | 'warranty' | null>('chip');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const active = featured[activeIdx] || featured[0];
  if (!active) return null;

  const activeImg = getProductImage(active);

  const nextProduct = () => {
    setActiveIdx((prev) => (prev + 1) % featured.length);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-y * 5).toFixed(2)), ry: Number((x * 5).toFixed(2)) });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <section className="relative bg-white overflow-hidden">
      <div className="absolute top-0 right-0 w-[640px] h-[640px] bg-gradient-to-bl from-[#eef0fb]/75 via-slate-50/40 to-transparent rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:py-20 relative z-10 flex gap-8">
        {/* Left Vertical Section Rail */}
        <div className="hidden xl:flex flex-col justify-between py-6 text-[11px] tracking-widest text-slate-400 select-none">
          <a href="#overview" className="-rotate-90 origin-center font-semibold text-[#0a0a0a] whitespace-nowrap">
            Overview
          </a>
          <a href="#care-lab" className="-rotate-90 origin-center hover:text-[#0a0a0a] transition-colors whitespace-nowrap">
            Diagnostics
          </a>
          <a href="#collection" className="-rotate-90 origin-center hover:text-[#0a0a0a] transition-colors whitespace-nowrap">
            Collection
          </a>
        </div>

        {/* Main Split Showcase */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Kinetic Typography & Split CTA */}
          <div id="overview" key={active.id + '-copy'} className="lg:col-span-5 space-y-6 animate-hero-reveal">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-600/90">
              <span className="animate-pulse">&#10038;</span>
              <span>{active.brand} &bull; Certified Flagship</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-light tracking-[-0.03em] text-[#0a0a0a] leading-[1.08]">
              Introducing <br />
              <span className="font-normal">{active.name}</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-500 font-light leading-relaxed max-w-md">
              {active.description ||
                `40-point diagnostic verified ${active.brand} ${active.name} with ${
                  active.batteryHealth || 92
                }%+ battery health and ${active.warranty || 12}-month warranty.`}
            </p>

            <div className="flex items-center gap-5 pt-1">
              <Link
                href={`/products/${encodeURIComponent(active.id)}`}
                className="inline-flex items-stretch border border-[#0a0a0a] group bg-white hover:bg-[#0a0a0a] active:scale-[0.98] transition-all duration-300"
              >
                <span className="px-6 py-3 text-xs font-medium text-[#0a0a0a] group-hover:text-white tracking-wide flex items-center transition-colors">
                  Buy now
                </span>
                <span className="w-11 bg-[#0a0a0a] text-white flex items-center justify-center border-l border-[#0a0a0a] group-hover:bg-emerald-600 transition-colors">
                  <ShoppingBag className="w-4 h-4 stroke-[1.75] group-hover:scale-110 transition-transform" />
                </span>
              </Link>

              <div className="flex flex-col">
                <span className="font-mono text-base font-medium text-[#0a0a0a]">
                  {formatBDT(active.price)}
                </span>
                {active.retail && active.retail > active.price && (
                  <span className="font-mono text-[11px] text-slate-400 line-through">
                    {formatBDT(active.retail)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Studio Product Showcase with 3D Pointer Tilt & Interactive Hotspots */}
          <div className="lg:col-span-7 relative flex flex-col items-center">
            <div
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={{
                transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative w-full max-w-lg aspect-[4/3] rounded-[32px] bg-[#f7f8fa] border border-slate-200/70 overflow-hidden flex items-center justify-center shadow-[0_32px_80px_-28px_rgba(15,23,42,0.14)]"
            >
              <img
                key={active.id + '-img'}
                src={activeImg}
                alt={`${active.brand} ${active.name}`}
                className="w-full h-full object-cover animate-hero-reveal animate-float-slow"
              />

              {/* Hotspot 1: Silicon */}
              <div className="hidden sm:block absolute top-6 right-6 z-20">
                <button
                  type="button"
                  onClick={() => setActiveHotspot(activeHotspot === 'chip' ? null : 'chip')}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/85 backdrop-blur-md border border-white shadow-sm text-[11px] font-medium text-[#0a0a0a] hover:scale-105 transition-transform cursor-pointer"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-sonar absolute inline-flex h-full w-full rounded-full bg-[#0a0a0a]" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0a0a0a]" />
                  </span>
                  <span>{active.chip || 'Flagship Silicon'}</span>
                </button>
                {activeHotspot === 'chip' && (
                  <div className="mt-2 ml-auto w-56 p-3 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/70 shadow-lg text-[11px] text-slate-600 font-light animate-hero-reveal">
                    <strong className="font-semibold text-[#0a0a0a] block mb-0.5">Benchmarked Core</strong>
                    Verified thermal stability, zero board repairs, 100% original logic board.
                  </div>
                )}
              </div>

              {/* Hotspot 2: Battery */}
              <div className="hidden sm:block absolute bottom-20 left-6 z-20">
                <button
                  type="button"
                  onClick={() => setActiveHotspot(activeHotspot === 'battery' ? null : 'battery')}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/85 backdrop-blur-md border border-white shadow-sm text-[11px] font-medium text-[#0a0a0a] hover:scale-105 transition-transform cursor-pointer"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-sonar absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span>{active.batteryHealth || 92}%+ Battery Health</span>
                </button>
                {activeHotspot === 'battery' && (
                  <div className="mt-2 w-56 p-3 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/70 shadow-lg text-[11px] text-slate-600 font-light animate-hero-reveal">
                    <strong className="font-semibold text-[#0a0a0a] block mb-0.5">Peak Cell Endurance</strong>
                    Cycle-tested OEM battery cell certified for all-day standby.
                  </div>
                )}
              </div>

              {/* Hotspot 3: Warranty */}
              <div className="hidden sm:block absolute bottom-6 right-6 z-20">
                <button
                  type="button"
                  onClick={() => setActiveHotspot(activeHotspot === 'warranty' ? null : 'warranty')}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/85 backdrop-blur-md border border-white shadow-sm text-[11px] font-medium text-[#0a0a0a] hover:scale-105 transition-transform cursor-pointer"
                >
                  <span>{active.warranty || 12}-Month Lab Warranty</span>
                </button>
              </div>
            </div>

            {/* Bottom-Right Hairline Thumbnail Switcher Box */}
            {featured.length > 1 && (
              <div className="mt-6 self-end flex flex-col items-start gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-slate-500">
                  Models
                </span>
                <div className="flex items-center border border-[#0a0a0a]/80 bg-white p-1.5 gap-2">
                  {featured.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      title={item.name}
                      className={`w-12 h-12 overflow-hidden border transition-all duration-300 cursor-pointer ${
                        idx === activeIdx
                          ? 'border-[#0a0a0a] scale-105 shadow-xs'
                          : 'border-transparent opacity-55 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={getProductImage(item)}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={nextProduct}
                    aria-label="Next featured device"
                    className="w-12 h-12 bg-[#0a0a0a] text-white flex items-center justify-center hover:bg-emerald-700 active:scale-95 transition-all cursor-pointer group"
                  >
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
