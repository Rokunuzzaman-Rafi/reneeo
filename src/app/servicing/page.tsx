import type { Metadata } from 'next';
import { ServicingPage } from '@/views/Servicing';

export const metadata: Metadata = {
  title: 'Device Repair & Servicing — Reneoo Care',
  description:
    'Certified diagnostics, genuine replacement parts, screen and battery repairs for iPhones, MacBooks, iPads, and Android devices in Dhaka and across Bangladesh.',
  alternates: {
    canonical: 'https://reneoo.com/servicing',
  },
  openGraph: {
    title: 'Repair & Servicing — Reneoo Care',
    description:
      'Transparent diagnostic pricing, 40-point quality check, and doorstep pickup for gadget repair.',
    url: 'https://reneoo.com/servicing',
  },
};

const serviceSchema = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  serviceType: 'Electronics Repair & Maintenance',
  provider: {
    '@type': 'Organization',
    name: 'Reneoo',
    url: 'https://reneoo.com',
  },
  areaServed: {
    '@type': 'Country',
    name: 'Bangladesh',
  },
  description:
    'Certified repairs, screen replacement, battery health restoration, and logic board maintenance for Apple and Android devices.',
};

export default function ServicingRoute() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
      <ServicingPage />
    </>
  );
}
