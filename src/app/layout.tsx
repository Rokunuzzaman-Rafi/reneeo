import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/providers';

export const viewport: Viewport = {
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://reneoo.com'),
  title: {
    default: 'Reneoo — Premium Tech. Raw Prices. | Certified Refurbished Gadgets',
    template: '%s | Reneoo',
  },
  description:
    'Reneoo — certified refurbished iPhones, MacBooks, iPads and more at raw prices. 40-point inspection, 12-month warranty, fast delivery across Bangladesh.',
  keywords: [
    'refurbished iphone bangladesh',
    'certified refurbished macbook',
    'used iphone dhaka',
    'reneoo gadgets',
    'reneoo care',
    'pre-owned apple devices',
    'second hand phone with warranty',
  ],
  authors: [{ name: 'Reneoo Labs' }],
  creator: 'Reneoo',
  publisher: 'Reneoo',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://reneoo.com',
    siteName: 'Reneoo',
    title: 'Reneoo — Premium Tech. Raw Prices.',
    description:
      'Certified refurbished gadgets with 40-point inspection, up to 12-month warranty, and zero-compromise quality at raw prices.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Reneoo — Premium Tech. Raw Prices.',
    description:
      'Certified refurbished gadgets with 40-point inspection and 12-month warranty.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Reneoo',
  url: 'https://reneoo.com',
  logo: 'https://reneoo.com/icon.png',
  description: 'Certified refurbished tech platform with 40-point lab inspection and warranty in Bangladesh.',
  sameAs: ['https://facebook.com/reneoobd', 'https://instagram.com/reneoobd'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body className="bg-black text-zinc-100 antialiased min-h-screen selection:bg-white/20 selection:text-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
