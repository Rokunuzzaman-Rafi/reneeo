'use client';

import React, { useState } from 'react';
import { Cpu, BatteryCharging, ShieldCheck, ScanLine, Leaf, CheckCircle2 } from 'lucide-react';

const LAB_STAGES = [
  {
    id: 'display',
    step: '01',
    title: 'Display & TrueTone',
    headline: 'Factory-calibrated color & touch.',
    desc: 'Every OLED and Retina panel is tested for dead pixels, peak nits brightness, TrueTone ambient calibration, and oleophobic coating integrity.',
    checks: ['Zero third-party LCD swaps', '120Hz ProMotion frame check', 'Haptic & Touch IC response'],
    icon: ScanLine,
  },
  {
    id: 'battery',
    step: '02',
    title: 'Battery & Thermals',
    headline: 'Sustained all-day endurance.',
    desc: 'We verify cycle counts and peak voltage stability under sustained load. Any cell below our strict threshold is replaced with an OEM-spec unit.',
    checks: ['90%+ verified health', 'Thermal throttling stress test', 'MagSafe & USB-C PD handshake'],
    icon: BatteryCharging,
  },
  {
    id: 'biometrics',
    step: '03',
    title: 'Biometrics & RF',
    headline: 'Every sensor, lock-tight.',
    desc: 'Face ID dot projectors, Touch ID modules, 5G carrier bands, Wi-Fi 6E, and UWB chips are benchmarked in our Dhanmondi RF chamber.',
    checks: ['Face ID / Touch ID paired', 'Dual-SIM & eSIM provisioning', 'OIS camera stabilization'],
    icon: Cpu,
  },
  {
    id: 'hygiene',
    step: '04',
    title: 'Ultrasonic & Seal',
    headline: 'Micro-cleaned to studio grade.',
    desc: 'Speaker grilles, charging ports, and titanium/aluminum rails undergo ultrasonic detailing and UV-C sanitization before final sealing.',
    checks: ['Acoustic mesh restoration', 'UV-C 99.9% sanitization', 'Tamper-evident lab seal'],
    icon: ShieldCheck,
  },
];

export function CareLabBento() {
  const [activeId, setActiveId] = useState(LAB_STAGES[0].id);
  const current = LAB_STAGES.find((s) => s.id === activeId) || LAB_STAGES[0];
  const Icon = current.icon;

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-8">
      <div className="mb-10 max-w-2xl space-y-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
          Reneoo Care Lab
        </span>
        <h2 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-[#0a0a0a] leading-[1.12]">
          Precision diagnostics, <span className="font-normal">inside and out.</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive 4-Stage Diagnostic Selector */}
        <div className="lg:col-span-7 rounded-[32px] bg-[#f7f8fa] border border-slate-200/70 p-7 sm:p-9 flex flex-col justify-between space-y-8">
          <div className="flex flex-wrap gap-2">
            {LAB_STAGES.map((stage) => {
              const active = stage.id === activeId;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveId(stage.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#0a0a0a] text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200/80 hover:border-slate-400'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-60">{stage.step}</span>
                  <span>{stage.title}</span>
                </button>
              );
            })}
          </div>

          <div key={current.id} className="space-y-4 animate-hero-reveal">
            <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200/80 flex items-center justify-center text-[#0a0a0a] shadow-2xs">
              <Icon className="w-5 h-5 stroke-[1.75]" />
            </div>
            <h3 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#0a0a0a]">
              {current.headline}
            </h3>
            <p className="text-sm text-slate-500 font-light leading-relaxed max-w-xl">
              {current.desc}
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              {current.checks.map((c) => (
                <li
                  key={c}
                  className="flex items-center gap-2 text-xs font-medium text-slate-700 bg-white px-3 py-2.5 rounded-2xl border border-slate-200/60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right 2-Card Bento Stack */}
        <div className="lg:col-span-5 grid grid-cols-1 gap-5">
          <div className="rounded-[32px] bg-[#0a0a0a] text-white p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-emerald-500/15 blur-2xl group-hover:scale-125 transition-transform duration-700 pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400 font-medium">
                Warranty Shield
              </span>
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="mt-6 space-y-1">
              <div className="text-4xl font-light tracking-tight font-mono">24 Months</div>
              <p className="text-xs text-slate-400 font-light leading-relaxed">
                Up to two years of hardware coverage plus a 7-day no-questions-asked replacement guarantee.
              </p>
            </div>
          </div>

          <div className="rounded-[32px] bg-[#eef0fb] p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-slate-500 font-medium">
                Circular Hardware
              </span>
              <Leaf className="w-5 h-5 text-emerald-700" />
            </div>
            <div className="mt-6 space-y-1">
              <div className="text-4xl font-light tracking-tight font-mono text-[#0a0a0a]">
                -70 kg CO<sub>2</sub>
              </div>
              <p className="text-xs text-slate-600 font-light leading-relaxed">
                Average carbon footprint saved per certified device by extending flagship silicon life.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
