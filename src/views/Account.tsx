'use client';

import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { PRODUCTS, TONE_GLOW, lowestPrice, taka, type Product } from '../data';
import { ACCOUNT_LINKS, Link, navigate } from '../router';
import {
  CITIES,
  PAYMENTS,
  STATUS_STYLE,
  STEPS,
  etaOf,
  fmtDate,
  fmtDateTime,
  isActiveOrder,
  orderBase,
  orderStatus,
  orderStep,
  paidOf,
  tierFor,
  uid,
  useStore,
  type Address,
  type Order,
  type Status,
} from '../store';
import { Device } from '../components/Devices';
import { usePreorder } from '../components/Preorder';
import { Avatar, Field, Icon, WhatsAppButton, inputCls } from '../components/ui';
import { waLink, waProduct } from '../whatsapp';

const WA = waLink('Hi Reneoo, I need help with my account');

/* ------------------------------------------------------------ shared bits */
function Badge({ s }: { s: Status }) {
  const live = s !== 'Delivered' && s !== 'Cancelled';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${STATUS_STYLE[s]}`}>
      {live && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
      {s}
    </span>
  );
}

function Card({ title, icon, action, children, className = '' }: { title?: string; icon?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[28px] border border-white/10 bg-white/[.03] p-6 ${className}`}>
      {title && (
        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-semibold">
            {icon && <Icon name={icon} className="h-4 w-4 text-sky-300" />}
            {title}
          </p>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

function Empty({ icon, title, sub, to, cta }: { icon: string; title: string; sub: string; to?: string; cta?: string }) {
  return (
    <div className="rounded-[28px] border border-dashed border-white/15 px-6 py-14 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/5 text-zinc-500">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="mt-4 font-medium">{title}</p>
      <p className="mt-1 text-sm text-zinc-500">{sub}</p>
      {to && cta && (
        <Link to={to} className="mt-5 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-medium text-black transition hover:scale-[1.03]">
          {cta}
        </Link>
      )}
    </div>
  );
}

function Switch({ on, onChange, label, sub }: { on: boolean; onChange: () => void; label: string; sub?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onChange} className="flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-left transition hover:bg-white/5">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {sub && <span className="block text-xs text-zinc-500">{sub}</span>}
      </span>
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition ${on ? 'bg-sky-500' : 'bg-white/15'}`}>
        <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${on ? 'translate-x-4' : ''}`} />
      </span>
    </button>
  );
}

function SmallCard({ p, onRemove }: { p: Product; onRemove?: () => void }) {
  const { openPreorder } = usePreorder();
  const out = p.stock === 0;
  return (
    <div className="group relative flex flex-col rounded-[24px] border border-white/10 bg-white/[.03] p-4 transition hover:border-white/25">
      <Link to={`/product/${p.id}`} className="block">
        <div className="relative grid h-28 place-items-center overflow-hidden rounded-2xl">
          <span className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(circle at 50% 65%, ${TONE_GLOW[p.tone]}, transparent 62%)` }} />
          {p.featuredImage || p.galleryImages?.[0] ? (
            <img
              src={p.featuredImage || p.galleryImages?.[0]}
              alt={p.name}
              className={`relative h-24 w-24 object-contain p-1 transition duration-500 group-hover:scale-110 ${out ? 'opacity-60 grayscale' : ''}`}
            />
          ) : (
            <Device kind={p.kind} tone={p.tone} className={`relative h-24 w-24 transition duration-500 group-hover:scale-110 ${out ? 'opacity-60 grayscale' : ''}`} />
          )}
        </div>
        <p className="mt-3 truncate text-sm font-medium">{p.name}</p>
        <p className="text-xs text-zinc-500">{out ? 'Sold out · pre-order available' : `From ${taka(lowestPrice(p))}`}</p>
      </Link>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => openPreorder({ product: p })}
          className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-medium transition ${
            out ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white hover:scale-[1.02]' : 'border border-white/10 text-zinc-300 hover:border-white/30 hover:text-white'
          }`}
        >
          <Icon name="calendar" className="h-3.5 w-3.5" /> Pre-order
        </button>
        <WhatsAppButton href={waProduct(p)} size="sm" title={`Ask about ${p.name} on WhatsApp`} />
      </div>
      {onRemove && (
        <button
          onClick={onRemove}
          aria-label="Remove from wishlist"
          className="absolute top-3 right-3 grid h-8 w-8 place-items-center rounded-full bg-black/40 text-rose-400 ring-1 ring-white/10 transition hover:bg-rose-500 hover:text-white"
        >
          <Icon name="heart" className="h-3.5 w-3.5" fill />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ layout */
function AccountLayout({ current, title, sub, action, children }: { current: string; title: string; sub?: string; action?: ReactNode; children: ReactNode }) {
  const { user, orders, logout } = useStore();
  if (!user) return null;
  const active = orders.filter(isActiveOrder).length;
  const spent = orders.reduce((s, o) => s + paidOf(o), 0);
  const { tier } = tierFor(spent);
  const signOut = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="page-in px-5 pt-28 pb-28 sm:pt-32">
      <div className="mx-auto max-w-7xl">
        <nav className="mb-6 flex items-center gap-2 text-xs text-zinc-500">
          <Link to="/" className="transition hover:text-white">Home</Link>
          <span>/</span>
          <Link to="/account" className="transition hover:text-white">My Profile</Link>
          <span>/</span>
          <span className="text-zinc-300">{title}</span>
        </nav>

        {/* mobile tabs */}
        <div className="no-scrollbar -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 lg:hidden">
          {ACCOUNT_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium ${current === l.to ? 'bg-white text-black' : 'glass text-zinc-300'}`}
            >
              <Icon name={l.icon} className="h-4 w-4" />
              {l.label}
              {l.to === '/account/orders' && active > 0 && (
                <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] ${current === l.to ? 'bg-black text-white' : 'bg-sky-500 text-white'}`}>{active}</span>
              )}
            </Link>
          ))}
          <button onClick={signOut} className="glass flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm text-zinc-300">
            <Icon name="logout" className="h-4 w-4" /> Log out
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <div className="rounded-[28px] border border-white/10 bg-white/[.03] p-3">
                <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-white/[.07] to-transparent p-4">
                  <Avatar name={user.name} src={user.avatar} className="h-12 w-12 text-base" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-zinc-500">{user.email}</p>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-2xl bg-amber-400/10 px-4 py-2.5 text-xs text-amber-300">
                  <span className="flex items-center gap-2">
                    <Icon name="crown" className="h-3.5 w-3.5" /> {tier.name} member
                  </span>
                  <span className="text-amber-200/70">{Math.floor(spent / 100).toLocaleString('en-IN')} pts</span>
                </div>
                <nav className="mt-3 space-y-1">
                  {ACCOUNT_LINKS.map((l) => {
                    const on = current === l.to;
                    return (
                      <Link
                        key={l.to}
                        to={l.to}
                        aria-current={on ? 'page' : undefined}
                        className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${on ? 'bg-white text-black' : 'text-zinc-300 hover:bg-white/5 hover:text-white'}`}
                      >
                        <span className={`grid h-9 w-9 place-items-center rounded-xl ${on ? 'bg-black/10 text-black' : 'bg-white/5 text-sky-300'}`}>
                          <Icon name={l.icon} className="h-4 w-4" />
                        </span>
                        <span className="flex-1">
                          <span className="block font-medium">{l.label}</span>
                          <span className={`block text-[11px] ${on ? 'text-black/60' : 'text-zinc-500'}`}>{l.sub}</span>
                        </span>
                        {l.to === '/account/orders' && active > 0 && (
                          <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-semibold ${on ? 'bg-black text-white' : 'bg-sky-500 text-white'}`}>{active}</span>
                        )}
                      </Link>
                    );
                  })}
                </nav>
                <div className="my-3 h-px bg-white/[.06]" />
                <button onClick={signOut} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-zinc-400 transition hover:bg-rose-500/10 hover:text-rose-300">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5">
                    <Icon name="logout" className="h-4 w-4" />
                  </span>
                  Log out
                </button>
              </div>
              <div className="rounded-[28px] border border-white/10 bg-gradient-to-br from-sky-500/10 to-fuchsia-500/10 p-5">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Icon name="help" className="h-4 w-4 text-sky-300" /> Need help?
                </p>
                <p className="mt-1 text-xs text-zinc-400">Our team replies on WhatsApp within minutes, 10 AM – 10 PM.</p>
                <a href={WA} target="_blank" rel="noreferrer" className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-xs font-medium text-black transition hover:scale-[1.03]">
                  <Icon name="phone" className="h-3.5 w-3.5" /> Chat with us
                </a>
              </div>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
                {sub && <p className="mt-1.5 text-zinc-400">{sub}</p>}
              </div>
              {action}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ timeline */
function Timeline({ o }: { o: Order }) {
  const step = orderStep(o);
  const t0 = orderBase(o);
  return (
    <div className="relative pt-1">
      <div className="absolute top-5 right-[10%] left-[10%] h-0.5 bg-white/10" />
      <div
        className="absolute top-5 left-[10%] h-0.5 bg-gradient-to-r from-sky-400 to-indigo-500 shadow-[0_0_12px_rgba(56,189,248,0.6)] transition-all duration-1000"
        style={{ width: `${(step / (STEPS.length - 1)) * 80}%` }}
      />
      <ol className="relative grid grid-cols-5">
        {STEPS.map((s, i) => {
          const done = i <= step;
          const cur = i === step;
          return (
            <li key={s.label} className="flex flex-col items-center text-center">
              <span
                className={`relative grid h-8 w-8 place-items-center rounded-full border-2 text-[10px] font-medium transition ${
                  done ? 'border-sky-400 bg-sky-500 text-white' : 'border-white/15 bg-zinc-950 text-zinc-600'
                }`}
              >
                {cur && i < STEPS.length - 1 && <span className="animate-ping-soft absolute inset-0 rounded-full bg-sky-400/40" />}
                {done ? <Icon name="check" className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <p className={`mt-2 px-1 text-[10px] leading-tight sm:text-xs ${done ? 'text-white' : 'text-zinc-600'}`}>{s.label}</p>
              {done && <p className="mt-0.5 hidden text-[10px] text-zinc-500 sm:block">{fmtDateTime(t0 + s.after)}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function openInvoice(o: Order) {
  const money = (n: number) => `৳${n.toLocaleString('en-IN')}`;
  const rows = o.items
    .map(
      (it) =>
        `<tr><td>${it.name}<br><small>${it.variant} · ${it.grade}${it.plan ? ' · Care+ 24 mo' : ''}</small></td><td>${it.qty}</td><td>${money(it.unit)}</td><td>${money(it.unit * it.qty)}</td></tr>`,
    )
    .join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${o.id}</title><style>body{font-family:-apple-system,Inter,Segoe UI,sans-serif;max-width:720px;margin:40px auto;padding:0 24px;color:#111}table{width:100%;border-collapse:collapse;margin-top:24px}td,th{padding:10px 8px;border-bottom:1px solid #eee;text-align:left;font-size:14px;vertical-align:top}th{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#666}small{color:#666}.tot td{border:0;font-weight:600}.muted{color:#666;font-size:13px;line-height:1.6}.brand{display:flex;justify-content:space-between;align-items:center;margin-bottom:32px}.logo{font-weight:700;font-size:22px;letter-spacing:-.02em}.pill{display:inline-block;padding:4px 10px;border-radius:999px;background:#eef;color:#336;font-size:12px}button{margin-top:24px;padding:12px 20px;border-radius:999px;border:0;background:#111;color:#fff;cursor:pointer;font-size:14px}@media print{button{display:none}}</style></head><body><div class="brand"><div class="logo">Reneoo</div><div class="muted" style="text-align:right">Invoice <strong>${o.id}</strong><br>${fmtDate(o.placedAt)}</div></div><p class="muted">Billed to<br><strong style="color:#111">${o.address.name}</strong><br>${[o.address.line1, o.address.area, o.address.city].filter(Boolean).join(', ')}<br>${o.address.phone}</p><span class="pill">${o.preorder ? 'Pre-order · ' : ''}${o.payment}</span><table><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Amount</th></tr></thead><tbody>${rows}<tr class="tot"><td colspan="3">Subtotal</td><td>${money(o.subtotal)}</td></tr><tr class="tot"><td colspan="3">Delivery</td><td>${o.delivery ? money(o.delivery) : 'Free'}</td></tr><tr class="tot"><td colspan="3">Total</td><td>${money(o.total)}</td></tr>${
    o.preorder ? `<tr class="tot"><td colspan="3">Deposit paid</td><td>${money(o.deposit ?? 0)}</td></tr><tr class="tot"><td colspan="3">Balance on delivery</td><td>${money(o.total - (o.deposit ?? 0))}</td></tr>` : ''
  }</tbody></table><p class="muted" style="margin-top:32px">Thank you for choosing certified refurbished. Every device includes a Reneoo warranty — keep this invoice for claims.</p><button onclick="window.print()">Print / Save as PDF</button></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank');
}

/* ------------------------------------------------------------ order card */
function OrderCard({ o, index, open, onToggle, onReorder, onCancel }: { o: Order; index: number; open: boolean; onToggle: () => void; onReorder: () => void; onCancel: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const s = orderStatus(o);
  const reserved = s === 'Pre-order';
  const deposit = o.deposit ?? 0;
  const balance = o.total - deposit;
  const canCancel = !o.cancelled && (reserved || orderStep(o) <= 1);
  const eta = etaOf(o);
  const sourcingPct = o.preorder
    ? Math.min(100, Math.max(4, Math.round(((Date.now() - new Date(o.placedAt).getTime()) / (orderBase(o) - new Date(o.placedAt).getTime())) * 100)))
    : 0;
  const act = 'flex h-10 items-center gap-2 rounded-full px-4 text-xs font-medium transition';

  return (
    <div className="animate-pop overflow-hidden rounded-[28px] border border-white/10 bg-white/[.03] transition hover:border-white/20" style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}>
      <button onClick={onToggle} aria-expanded={open} className="flex w-full flex-wrap items-center gap-x-8 gap-y-3 px-6 py-5 text-left">
        <div className="min-w-[120px]">
          <p className="text-[11px] tracking-wider text-zinc-500 uppercase">{o.preorder ? 'Pre-order' : 'Order'}</p>
          <p className="flex items-center gap-2 font-semibold tracking-wide">
            {o.id}
            {o.preorder && <Icon name="calendar" className="h-3.5 w-3.5 text-fuchsia-300" />}
          </p>
        </div>
        <div>
          <p className="text-[11px] tracking-wider text-zinc-500 uppercase">Placed</p>
          <p className="text-sm">{fmtDate(o.placedAt)}</p>
        </div>
        <div>
          <p className="text-[11px] tracking-wider text-zinc-500 uppercase">Total</p>
          <p className="text-sm font-medium tabular-nums">{taka(o.total)}</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <Badge s={s} />
          <Icon name="chevron" className={`h-4 w-4 text-zinc-500 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      <div className="flex flex-wrap items-center gap-3 border-t border-white/[.06] px-6 py-4">
        {o.items.map((it) => {
          const isDelivered = s === 'Delivered';
          const start = isDelivered ? eta.getTime() : new Date(o.placedAt).getTime();
          const months = it.plan ? 24 : (it.warranty || 12);
          const end = start + months * 30 * 864e5;
          const left = Math.max(0, end - Date.now());
          const days = Math.ceil(left / 864e5);
          return (
            <Link
              key={`${it.productId}-${it.variant}-${it.grade}`}
              to={`/product/${it.productId}`}
              className="flex items-center gap-3 rounded-2xl bg-black/30 py-2 pr-4 pl-2 ring-1 ring-white/10 transition hover:ring-white/30"
            >
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/5">
                <Device kind={it.kind} tone={it.tone} className="h-10 w-10" />
              </span>
              <span>
                <span className="block text-sm font-medium">{it.name}</span>
                <span className="block text-[11px] text-zinc-500">
                  {it.variant} · {it.grade}
                  {it.plan ? ' · Care+' : ''}
                  {it.qty > 1 ? ` · ×${it.qty}` : ''}
                </span>
                {!o.cancelled && (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-emerald-400">
                    <Icon name="shield" className="h-2.5 w-2.5" />
                    {days > 0 ? `${days}d warranty remaining` : 'Warranty expired'}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
        <p className="ml-auto flex items-center gap-1.5 text-xs text-zinc-500">
          <Icon name={s === 'Delivered' ? 'check' : s === 'Cancelled' ? 'close' : reserved ? 'calendar' : 'truck'} className="h-3.5 w-3.5" />
          {s === 'Delivered' ? `Delivered ${fmtDate(eta)}` : s === 'Cancelled' ? 'Order cancelled' : reserved ? `Expected by ${fmtDate(eta)}` : `Arriving by ${fmtDate(eta)}`}
        </p>
      </div>

      <div className={`grid transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden">
          <div className="space-y-6 border-t border-white/[.06] px-6 py-6">
            {o.cancelled ? (
              <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-zinc-400">
                This {o.preorder ? 'pre-order' : 'order'} was cancelled. {o.preorder ? 'Your deposit' : 'Any payment'} has been refunded to the original method within 3–5 business days.
              </p>
            ) : reserved ? (
              <div className="rounded-2xl bg-fuchsia-400/10 p-4 ring-1 ring-fuchsia-400/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-medium text-fuchsia-200">
                    <span className="relative grid h-6 w-6 place-items-center">
                      <span className="animate-ping-soft absolute inset-0 rounded-full bg-fuchsia-400/40" />
                      <Icon name="search" className="relative h-3.5 w-3.5" />
                    </span>
                    Sourcing your device
                  </p>
                  <span className="text-xs text-zinc-300">Expected in stock by {fmtDate(orderBase(o))}</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 to-sky-400 transition-all duration-1000" style={{ width: `${sourcingPct}%` }} />
                </div>
                <p className="mt-2 text-xs text-zinc-400">
                  Price locked at {taka(o.subtotal)}. We’ll message you the moment it passes inspection — then your {taka(balance)} balance is due on delivery. The {taka(deposit)} deposit is fully refundable until dispatch.
                </p>
              </div>
            ) : (
              <Timeline o={o} />
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-black/30 p-4 ring-1 ring-white/10">
                <p className="flex items-center gap-1.5 text-[11px] tracking-wider text-zinc-500 uppercase">
                  <Icon name="pin" className="h-3.5 w-3.5" /> Deliver to
                </p>
                <p className="mt-2 text-sm font-medium">{o.address.name}</p>
                <p className="text-xs text-zinc-400">{[o.address.line1, o.address.area, o.address.city].filter(Boolean).join(', ')}</p>
                <p className="text-xs text-zinc-500">{o.address.phone}</p>
              </div>
              <div className="rounded-2xl bg-black/30 p-4 ring-1 ring-white/10">
                <p className="flex items-center gap-1.5 text-[11px] tracking-wider text-zinc-500 uppercase">
                  <Icon name="card" className="h-3.5 w-3.5" /> Payment
                </p>
                <p className="mt-2 text-sm font-medium">{o.payment}</p>
                <p className="text-xs text-zinc-400">
                  {o.cancelled
                    ? o.preorder
                      ? 'Deposit refunded'
                      : 'Refunded'
                    : o.preorder
                      ? s === 'Delivered'
                        ? 'Paid in full'
                        : `Deposit paid · ${taka(balance)} due on delivery`
                      : o.payment === 'Cash on delivery'
                        ? s === 'Delivered'
                          ? 'Paid on delivery'
                          : 'Pay on delivery'
                        : 'Paid'}
                </p>
                {o.note && <p className="mt-2 text-xs text-zinc-500">Note: {o.note}</p>}
              </div>
              <div className="rounded-2xl bg-black/30 p-4 ring-1 ring-white/10 text-sm">
                <p className="text-[11px] tracking-wider text-zinc-500 uppercase">Summary</p>
                <div className="mt-2 flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{taka(o.subtotal)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Delivery</span>
                  <span className="tabular-nums">{o.delivery ? taka(o.delivery) : 'Free'}</span>
                </div>
                <div className="mt-1 flex justify-between font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{taka(o.total)}</span>
                </div>
                {o.preorder && (
                  <>
                    <div className="mt-1 flex justify-between text-emerald-400">
                      <span>Deposit paid</span>
                      <span className="tabular-nums">−{taka(deposit)}</span>
                    </div>
                    <div className="flex justify-between text-zinc-300">
                      <span>Balance on delivery</span>
                      <span className="tabular-nums">{taka(balance)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={onReorder} className={`${act} bg-white text-black hover:scale-[1.03]`}>
                <Icon name="refresh" className="h-3.5 w-3.5" /> Buy again
              </button>
              <button onClick={() => openInvoice(o)} className={`${act} glass hover:bg-white/10`}>
                <Icon name="download" className="h-3.5 w-3.5" /> Invoice
              </button>
              <a href={`${WA}?text=${encodeURIComponent(`Hi Reneoo, I need help with order ${o.id}`)}`} target="_blank" rel="noreferrer" className={`${act} glass hover:bg-white/10`}>
                <Icon name="help" className="h-3.5 w-3.5" /> Get help
              </a>
              {s === 'Delivered' && (
                <Link to="/servicing" className={`${act} glass hover:bg-white/10`}>
                  <Icon name="shield" className="h-3.5 w-3.5" /> Warranty claim
                </Link>
              )}
              {canCancel &&
                (confirm ? (
                  <span className="flex items-center gap-2 rounded-full bg-rose-500/10 py-1 pr-1 pl-4 text-xs text-rose-300 ring-1 ring-rose-500/30">
                    {reserved ? 'Cancel & refund deposit?' : 'Cancel this order?'}
                    <button onClick={onCancel} className="h-8 rounded-full bg-rose-500 px-3 font-medium text-white">
                      Yes, cancel
                    </button>
                    <button onClick={() => setConfirm(false)} className="h-8 rounded-full px-3 text-zinc-300 hover:text-white">
                      Keep
                    </button>
                  </span>
                ) : (
                  <button onClick={() => setConfirm(true)} className={`${act} text-zinc-400 hover:bg-rose-500/10 hover:text-rose-300`}>
                    <Icon name="close" className="h-3.5 w-3.5" /> Cancel order
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function compressImage(file: File, maxDim = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ============================================================ DASHBOARD */
export function DashboardPage({ likes, toggleLike }: { likes: Set<string>; toggleLike: (id: string) => void }) {
  const { user, orders, updateUser, notify } = useStore();

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select an image file (PNG, JPG, WebP)');
      return;
    }
    try {
      const compressed = await compressImage(file, 360);
      updateUser({ avatar: compressed });
      notify('Profile photo updated successfully!');
    } catch {
      notify('Could not process this image. Please try another.');
    }
    e.target.value = '';
  };

  const removeAvatar = () => {
    updateUser({ avatar: undefined });
    notify('Profile photo removed');
  };

  const recent = useMemo<Product[]>(() => {
    try {
      if (typeof window === 'undefined') return [];
      const ids: string[] = JSON.parse(localStorage.getItem('reneoo-recent') ?? '[]');
      return ids.map((id) => PRODUCTS.find((p) => p.id === id)).filter((p): p is Product => !!p).slice(0, 4);
    } catch {
      return [];
    }
  }, []);
  if (!user) return null;

  const live = orders.filter((o) => !o.cancelled);
  const spent = orders.reduce((s, o) => s + paidOf(o), 0);
  const reservedCount = orders.filter((o) => orderStatus(o) === 'Pre-order').length;
  const saved = live.reduce((s, o) => s + o.items.reduce((a, it) => a + (it.retail - it.price) * it.qty, 0), 0);
  const co2 = live.reduce((s, o) => s + o.items.reduce((a, it) => a + it.co2 * it.qty, 0), 0);
  const points = Math.floor(spent / 100);
  const { tier, next, progress } = tierFor(spent);
  const active = orders.filter(isActiveOrder);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const wish = PRODUCTS.filter((p) => likes.has(p.id));
  const protections = orders
    .filter((o) => !o.cancelled)
    .flatMap((o) =>
      o.items.map((it) => {
        const isDelivered = orderStatus(o) === 'Delivered';
        const start = isDelivered ? etaOf(o).getTime() : new Date(o.placedAt).getTime();
        const months = it.plan ? 24 : (it.warranty || 12);
        const end = start + months * 30 * 864e5;
        const total = end - start;
        const left = Math.max(0, end - Date.now());
        const days = Math.ceil(left / 864e5);
        const hours = Math.floor((left % 864e5) / 36e5);
        return {
          key: `${o.id}-${it.productId}-${it.variant}`,
          it,
          orderId: o.id,
          orderStatus: orderStatus(o),
          start,
          end,
          total,
          left,
          days,
          hours,
          months,
        };
      }),
    )
    .sort((a, b) => a.days - b.days);

  const stats = [
    { l: 'Orders', v: String(orders.length), i: 'box', c: 'text-white' },
    { l: 'Total spent', v: taka(spent), i: 'wallet', c: 'text-white' },
    { l: 'Saved vs. new', v: taka(saved), i: 'sparkle', c: 'text-emerald-400' },
    { l: 'CO₂ avoided', v: `${co2} kg`, i: 'leaf', c: 'text-lime-300' },
  ];
  const actions = [
    { to: '/products', i: 'bag', t: 'Shop new drops', s: 'Fresh certified stock every Friday', c: 'bg-sky-400/15 text-sky-300' },
    { to: '/servicing', i: 'wrench', t: 'Book a repair', s: 'Instant estimate, 90-day warranty', c: 'bg-cyan-400/15 text-cyan-300' },
    { to: '/exchange', i: 'swap', t: 'Sell or exchange', s: 'Fair quote in 60 seconds', c: 'bg-fuchsia-400/15 text-fuchsia-300' },
    { to: '/account/details', i: 'user', t: 'Account settings', s: 'Addresses, security, alerts', c: 'bg-amber-400/15 text-amber-300' },
  ];

  return (
    <AccountLayout current="/account" title="Dashboard" sub="Your orders, rewards and protection at a glance.">
      <div className="space-y-6">
        {/* hero */}
        <div
          className="animate-pop relative overflow-hidden rounded-[32px] border border-white/10 p-7 sm:p-9"
          style={{
            background:
              'radial-gradient(70% 90% at 0% 0%, rgba(56,189,248,.28), transparent 60%), radial-gradient(60% 80% at 100% 100%, rgba(217,70,239,.25), transparent 60%), #0a0a12',
          }}
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-4 sm:gap-6">
              {/* Profile Avatar with Camera Trigger */}
              <div className="group relative shrink-0">
                <Avatar name={user.name} src={user.avatar} className="h-20 w-20 sm:h-24 sm:w-24 text-2xl ring-2 ring-white/20 shadow-xl" />
                <label
                  htmlFor="dash-avatar-upload"
                  className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-black/60 opacity-0 backdrop-blur-xs transition group-hover:opacity-100 cursor-pointer text-white"
                  title="Upload profile photo"
                >
                  <Icon name="camera" className="h-5 w-5" />
                  <span className="mt-1 text-[10px] font-semibold">Change</span>
                </label>
                <label
                  htmlFor="dash-avatar-upload"
                  className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-sky-500 text-white ring-2 ring-zinc-950 shadow-md cursor-pointer hover:bg-sky-400 transition hover:scale-110"
                  title="Upload profile photo"
                >
                  <Icon name="camera" className="h-3.5 w-3.5" />
                </label>
                <input
                  id="dash-avatar-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/jpg"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </div>

              <div>
                <p className="text-sm text-zinc-400">{greeting},</p>
                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{user.name.split(' ')[0]} 👋</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-zinc-400">
                  <span>Member since {fmtDate(user.joined)}</span>
                  <span>·</span>
                  <span>{active.length} {active.length === 1 ? 'order' : 'orders'} in progress</span>
                  {reservedCount > 0 && (
                    <>
                      <span>·</span>
                      <Link to="/account/orders" className="text-fuchsia-300 hover:text-fuchsia-200">
                        {reservedCount} pre-order{reservedCount === 1 ? '' : 's'} reserved
                      </Link>
                    </>
                  )}
                  <span>·</span>
                  <label
                    htmlFor="dash-avatar-upload"
                    className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 transition cursor-pointer font-medium"
                  >
                    <Icon name="camera" className="h-3 w-3" />
                    <span>{user.avatar ? 'Change photo' : 'Add photo'}</span>
                  </label>
                  {user.avatar && (
                    <>
                      <span>·</span>
                      <button
                        type="button"
                        onClick={removeAvatar}
                        className="text-xs text-rose-400 hover:text-rose-300 transition cursor-pointer"
                        title="Remove custom photo"
                      >
                        Remove photo
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="rounded-3xl bg-black/40 p-5 ring-1 ring-white/10 sm:w-80">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Icon name="crown" className="h-4 w-4 text-amber-300" /> {tier.name} member
                </span>
                <span className="text-sm text-zinc-300 tabular-nums">{points.toLocaleString('en-IN')} pts</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-fuchsia-400 transition-all duration-1000" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-[11px] text-zinc-500">{next ? `Spend ${taka(next.min - spent)} more to reach ${next.name}` : 'You’ve reached our top tier'}</p>
            </div>
          </div>
        </div>

        {/* stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.l} className="animate-pop rounded-[24px] border border-white/10 bg-white/[.03] p-5" style={{ animationDelay: `${i * 60 + 80}ms` }}>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-sky-300">
                <Icon name={s.i} className="h-4 w-4" />
              </span>
              <p className={`mt-4 text-2xl font-semibold tracking-tight tabular-nums ${s.c}`}>{s.v}</p>
              <p className="text-xs text-zinc-500">{s.l}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card
            title="Recent orders"
            icon="box"
            action={
              <Link to="/account/orders" className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300">
                View all <Icon name="arrow" className="h-3 w-3" />
              </Link>
            }
          >
            {orders.length === 0 ? (
              <Empty icon="bag" title="No orders yet" sub="Your purchases will appear here." to="/products" cta="Start shopping" />
            ) : (
              <div className="-mx-2 space-y-1">
                {orders.slice(0, 4).map((o) => (
                  <Link key={o.id} to="/account/orders" className="flex items-center gap-4 rounded-2xl px-2 py-2.5 transition hover:bg-white/5">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/5">
                      <Device kind={o.items[0].kind} tone={o.items[0].tone} className="h-10 w-10" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{o.items.map((i) => i.name).join(', ')}</span>
                      <span className="block text-xs text-zinc-500">
                        {o.id} · {fmtDate(o.placedAt)}
                      </span>
                    </span>
                    <span className="text-right">
                      <Badge s={orderStatus(o)} />
                      <span className="mt-1 block text-xs text-zinc-400 tabular-nums">{taka(o.total)}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card title="Protection & warranties" icon="shield">
            {protections.length === 0 ? (
              <Empty icon="shield" title="No active coverage" sub="Warranties start automatically from your purchase date." to="/products" cta="Browse products" />
            ) : (
              <div className="space-y-3">
                {protections.slice(0, 4).map((x) => {
                  const pct = Math.max(0, Math.min(100, Math.round((x.left / x.total) * 100)));
                  const isExpiringSoon = x.days <= 30 && x.days > 0;
                  const isExpired = x.days <= 0;
                  return (
                    <div key={x.key} className="rounded-2xl bg-black/30 p-4 ring-1 ring-white/10 transition hover:ring-white/20">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{x.it.name}</p>
                          <p className="text-[11px] text-zinc-500 truncate">
                            {x.it.variant} · {x.it.grade} · Order #{x.orderId}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-medium border ${
                            isExpired
                              ? 'bg-rose-400/15 text-rose-300 border-rose-400/30'
                              : isExpiringSoon
                              ? 'bg-amber-400/15 text-amber-300 border-amber-400/30'
                              : x.it.plan
                              ? 'bg-sky-400/15 text-sky-300 border-sky-400/30'
                              : 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30'
                          }`}
                        >
                          {isExpired
                            ? 'Expired'
                            : x.it.plan
                            ? 'Care+ · 24 mo'
                            : `Warranty · ${x.months} mo`}
                        </span>
                      </div>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ${
                            isExpired
                              ? 'bg-rose-400'
                              : isExpiringSoon
                              ? 'bg-gradient-to-r from-amber-400 to-amber-500'
                              : 'bg-gradient-to-r from-emerald-400 via-sky-400 to-indigo-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isExpired
                                ? 'bg-rose-400'
                                : isExpiringSoon
                                ? 'bg-amber-400 animate-pulse'
                                : 'bg-emerald-400 animate-pulse'
                            }`}
                          />
                          <strong className={isExpired ? 'text-rose-400' : isExpiringSoon ? 'text-amber-300' : 'text-white'}>
                            {isExpired
                              ? 'Warranty Expired'
                              : `${x.days} days, ${x.hours}h remaining`}
                          </strong>
                        </span>
                        <span className="text-zinc-500">until {fmtDate(x.end)}</span>
                      </div>
                    </div>
                  );
                })}
                <Link to="/servicing" className="flex items-center justify-center gap-1.5 pt-1 text-xs text-sky-400 hover:text-sky-300">
                  Make a claim or book a repair <Icon name="arrow" className="h-3 w-3" />
                </Link>
              </div>
            )}
          </Card>
        </div>

        {/* quick actions */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map((a) => (
            <Link key={a.to + a.t} to={a.to} className="group rounded-[24px] border border-white/10 bg-white/[.03] p-5 transition hover:-translate-y-0.5 hover:border-white/25">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${a.c}`}>
                <Icon name={a.i} className="h-5 w-5" />
              </span>
              <p className="mt-4 flex items-center justify-between text-sm font-medium">
                {a.t} <Icon name="arrow" className="h-4 w-4 text-zinc-600 transition group-hover:translate-x-1 group-hover:text-white" />
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">{a.s}</p>
            </Link>
          ))}
        </div>

        <Card
          title={`Saved items (${wish.length})`}
          icon="heart"
          action={
            wish.length > 0 ? (
              <Link to="/products?saved=1" className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300">
                Shop saved <Icon name="arrow" className="h-3 w-3" />
              </Link>
            ) : undefined
          }
        >
          {wish.length === 0 ? (
            <Empty icon="heart" title="Nothing saved yet" sub="Tap the heart on any product to keep it here." to="/products" cta="Browse products" />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {wish.slice(0, 8).map((p) => (
                <SmallCard key={p.id} p={p} onRemove={() => toggleLike(p.id)} />
              ))}
            </div>
          )}
        </Card>

        {recent.length > 0 && (
          <Card title="Recently viewed" icon="eye">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {recent.map((p) => (
                <SmallCard key={p.id} p={p} />
              ))}
            </div>
          </Card>
        )}
      </div>
    </AccountLayout>
  );
}

/* ============================================================ ORDERS */
type Filter = 'all' | 'active' | 'preorder' | 'delivered' | 'cancelled';

export function OrdersPage({ onReorder }: { onReorder: (o: Order) => void }) {
  const { orders, cancelOrder, notify } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(() => orders.find(isActiveOrder)?.id ?? orders[0]?.id ?? null);

  const counts: Record<Filter, number> = {
    all: orders.length,
    active: orders.filter(isActiveOrder).length,
    preorder: orders.filter((o) => orderStatus(o) === 'Pre-order').length,
    delivered: orders.filter((o) => orderStatus(o) === 'Delivered').length,
    cancelled: orders.filter((o) => o.cancelled).length,
  };
  const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'active', label: 'In progress' },
    { id: 'preorder', label: 'Pre-orders' },
    { id: 'delivered', label: 'Delivered' },
    { id: 'cancelled', label: 'Cancelled' },
  ];
  const qq = q.trim().toLowerCase();
  const list = orders.filter((o) => {
    const s = orderStatus(o);
    const okF =
      filter === 'all' ||
      (filter === 'active' && isActiveOrder(o)) ||
      (filter === 'preorder' && s === 'Pre-order') ||
      (filter === 'delivered' && s === 'Delivered') ||
      (filter === 'cancelled' && s === 'Cancelled');
    const okQ = !qq || o.id.toLowerCase().includes(qq) || o.items.some((i) => i.name.toLowerCase().includes(qq));
    return okF && okQ;
  });

  return (
    <AccountLayout
      current="/account/orders"
      title="My Orders"
      sub={`${orders.length} ${orders.length === 1 ? 'order' : 'orders'} · ${counts.active} in progress`}
      action={
        <Link to="/products" className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition hover:bg-white/10">
          <Icon name="bag" className="h-4 w-4" /> Shop more
        </Link>
      }
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${filter === f.id ? 'bg-white text-black' : 'glass text-zinc-300 hover:bg-white/10'}`}
            >
              {f.label}
              <span className={`text-xs ${filter === f.id ? 'text-zinc-500' : 'text-zinc-600'}`}>{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <label className="glass flex h-11 items-center gap-2 rounded-full px-4 text-zinc-400 focus-within:text-white sm:w-64">
          <Icon name="search" className="h-4 w-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order ID or product" className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-600" />
        </label>
      </div>

      {orders.length === 0 ? (
        <Empty icon="box" title="You haven’t ordered anything yet" sub="When you do, you can track every step right here." to="/products" cta="Explore the collection" />
      ) : list.length === 0 ? (
        <Empty icon="search" title="No orders match" sub="Try another filter or search term." />
      ) : (
        <div className="space-y-4">
          {list.map((o, i) => (
            <OrderCard
              key={o.id}
              o={o}
              index={i}
              open={openId === o.id}
              onToggle={() => setOpenId(openId === o.id ? null : o.id)}
              onReorder={() => onReorder(o)}
              onCancel={() => {
                cancelOrder(o.id);
                notify(`Order ${o.id} has been cancelled`);
              }}
            />
          ))}
        </div>
      )}
    </AccountLayout>
  );
}

/* ============================================================ ACCOUNT DETAILS */
const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: 'user' },
  { id: 'addresses', label: 'Addresses', icon: 'pin' },
  { id: 'payment', label: 'Payment', icon: 'card' },
  { id: 'security', label: 'Security', icon: 'lock' },
  { id: 'notifications', label: 'Notifications', icon: 'bell' },
];

function ProfileSection() {
  const { user, updateUser, notify } = useStore();
  const [f, setF] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', dob: user?.dob ?? '' });
  const [err, setErr] = useState('');
  if (!user) return null;
  const dirty = f.name !== user.name || f.email !== user.email || f.phone !== user.phone || f.dob !== user.dob;
  const save = (e: FormEvent) => {
    e.preventDefault();
    const er = updateUser({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), dob: f.dob });
    if (er) return setErr(er);
    setErr('');
    notify('Profile updated');
  };
  return (
    <form onSubmit={save} className="space-y-5">
      <Card title="Personal information" icon="user">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="group relative shrink-0">
              <Avatar name={f.name} src={user.avatar} className="h-16 w-16 text-xl" />
              <label
                htmlFor="profile-avatar-upload"
                className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 opacity-0 backdrop-blur-xs transition group-hover:opacity-100 cursor-pointer text-white"
                title="Change photo"
              >
                <Icon name="camera" className="h-5 w-5" />
              </label>
              <input
                id="profile-avatar-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/jpg"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (!file.type.startsWith('image/')) {
                    notify('Please select an image file (PNG, JPG, WebP)');
                    return;
                  }
                  try {
                    const compressed = await compressImage(file, 360);
                    updateUser({ avatar: compressed });
                    notify('Profile photo updated successfully!');
                  } catch {
                    notify('Could not process this image. Please try another.');
                  }
                  e.target.value = '';
                }}
              />
            </div>
            <div>
              <p className="font-medium">{f.name || 'Your name'}</p>
              <p className="text-xs text-zinc-500">
                Member since {fmtDate(user.joined)} · {user.avatar ? 'Custom photo active' : 'Avatar is generated from your initials'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="profile-avatar-upload"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 px-3.5 text-xs font-medium text-zinc-300 transition hover:border-white/30 hover:text-white cursor-pointer"
            >
              <Icon name="camera" className="h-3.5 w-3.5" /> Upload photo
            </label>
            {user.avatar && (
              <button
                type="button"
                onClick={() => {
                  updateUser({ avatar: undefined });
                  notify('Profile photo removed');
                }}
                className="inline-flex h-9 items-center rounded-full px-3 text-xs text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <input required className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <Field label="Email">
            <input required type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <input required type="tel" className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          </Field>
          <Field label="Date of birth" hint="We’ll send you a birthday surprise.">
            <input type="date" className={`${inputCls} [color-scheme:dark]`} value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} />
          </Field>
        </div>
        {err && <p className="mt-4 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{err}</p>}
      </Card>
      <div className="flex justify-end gap-2">
        <button type="button" disabled={!dirty} onClick={() => setF({ name: user.name, email: user.email, phone: user.phone, dob: user.dob })} className="h-11 rounded-full px-5 text-sm text-zinc-400 transition hover:text-white disabled:opacity-30">
          Discard
        </button>
        <button disabled={!dirty} className="h-11 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.02] disabled:opacity-40 disabled:hover:scale-100">
          Save changes
        </button>
      </div>
    </form>
  );
}

function AddressForm({ initial, onSave, onCancel }: { initial?: Address; onSave: (a: Omit<Address, 'id' | 'isDefault'>) => void; onCancel: () => void }) {
  const [a, setA] = useState({
    label: initial?.label ?? 'Home',
    name: initial?.name ?? '',
    phone: initial?.phone ?? '',
    line1: initial?.line1 ?? '',
    area: initial?.area ?? '',
    city: initial?.city ?? 'Dhaka',
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(a);
      }}
      className="animate-pop space-y-4 rounded-[24px] border border-sky-400/30 bg-sky-400/5 p-5"
    >
      <p className="font-medium">{initial ? 'Edit address' : 'New address'}</p>
      <div className="flex gap-2">
        {['Home', 'Office', 'Other'].map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setA({ ...a, label: l })}
            className={`rounded-full border px-4 py-1.5 text-xs transition ${a.label === l ? 'border-white bg-white text-black' : 'border-white/15 text-zinc-400 hover:text-white'}`}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Recipient name">
          <input required className={inputCls} value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} />
        </Field>
        <Field label="Phone">
          <input required type="tel" className={inputCls} value={a.phone} onChange={(e) => setA({ ...a, phone: e.target.value })} />
        </Field>
      </div>
      <Field label="House, road, flat">
        <input required className={inputCls} placeholder="House 12, Road 7A, Flat B3" value={a.line1} onChange={(e) => setA({ ...a, line1: e.target.value })} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Area">
          <input required className={inputCls} placeholder="Dhanmondi" value={a.area} onChange={(e) => setA({ ...a, area: e.target.value })} />
        </Field>
        <Field label="City">
          <select className={`${inputCls} appearance-none`} value={a.city} onChange={(e) => setA({ ...a, city: e.target.value })}>
            {CITIES.map((c) => (
              <option key={c} value={c} className="bg-zinc-900">
                {c}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex gap-2 pt-1">
        <button className="h-11 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.02]">Save address</button>
        <button type="button" onClick={onCancel} className="h-11 rounded-full px-5 text-sm text-zinc-400 hover:text-white">
          Cancel
        </button>
      </div>
    </form>
  );
}

function AddressesSection() {
  const { user, updateUser, notify } = useStore();
  const [mode, setMode] = useState<{ kind: 'add' } | { kind: 'edit'; id: string } | null>(null);
  if (!user) return null;
  const save = (list: Address[]) => updateUser({ addresses: list });
  const onSave = (a: Omit<Address, 'id' | 'isDefault'>) => {
    if (mode?.kind === 'edit') {
      save(user.addresses.map((x) => (x.id === mode.id ? { ...x, ...a } : x)));
      notify('Address updated');
    } else {
      save([...user.addresses, { ...a, id: uid(), isDefault: user.addresses.length === 0 }]);
      notify('Address added');
    }
    setMode(null);
  };
  const remove = (id: string) => {
    const rest = user.addresses.filter((x) => x.id !== id);
    if (rest.length && !rest.some((x) => x.isDefault)) rest[0] = { ...rest[0], isDefault: true };
    save(rest);
    notify('Address removed');
  };
  const setDefault = (id: string) => {
    save(user.addresses.map((x) => ({ ...x, isDefault: x.id === id })));
    notify('Default address updated');
  };

  return (
    <Card
      title="Delivery addresses"
      icon="pin"
      action={
        !mode && (
          <button onClick={() => setMode({ kind: 'add' })} className="flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-medium text-black transition hover:scale-[1.03]">
            <Icon name="plus" className="h-3.5 w-3.5" /> Add new
          </button>
        )
      }
    >
      <div className="space-y-3">
        {mode?.kind === 'add' && <AddressForm onSave={onSave} onCancel={() => setMode(null)} />}
        {user.addresses.length === 0 && !mode && <Empty icon="pin" title="No saved addresses" sub="Add one for one-tap checkout." />}
        {user.addresses.map((a) =>
          mode?.kind === 'edit' && mode.id === a.id ? (
            <AddressForm key={a.id} initial={a} onSave={onSave} onCancel={() => setMode(null)} />
          ) : (
            <div key={a.id} className={`rounded-[24px] border p-5 transition ${a.isDefault ? 'border-sky-400/40 bg-sky-400/5' : 'border-white/10'}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 font-medium">
                    <Icon name={a.label === 'Office' ? 'laptop' : 'home'} className="h-4 w-4 text-sky-300" /> {a.label}
                    {a.isDefault && <span className="rounded-full bg-sky-400/15 px-2 py-0.5 text-[10px] font-medium text-sky-300">Default</span>}
                  </p>
                  <p className="mt-2 text-sm text-zinc-300">
                    {a.line1}, {a.area}, {a.city}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {a.name} · {a.phone}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => setMode({ kind: 'edit', id: a.id })} aria-label="Edit" className="grid h-9 w-9 place-items-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white">
                    <Icon name="edit" className="h-4 w-4" />
                  </button>
                  <button onClick={() => remove(a.id)} aria-label="Delete" className="grid h-9 w-9 place-items-center rounded-full text-zinc-400 transition hover:bg-rose-500/10 hover:text-rose-300">
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {!a.isDefault && (
                <button onClick={() => setDefault(a.id)} className="mt-3 text-xs text-sky-400 hover:text-sky-300">
                  Set as default
                </button>
              )}
            </div>
          ),
        )}
      </div>
    </Card>
  );
}

function PaymentSection() {
  const { user, updateUser, notify } = useStore();
  if (!user) return null;
  const pick = (m: string) => {
    updateUser({ prefs: { ...user.prefs, payment: m } });
    notify(`${m} set as your preferred payment`);
  };
  return (
    <div className="space-y-5">
      <Card title="Preferred payment method" icon="card">
        <p className="-mt-3 mb-4 text-xs text-zinc-500">Pre-selected at checkout. You can always change it per order.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {PAYMENTS.map((m) => {
            const on = user.prefs.payment === m;
            return (
              <button key={m} onClick={() => pick(m)} className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${on ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 hover:border-white/25'}`}>
                <span className="flex items-center gap-3">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${on ? 'bg-sky-400 text-black' : 'bg-white/5 text-zinc-400'}`}>
                    <Icon name={m.includes('Card') ? 'card' : m.includes('Cash') ? 'cash' : 'wallet'} className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{m}</span>
                    <span className="block text-[11px] text-zinc-500">{m.includes('Card') ? 'Visa · Mastercard · 0% EMI up to 12 months' : m.includes('Cash') ? 'Pay the rider on delivery' : 'Instant mobile payment'}</span>
                  </span>
                </span>
                <span className={`grid h-5 w-5 place-items-center rounded-full border ${on ? 'border-sky-400 bg-sky-500' : 'border-white/20'}`}>{on && <Icon name="check" className="h-3 w-3" />}</span>
              </button>
            );
          })}
        </div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="flex items-center gap-2 text-sm font-medium">
            <Icon name="lock" className="h-4 w-4 text-emerald-300" /> We never store card numbers
          </p>
          <p className="mt-1 text-xs text-zinc-500">Card payments are processed by our PCI-compliant gateway; only your preference is saved here.</p>
        </Card>
        <Card>
          <p className="flex items-center gap-2 text-sm font-medium">
            <Icon name="gift" className="h-4 w-4 text-fuchsia-300" /> Reward points
          </p>
          <p className="mt-1 text-xs text-zinc-500">Earn 1 point per ৳100 spent. Points unlock tiers and seasonal perks.</p>
        </Card>
      </div>
    </div>
  );
}

function SecuritySection() {
  const { user, updateUser, changePassword, deleteAccount, logout, notify } = useStore();
  const [pw, setPw] = useState({ cur: '', nw: '', nw2: '' });
  const [err, setErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  if (!user) return null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pw.nw !== pw.nw2) return setErr('New passwords do not match.');
    const er = changePassword(pw.cur, pw.nw);
    if (er) return setErr(er);
    setErr('');
    setPw({ cur: '', nw: '', nw2: '' });
    notify('Password updated');
  };
  return (
    <div className="space-y-5">
      <Card title="Change password" icon="key">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password">
            <input required type="password" autoComplete="current-password" className={inputCls} value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} />
          </Field>
          <Field label="New password">
            <input required type="password" minLength={6} autoComplete="new-password" className={inputCls} value={pw.nw} onChange={(e) => setPw({ ...pw, nw: e.target.value })} />
          </Field>
          <Field label="Confirm new password">
            <input required type="password" autoComplete="new-password" className={inputCls} value={pw.nw2} onChange={(e) => setPw({ ...pw, nw2: e.target.value })} />
          </Field>
          {err && <p className="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300 sm:col-span-3">{err}</p>}
          <div className="sm:col-span-3">
            <button className="h-11 rounded-full bg-white px-6 text-sm font-medium text-black transition hover:scale-[1.02]">Update password</button>
          </div>
        </form>
      </Card>

      <Card title="Two-factor authentication" icon="shield">
        <div className="-mx-4 -my-2">
          <Switch
            on={user.prefs.twoFactor}
            onChange={() => {
              updateUser({ prefs: { ...user.prefs, twoFactor: !user.prefs.twoFactor } });
              notify(user.prefs.twoFactor ? 'Two-factor authentication disabled' : 'Two-factor authentication enabled');
            }}
            label="Require an SMS code when logging in"
            sub={`Codes are sent to ${user.phone}`}
          />
        </div>
      </Card>

      <Card title="Active sessions" icon="phone">
        <div className="flex items-center justify-between rounded-2xl bg-black/30 p-4 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
              <Icon name="laptop" className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium">This device</p>
              <p className="text-xs text-zinc-500">Active now · Bangladesh</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] text-emerald-300">Current</span>
        </div>
        <button
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="mt-4 flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        >
          <Icon name="logout" className="h-4 w-4" /> Log out of all devices
        </button>
      </Card>

      <div className="rounded-[28px] border border-rose-500/20 bg-rose-500/5 p-6">
        <p className="flex items-center gap-2 font-semibold text-rose-300">
          <Icon name="trash" className="h-4 w-4" /> Delete account
        </p>
        <p className="mt-1 text-sm text-zinc-400">Permanently removes your profile, addresses and order history. Active warranties stay valid with your invoice.</p>
        {confirmDel ? (
          <div className="animate-pop mt-4 flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                deleteAccount();
                navigate('/');
                notify('Your account has been deleted');
              }}
              className="h-11 rounded-full bg-rose-500 px-6 text-sm font-medium text-white transition hover:bg-rose-400"
            >
              Yes, delete everything
            </button>
            <button onClick={() => setConfirmDel(false)} className="h-11 rounded-full px-5 text-sm text-zinc-400 hover:text-white">
              Keep my account
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmDel(true)} className="mt-4 h-11 rounded-full border border-rose-500/30 px-6 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10">
            Delete my account
          </button>
        )}
      </div>
    </div>
  );
}

function NotificationsSection() {
  const { user, updateUser } = useStore();
  const [flash, setFlash] = useState(false);
  if (!user) return null;
  const set = (k: keyof typeof user.prefs) => {
    updateUser({ prefs: { ...user.prefs, [k]: !user.prefs[k] } });
    setFlash(true);
    window.setTimeout(() => setFlash(false), 1400);
  };
  return (
    <Card
      title="Notification preferences"
      icon="bell"
      action={<span className={`flex items-center gap-1 text-xs text-emerald-400 transition ${flash ? 'opacity-100' : 'opacity-0'}`}><Icon name="check" className="h-3.5 w-3.5" /> Saved</span>}
    >
      <div className="-mx-4 divide-y divide-white/[.06]">
        <Switch on={user.prefs.notifySms} onChange={() => set('notifySms')} label="SMS updates" sub="Order confirmations and delivery alerts" />
        <Switch on={user.prefs.notifyWhatsapp} onChange={() => set('notifyWhatsapp')} label="WhatsApp updates" sub="Live tracking, invoices and support replies" />
        <Switch on={user.prefs.notifyEmail} onChange={() => set('notifyEmail')} label="Email receipts" sub="Invoices and warranty documents" />
        <Switch on={user.prefs.newsletter} onChange={() => set('newsletter')} label="New drops & offers" sub="Friday restock alerts and member-only deals" />
      </div>
    </Card>
  );
}

export function AccountDetailsPage({ initial }: { initial?: string }) {
  const [sec, setSec] = useState(SECTIONS.some((s) => s.id === initial) ? (initial as string) : 'profile');
  return (
    <AccountLayout current="/account/details" title="Account Details" sub="Manage your profile, addresses, payment and security.">
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSec(s.id)}
              className={`flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition ${sec === s.id ? 'bg-white text-black' : 'glass text-zinc-300 hover:bg-white/10 hover:text-white lg:border-0 lg:bg-transparent lg:backdrop-blur-none'}`}
            >
              <Icon name={s.icon} className="h-4 w-4" />
              {s.label}
            </button>
          ))}
        </div>
        <div key={sec} className="animate-pop min-w-0">
          {sec === 'profile' && <ProfileSection />}
          {sec === 'addresses' && <AddressesSection />}
          {sec === 'payment' && <PaymentSection />}
          {sec === 'security' && <SecuritySection />}
          {sec === 'notifications' && <NotificationsSection />}
        </div>
      </div>
    </AccountLayout>
  );
}
