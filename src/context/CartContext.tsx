'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { GRADES, PRODUCTS, TONE_NAMES, priceFor, roundPrice, type CartItem } from '../data';
import { useStore, type Order } from '../store';
import type { AddFn } from '../components/ProductCard';

interface CartContextType {
  cart: CartItem[];
  open: boolean;
  setOpen: (open: boolean) => void;
  likes: Set<string>;
  toggleLike: (id: string) => void;
  add: AddFn;
  buyNow: AddFn;
  quickAdd: (id: string) => void;
  setQty: (key: string, qty: number) => void;
  reorder: (o: Order) => void;
  clearCart: () => void;
  count: number;
}

const CartContext = createContext<CartContextType | null>(null);

const readLikes = (): string[] => {
  try {
    if (typeof window === 'undefined') return [];
    return JSON.parse(localStorage.getItem('reneoo-likes') ?? '[]');
  } catch {
    return [];
  }
};

export function CartProvider({ children }: { children: ReactNode }) {
  const { notify } = useStore();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [likes, setLikes] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setLikes(new Set(readLikes()));
  }, []);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('reneoo-likes', JSON.stringify([...likes]));
      }
    } catch {
      /* ignore */
    }
  }, [likes]);

  const add = useCallback<AddFn>(
    (p, grade, storageIdx, unit, opts) => {
      const color = opts?.color ?? p.tone;
      const plan = !!opts?.plan;
      const qty = opts?.qty ?? 1;
      const key = `${p.id}-${grade.id}-${storageIdx}-${color}-${plan ? 'care' : 'std'}`;
      const prod = { ...p, tone: color };
      setCart((c) => {
        const ex = c.find((i) => i.key === key);
        if (ex) return c.map((i) => (i.key === key ? { ...i, qty: i.qty + qty } : i));
        return [...c, { key, product: prod, grade, storageIdx, qty, unit, plan }];
      });
      notify(`${p.name} · ${TONE_NAMES[color]} added to your bag`, { label: 'View bag', run: () => setOpen(true) });
    },
    [notify],
  );

  const quickAdd = useCallback(
    (id: string) => {
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p || p.stock === 0) return notify('That one is sold out — try pre-ordering it instead');
      const grade = GRADES.find((g) => p.grades.includes(g.id)) ?? GRADES[1];
      const { price } = priceFor(p, 0, grade);
      add(p, grade, 0, price, { color: p.colors[0] });
    },
    [add, notify],
  );

  const buyNow = useCallback<AddFn>(
    (p, grade, storageIdx, unit, opts) => {
      add(p, grade, storageIdx, unit, opts);
      notify(null);
      setOpen(true);
    },
    [add, notify],
  );

  const setQty = useCallback((key: string, qty: number) => {
    setCart((c) => (qty <= 0 ? c.filter((i) => i.key !== key) : c.map((i) => (i.key === key ? { ...i, qty } : i))));
  }, []);

  const toggleLike = useCallback((id: string) => {
    setLikes((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);

  const reorder = useCallback(
    (o: Order) => {
      let n = 0;
      o.items.forEach((it) => {
        const p = PRODUCTS.find((x) => x.id === it.productId);
        if (!p || p.stock === 0) return;
        const grade = GRADES.find((g) => g.label === it.grade && p.grades.includes(g.id)) ?? GRADES.find((g) => p.grades.includes(g.id)) ?? GRADES[1];
        const idx = Math.max(0, p.storages.findIndex((s) => s.label === it.variant));
        const { price } = priceFor(p, idx, grade);
        const unit = price + (it.plan ? roundPrice(price * 0.08) : 0);
        add(p, grade, idx, unit, { color: it.tone, plan: it.plan, qty: it.qty });
        n++;
      });
      if (n) {
        notify(`${n} ${n === 1 ? 'item' : 'items'} added to your bag`, { label: 'View bag', run: () => setOpen(true) });
        setOpen(true);
      } else notify('Those items are no longer available');
    },
    [add, notify],
  );

  const clearCart = useCallback(() => setCart([]), []);
  const count = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        open,
        setOpen,
        likes,
        toggleLike,
        add,
        buyNow,
        quickAdd,
        setQty,
        reorder,
        clearCart,
        count,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
