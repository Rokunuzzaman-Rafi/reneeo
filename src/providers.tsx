'use client';

import { Suspense, useEffect, type ReactNode } from 'react';
import { StoreProvider } from './store';
import { PreorderProvider } from './components/Preorder';
import { CartProvider } from './context/CartContext';
import { ClientShell } from './components/ClientShell';
import { syncStorefrontDataFromBackend } from './data';
import { syncBlogFromBackend } from './blog';

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    syncStorefrontDataFromBackend();
    syncBlogFromBackend();
  }, []);

  return (
    <StoreProvider>
      <PreorderProvider>
        <CartProvider>
          <Suspense fallback={<div className="min-h-screen bg-black" />}>
            <ClientShell>{children}</ClientShell>
          </Suspense>
        </CartProvider>
      </PreorderProvider>
    </StoreProvider>
  );
}
