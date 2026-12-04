import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { fetchBlogPosts, SITE_NAME, SITE_URL } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Tech Lab Journal & Buying Guides',
  description: `In-depth guides on refurbished Apple devices, battery longevity, and 40-point diagnostics from ${SITE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/journal` },
};

export const revalidate = 120;

export default async function JournalPage() {
  const posts = await fetchBlogPosts(120);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-2">
          <BookOpen className="w-4 h-4" />
          <span>Editorial &amp; Lab Notes</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950">
          Tech Lab Journal
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Diagnostic insights, battery longevity research, and certified buying guides.
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="p-14 rounded-3xl bg-white border border-slate-200 text-center text-sm text-slate-500">
          No journal articles published yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {posts.map((post) => (
            <article
              key={post.id}
              className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden hover:border-emerald-500/50 transition-all flex flex-col justify-between"
            >
              {post.coverImage && (
                <Link href={`/journal/${encodeURIComponent(post.slug)}`} className="block aspect-video bg-slate-100 overflow-hidden">
                  <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover" />
                </Link>
              )}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  {post.category && (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      {post.category}
                    </span>
                  )}
                  <Link href={`/journal/${encodeURIComponent(post.slug)}`}>
                    <h2 className="font-extrabold text-lg text-slate-950 hover:text-emerald-700 transition-colors">
                      {post.title}
                    </h2>
                  </Link>
                  {post.excerpt && (
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {post.excerpt}
                    </p>
                  )}
                </div>
                <Link
                  href={`/journal/${encodeURIComponent(post.slug)}`}
                  className="text-xs font-bold text-slate-950 hover:text-emerald-700 inline-flex items-center gap-1"
                >
                  <span>Read Full Article</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
