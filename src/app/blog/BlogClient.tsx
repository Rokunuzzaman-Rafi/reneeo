'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BlogPage } from '@/views/Blog';

function BlogInner() {
  const searchParams = useSearchParams();
  const query = searchParams ? new URLSearchParams(searchParams.toString()) : new URLSearchParams();
  return <BlogPage key={query.toString()} query={query} />;
}

export function BlogClient() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <BlogInner />
    </Suspense>
  );
}
