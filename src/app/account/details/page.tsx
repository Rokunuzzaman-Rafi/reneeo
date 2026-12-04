'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/store';
import { AccountDetailsPage } from '@/views/Account';
import { LoginPage } from '@/views/Login';

export const dynamic = 'force-dynamic';

function DetailsInner() {
  const { user } = useStore();
  const searchParams = useSearchParams();
  const tab = searchParams?.get('tab') ?? undefined;

  if (!user) return <LoginPage next="/account/details" />;
  return <AccountDetailsPage initial={tab} />;
}

export default function AccountDetailsRoute() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <DetailsInner />
    </Suspense>
  );
}
