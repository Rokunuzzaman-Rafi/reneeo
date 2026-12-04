import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchBlogBySlug, SITE_NAME, SITE_URL } from '@/lib/api';

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchBlogBySlug(slug, 120);
  if (!post) return { title: 'Article Not Found' };

  return {
    title: post.title,
    description: post.excerpt || `${post.title} — ${SITE_NAME} Tech Lab Journal`,
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt,
      url: `${SITE_URL}/journal/${encodeURIComponent(post.slug)}`,
      images: post.coverImage ? [{ url: post.coverImage, alt: post.title }] : undefined,
    },
    alternates: {
      canonical: `${SITE_URL}/journal/${encodeURIComponent(post.slug)}`,
    },
  };
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await fetchBlogBySlug(slug, 120);
  if (!post) notFound();

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    image: post.coverImage ? [post.coverImage] : undefined,
    author: { '@type': 'Organization', name: post.author || SITE_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME },
    datePublished: post.publishedAt || post.createdAt,
  };

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900">Home</Link> /{' '}
        <Link href="/journal" className="hover:text-slate-900">Journal</Link> /{' '}
        <span className="font-semibold text-slate-900">{post.title}</span>
      </nav>

      <header className="space-y-4">
        {post.category && (
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
            {post.category}
          </span>
        )}
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 leading-tight">
          {post.title}
        </h1>
        <div className="text-xs text-slate-500 font-medium">
          By {post.author || SITE_NAME} {post.readTime ? `• ${post.readTime}` : ''}
        </div>
      </header>

      {post.coverImage && (
        <div className="aspect-video rounded-3xl overflow-hidden border border-slate-200 bg-slate-100">
          <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="prose prose-slate max-w-none text-slate-700 leading-relaxed whitespace-pre-line text-base">
        {post.content || post.excerpt}
      </div>
    </article>
  );
}
