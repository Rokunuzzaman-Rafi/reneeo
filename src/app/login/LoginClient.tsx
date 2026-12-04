'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { LoginPage } from '@/views/Login';

function LoginInner() {
  const searchParams = useSearchParams();
  const next = searchParams?.get('next') ?? undefined;
  const mode = searchParams?.get('mode') === 'signup' ? 'signup' : 'login';

  return <LoginPage key="login" next={next} initialMode={mode} />;
}

export function LoginClient() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <LoginInner />
    </Suspense>
  );
}
