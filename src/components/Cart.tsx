'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { DELIVERY_FEE, FREE_DELIVERY_AT, TONE_NAMES, getToneName, priceFor, taka, type CartItem } from '../data';
import { Link } from '../router';
import { CITIES, PAYMENTS, etaOf, fmtDate, useStore, type Order, type OrderItem, type ShipTo } from '../store';
import { Device } from './Devices';
import { Icon, inputCls } from './ui';

const toOrderItem = (it: CartItem): OrderItem => {
  const p = it.product;
  const { price, retail } = priceFor(p, it.storageIdx, it.grade);
  return {
    productId: p.id,
    name: p.name,
    kind: p.kind,
    tone: p.tone,
    grade: it.grade.label,
    variant: p.storages[it.storageIdx]?.label ?? p.storages[0].label,
    qty: it.qty,
    unit: it.unit,
    price,
    retail,
    plan: !!it.plan,
    warranty: p.warranty,
    co2: p.co2,
  };
};

const EMPTY_SHIP: ShipTo = { name: '', phone: '', email: '', line1: '', area: '', city: 'Dhaka' };

export function CartDrawer({
  open,
  onClose,
  items,
  setQty,
  onOrdered,
}: {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  setQty: (key: string, qty: number) => void;
  onOrdered: () => void;
}) {
  const { user, placeOrder } = useStore();
  const [stage, setStage] = useState<'bag' | 'checkout' | 'done'>('bag');
  const [order, setOrder] = useState<Order | null>(null);
  const [addrId, setAddrId] = useState('');
  const [custom, setCustom] = useState(true);
  const [form, setForm] = useState<ShipTo>(EMPTY_SHIP);
  const [payment, setPayment] = useState(PAYMENTS[0]);
  const [note, setNote] = useState('');

  const sub = items.reduce((s, i) => s + i.unit * i.qty, 0);
  const free = sub >= FREE_DELIVERY_AT || sub === 0;
  const delivery = free ? 0 : DELIVERY_FEE;
  const total = sub + delivery;
  const pct = Math.min(100, (sub / FREE_DELIVERY_AT) * 100);

  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => {
        setStage('bag');
        setOrder(null);
      }, 500);
      return () => clearTimeout(t);
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  /* prefill from the account */
  useEffect(() => {
    if (user) {
      const d = user.addresses.find((a) => a.isDefault) ?? user.addresses[0];
      setAddrId(d?.id ?? '');
      setCustom(!d);
      setForm((f) => ({
        ...f,
        name: f.name || user.name,
        phone: f.phone || user.phone,
        email: f.email || user.email,
      }));
      setPayment(user.prefs.payment);
    } else {
      setAddrId('');
      setCustom(true);
    }
  }, [user]);

  const selected = user?.addresses.find((a) => a.id === addrId);
  const shipTo: ShipTo =
    selected && !custom
      ? {
          name: selected.name,
          phone: selected.phone,
          email: user?.email || form.email,
          line1: selected.line1,
          area: selected.area,
          city: selected.city,
        }
      : form;

  const [validationErr, setValidationErr] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!items.length) return;
    setValidationErr('');
    if (!shipTo.name.trim()) {
      setValidationErr('Please provide your full name for delivery.');
      return;
    }
    const cleanPhone = shipTo.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setValidationErr('Please enter a valid phone number (at least 10 digits) so the delivery rider can contact you.');
      return;
    }
    if (!shipTo.line1.trim() || !shipTo.area.trim()) {
      setValidationErr('Please provide your full street address and area.');
      return;
    }
    const o = placeOrder({ items: items.map(toOrderItem), payment, address: shipTo, delivery, note });
    setOrder(o);
    setStage('done');
    onOrdered();
  };

  const stepLabel = (n: number, t: string) => (
    <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[11px] font-semibold text-black">{n}</span>
      {t}
    </h4>
  );

  return (
    <div className={`fixed inset-0 z-[90] ${open ? '' : 'pointer-events-none'}`}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-500 ${open ? 'opacity-100' : 'opacity-0'}`}
      />
      <aside
        className={`absolute top-0 right-0 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-zinc-950/90 backdrop-blur-3xl transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5">
          <h3 className="text-xl font-semibold tracking-tight">{stage === 'checkout' ? 'Checkout' : stage === 'done' ? 'Thank you' : 'Your bag'}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20" aria-label="Close bag">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        {/* ---------------- done */}
        {stage === 'done' && order && (
          <div className="animate-pop flex flex-1 flex-col items-center justify-center overflow-y-auto px-8 text-center">
            <div className="relative mb-6 grid h-24 w-24 place-items-center">
              <span className="animate-ping-soft absolute inset-0 rounded-full bg-emerald-400/30" />
              <span className="grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-[0_0_60px_rgba(52,211,153,0.5)]">
                <Icon name="check" className="h-10 w-10" />
              </span>
            </div>
            <h4 className="text-2xl font-semibold">Order placed!</h4>
            <p className="mt-2 text-zinc-400">We’ll call {order.address.phone} shortly to confirm.</p>
            <div className="mt-6 w-full rounded-3xl bg-white/5 p-5 text-left ring-1 ring-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500">Order ID</span>
                <span className="font-semibold tracking-wider">{order.id}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-zinc-500">Arriving by</span>
                <span className="text-sm">{fmtDate(etaOf(order))}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-zinc-500">Payment</span>
                <span className="text-sm">{order.payment}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-zinc-500">Total</span>
                <span className="text-sm font-semibold tabular-nums">{taka(order.total)}</span>
              </div>
            </div>
            {user ? (
              <Link to="/account/orders" onClick={onClose} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-medium text-black transition hover:scale-[1.02]">
                <Icon name="truck" className="h-4 w-4" /> Track my order
              </Link>
            ) : (
              <>
                <p className="mt-6 text-xs text-zinc-500">Create an account with {order.address.phone} and this order will appear in My Orders automatically.</p>
                <Link to="/login?mode=signup" onClick={onClose} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-medium text-black transition hover:scale-[1.02]">
                  <Icon name="user" className="h-4 w-4" /> Create account to track
                </Link>
              </>
            )}
            <button onClick={onClose} className="mt-3 text-sm text-zinc-400 transition hover:text-white">
              Continue shopping
            </button>
          </div>
        )}

        {/* ---------------- empty */}
        {stage !== 'done' && items.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="mb-5 grid h-20 w-20 place-items-center rounded-full bg-white/5 text-zinc-500">
              <Icon name="bag" className="h-8 w-8" />
            </div>
            <h4 className="text-xl font-semibold">Your bag is empty</h4>
            <p className="mt-2 text-zinc-500">Find something premium at a raw price.</p>
            <Link to="/products" onClick={onClose} className="mt-6 rounded-full bg-white px-6 py-3 text-sm font-medium text-black">
              Browse devices
            </Link>
          </div>
        )}

        {/* ---------------- bag */}
        {stage === 'bag' && items.length > 0 && (
          <>
            <div className="px-6 pb-4">
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-[13px] text-zinc-300">
                  {free ? (
                    <>
                      <span className="font-medium text-emerald-400">Free delivery</span> unlocked 🎉
                    </>
                  ) : (
                    <>
                      Add <span className="font-medium text-white">{taka(FREE_DELIVERY_AT - sub)}</span> more for free delivery
                    </>
                  )}
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-700" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-6">
              {items.map((it) => (
                <div key={it.key} className="animate-pop flex gap-4 rounded-3xl bg-white/[.04] p-3 ring-1 ring-white/5">
                  <Link to={`/product/${it.product.id}`} onClick={onClose} className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-white/10 to-transparent">
                    {it.product.featuredImage || it.product.galleryImages?.[0] ? (
                      <img
                        src={it.product.featuredImage || it.product.galleryImages?.[0]}
                        alt={it.product.name}
                        className="h-20 w-20 object-contain p-1"
                      />
                    ) : (
                      <Device kind={it.product.kind} tone={it.product.tone} className="h-20 w-20" />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                    <div>
                      <p className="truncate font-medium">{it.product.name}</p>
                      <p className="text-xs text-zinc-500">
                        {it.product.storages[it.storageIdx]?.label} · {it.grade.label} · {getToneName(it.product.tone)}
                      </p>
                      {it.plan && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-sky-300">
                          <Icon name="shield" className="h-3 w-3" /> Care+ 24-month protection
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-full bg-white/10 p-0.5">
                        <button onClick={() => setQty(it.key, it.qty - 1)} className="grid h-7 w-7 place-items-center rounded-full transition hover:bg-white/15" aria-label="Decrease">
                          <Icon name="minus" className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-sm tabular-nums">{it.qty}</span>
                        <button onClick={() => setQty(it.key, it.qty + 1)} className="grid h-7 w-7 place-items-center rounded-full transition hover:bg-white/15" aria-label="Increase">
                          <Icon name="plus" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-sm font-semibold tabular-nums">{taka(it.unit * it.qty)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 px-6 py-5">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{taka(sub)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Delivery</span>
                  <span className="tabular-nums">{delivery === 0 ? 'Free' : taka(delivery)}</span>
                </div>
                <div className="flex justify-between pt-2 text-lg font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{taka(total)}</span>
                </div>
              </div>
              <button
                onClick={() => setStage('checkout')}
                className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 text-[15px] font-medium text-white shadow-[0_10px_40px_rgba(99,102,241,0.45)] transition hover:scale-[1.02] active:scale-[.98]"
              >
                Checkout <Icon name="arrow" className="h-4 w-4" />
              </button>
              <p className="mt-3 text-center text-xs text-zinc-500">
                {user ? `Checking out as ${user.name.split(' ')[0]}` : 'bKash · Nagad · Cards · Cash on delivery'}
              </p>
            </div>
          </>
        )}

        {/* ---------------- checkout */}
        {stage === 'checkout' && items.length > 0 && (
          <form onSubmit={submit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-7 overflow-y-auto px-6 pb-4">
              <button type="button" onClick={() => setStage('bag')} className="flex items-center gap-1.5 text-xs text-zinc-400 transition hover:text-white">
                <Icon name="back" className="h-3.5 w-3.5" /> Back to bag ({items.reduce((s, i) => s + i.qty, 0)} items)
              </button>

              <section>
                {stepLabel(1, 'Personal & Delivery Information')}
                <p className="-mt-1.5 mb-3 text-[11px] text-zinc-400">
                  Required for delivery confirmation, rider contact, and your warranty receipt.
                </p>
                {user && user.addresses.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">Saved Addresses</p>
                    {user.addresses.map((a) => {
                      const on = !custom && addrId === a.id;
                      return (
                        <button
                          type="button"
                          key={a.id}
                          onClick={() => {
                            setAddrId(a.id);
                            setCustom(false);
                          }}
                          className={`w-full rounded-2xl border p-3.5 text-left transition ${on ? 'border-sky-400 bg-sky-400/10 ring-1 ring-sky-400/30' : 'border-white/10 hover:border-white/25'}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-sm font-medium">
                              <Icon name={a.label === 'Office' ? 'laptop' : 'home'} className="h-3.5 w-3.5 text-sky-300" /> {a.label}
                            </span>
                            {a.isDefault && <span className="text-[10px] text-zinc-500">Default</span>}
                          </div>
                          <p className="mt-1 text-xs text-zinc-300">
                            {a.name} · <span className="text-zinc-400">{a.phone}</span>
                          </p>
                          <p className="text-xs text-zinc-400">
                            {a.line1}, {a.area}, {a.city}
                          </p>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setCustom(true)}
                      className={`w-full rounded-2xl border border-dashed p-3 text-sm transition ${custom ? 'border-sky-400 bg-sky-400/5 text-white' : 'border-white/15 text-zinc-400 hover:text-white'}`}
                    >
                      + Use another person / delivery address
                    </button>
                  </div>
                )}
                {custom && (
                  <div className={`space-y-2.5 rounded-2xl border border-white/10 bg-white/[.02] p-3.5 ${user && user.addresses.length ? 'mt-3' : ''}`}>
                    <p className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">Recipient Details</p>
                    <div className="grid gap-2.5">
                      <input
                        required
                        autoComplete="name"
                        className={inputCls}
                        placeholder="Full Name *"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                      />
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          required
                          type="tel"
                          autoComplete="tel"
                          pattern="[0-9+ \-]{10,15}"
                          className={inputCls}
                          placeholder="Phone (01XXXXXXXXX) *"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        />
                        <input
                          type="email"
                          autoComplete="email"
                          className={inputCls}
                          placeholder="Email (for invoice)"
                          value={form.email || ''}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                        />
                      </div>
                      <input
                        required
                        autoComplete="street-address"
                        className={inputCls}
                        placeholder="Street Address (House, Road, Flat) *"
                        value={form.line1}
                        onChange={(e) => setForm({ ...form, line1: e.target.value })}
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          required
                          className={inputCls}
                          placeholder="Area (e.g. Dhanmondi, Gulshan) *"
                          value={form.area}
                          onChange={(e) => setForm({ ...form, area: e.target.value })}
                        />
                        <select
                          className={`${inputCls} appearance-none`}
                          value={form.city}
                          onChange={(e) => setForm({ ...form, city: e.target.value })}
                          aria-label="City"
                        >
                          {CITIES.map((c) => (
                            <option key={c} value={c} className="bg-zinc-900">
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    {!user && (
                      <p className="pt-1 text-[11px] text-zinc-500">
                        Have an account?{' '}
                        <Link to="/login" onClick={onClose} className="text-sky-400 hover:text-sky-300">
                          Log in
                        </Link>{' '}
                        to load your saved address with one tap.
                      </p>
                    )}
                  </div>
                )}
              </section>

              <section>
                {stepLabel(2, 'Payment')}
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENTS.map((m) => {
                    const on = payment === m;
                    return (
                      <button
                        type="button"
                        key={m}
                        onClick={() => setPayment(m)}
                        className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left text-[13px] transition ${on ? 'border-sky-400 bg-sky-400/10 text-white' : 'border-white/10 text-zinc-300 hover:border-white/25'}`}
                      >
                        <Icon name={m.includes('Card') ? 'card' : m.includes('Cash') ? 'cash' : 'wallet'} className={`h-4 w-4 ${on ? 'text-sky-300' : 'text-zinc-500'}`} />
                        {m}
                      </button>
                    );
                  })}
                </div>
                {payment.includes('EMI') && (
                  <p className="mt-2 text-xs text-zinc-400">
                    12 × <span className="font-medium text-white">{taka(Math.ceil(total / 12 / 10) * 10)}</span>/mo · 0% interest on selected cards
                  </p>
                )}
              </section>

              <section>
                {stepLabel(3, 'Anything else?')}
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Delivery note (optional) — e.g. call before arriving"
                  className={`${inputCls} h-20 resize-none py-3`}
                />
              </section>
            </div>

            <div className="border-t border-white/10 px-6 py-5">
              {validationErr && (
                <p className="animate-pop mb-3 rounded-2xl bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300 ring-1 ring-rose-500/20">
                  {validationErr}
                </p>
              )}
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{taka(sub)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Delivery to {shipTo.city || 'Dhaka'}</span>
                  <span className="tabular-nums">{delivery === 0 ? 'Free' : taka(delivery)}</span>
                </div>
                <div className="flex justify-between pt-1 text-lg font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{taka(total)}</span>
                </div>
              </div>
              <button className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 text-[15px] font-medium text-white shadow-[0_10px_40px_rgba(99,102,241,0.45)] transition hover:scale-[1.02] active:scale-[.98]">
                <Icon name="lock" className="h-4 w-4" /> Place order · {taka(total)}
              </button>
              <p className="mt-3 text-center text-[11px] text-zinc-500">7-day replacement · {items[0]?.product.warranty ?? 12}-month warranty · Secure checkout</p>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
