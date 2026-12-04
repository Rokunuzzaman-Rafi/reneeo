import type { Metadata } from 'next';
import { HomeClient } from './HomeClient';

export const metadata: Metadata = {
  title: 'Reneoo — Premium Tech. Raw Prices. | Certified Refurbished Gadgets',
  description:
    'Shop certified refurbished iPhones, MacBooks, iPads and audio gear in Bangladesh. 40-point inspection, up to 12-month warranty, and zero-compromise quality.',
  alternates: {
    canonical: 'https://reneoo.com',
  },
  openGraph: {
    title: 'Reneoo — Premium Tech. Raw Prices.',
    description:
      'Certified refurbished gadgets with 40-point inspection and 12-month warranty. Premium tech at raw prices in Bangladesh.',
    url: 'https://reneoo.com',
  },
};

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Reneoo',
  url: 'https://reneoo.com',
  potentialAction: {
    '@type': 'SearchAction',
    target: 'https://reneoo.com/products?q={search_term_string}',
    'query-input': 'required name=search_term_string',
  },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <HomeClient />
    </>
  );
}
