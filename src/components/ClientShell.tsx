'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useRoute } from '../router';
import { useStore, type Toast } from '../store';
import { useCart } from '../context/CartContext';
import { Nav } from './Nav';
import { Footer } from './Sections';
import { CartDrawer } from './Cart';
import { Assistant } from './Assistant';
import { Icon } from './ui';

export function ClientShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/';
  const { path: activePath } = useRoute();
  const currentPath = activePath || pathname;
  const { toast } = useStore();
  const { cart, open, setOpen, likes, setQty, clearCart, quickAdd, count } = useCart();
  const lastToast = useRef<Toast | null>(null);

  useEffect(() => {
    if (toast) lastToast.current = toast;
  }, [toast]);

  const shown = toast ?? lastToast.current;
  const isProduct = currentPath.startsWith('/product/');

  return (
    <div className="min-h-screen bg-black text-zinc-100 antialiased">
      <Nav count={count} onCart={() => setOpen(true)} path={pathname} />
      <main key={currentPath}>{children}</main>
      <Footer />

      <CartDrawer open={open} onClose={() => setOpen(false)} items={cart} setQty={setQty} onOrdered={clearCart} />

      <Assistant lifted={isProduct} likes={likes} onAdd={quickAdd} />

      {/* toast */}
      <div
        className={`pointer-events-none fixed inset-x-0 z-[80] flex justify-center px-4 transition-all duration-500 sm:right-28 ${
          isProduct ? 'bottom-24 lg:bottom-6' : 'bottom-6'
        } ${toast ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}
      >
        <div
          className={`glass flex items-center gap-3 rounded-full bg-zinc-900/80 py-2.5 pr-3 pl-4 text-sm shadow-[0_20px_60px_rgba(0,0,0,0.6)] ${
            toast ? 'pointer-events-auto' : ''
          }`}
        >
          <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400 text-black">
            <Icon name="check" className="h-3.5 w-3.5" />
          </span>
          {shown?.msg}
          {shown?.action ? (
            <button
              onClick={shown.action.run}
              className="rounded-full bg-white px-3 py-1 text-xs font-medium text-black transition hover:scale-[1.03]"
            >
              {shown.action.label}
            </button>
          ) : (
            <span className="w-1" />
          )}
        </div>
      </div>
    </div>
  );
}
