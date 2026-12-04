'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { ProductsPage } from '@/views/Products';
import type { Product } from '@/data';

function ProductsInner({ initialProducts }: { initialProducts?: Product[] }) {
  const searchParams = useSearchParams();
  const query = searchParams ? new URLSearchParams(searchParams.toString()) : new URLSearchParams();
  const { add, likes, toggleLike } = useCart();

  return (
    <ProductsPage
      key={query.toString()}
      query={query}
      onAdd={add}
      likes={likes}
      toggleLike={toggleLike}
      initialProducts={initialProducts}
    />
  );
}

export function ProductsClient({ initialProducts }: { initialProducts?: Product[] }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <ProductsInner initialProducts={initialProducts} />
    </Suspense>
  );
}
