'use client';

import { useStore } from '@/store';
import { useCart } from '@/context/CartContext';
import { DashboardPage } from '@/views/Account';
import { LoginPage } from '@/views/Login';

export default function AccountDashboardRoute() {
  const { user } = useStore();
  const { likes, toggleLike } = useCart();

  if (!user) return <LoginPage next="/account" />;
  return <DashboardPage likes={likes} toggleLike={toggleLike} />;
}
