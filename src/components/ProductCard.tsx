'use client';

import { useState, useEffect } from 'react';
import {
  GRADES,
  TONES,
  TONE_GLOW,
  TONE_NAMES,
  getToneGradient,
  getToneName,
  priceFor,
  taka,
  type Grade,
  type GradeId,
  type Product,
  type Tone,
} from '../data';
import { Link } from '../router';
import { depositFor } from '../store';
import { waProduct } from '../whatsapp';
import { Device } from './Devices';
import { usePreorder } from './Preorder';
import { Icon, Star, WhatsAppButton } from './ui';

export interface AddOpts {
  color?: Tone;
  plan?: boolean;
  qty?: number;
}
export type AddFn = (p: Product, grade: Grade, storageIdx: number, unit: number, opts?: AddOpts) => void;

export function ProductCard({
  p,
  liked,
  onLike,
  onAdd,
  index = 0,
  layout = 'grid',
  defaultGrade,
}: {
  p: Product;
  liked: boolean;
  onLike: () => void;
  onAdd: AddFn;
  index?: number;
  layout?: 'grid' | 'list';
  defaultGrade?: GradeId;
}) {
  const available = GRADES.filter((g) => p.grades.includes(g.id));
  const initial =
    (defaultGrade && p.grades.includes(defaultGrade) && defaultGrade) ||
    (p.grades.includes('excellent') ? 'excellent' : available[0].id);
  const [gradeId, setGradeId] = useState<GradeId>(initial);
  const [st, setSt] = useState(0);
  const [color, setColor] = useState<Tone>(p.colors[0]);
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (p.colors && p.colors.length > 0 && !p.colors.includes(color)) {
      setColor(p.colors[0]);
    }
  }, [p.colors]);

  useEffect(() => {
    setImgError(false);
  }, [p.featuredImage, p.id]);

  const activeImage =
    p.featuredImage ||
    (p.galleryImages && p.galleryImages.length > 0 ? p.galleryImages[0] : null);

  const { openPreorder } = usePreorder();
  const grade = GRADES.find((g) => g.id === gradeId) ?? GRADES[1];
  const { price, retail } = priceFor(p, st, grade);
  const save = Math.round((1 - price / retail) * 100);
  const out = p.stock === 0;
  const list = layout === 'list';
  const deposit = depositFor(price);
  const wa = waProduct(p, { grade: grade.label, variant: p.storages[st].label, color, price });

  return (
    <div
      className={`animate-pop group relative flex overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-b from-white/[.06] to-white/[.015] transition duration-500 hover:border-white/25 hover:shadow-[0_30px_80px_-30px_rgba(99,102,241,0.5)] ${
        list ? 'flex-col sm:flex-row' : 'flex-col hover:-translate-y-1.5'
      }`}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <div className={`relative grid shrink-0 place-items-center overflow-hidden ${list ? 'h-60 sm:h-auto sm:w-72' : 'h-60'}`}>
        <div
          className="absolute inset-0 opacity-70 transition duration-700 group-hover:scale-125 group-hover:opacity-100"
          style={{ background: `radial-gradient(circle at 50% 62%, ${TONE_GLOW[color]}, transparent 62%)` }}
        />
        <Link to={`/product/${p.id}`} className="absolute inset-0" aria-label={`View ${p.name}`} />
        {activeImage && !imgError ? (
          <img
            key={activeImage}
            src={activeImage}
            alt={p.name}
            className={`pointer-events-none relative h-48 w-48 object-contain p-2 drop-shadow-[0_20px_40px_rgba(0,0,0,.6)] transition duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:-translate-y-2 group-hover:scale-110 group-hover:-rotate-3 ${out ? 'opacity-50 grayscale' : ''}`}
            onError={() => setImgError(true)}
          />
        ) : (
          <Device
            key={color}
            kind={p.kind}
            tone={color}
            className={`pointer-events-none relative h-52 w-52 transition duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:-translate-y-2 group-hover:scale-110 group-hover:-rotate-3 ${out ? 'opacity-50 grayscale' : ''}`}
          />
        )}
        {(p.badge || out) && (
          <span
            className={`glass absolute top-4 left-4 rounded-full px-3 py-1 text-[11px] font-medium ${out ? 'text-zinc-400' : 'text-white'}`}
          >
            {out ? 'Sold out' : p.badge}
          </span>
        )}
        <button
          onClick={onLike}
          aria-label="Save to wishlist"
          className={`glass absolute top-3.5 right-4 grid h-9 w-9 place-items-center rounded-full transition hover:scale-110 ${
            liked ? 'text-rose-400' : 'text-zinc-300'
          }`}
        >
          <Icon name="heart" className="h-4 w-4" fill={liked} />
        </button>
        {!out && p.stock <= 4 && (
          <span className="absolute bottom-4 left-4 flex items-center gap-1.5 text-[11px] text-amber-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
            Only {p.stock} left
          </span>
        )}
      </div>

      <div className={`flex flex-1 flex-col p-6 ${list ? 'sm:pl-2' : 'pt-2'}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
              {p.brand} · {p.year}
            </p>
            <Link to={`/product/${p.id}`} className="block">
              <h3 className="mt-1 text-xl font-semibold tracking-tight transition hover:text-sky-300">{p.name}</h3>
            </Link>
            <p className="mt-1 text-[13px] text-zinc-500">{p.chip}</p>
          </div>
          <Link
            to={`/product/${p.id}`}
            aria-label={`View ${p.name} details`}
            className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/5 text-zinc-400 transition hover:bg-white hover:text-black"
          >
            <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
          <span className="flex items-center gap-1 text-amber-400">
            <Star /> <span className="text-zinc-300">{p.rating}</span>
          </span>
          <span>({p.reviews})</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <Icon name="battery" className="h-3.5 w-3.5" /> {p.battery}%
          </span>
          <span className="flex items-center gap-1 text-sky-300">
            <Icon name="shield" className="h-3.5 w-3.5" /> {p.warranty} mo
          </span>
        </div>

        {/* colors */}
        <div className="mt-4 flex items-center gap-2">
          {p.colors.map((c) => {
            const toneGrad = getToneGradient(c);
            const toneName = getToneName(c);
            return (
              <button
                key={c}
                onClick={() => setColor(c)}
                title={toneName}
                aria-label={toneName}
                className={`h-6 w-6 rounded-full ring-offset-2 ring-offset-zinc-950 transition hover:scale-110 ${
                  color === c ? 'ring-2 ring-white' : 'ring-1 ring-white/20'
                }`}
                style={{ background: `linear-gradient(135deg, ${toneGrad[0]}, ${toneGrad[1]})` }}
              />
            );
          })}
          <span className="ml-1 text-xs text-zinc-500">{getToneName(color)}</span>
        </div>

        <div className={list ? 'grid gap-x-6 sm:grid-cols-2' : ''}>
          {/* grade */}
          <div className="mt-5">
            <p className="mb-2 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">Condition</p>
            <div className="grid grid-cols-3 gap-1 rounded-full bg-black/40 p-1 ring-1 ring-white/10">
              {GRADES.map((g) => {
                const ok = p.grades.includes(g.id);
                return (
                  <button
                    key={g.id}
                    disabled={!ok}
                    onClick={() => setGradeId(g.id)}
                    className={`rounded-full py-1.5 text-[12px] font-medium transition-all duration-300 ${
                      gradeId === g.id
                        ? 'bg-white text-black shadow-lg'
                        : ok
                          ? 'text-zinc-400 hover:text-white'
                          : 'text-zinc-700 line-through'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 min-h-4 text-[12px] text-zinc-500">{grade.desc}</p>
          </div>

          {/* storage */}
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
              {p.kind === 'watch' ? 'Size' : p.kind === 'buds' ? 'Port' : 'Configuration'}
            </p>
            <div className="flex flex-wrap gap-2">
              {p.storages.map((s, i) => (
                <button
                  key={s.label}
                  onClick={() => setSt(i)}
                  className={`rounded-full border px-3.5 py-1.5 text-[12px] transition ${
                    st === i
                      ? 'border-sky-400 bg-sky-400/10 text-white shadow-[0_0_20px_rgba(56,189,248,0.25)]'
                      : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-auto pt-6">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-zinc-500 line-through">{taka(retail)}</p>
              <p key={price} className="animate-pop truncate text-2xl leading-none font-semibold tracking-tight tabular-nums">
                {taka(price)}
              </p>
              <p className="mt-1.5 text-xs font-medium text-emerald-400">Save {save}%</p>
            </div>
            <button
              disabled={out}
              onClick={() => {
                onAdd(p, grade, st, price, { color });
                setAdded(true);
                setTimeout(() => setAdded(false), 1400);
              }}
              className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-all duration-300 active:scale-95 ${
                out
                  ? 'bg-white/10 text-zinc-500'
                  : added
                    ? 'bg-emerald-400 text-black'
                    : 'bg-white text-black hover:bg-zinc-100 hover:shadow-[0_0_28px_rgba(255,255,255,0.25)]'
              }`}
            >
              <Icon name={out ? 'close' : added ? 'check' : 'bag'} className="h-3.5 w-3.5" />
              {out ? 'Sold out' : added ? 'Added' : 'Add'}
            </button>
          </div>

          {/* pre-order + WhatsApp */}
          <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
            <button
              onClick={() => openPreorder({ product: p, gradeId, storageIdx: st, color })}
              className={`flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition active:scale-[.98] ${
                out
                  ? 'border-transparent bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white shadow-[0_8px_30px_rgba(217,70,239,0.3)] hover:scale-[1.02]'
                  : 'border-white/10 text-zinc-300 hover:border-white/30 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon name="calendar" className="h-4 w-4 shrink-0" />
              Pre-order
              <span className={`truncate text-[11px] font-normal ${out ? 'text-white/70' : 'text-zinc-500'}`}>· {taka(deposit)} deposit</span>
            </button>
            <WhatsAppButton href={wa} size="md" title={`Ask about ${p.name} on WhatsApp`} />
          </div>
        </div>
      </div>
    </div>
  );
}
