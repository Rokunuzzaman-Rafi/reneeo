import { GRADES, PRODUCTS, SELL_MODELS, lowestPrice, priceFor, taka, type Product } from './data';
import { depositFor, sourcingDays, type Order, orderStatus, fmtDate, etaOf, isActiveOrder } from './store';
import { searchPosts } from './blog';
import { waLink } from './whatsapp';

export interface BotReply {
  text: string;
  chips?: string[];
  products?: Product[];
  links?: { label: string; to: string }[];
  wa?: string;
}

export interface ChatCtx {
  user: { name: string } | null;
  orders: Order[];
  likes: Set<string>;
}

/* ------------------------------------------------------------------ utils */
const num = (s: string) => {
  const m = s.match(/(\d+(?:[.,]\d+)?)\s*(k\b|thousand|hazar|lakh|lac)?/i);
  if (!m) return null;
  let v = parseFloat(m[1].replace(',', '.'));
  const u = (m[2] ?? '').toLowerCase();
  if (u.startsWith('k') || u.startsWith('t') || u.startsWith('h')) v *= 1000;
  if (u.startsWith('l')) v *= 100000;
  return Math.round(v);
};

const has = (s: string, ...w: string[]) => w.some((x) => s.includes(x));
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

const CAT_WORDS: [Product['cat'], string[]][] = [
  ['Phones', ['phone', 'mobile', 'smartphone', 'iphone', 'android', 'galaxy', 'pixel', 'oneplus']],
  ['Laptops', ['laptop', 'macbook', 'notebook', 'computer', 'pc', 'ultrabook']],
  ['Tablets', ['tablet', 'ipad', 'tab']],
  ['Watches', ['watch', 'smartwatch', 'apple watch']],
  ['Audio', ['airpods', 'earbuds', 'buds', 'headphone', 'audio', 'anc']],
];

const REPAIRS: [string, string[], number][] = [
  ['screen', ['screen', 'display', 'glass', 'cracked', 'lcd'], 6000],
  ['battery', ['battery', 'drain', 'backup', 'charging fast'], 3200],
  ['port', ['port', 'charging', 'charger', 'usb'], 2000],
  ['camera', ['camera', 'lens'], 4200],
  ['water', ['water', 'wet', 'liquid', 'drowned'], 3000],
  ['board', ['motherboard', 'board', 'dead', 'no power', 'boot'], 8000],
  ['audio', ['speaker', 'mic', 'sound', 'audio'], 1800],
  ['software', ['software', 'os', 'update', 'hang', 'slow', 'reset'], 800],
];

const NAME_STOP = new Set(['a', 'an', 'the', 'for', 'with', 'and', 'or', 'under', 'below', 'best', 'good', 'price', 'of', 'in', 'buy', 'want', 'need', 'looking', 'show', 'me', 'any', 'is', 'there', 'do', 'you', 'have', 'my', 'to', 'on', 'at', 'it', 'how', 'much', 'what', 'about']);

function scoreProduct(p: Product, tokens: string[]) {
  const hay = `${p.name} ${p.brand} ${p.chip} ${p.cat} ${p.features.join(' ')}`.toLowerCase();
  let s = 0;
  tokens.forEach((t) => {
    if (t.length < 2) return;
    if (p.name.toLowerCase().includes(t)) s += 6;
    else if (p.brand.toLowerCase() === t) s += 5;
    else if (hay.includes(t)) s += 2;
  });
  if (p.stock === 0) s -= 1;
  return s;
}

function findProducts(q: string, limit = 3) {
  const s = q.toLowerCase();
  const tokens = s.split(/[^a-z0-9.]+/).filter((t) => t && !NAME_STOP.has(t));
  const ranked = PRODUCTS.map((p) => ({ p, s: scoreProduct(p, tokens) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  return ranked.slice(0, limit).map((x) => x.p);
}

const inStock = (list: Product[]) => {
  const ok = list.filter((p) => p.stock > 0);
  return ok.length ? ok : list;
};

/* ------------------------------------------------------------------ brain */
export function brain(raw: string, ctx: ChatCtx): BotReply {
  const q = raw.toLowerCase().trim().replace(/[?!.]+$/, '');
  const budget = num(q);

  /* --- greeting / help */
  if (/^(hi|hey|hello|salam|assalam|assalamu|yo|hii+|good (morning|evening|afternoon))\b/.test(q) || q === 'start') {
    return {
      text: `${ctx.user ? `Hi ${ctx.user.name.split(' ')[0]}! ` : 'Hi! '}I’m Reneo, your gadget assistant. I can recommend a device for your budget, compare two models, quote a trade-in or repair price, or check your order.`,
      chips: ['Best phone under ৳60,000', 'Compare iPhone 15 Pro and S23 Ultra', 'Sell my iPhone 13', 'Screen repair price'],
    };
  }
  if (has(q, 'thank', 'thanks', 'shukriya', 'dhonnobad')) return { text: pick(['Any time! Anything else I can help with?', 'Happy to help! 🙂 Want a recommendation while you’re here?']), chips: ['Show best sellers', 'Warranty details'] };
  if (/^(bye|ok thanks|that.?s all|no thanks|done)\b/.test(q)) return { text: 'Sounds good — I’m here if you need me. Enjoy your day! 👋' };

  /* --- human handoff */
  if (has(q, 'human', 'agent', 'real person', 'call you', 'talk to someone', 'customer care', 'support', 'contact')) {
    return {
      text: 'I can pass you to our human team on WhatsApp — they reply in minutes, 10 AM to 10 PM. Or I can keep helping here.',
      wa: waLink('Hi Reneoo, I was chatting with your assistant and need a human to help me.'),
      chips: ['Delivery time', 'Warranty details'],
    };
  }

  /* --- order status */
  if (has(q, 'order', 'track', 'delivery status', 'where is my', 'shipment', 'parcel')) {
    const id = q.match(/r[po]-?\d{4,8}/)?.[0]?.toUpperCase().replace(/^RP-(\d+)/, 'RP-$1');
    if (id) {
      const o = ctx.orders.find((x) => x.id.replace('-', '') === id.replace('-', ''));
      if (!o) return { text: `I couldn’t find ${id} on this account. Double-check the ID, or tap below and we’ll look it up for you.`, wa: waLink(`Hi Reneoo, please check my order ${id}`) };
      const s = orderStatus(o);
      return {
        text: `**${o.id}** · ${s}\n${o.items.map((i) => `• ${i.name} (${i.variant}, ${i.grade})`).join('\n')}\nPlaced ${fmtDate(o.placedAt)} · Total ${taka(o.total)}${o.cancelled ? '' : ` · ${s === 'Delivered' ? 'delivered' : `expected by ${fmtDate(etaOf(o))}`}`}`,
        links: [{ label: 'Open My Orders', to: '/account/orders' }],
      };
    }
    const active = ctx.orders.filter(isActiveOrder);
    if (ctx.user && ctx.orders.length) {
      const o = active[0] ?? ctx.orders[0];
      return {
        text: `${ctx.user.name.split(' ')[0]}, you have ${ctx.orders.length} order${ctx.orders.length === 1 ? '' : 's'}${active.length ? `, ${active.length} in progress` : ''}. Latest: **${o.id}** · ${orderStatus(o)} · ${taka(o.total)}.`,
        links: [{ label: 'Track all orders', to: '/account/orders' }],
        chips: ['Warranty details', 'Talk to a human'],
      };
    }
    return {
      text: 'To track an order, share the order ID (like RO-305188) or log in and I’ll pull up your full history.',
      links: [{ label: 'Log in', to: '/login' }],
      chips: ['Talk to a human'],
    };
  }

  /* --- trade-in / sell */
  if (has(q, 'sell', 'trade', 'exchange', 'old phone value', 'buy my', 'swap my', 'value of my')) {
    const m = findProducts(q, 1)[0];
    const model = m ? SELL_MODELS.find((x) => x.name.replace(/\s/g, '').toLowerCase().includes(m.name.replace(/\s/g, '').toLowerCase().slice(0, 10))) ?? SELL_MODELS.find((x) => x.name === m.name) : undefined;
    if (model) {
      const top = model.base + Math.max(...model.variants.map((v) => v.add));
      return {
        text: `A ${model.name} in good shape gets you roughly **${taka(model.base)} – ${taka(Math.round(top * 1.04))}** depending on storage and condition.\n• Free doorstep pickup\n• Paid instantly to bKash / Nagad\n• Add +5% if you exchange it for an upgrade`,
        links: [{ label: 'Get my exact quote', to: '/exchange' }],
        chips: ['Exchange bonus', 'How pickup works', 'Best phone under ৳60,000'],
      };
    }
    return {
      text: 'I can estimate your device in about 60 seconds. Tell me the model (e.g. “sell my iPhone 13”) or start the quote — you’ll get a locked price, free pickup and instant payment.',
      links: [{ label: 'Start a free quote', to: '/exchange' }],
      chips: ['Sell my iPhone 13', 'Sell my MacBook Air', 'Exchange bonus'],
    };
  }
  if (has(q, 'exchange bonus', 'pickup works', 'how pickup')) {
    return {
      text: has(q, 'bonus')
        ? 'Choose “Exchange & upgrade” instead of cash and we add a **5% bonus** on top of your device value — it’s applied to the new device automatically.'
        : 'You pick a time, our verified expert inspects the device at your door, and payment hits your bKash/Nagad on the spot. Data is wiped with a certificate. Free anywhere in Dhaka, 2–3 days nationwide.',
      links: [{ label: 'Sell or exchange', to: '/exchange' }],
      chips: ['Sell my iPhone 13', 'Talk to a human'],
    };
  }

  /* --- repairs */
  if (has(q, 'repair', 'fix', 'broken', 'screen', 'display', 'battery replace', 'water damage', 'service', 'not working', 'crack')) {
    const hit = REPAIRS.find(([, words]) => words.some((w) => q.includes(w)));
    if (hit) {
      const [, , base] = hit;
      const label = hit[0] === 'screen' ? 'Screen replacement' : hit[0] === 'battery' ? 'Battery replacement' : hit[0] === 'port' ? 'Charging port' : hit[0] === 'camera' ? 'Camera repair' : hit[0] === 'water' ? 'Water damage treatment' : hit[0] === 'board' ? 'Motherboard repair' : hit[0] === 'audio' ? 'Speaker / mic' : 'Software service';
      return {
        text: `${label} starts from **${taka(base)}** for most phones (MacBooks and Pros cost a bit more). You get a free diagnosis first, genuine parts, and a **90-day repair warranty** — you only pay after the fix is done.`,
        links: [{ label: 'Get an instant estimate', to: '/servicing' }],
        chips: ['Doorstep pickup available?', 'Talk to a human'],
      };
    }
    return {
      text: 'Our lab fixes screens, batteries, ports, cameras, water damage and motherboards — genuine parts, 90-day warranty, free diagnosis. Most screen jobs take 45 minutes.',
      links: [{ label: 'See repair pricing', to: '/servicing' }],
      chips: ['Screen repair price', 'Battery replacement cost', 'Water damage'],
    };
  }
  if (has(q, 'doorstep', 'pickup available', 'pickup for repair')) {
    return { text: 'Yes — choose doorstep pickup when you book and a rider collects your device in a sealed bag anywhere in Dhaka, then brings it back after repair (৳300).', links: [{ label: 'Book a repair', to: '/servicing' }] };
  }

  /* --- warranty / trust */
  if (has(q, 'warrant', 'guarantee', 'return', 'refund', 'replace', 'complain', 'fake', 'original', 'genuine', 'trust', 'quality', 'inspect', 'grade', 'condition')) {
    if (has(q, 'grade', 'condition')) {
      return {
        text: 'Three grades, identical performance and warranty:\n• **Like New** — flawless, +10%\n• **Excellent** — micro marks only under bright light, base price\n• **Good** — light visible wear, −10%\nAll are 100% functional, ≥85% battery, and checked on 40 points.',
        chips: ['Show Like New devices', 'Battery health'],
      };
    }
    if (has(q, 'return', 'refund', 'replace')) {
      return { text: 'You get **7 days** to return or swap, no questions asked, plus a **12-month warranty** on hardware. Care+ extends that to 24 months with accidental & liquid damage cover.', chips: ['What is Care+?', 'Warranty details'] };
    }
    if (has(q, 'care+')) return { text: '**Reneoo Care+** adds 24 months of accidental and liquid damage cover (up to 2 incidents) for about 8% of the device price. Add it on any product page.', chips: ['Warranty details'] };
    if (has(q, 'fake', 'original', 'genuine', 'trust')) {
      return { text: 'Every device is inspected on **40 points** in our Dhanmondi lab, IMEI-verified clean and unlocked, sealed with a tamper-proof label, and covered by a 12-month warranty. 50,000+ delivered, rated 4.9★.', links: [{ label: 'See the inspection process', to: '/#quality' }], chips: ['Grade guide', 'Battery health'] };
    }
    return { text: 'Every device includes a **12-month warranty**, 7-day replacement, and verified ≥85% battery health. Add Care+ for 24 months of accidental-damage cover.', chips: ['What is Care+?', 'Grade guide'] };
  }

  /* --- battery */
  if (has(q, 'battery', 'health', 'cycle')) {
    const best = [...PRODUCTS].filter((p) => p.stock > 0).sort((a, b) => b.battery - a.battery).slice(0, 3);
    return {
      text: 'Every phone ships with verified battery health — anything under 85% gets a new cell before sale. Our healthiest stock right now:',
      products: best,
      chips: ['Grade guide', 'Best phone under ৳60,000'],
    };
  }

  /* --- delivery */
  if (has(q, 'deliver', 'shipping', 'ship', 'how long', 'when will', 'cash on delivery', 'cod', 'courier')) {
    return {
      text: '**Dhaka:** next day if you order before 6 PM.\n**Outside Dhaka:** 2–3 days by courier.\nDelivery is ৳120, and **free over ৳20,000**. Cash on delivery, bKash, Nagad and cards all accepted.',
      chips: ['Payment options', 'EMI available?'],
    };
  }

  /* --- payment / EMI */
  if (has(q, 'payment', 'pay', 'bkash', 'nagad', 'card', 'emi', 'installment', 'instalment', 'loan')) {
    if (has(q, 'emi', 'installment', 'instalment')) {
      const p = findProducts(q, 1)[0];
      if (p) {
        const price = lowestPrice(p);
        return { text: `The ${p.name} works out to about **${taka(Math.ceil(price / 12 / 10) * 10)}/month** over 12 months at 0% interest on selected cards.`, products: [p], chips: ['Payment options', 'Best phone under ৳60,000'] };
      }
      return { text: 'Yes — **0% EMI for up to 12 months** on selected cards (Visa/Mastercard). Pick a device and I’ll do the maths for you.', chips: ['Best laptop for students', 'Best phone under ৳60,000'] };
    }
    return { text: 'We take **bKash, Nagad, Visa/Mastercard, bank transfer and cash on delivery**. 0% EMI up to 12 months on selected cards.', chips: ['EMI available?', 'Delivery time'] };
  }

  /* --- pre-order */
  if (has(q, 'pre-order', 'preorder', 'pre order', 'reserve', 'sold out', 'restock', 'stock')) {
    if (has(q, 'sold out', 'restock', 'stock')) {
      const out = PRODUCTS.filter((p) => p.stock === 0);
      return {
        text: out.length
          ? `Currently sold out: ${out.map((p) => p.name).join(', ')}. You can still **pre-order** any of them with a refundable 10% deposit and we’ll source it in 7–14 days at today’s price.`
          : 'Everything listed right now is in stock. Want me to check a specific model?',
        products: out.slice(0, 2),
        chips: ['Pre-order an iPhone 12', 'Talk to a human'],
      };
    }
    return {
      text: 'Pre-ordering locks today’s price with a **10% refundable deposit** (min ৳1,000). Sold-out devices arrive in 7–14 days; in-stock ones in 1–3 days. Pay the balance on delivery.',
      chips: ['Pre-order an iPhone 12', 'Talk to a human'],
    };
  }

  /* --- compare */
  if (has(q, 'compare', 'vs', 'versus', 'difference between', 'better')) {
    const found = findProducts(q, 4);
    const uniq: Product[] = [];
    found.forEach((f) => {
      if (!uniq.some((u) => u.name === f.name)) uniq.push(f);
    });
    if (uniq.length >= 2) {
      const [a, b] = uniq;
      const pa = lowestPrice(a);
      const pb = lowestPrice(b);
      const winner = pa < pb ? a : b;
      return {
        text: `**${a.name}** — from ${taka(pa)} · ${a.chip} · ${a.battery}% battery · ${a.rating}★\n**${b.name}** — from ${taka(pb)} · ${b.chip} · ${b.battery}% battery · ${b.rating}★\n\nQuick take: ${winner.id === a.id ? a.name : b.name} is the better value on price${Math.abs(pa - pb) > 5000 ? ` (saving ${taka(Math.abs(pa - pb))})` : ''}, while ${winner.id === a.id ? b.name : a.name} is newer. Both carry the same 12-month warranty.`,
        products: uniq.slice(0, 2),
        chips: ['Which is better for gaming?', 'Show Like New devices'],
      };
    }
    return { text: 'Tell me two models and I’ll compare price, chip, battery and rating — e.g. “compare iPhone 15 Pro and S23 Ultra”.', chips: ['Compare iPhone 15 Pro and S23 Ultra'] };
  }

  /* --- journal / articles */
  if (has(q, 'blog', 'journal', 'article', 'guide', 'read about', 'story', 'how to', 'how do i', 'explain')) {
    const found = searchPosts(raw).slice(0, 3);
    if (found.length) {
      return {
        text: `We’ve written about that. Start with **${found[0].title}** (${found[0].read} min): ${found[0].standfirst}`,
        links: [
          ...found.map((p) => ({ label: p.title.length > 40 ? `${p.title.slice(0, 37).trimEnd()}…` : p.title, to: `/blog/${p.slug}` })),
          { label: 'All stories', to: '/blog' },
        ],
        chips: ['Best phone under ৳60,000', 'Sell my iPhone 13'],
      };
    }
    return {
      text: 'Our journal covers buying guides, lab notes, price tracking and safety checks. Want the latest?',
      links: [{ label: 'Open the journal', to: '/blog' }],
      chips: ['Battery health guide', 'How the inspection works', 'Trade-in maths'],
    };
  }

  /* --- budget recommendation */
  if (budget && budget >= 5000) {
    const catHit = CAT_WORDS.find(([, words]) => words.some((w) => q.includes(w)))?.[0];
    const pool = PRODUCTS.filter((p) => p.stock > 0 && lowestPrice(p) <= budget && (!catHit || p.cat === catHit));
    const list = pool.sort((a, b) => lowestPrice(b) - lowestPrice(a)).slice(0, 3);
    if (list.length) {
      return {
        text: `Great — under **${taka(budget)}**${catHit ? ` in ${catHit.toLowerCase()}` : ''}, these are the strongest picks (all with 12-month warranty):`,
        products: list,
        chips: [`Something cheaper`, `Show ${catHit ?? 'phones'} under ৳${Math.round(budget / 1000)}k`, 'Best laptop for students'],
      };
    }
    const cheapest = [...PRODUCTS].filter((p) => p.stock > 0).sort((a, b) => lowestPrice(a) - lowestPrice(b))[0];
    return {
      text: `Nothing in stock under ${taka(budget)}${catHit ? ` in ${catHit.toLowerCase()}` : ''} right now — our lowest starts at ${taka(lowestPrice(cheapest))}. You could raise the budget a little, or pre-order with a 10% deposit.`,
      products: [cheapest],
      chips: ['Best phone under ৳60,000', 'Pre-order an iPhone 12'],
    };
  }

  /* --- recommendation by use-case */
  if (has(q, 'best', 'recommend', 'suggest', 'which', 'good for', 'student', 'gaming', 'camera', 'business', 'work', 'gift', 'cheapest', 'cheap', 'budget')) {
    let list: Product[] = [];
    if (has(q, 'game', 'gaming', 'pubg', 'fps')) list = inStock(PRODUCTS.filter((p) => p.cat === 'Phones' && /Pro|Ultra|12|8 Gen/.test(p.chip)));
    else if (has(q, 'student', 'study', 'college', 'university', 'class')) list = inStock([...PRODUCTS.filter((p) => p.cat === 'Laptops' && lowestPrice(p) < 100000), ...PRODUCTS.filter((p) => p.cat === 'Tablets')]);
    else if (has(q, 'camera', 'photo', 'video', 'vlog', 'content')) list = inStock(PRODUCTS.filter((p) => p.features.some((f) => /camera|telephoto/i.test(f))));
    else if (has(q, 'business', 'office', 'work', 'meeting')) list = inStock(PRODUCTS.filter((p) => p.cat === 'Laptops' || p.cat === 'Phones'));
    else if (has(q, 'laptop', 'macbook')) list = inStock(PRODUCTS.filter((p) => p.cat === 'Laptops'));
    else if (has(q, 'gift')) list = inStock(PRODUCTS.filter((p) => p.price < 40000));
    else if (has(q, 'cheap', 'cheapest', 'budget', 'low price')) list = [...PRODUCTS].filter((p) => p.stock > 0).sort((a, b) => lowestPrice(a) - lowestPrice(b));
    else list = [...PRODUCTS].filter((p) => p.stock > 0).sort((a, b) => b.rating * b.reviews - a.rating * a.reviews);
    if (list.length) {
      const top = list.slice(0, 3);
      const best = top[0];
      return {
        text: `My pick is the **${best.name}** — ${best.chip}, ${best.battery}% battery, ${best.rating}★ from ${best.reviews} buyers, from ${taka(lowestPrice(best))}.${has(q, 'cheap') ? '' : ' A couple of alternatives if you want options:'}`,
        products: top,
        chips: [`Best phone under ৳60,000`, 'Show best sellers', 'EMI available?'],
      };
    }
  }

  /* --- best sellers / browse */
  if (has(q, 'best seller', 'popular', 'trending', 'top', 'show me', 'catalog', 'collection', 'what do you have', 'browse')) {
    const list = [...PRODUCTS].filter((p) => p.stock > 0).sort((a, b) => b.reviews * b.rating - a.reviews * a.rating).slice(0, 3);
    return { text: 'Here’s what everyone’s buying right now:', products: list, links: [{ label: 'Browse all products', to: '/products' }], chips: ['Best phone under ৳60,000', 'Best laptop for students'] };
  }

  /* --- wishlist */
  if (has(q, 'wishlist', 'saved', 'favourite', 'favorite', 'heart')) {
    const saved = PRODUCTS.filter((p) => ctx.likes.has(p.id));
    if (saved.length) return { text: `You’ve saved ${saved.length} device${saved.length === 1 ? '' : 's'}. Want me to check the price on any of them?`, products: saved.slice(0, 3), links: [{ label: 'Open dashboard', to: '/account' }] };
    return { text: 'Your wishlist is empty — tap the heart on any product and I’ll keep an eye on the price for you.', chips: ['Show best sellers', 'Best phone under ৳60,000'] };
  }

  /* --- account */
  if (has(q, 'account', 'profile', 'login', 'log in', 'sign up', 'password', 'dashboard')) {
    return {
      text: ctx.user
        ? `You’re logged in as ${ctx.user.name}. Your dashboard has orders, warranties and saved addresses.`
        : 'You can browse and check out as a guest, but an account gets you live order tracking, warranty records and one-tap checkout.',
      links: [{ label: ctx.user ? 'Open dashboard' : 'Log in / Sign up', to: ctx.user ? '/account' : '/login' }],
    };
  }

  /* --- named product lookup */
  const named = findProducts(q, 1);
  if (named.length && named[0].name.length > 2 && q.split(' ').length <= 6) {
    const p = named[0];
    const price = lowestPrice(p);
    return {
      text: `**${p.name}** — from ${taka(price)} (new: ${taka(p.retail)})\n${p.chip} · ${p.battery}% battery · ${p.rating}★ (${p.reviews} reviews) · ${p.warranty}-month warranty\n${p.stock ? `In stock — ${p.stock} unit${p.stock === 1 ? '' : 's'} left` : 'Sold out, but you can pre-order it'}. Grade options: ${p.grades.map((g) => GRADES.find((x) => x.id === g)!.label).join(', ')}.`,
      products: [p],
      chips: [`Compare ${p.name} with others`, `EMI available?`, 'Talk to a human'],
      wa: waLink(`Hi Reneoo, I’m interested in the ${p.name}`),
    };
  }

  /* --- price question fallback */
  if (has(q, 'price', 'cost', 'how much', 'taka', 'tk', '৳')) {
    return { text: 'Tell me a model or a budget and I’ll pull exact prices — e.g. “iPhone 13 price” or “best phone under ৳50,000”.', chips: ['Best phone under ৳60,000', 'Best laptop for students', 'Show best sellers'] };
  }

  /* --- fallback */
  return {
    text: pick([
      'I can help with recommendations, prices, warranty, trade-ins, repairs or your order. What are you after?',
      'Not sure I caught that — try asking about a device, a budget, a repair price or your order.',
    ]),
    chips: ['Best phone under ৳60,000', 'Sell my iPhone 13', 'Screen repair price', 'Talk to a human'],
  };
}

export const STARTER_CHIPS = [
  'Best phone under ৳60,000',
  'Best laptop for students',
  'Sell my iPhone 13',
  'Battery health guide',
  'Warranty details',
  'Talk to a human',
];

export const depositHint = (id: string) => {
  const p = PRODUCTS.find((x) => x.id === id);
  return p ? depositFor(lowestPrice(p)) : 0;
};

export const sourcingHint = (soldOut: boolean) => sourcingDays(soldOut).join('–');
export const gradePrice = (id: string) => {
  const p = PRODUCTS.find((x) => x.id === id);
  return p ? priceFor(p, 0, GRADES[1]).price : 0;
};
export const money = taka;
