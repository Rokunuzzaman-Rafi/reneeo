'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import { useStore } from '@/lib/store-context';
import { API_URL, formatBDT, SITE_NAME } from '@/lib/api';

export default function CheckoutPage() {
  const { cart, cartTotal, user, clearCart, showToast } = useStore();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [line1, setLine1] = useState('');
  const [area, setArea] = useState('Dhanmondi');
  const [city, setCity] = useState('Dhaka');
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [transactionId, setTransactionId] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<{ id: string; total: number } | null>(null);

  const deliveryFee = city.toLowerCase() === 'dhaka' ? 0 : 120;
  const grandTotal = cartTotal + (cart.length > 0 ? deliveryFee : 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setSubmitting(true);
    try {
      const payload = {
        userId: user?.id,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        customerEmail: email.trim() || undefined,
        items: cart.map((item) => ({
          productId: item.productId,
          name: item.name,
          kind: item.kind,
          tone: item.tone,
          grade: item.grade,
          variant: item.variant,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          retailPrice: item.retailPrice,
          warrantyMonths: item.warrantyMonths,
          co2Saved: item.co2Saved,
        })),
        subtotal: cartTotal,
        deliveryFee,
        total: grandTotal,
        paymentMethod,
        transactionId: transactionId.trim() || undefined,
        shippingAddress: {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          line1: line1.trim(),
          area: area.trim(),
          city: city.trim(),
        },
        note: `[${SITE_NAME}] ${note.trim()}`.trim(),
      };

      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(json?.message) ? json.message[0] : json?.message;
        showToast(msg || 'Could not place order');
        return;
      }
      const created = json.data || json;
      setOrderResult({ id: created.id || created.orderNumber || 'CONFIRMED', total: grandTotal });
      clearCart();
      showToast('Order placed successfully!');
    } catch {
      showToast('Network error placing order');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderResult) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-black text-slate-950">Order Confirmed!</h1>
        <p className="text-sm text-slate-600">
          Your order <span className="font-mono font-bold text-slate-950">{orderResult.id}</span> for{' '}
          <span className="font-mono font-bold text-slate-950">{formatBDT(orderResult.total)}</span> has
          been synced with Central Hub dispatch.
        </p>
        <div className="pt-4">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-950 text-white text-sm font-bold hover:bg-emerald-700 transition-colors"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-black tracking-tight text-slate-950 mb-8">Checkout</h1>

      {cart.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-600">Your bag is empty.</p>
          <Link href="/products" className="text-xs font-bold text-emerald-700 hover:underline">
            Browse Devices &rarr;
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <h2 className="font-extrabold text-lg text-slate-950">Delivery Information</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sadia Rahman"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 1711 000000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Street Address *</label>
              <input
                type="text"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="House 12, Road 4"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Area *</label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="pt-2 space-y-3">
              <h2 className="font-extrabold text-lg text-slate-950">Payment Method</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {['Cash on Delivery', 'bKash', 'Nagad', 'Card'].map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      paymentMethod === pm
                        ? 'bg-slate-950 text-white border-slate-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
              {paymentMethod !== 'Cash on Delivery' && (
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Optional Transaction / Reference ID"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
                />
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Order Note</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Please call before delivery"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-extrabold text-lg text-slate-950">Order Summary</h2>
              <div className="space-y-3 divide-y divide-slate-100">
                {cart.map((item, i) => (
                  <div key={i} className="pt-3 first:pt-0 flex justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">
                        {item.name} &times; {item.quantity}
                      </div>
                      <div className="text-slate-500 capitalize">
                        {item.variant} &bull; {item.grade} &bull; {item.tone}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-slate-900">
                      {formatBDT(item.unitPrice * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono font-bold">{formatBDT(cartTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery ({city})</span>
                  <span className="font-mono font-bold">
                    {deliveryFee === 0 ? 'FREE' : formatBDT(deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-slate-950 pt-2 border-t border-slate-100">
                  <span>Total</span>
                  <span className="font-mono">{formatBDT(grandTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Confirming Order...' : `Place Order (${formatBDT(grandTotal)})`}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Synced directly with Reneoo Central Hub</span>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
