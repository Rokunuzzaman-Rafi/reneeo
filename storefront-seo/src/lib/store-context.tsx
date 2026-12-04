'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AuthUser, CartItem } from './types';
import { API_URL } from './api';

interface StoreContextValue {
  cart: CartItem[];
  cartCount: number;
  cartTotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (index: number) => void;
  updateQty: (index: number, qty: number) => void;
  clearCart: () => void;
  user: AuthUser | null;
  token: string | null;
  loginUser: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerUser: (payload: { name: string; email: string; phone: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  logoutUser: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_KEY = 'reneoo_select_cart_v1';
const TOKEN_KEY = 'reneoo_select_token_v1';
const USER_KEY = 'reneoo_select_user_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedToken = localStorage.getItem(TOKEN_KEY);
      const savedUser = localStorage.getItem(USER_KEY);
      if (savedToken && savedUser) {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* ignore */
    }
  }, [cart]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (x) =>
            x.productId === item.productId &&
            x.variant === item.variant &&
            x.grade === item.grade &&
            x.tone === item.tone,
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
          return next;
        }
        return [...prev, item];
      });
      setDrawerOpen(true);
      showToast(`${item.name} added to bag`);
    },
    [showToast],
  );

  const removeFromCart = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateQty = useCallback((index: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((_, i) => i !== index));
      return;
    }
    setCart((prev) => prev.map((item, i) => (i === index ? { ...item, quantity: qty } : item)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const loginUser = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json?.message || 'Invalid credentials' };
      }
      const data = json.data || json;
      const jwt = data.accessToken || data.access_token || data.token;
      const u = data.user || { id: data.id, name: data.name || email, email };
      if (jwt) {
        setToken(jwt);
        setUser(u);
        localStorage.setItem(TOKEN_KEY, jwt);
        localStorage.setItem(USER_KEY, JSON.stringify(u));
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error connecting to backend' };
    }
  }, []);

  const registerUser = useCallback(
    async (payload: { name: string; email: string; phone: string; password: string }) => {
      try {
        const res = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          return { ok: false, error: json?.message || 'Registration failed' };
        }
        const data = json.data || json;
        const jwt = data.accessToken || data.access_token || data.token;
        const u = data.user || {
          id: data.id || 'user',
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
        };
        if (jwt) {
          setToken(jwt);
          setUser(u);
          localStorage.setItem(TOKEN_KEY, jwt);
          localStorage.setItem(USER_KEY, JSON.stringify(u));
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error connecting to backend' };
      }
    },
    [],
  );

  const logoutUser = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }, []);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        cart,
        cartCount,
        cartTotal,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        removeFromCart,
        updateQty,
        clearCart,
        user,
        token,
        loginUser,
        registerUser,
        logoutUser,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 bg-slate-950 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl border border-emerald-500/30 flex items-center gap-2.5"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
