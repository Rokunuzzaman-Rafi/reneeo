import type { Metadata } from 'next';
import { ExchangePage } from '@/views/Exchange';

export const metadata: Metadata = {
  title: 'Sell or Exchange Your Device — Instant Valuation | Reneoo',
  description:
    'Trade in your used iPhone, MacBook, or Samsung device for instant cash or credit towards a certified refurbished upgrade. Transparent condition evaluation and doorstep collection.',
  alternates: {
    canonical: 'https://reneoo.com/exchange',
  },
  openGraph: {
    title: 'Sell or Exchange Your Device — Reneoo',
    description:
      'Get an instant market-based trade-in quote for your pre-owned smartphone or laptop in Bangladesh.',
    url: 'https://reneoo.com/exchange',
  },
};

export default function ExchangeRoute() {
  return <ExchangePage />;
}
