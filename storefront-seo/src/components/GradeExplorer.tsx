'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const GRADES = [
  {
    id: 'like-new',
    name: 'Like New',
    tag: 'Collector Grade',
    body: 'Indistinguishable from a sealed box at arm’s length. Flawless display glass and unblemished frame.',
    battery: '95% – 100% OEM Capacity',
    screen: 'Zero micro-scratches',
    chassis: 'Pristine titanium / aluminum',
  },
  {
    id: 'excellent',
    name: 'Excellent',
    tag: 'Most Popular',
    body: 'Clean display under normal light with faint, virtually invisible marks on the side rail only under studio inspection.',
    battery: '90%+ Verified Capacity',
    screen: 'Clean under normal light',
    chassis: 'Minimal micro-wear at 30cm',
  },
  {
    id: 'good',
    name: 'Good',
    tag: 'Best Value',
    body: 'Light everyday character on the frame with 100% lab-verified internal performance, TrueTone, and biometrics.',
    battery: '88%+ Verified Capacity',
    screen: 'Light hairline only when off',
    chassis: 'Minor corner or rail signs',
  },
];

export function GradeExplorer() {
  const [selected, setSelected] = useState(GRADES[1].id);
  const active = GRADES.find((g) => g.id === selected) || GRADES[1];

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-8">
      <div className="rounded-[32px] border border-slate-200/80 bg-white p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
            Transparent Grading
          </span>
          <h2 className="text-3xl font-light tracking-[-0.03em] text-[#0a0a0a] leading-tight">
            Choose your finish <span className="font-normal">standard.</span>
          </h2>
          <div className="inline-flex p-1 rounded-full bg-slate-100 border border-slate-200/70">
            {GRADES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelected(g.id)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  selected === g.id
                    ? 'bg-[#0a0a0a] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0a0a0a]'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        <div key={active.id} className="lg:col-span-7 bg-[#f7f8fa] rounded-3xl p-6 sm:p-8 space-y-5 animate-hero-reveal">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-medium text-[#0a0a0a]">{active.name}</h3>
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-white border border-slate-200 text-slate-700">
              {active.tag}
            </span>
          </div>
          <p className="text-sm text-slate-600 font-light leading-relaxed">{active.body}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-2xl bg-white border border-slate-200/60">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Battery</span>
              <span className="font-medium text-[#0a0a0a] mt-0.5 block">{active.battery}</span>
            </div>
            <div className="p-3 rounded-2xl bg-white border border-slate-200/60">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Display</span>
              <span className="font-medium text-[#0a0a0a] mt-0.5 block">{active.screen}</span>
            </div>
            <div className="p-3 rounded-2xl bg-white border border-slate-200/60">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Chassis</span>
              <span className="font-medium text-[#0a0a0a] mt-0.5 block">{active.chassis}</span>
            </div>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0a0a0a] hover:underline pt-1"
          >
            <span>Explore {active.name} inventory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
