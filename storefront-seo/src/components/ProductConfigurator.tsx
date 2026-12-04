'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Zap, ShieldCheck, BatteryCharging, Check, Leaf } from 'lucide-react';
import { Product } from '@/lib/types';
import { useStore } from '@/lib/store-context';
import { formatBDT, getProductImage } from '@/lib/api';

const GRADE_META: Record<string, { label: string; desc: string; multiplier: number }> = {
  'like-new': { label: 'Like New', desc: 'Flawless frame & display, 95%+ battery', multiplier: 1.05 },
  excellent: { label: 'Excellent', desc: 'Micro-marks invisible at 30cm, 90%+ battery', multiplier: 1.0 },
  good: { label: 'Good', desc: 'Light wear on frame, 100% lab functional', multiplier: 0.92 },
};

export function ProductConfigurator({ product }: { product: Product }) {
  const { addToCart } = useStore();
  const router = useRouter();

  const storages = product.storages?.length
    ? product.storages
    : [{ add: 0, label: 'Standard', storage: 'Standard' }];
  const grades = product.grades?.length ? product.grades : ['excellent'];
  const colors = product.colors?.length ? product.colors : ['black'];

  const [selectedStorageIdx, setSelectedStorageIdx] = useState(0);
  const [selectedGrade, setSelectedGrade] = useState(grades.includes('excellent') ? 'excellent' : grades[0]);
  const [selectedColor, setSelectedColor] = useState(colors[0]);

  const storageObj = storages[selectedStorageIdx] || storages[0];
  const variantLabel = storageObj.label || storageObj.storage || 'Standard';
  const gradeInfo = GRADE_META[selectedGrade] || { label: selectedGrade, desc: 'Lab certified', multiplier: 1 };

  const unitPrice = Math.round((product.price + (storageObj.add || 0)) * gradeInfo.multiplier);
  const savings = product.retail && product.retail > unitPrice ? product.retail - unitPrice : 0;

  const handleAdd = (goCheckout = false) => {
    addToCart({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      kind: product.kind || 'device',
      tone: selectedColor,
      grade: selectedGrade,
      variant: variantLabel,
      quantity: 1,
      unitPrice,
      retailPrice: product.retail,
      warrantyMonths: product.warranty || 12,
      co2Saved: product.co2Saved || 65,
      image: getProductImage(product),
    });
    if (goCheckout) router.push('/checkout');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-3xl sm:text-4xl font-black text-slate-950">
          {formatBDT(unitPrice)}
        </span>
        {product.retail && product.retail > unitPrice && (
          <span className="font-mono text-base text-slate-400 line-through">
            {formatBDT(product.retail)}
          </span>
        )}
        {savings > 0 && (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            Save {formatBDT(savings)}
          </span>
        )}
      </div>

      {/* Storage / Variant */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
          Storage &amp; Memory
        </span>
        <div className="flex flex-wrap gap-2">
          {storages.map((s, idx) => {
            const label = s.label || s.storage || 'Standard';
            const active = idx === selectedStorageIdx;
            return (
              <button
                key={label + idx}
                type="button"
                onClick={() => setSelectedStorageIdx(idx)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-950 text-white border-slate-950 shadow-sm'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                }`}
              >
                {label}
                {s.ram ? ` (${s.ram})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Condition Grade */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
          Cosmetic Grade
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {grades.map((g) => {
            const info = GRADE_META[g] || { label: g, desc: 'Certified grade', multiplier: 1 };
            const active = selectedGrade === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGrade(g)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-950 capitalize">{info.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-emerald-700" />}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">{info.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Color / Finish */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
          Finish: <span className="text-slate-900 capitalize">{selectedColor.replace(/-/g, ' ')}</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedColor(c)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize border transition-all cursor-pointer ${
                selectedColor === c
                  ? 'border-slate-950 bg-slate-950 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
              }`}
            >
              {c.replace(/-/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={() => handleAdd(false)}
          className="py-3.5 px-5 rounded-2xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Add to Bag</span>
        </button>
        <button
          type="button"
          onClick={() => handleAdd(true)}
          className="py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Zap className="w-4 h-4" />
          <span>{product.stock > 0 ? 'Buy Now' : 'Pre-Order Now'}</span>
        </button>
      </div>

      {/* Guarantees */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200 text-[11px] font-semibold text-slate-600">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{product.warranty || 12}m Warranty</span>
        </div>
        <div className="flex items-center gap-1.5">
          <BatteryCharging className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{product.batteryHealth || 90}%+ Battery</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>-{product.co2Saved || 65}kg CO2</span>
        </div>
      </div>
    </div>
  );
}
