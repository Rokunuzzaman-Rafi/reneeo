'use client';

import { useStore } from '@/store';
import { useCart } from '@/context/CartContext';
import { OrdersPage } from '@/views/Account';
import { LoginPage } from '@/views/Login';

export default function AccountOrdersRoute() {
  const { user } = useStore();
  const { reorder } = useCart();

  if (!user) return <LoginPage next="/account/orders" />;
  return <OrdersPage onReorder={reorder} />;
}
