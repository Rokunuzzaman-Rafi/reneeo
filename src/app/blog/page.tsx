import type { Metadata } from 'next';
import { BlogClient } from './BlogClient';

export const metadata: Metadata = {
  title: 'The Reneoo Journal — Tech Guides, Lab Notes & Market Prices',
  description:
    'Deep dives, battery health truth, teardown inspections, buying guides, and Bangladesh pre-owned gadget market analysis from Reneoo Labs.',
  alternates: {
    canonical: 'https://reneoo.com/blog',
  },
  openGraph: {
    title: 'The Reneoo Journal — Guides, Lab Notes & Market Prices',
    description:
      'Editorial teardowns, inspection field guides, and pricing insights for smart tech buyers.',
    url: 'https://reneoo.com/blog',
  },
};

export default function BlogRoute() {
  return <BlogClient />;
}
