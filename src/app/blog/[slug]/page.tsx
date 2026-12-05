import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { POSTS, bySlug, AUTHORS, mapBackendArticleToPost, type Post } from '@/blog';
import { ArticlePage } from '@/views/Article';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
}

async function fetchLivePost(slug: string): Promise<Post | null> {
  let post = bySlug(slug) || null;
  try {
    const apiBase = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
    const res = await fetch(`${apiBase}/blog/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const live = await res.json();
      const item = live?.data || live;
      if (item && item.slug) {
        return mapBackendArticleToPost(item);
      }
    }
  } catch {
    /* fallback to static post */
  }
  return post;
}

export async function generateStaticParams() {
  return POSTS.map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchLivePost(slug);
  if (!post) return { title: 'Article Not Found — Reneoo' };

  const title = `${post.title} — The Reneoo Journal`;
  const author = AUTHORS[post.author] ?? { name: 'Reneoo Labs' };

  return {
    title,
    description: post.standfirst,
    keywords: post.tags,
    alternates: {
      canonical: `https://reneoo.com/blog/${post.slug}`,
    },
    openGraph: {
      type: 'article',
      title,
      description: post.standfirst,
      url: `https://reneoo.com/blog/${post.slug}`,
      publishedTime: post.date,
      authors: [author.name],
      tags: post.tags,
      images: post.coverImageUrl ? [{ url: post.coverImageUrl }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: post.standfirst,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
}

export default async function ArticleRoute({ params }: Props) {
  const { slug } = await params;
  const post = await fetchLivePost(slug);
  if (!post) notFound();

  const author = AUTHORS[post.author] ?? { name: 'Reneoo Labs' };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.standfirst,
    image: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    datePublished: post.date,
    dateModified: post.date,
    author: {
      '@type': 'Person',
      name: author.name,
      jobTitle: author.role,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Reneoo',
      url: 'https://reneoo.com',
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://reneoo.com/blog/${post.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <ArticlePage key={post.slug} p={post} />
    </>
  );
}
