'use client';

import { useCart } from '@/context/CartContext';
import { ProductPage } from '@/views/Product';
import type { Product } from '@/data';

export function ProductClient({ product }: { product: Product }) {
  const { add, buyNow, likes, toggleLike } = useCart();

  return (
    <ProductPage
      key={product.id}
      p={product}
      onAdd={add}
      onBuyNow={buyNow}
      likes={likes}
      toggleLike={toggleLike}
    />
  );
}
