import { TONE_NAMES, type Product, type Tone } from './data';

/** Replace with the shop's real WhatsApp Business number (country code, digits only). */
export const WA_NUMBER = '8801700000000';
export const WA_DISPLAY = '+880 1700-000000';

export const waLink = (text?: string) => `https://wa.me/${WA_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export function waProduct(
  p: Product,
  o?: { grade?: string; variant?: string; color?: Tone; price?: number; intent?: 'buy' | 'preorder' },
) {
  const bits = [o?.variant, o?.grade, o?.color ? TONE_NAMES[o.color] : undefined].filter(Boolean).join(', ');
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://reneoo.com';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const url = `${origin}${pathname}#/product/${p.id}`;
  const price = o?.price ? ` listed at ৳${o.price.toLocaleString('en-IN')}` : '';
  const lead =
    o?.intent === 'preorder'
      ? `Hi Reneoo! 👋 I’d like to pre-order the ${p.name}`
      : `Hi Reneoo! 👋 I’m interested in the ${p.name}`;
  return waLink(`${lead}${bits ? ` (${bits})` : ''}${price}. ${o?.intent === 'preorder' ? 'How do I pay the deposit?' : 'Is it available?'}\n${url}`);
}
