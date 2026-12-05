import type { Kind, Tone } from './data';

export type Block =
  | { t: 'p'; v: string }
  | { t: 'h2'; v: string }
  | { t: 'ul'; v: string[] }
  | { t: 'quote'; v: string; by?: string }
  | { t: 'tip'; v: string; label?: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'stats'; items: { k: string; v: string }[] }
  | { t: 'img'; url: string; alt?: string; caption?: string };

export interface Author {
  name: string;
  role: string;
  bio: string;
}

export interface Post {
  slug: string;
  title: string;
  standfirst: string;
  cat: Category;
  author: keyof typeof AUTHORS;
  date: string; // ISO
  read: number; // minutes
  tags: string[];
  art: { kind: Kind; tone: Tone; a: string; b: string; num: string };
  blocks: Block[];
  featured?: boolean;
  coverImageUrl?: string;
}

export const AUTHORS = {
  sadia: { name: 'Sadia Islam', role: 'Editor · Buying Guides', bio: 'Writes about value, warranties and the small print nobody reads. Has tested 200+ used phones.' },
  tanvir: { name: 'Tanvir Hasan', role: 'Head of the Reneoo Lab', bio: 'Runs our Dhanmondi inspection lab. Ten years fixing logic boards and arguing about battery cycles.' },
  nusrat: { name: 'Nusrat Jahan', role: 'Trade-in & Sustainability', bio: 'Prices every device that comes through our door and tracks the e-waste we keep out of landfill.' },
} satisfies Record<string, Author>;

export type Category = 'Buying Guides' | 'Lab Notes' | 'Comparisons' | 'Pricing' | 'Safety' | 'Sustainability' | 'Warranty';

export const CATEGORIES: Category[] = [
  'Buying Guides',
  'Lab Notes',
  'Comparisons',
  'Pricing',
  'Safety',
  'Sustainability',
  'Warranty',
];

export const POSTS: Post[] = [
  {
    slug: 'is-refurbished-iphone-worth-it',
    title: 'Is a refurbished iPhone actually worth it in 2026?',
    standfirst:
      'You can save 40% or you can inherit someone else’s bad luck. The difference is almost never the phone — it’s who inspected it, and what they were willing to tell you.',
    cat: 'Buying Guides',
    author: 'sadia',
    date: '2026-02-18',
    read: 8,
    featured: true,
    tags: ['iPhone', 'Battery', 'Warranty'],
    art: { kind: 'phone', tone: 'titanium', a: '#2b3a67', b: '#7b4fa8', num: '01' },
    blocks: [
      { t: 'p', v: 'The iPhone 15 Pro launched in Dhaka at around ৳175,000. A certified unit in Excellent grade now sits near ৳112,000 — the same silicon, the same titanium frame, the same cameras. Nothing about the phone changed. What changed is that someone already paid the launch premium for you.' },
      { t: 'h2', v: '“Refurbished” means three completely different things' },
      { t: 'ul', v: [
        'Manufacturer refurbished — returned to the brand, rebuilt with new outer shell and battery, sold in retail packaging. Rare in Bangladesh, and priced accordingly.',
        'Seller-certified — a shop inspects, grades, replaces what fails and stands behind it with their own warranty. This is the category you should be shopping in.',
        '“Used / open box” — whatever the previous owner had, sold as-is. This is where the horror stories come from, and the low prices are the reason they exist.',
      ] },
      { t: 'p', v: 'When someone says refurbishing is a gamble, they are usually describing the third category while comparing it to the second. The hardware is identical. The process is not.' },
      { t: 'h2', v: 'The maths, honestly' },
      { t: 'table', head: ['Model', 'Brand new', 'Certified (Excellent)', 'You keep'], rows: [
        ['iPhone 15 Pro · 128 GB', '৳175,000', '৳112,000', '৳63,000'],
        ['iPhone 14 Pro · 128 GB', '৳145,000', '৳84,500', '৳60,500'],
        ['iPhone 13 · 128 GB', '৳98,000', '৳52,000', '৳46,000'],
        ['MacBook Air M2 · 8/256', '৳145,000', '৳92,000', '৳53,000'],
      ] },
      { t: 'tip', label: 'The 20% rule', v: 'If a certified device costs less than 20% below the new price, it rarely makes sense — you are paying for a warranty you barely need. Above 35% is where the deal becomes genuinely hard to argue with.' },
      { t: 'h2', v: 'Where people actually get burned' },
      { t: 'ul', v: [
        'Battery health that was never measured. A 78% cell means charging twice a day, and it is invisible until you look in Settings.',
        'Activation lock still tied to the previous owner. The phone works until the day you try to reset it, then it is a paperweight.',
        'Third-party displays sold as original. Colour shifts, no True Tone, and a touch layer that fails within months.',
        'No written warranty. “We will look after you, bhaiya” is not a policy you can claim against.',
      ] },
      { t: 'p', v: 'Every one of those is a process failure, not a hardware failure. It is also why our inspection report lists the IMEI check, the True Tone test and the measured cycle count on the product page rather than in an email after you buy.' },
      { t: 'h2', v: 'The verdict' },
      { t: 'quote', v: 'Buy refurbished when the seller can show you the report. Buy new when they cannot.', by: 'The short version' },
      { t: 'p', v: 'For an iPhone 13 or newer, with verified battery health above 85% and a written 12-month warranty, the value case is close to unarguable. For anything older, or from a seller who will not put their grading in writing, the discount stops being worth the risk.' },
    ],
  },
  {
    slug: 'read-battery-health-like-a-pro',
    title: 'How to read battery health like a pro',
    standfirst: 'Cycle count, capacity and charge curve tell three different stories. Here’s what each one means, and the numbers we refuse to ship.',
    cat: 'Lab Notes',
    author: 'tanvir',
    date: '2026-02-11',
    read: 6,
    tags: ['Battery', 'Inspection', 'iPhone'],
    art: { kind: 'phone', tone: 'blue', a: '#123a5c', b: '#2f8f8a', num: '02' },
    blocks: [
      { t: 'p', v: 'Ask a seller about a used phone and you will usually get one number: battery health percentage. It is the least informative of the three measurements we take, and the easiest to misread.' },
      { t: 'stats', items: [ { k: '≥ 85%', v: 'Minimum capacity we ship' }, { k: '< 400', v: 'Cycle ceiling for phones' }, { k: '31 °C', v: 'Max temp under 30-min load' } ] },
      { t: 'h2', v: 'Capacity vs. cycles vs. curve' },
      { t: 'ul', v: [
        'Capacity is what Settings shows you: the maximum charge the cell holds compared to new. A 92% phone runs about 8% shorter than day one.',
        'Cycle count is how many full discharges the cell has been through. Two phones at 90% can differ by 300 cycles, and the higher one will degrade faster from here.',
        'The charge curve is what we actually watch. A healthy cell takes a steady current, tapers smoothly past 80%, and never spikes in temperature. A tired or damaged cell sags under load and gets warm doing nothing.',
      ] },
      { t: 'tip', label: 'Check it yourself', v: 'Settings → Battery → Battery Health & Charging. If Maximum Capacity is greyed out or the phone says “Service”, the cell has already been flagged by iOS — walk away.' },
      { t: 'h2', v: 'What the numbers mean in practice' },
      { t: 'table', head: ['Capacity', 'Cycles', 'What you get'], rows: [
        ['95–100%', '0–150', 'Effectively new. All-day heavy use.'],
        ['90–94%', '150–350', 'Comfortably all-day for most people.'],
        ['85–89%', '350–600', 'Fine, but carry a power bank on heavy days.'],
        ['Below 85%', '600+', 'We replace the cell before it reaches a shelf.'],
      ] },
      { t: 'h2', v: 'The two lies batteries tell' },
      { t: 'p', v: 'First: a phone that reads 100% after a third-party cell swap. iOS cannot verify an unauthorised battery, so the number can be reset. The giveaway is a missing “Battery Health” section, an unknown-part warning, or a cycle count that does not match the cosmetic wear on the device.' },
      { t: 'p', v: 'Second: a phone that dies at 20% in the cold. That is voltage sag under load, and it means the cell has high internal resistance even if the percentage looks healthy. This is exactly why we stress-test every unit for thirty minutes before it gets a grade, rather than trusting a screenshot.' },
      { t: 'quote', v: 'A battery percentage is a claim. A charge curve is evidence.', by: 'Tanvir Hasan' },
    ],
  },
  {
    slug: 'inside-the-40-point-inspection',
    title: 'Inside the 40-point inspection',
    standfirst: 'Nine stations, two technicians, one rejected-in-three rate. A walkthrough of what happens to a device between our door and yours.',
    cat: 'Lab Notes',
    author: 'tanvir',
    date: '2026-02-04',
    read: 7,
    tags: ['Inspection', 'Process', 'Quality'],
    art: { kind: 'laptop', tone: 'midnight', a: '#1b2a5e', b: '#5b3fa0', num: '03' },
    blocks: [
      { t: 'p', v: 'Roughly one in three devices that arrive at the lab never make it to the shop. Some fail on identity, some on battery, some on a hairline crack in the frame that only shows under raking light. Here is the order they go through.' },
      { t: 'h2', v: 'Station 1 — Identity, before anything else' },
      { t: 'ul', v: [
        'IMEI and serial pulled from the device itself, not the box or the seller’s claim.',
        'Blacklist and loss-report check against carrier databases.',
        'Activation lock, iCloud and FRP status verified removed.',
        'Serial matched against the model, colour, storage and region the device claims to be.',
      ] },
      { t: 'p', v: 'This station alone rejects about 11% of arrivals. It is the least glamorous and the most important: a beautiful phone with a locked iCloud account is worth its parts and nothing more.' },
      { t: 'h2', v: 'Stations 2–5 — Everything you touch' },
      { t: 'p', v: 'Display under a bright light for dead pixels, burn-in and backlight bleed, then a 10-point multi-touch sweep and a True Tone check. Every camera, front and back, shot against a chart. Speaker, earpiece and all microphones recorded and played back. Buttons, switches, haptics and the charging port cycled by hand.' },
      { t: 'tip', label: 'Why True Tone matters', v: 'A missing True Tone is the single most reliable tell that a screen has been replaced with a third-party panel. It takes four seconds to check and it is the first thing we look at.' },
      { t: 'h2', v: 'Station 6 — Battery, under load' },
      { t: 'p', v: 'Thirty minutes of sustained use while we log capacity, cycle count, current draw and case temperature. Anything under 85% capacity or showing voltage sag gets a new cell, and the new cell is logged on the report with its own cycle count starting at zero.' },
      { t: 'h2', v: 'Stations 7–9 — Radios, clean-up and the second opinion' },
      { t: 'p', v: 'Wi-Fi, Bluetooth, GPS lock, NFC and cellular tested on real networks. Then the device is stripped, sanitised under UV-C, polished, and re-tested. Finally a second technician grades it independently against the first. If the two grades disagree, the device goes back through the line.' },
      { t: 'stats', items: [ { k: '40', v: 'Checks per phone' }, { k: '30', v: 'Checks per watch' }, { k: '1 in 3', v: 'Arrivals rejected' }, { k: '2', v: 'Technicians per grade' } ] },
      { t: 'quote', v: 'We would rather reject a device and lose the margin than ship it and lose the customer.', by: 'Tanvir Hasan' },
    ],
  },
  {
    slug: 'iphone-15-pro-vs-galaxy-s24-ultra',
    title: 'iPhone 15 Pro vs Galaxy S24 Ultra: which flagship aged better?',
    standfirst: 'Both launched in the same twelve months. Two years on, their resale curves have moved in very different directions.',
    cat: 'Comparisons',
    author: 'sadia',
    date: '2026-01-28',
    read: 7,
    tags: ['iPhone 15 Pro', 'Galaxy S24 Ultra', 'Value'],
    art: { kind: 'phone', tone: 'purple', a: '#3a2464', b: '#a4427c', num: '04' },
    blocks: [
      { t: 'p', v: 'On paper this is a coin flip: two 2023 flagships, both titanium, both with telephoto lenses and 120Hz panels, both still receiving updates. The interesting part is what happened to their prices.' },
      { t: 'h2', v: 'The numbers today' },
      { t: 'table', head: ['', 'iPhone 15 Pro', 'Galaxy S24 Ultra'], rows: [
        ['Certified from', '৳112,000', '৳98,000'],
        ['Launch price', '৳175,000', '৳165,000'],
        ['Depreciation', '−36%', '−41%'],
        ['Battery (typical)', '94%', '97%'],
        ['Rating', '4.9 ★ (312)', '4.8 ★ (132)'],
      ] },
      { t: 'h2', v: 'Where the iPhone wins' },
      { t: 'ul', v: [
        'Resale value. It holds price better, which matters if you plan to trade in again in two years.',
        'Video. Nothing on the Android side still matches ProRes Log and stabilisation for anything you intend to edit.',
        'Update runway in practice — the A17 Pro has more headroom than its spec sheet suggests.',
        'Ecosystem pull if you already own an iPad, Mac or Watch.',
      ] },
      { t: 'h2', v: 'Where the Ultra wins' },
      { t: 'ul', v: [
        'Zoom. The 5× tetraprism on the Ultra is genuinely more usable than the iPhone’s 3× for anything beyond portrait range.',
        'The S Pen, if you take notes or mark up documents.',
        'Battery. Our average Ultra arrives at 97% health against 94% for the 15 Pro — the larger cell simply has more room.',
        'Raw value. You get more phone per taka today because Samsung depreciates faster.',
      ] },
      { t: 'tip', label: 'Pick by habit, not spec sheet', v: 'If you shoot video, take the iPhone. If you zoom, annotate or want the lower entry price, take the Ultra. Both are covered by the same 12-month warranty and the same 40-point report.' },
      { t: 'quote', v: 'The cheaper flagship is only cheaper if you keep it long enough to feel the difference.' },
    ],
  },
  {
    slug: 'used-macbook-prices-dhaka',
    title: 'Used MacBook prices in Dhaka: what is actually fair?',
    standfirst: 'A month of market data across new-market, online listings and our own trade-ins — plus the three specs that decide the price.',
    cat: 'Pricing',
    author: 'nusrat',
    date: '2026-01-21',
    read: 6,
    tags: ['MacBook', 'Pricing', 'Market'],
    art: { kind: 'laptop', tone: 'silver', a: '#2f3a52', b: '#7d8bb0', num: '05' },
    blocks: [
      { t: 'p', v: 'MacBook pricing in Dhaka is noisy. The same M2 Air can be quoted at ৳70,000 and ৳110,000 in the same week, and both sellers will insist theirs is the honest one. The gap is almost always explained by three variables.' },
      { t: 'h2', v: 'The three things that decide price' },
      { t: 'ul', v: [
        'RAM, above everything else. Apple memory cannot be upgraded later, so a 16 GB machine commands ৳14,000–20,000 over the 8 GB version and holds that premium at resale.',
        'Storage. 256 GB to 512 GB is worth roughly ৳10,000–14,000. Going to 1 TB adds less than you would expect.',
        'Cycle count and warranty status. A machine under 200 cycles with AppleCare remaining can be worth 15% more than an identical unit at 600 cycles.',
      ] },
      { t: 'h2', v: 'What we are seeing this month' },
      { t: 'table', head: ['Model', 'Typical ask', 'Fair certified'], rows: [
        ['MacBook Air M1 · 8/256', '৳68,000–82,000', '৳74,000'],
        ['MacBook Air M2 · 8/256', '৳85,000–105,000', '৳92,000'],
        ['MacBook Air M2 · 16/512', '৳108,000–128,000', '৳120,000'],
        ['MacBook Pro 14″ M1 Pro · 16/512', '৳135,000–165,000', '৳148,000'],
      ] },
      { t: 'tip', label: 'Red flag', v: 'If a listing is 25% below every comparable, ask for the cycle count and the SSD SMART report before you travel. Both take the seller thirty seconds and refusal is your answer.' },
      { t: 'h2', v: 'The Intel trap' },
      { t: 'p', v: 'Pre-2020 Intel MacBooks look like bargains and usually are not. Battery life is half of Apple silicon, fan noise is constant under load, and macOS support is winding down. Unless you need Boot Camp or a specific legacy app, pay the premium for M1 or newer — it is the one place where spending more genuinely saves money.' },
    ],
  },
  {
    slug: 'spot-a-fake-or-stolen-phone',
    title: 'Five ways to spot a fake or stolen phone before you pay',
    standfirst: 'Ten minutes of checks that will save you a phone that stops working the moment you reset it — or one that never existed.',
    cat: 'Safety',
    author: 'sadia',
    date: '2026-01-14',
    read: 5,
    tags: ['Safety', 'Scams', 'IMEI'],
    art: { kind: 'phone', tone: 'black', a: '#25252d', b: '#6b3350', num: '06' },
    blocks: [
      { t: 'p', v: 'Most phone scams in Bangladesh are not sophisticated. They rely on the buyer being in a hurry and not knowing which four screens to open. Here they are.' },
      { t: 'h2', v: '1. Dial *#06# and match it' },
      { t: 'p', v: 'The IMEI on screen must match the tray, the box and the Settings → General → About entry. Any mismatch means parts have been swapped between chassis, or the identity has been cloned.' },
      { t: 'h2', v: '2. Run the blacklist check in front of the seller' },
      { t: 'p', v: 'A reported-stolen or unpaid-contract phone will work today and stop working the day the carrier syncs. This check is free and takes a minute. If a seller refuses to wait while you run it, leave.' },
      { t: 'h2', v: '3. Look for the activation lock, not the home screen' },
      { t: 'p', v: 'Ask the seller to erase the device in front of you. A phone that resets cleanly and reaches the setup screen with no Apple ID prompt is unlocked. One that stalls at “Activation Lock” belongs to somebody else.' },
      { t: 'h2', v: '4. Check True Tone and the part history' },
      { t: 'p', v: 'Settings → General → About → Parts and Service History. If it lists an unknown display or battery, the phone has been rebuilt with third-party components and the “original” claim is false.' },
      { t: 'h2', v: '5. Weigh it, and feel the frame' },
      { t: 'p', v: 'Counterfeit iPhones are usually 10–20 grams light, with a hollow sound when tapped and a screen that sits proud of the frame. If you have handled the real thing even once, the difference is obvious in your hand.' },
      { t: 'tip', label: 'The simplest protection', v: 'Buy from a seller who publishes the IMEI check, the cycle count and a written warranty. If those three things exist before you pay, most of this list becomes unnecessary.' },
    ],
  },
  {
    slug: 'trade-in-maths',
    title: 'Trade-in maths: how much is your old phone really worth?',
    standfirst: 'We price a few hundred devices a week. Here is exactly how the number is built, and the four things that move it the most.',
    cat: 'Pricing',
    author: 'nusrat',
    date: '2026-01-07',
    read: 6,
    tags: ['Trade-in', 'Sell', 'Value'],
    art: { kind: 'phone', tone: 'gold', a: '#4a3a1c', b: '#a8813c', num: '07' },
    blocks: [
      { t: 'p', v: 'Every quote starts from the same place: what we can resell the device for, minus what it costs us to get it there. That second number is where most people are surprised.' },
      { t: 'h2', v: 'The four inputs' },
      { t: 'ul', v: [
        'Model and storage — the base number, taken from current certified resale price.',
        'Cosmetic grade — flawless, light wear or visible damage. Worth up to 16% of the base.',
        'Functional condition — screen, battery, cameras, biometrics, water exposure. A dead Face ID alone can cost you 20%.',
        'Completeness — original box and charger add about 4%; a missing box costs you nothing if everything else is right.',
      ] },
      { t: 'h2', v: 'A worked example' },
      { t: 'table', head: ['Input', 'Effect'], rows: [
        ['iPhone 13 · 128 GB base', '৳40,000'],
        ['Light wear on frame', '−5% → ৳38,000'],
        ['Battery at 87%', '−6% → ৳35,700'],
        ['Box + cable included', '+4% → ৳37,100'],
        ['Traded for an upgrade', '+5% bonus → ৳38,950'],
      ] },
      { t: 'tip', label: 'Do this before you sell', v: 'Replace a swollen or sub-80% battery yourself for ৳3,000–4,000 first. A new cell typically adds more than that to your quote, and it is the one repair that reliably pays for itself.' },
      { t: 'h2', v: 'Cash or credit?' },
      { t: 'p', v: 'Cash is paid the moment our expert verifies the device at your door — usually to bKash or Nagad. Choosing an upgrade instead adds 5% on top, which is worth taking if you were going to buy something anyway. The only time to take cash is when you are not buying a replacement this month.' },
    ],
  },
  {
    slug: 'ewaste-bangladesh-case-for-second-hand',
    title: 'E-waste in Bangladesh: the case for buying second-hand',
    standfirst: 'Every certified phone keeps about 70 kg of CO₂ out of the air and roughly 200 grams of toxic material out of a landfill that was never built for it.',
    cat: 'Sustainability',
    author: 'nusrat',
    date: '2025-12-19',
    read: 5,
    tags: ['E-waste', 'CO₂', 'Repair'],
    art: { kind: 'tablet', tone: 'green', a: '#1d3b2c', b: '#4f8f5c', num: '08' },
    blocks: [
      { t: 'p', v: 'Manufacturing a smartphone accounts for roughly 85% of its lifetime carbon footprint. Using it for four years instead of two cuts the annual impact almost in half — and none of that requires anyone to change how they use the device.' },
      { t: 'stats', items: [ { k: '~70 kg', v: 'CO₂ avoided per phone' }, { k: '~330 kg', v: 'CO₂ avoided per laptop' }, { k: '85%', v: 'Of footprint is manufacturing' } ] },
      { t: 'h2', v: 'Where the waste actually goes' },
      { t: 'p', v: 'Bangladesh generates well over three million tonnes of e-waste a year, and the large majority is handled informally — burnt for copper, acid-stripped for gold, dumped in low-lying land. The people doing it are exposed to lead, mercury and brominated flame retardants daily. Buying a device that has been properly refurbished and re-sold is the cheapest way to keep it out of that stream.' },
      { t: 'h2', v: 'The uncomfortable part' },
      { t: 'p', v: 'Refurbishing is not free of impact. Transport, replacement parts and packaging all count. But the numbers are not close: a new mid-range phone carries a manufacturing footprint of roughly 60–80 kg CO₂e, and refurbishing the equivalent existing device carries a fraction of that.' },
      { t: 'quote', v: 'The greenest phone is the one that already exists.', by: 'Nusrat Jahan' },
      { t: 'tip', label: 'What you can do', v: 'Keep your current device one more year, trade it in rather than letting it sit in a drawer, and refuse devices that cannot be opened and repaired. Repairability is the single biggest predictor of how long a gadget stays out of a landfill.' },
    ],
  },
  {
    slug: 'care-plus-worth-it',
    title: 'Care+ explained: when extended cover actually pays off',
    standfirst: 'It costs about 8% of the device price. For some people it is the best money they spend all year; for others it is wasted. Here is how to tell which one you are.',
    cat: 'Warranty',
    author: 'sadia',
    date: '2025-12-11',
    read: 5,
    tags: ['Care+', 'Warranty', 'Insurance'],
    art: { kind: 'watch', tone: 'starlight', a: '#3a2f52', b: '#8a6fa8', num: '09' },
    blocks: [
      { t: 'p', v: 'The standard warranty covers hardware faults — the things that break on their own. Care+ covers the things you do: a dropped screen, a spill, a cracked back glass, up to two incidents over 24 months.' },
      { t: 'h2', v: 'The honest arithmetic' },
      { t: 'table', head: ['Device', 'Care+ cost', 'Typical screen repair'], rows: [
        ['iPhone 15 Pro', '৳8,900', '৳28,000–34,000'],
        ['iPhone 13', '৳4,200', '৳9,000–12,000'],
        ['MacBook Air M2', '৳7,400', '৳38,000+ (display assembly)'],
        ['Galaxy S23 Ultra', '৳5,400', '৳22,000–27,000'],
      ] },
      { t: 'p', v: 'One screen incident on a flagship and the plan has paid for itself two or three times over. Two years with no incidents and you have spent the 8% for nothing.' },
      { t: 'h2', v: 'Take it if' },
      { t: 'ul', v: [
        'You have cracked a screen in the last three years. Past behaviour is the best predictor we have.',
        'The device is over ৳80,000, where a single repair can cost a third of the purchase price.',
        'It is going to a child, a field worker, or a bag without a case.',
        'You plan to keep it beyond two years and want resale value intact.',
      ] },
      { t: 'h2', v: 'Skip it if' },
      { t: 'ul', v: [
        'The device is under ৳30,000 and you use a case and screen protector.',
        'You upgrade every year — the standard 12-month warranty covers your whole ownership.',
        'You are buying AirPods or a small accessory, where replacement is cheaper than the claim excess.',
      ] },
      { t: 'tip', label: 'Claiming is simple', v: 'Open the order in My Orders, tap Warranty claim, and describe the damage. Most incidents are assessed same-day and returned within three working days.' },
    ],
  },
  {
    slug: 'first-30-days-checklist',
    title: 'Your first 30 days with a refurbished device: a checklist',
    standfirst: 'The window where you can return anything for any reason. Spend twenty minutes on this and you will never need to.',
    cat: 'Buying Guides',
    author: 'tanvir',
    date: '2025-12-04',
    read: 4,
    tags: ['Checklist', 'Setup', 'Returns'],
    art: { kind: 'buds', tone: 'silver', a: '#233047', b: '#6d7fa8', num: '10' },
    blocks: [
      { t: 'p', v: 'The seven-day replacement window is generous, but most problems are invisible on day one and obvious by week three. Run these checks in the first few days so anything wrong surfaces while you can still act on it.' },
      { t: 'h2', v: 'Day one' },
      { t: 'ul', v: [
        'Check battery health in Settings and compare it with the number on your certification report. They should match.',
        'Shoot a white wall photo and a night photo. Look for dust inside the lens, soft corners or a colour cast.',
        'Play audio at max volume through both speakers. Rattle means a loose driver.',
        'Plug in the charger and watch for twenty minutes. A device that gets hot or charges erratically has a port or cell problem.',
      ] },
      { t: 'h2', v: 'Week one' },
      { t: 'ul', v: [
        'Test every biometric: Face ID from arm’s length, fingerprint with a slightly damp finger.',
        'Make a long call and check for the other party hearing echo or cut-out — that is the earpiece mic.',
        'Run a GPS map on a real drive, not just indoors.',
        'Fill the storage to about 80% and see whether the device slows. Some tired NAND only shows up under load.',
      ] },
      { t: 'h2', v: 'Week four' },
      { t: 'ul', v: [
        'Note the battery percentage at the same point in your day as week one. A drop of more than 5% suggests a cell problem.',
        'Check for screen burn-in on anything with an always-on display.',
        'Register your warranty and save the invoice somewhere you will actually find it.',
      ] },
      { t: 'tip', label: 'If something is wrong', v: 'Do not wait. Inside seven days we replace or refund without argument; inside twelve months we repair or replace under warranty. Either way, the sooner you tell us the easier it is for both of us.' },
    ],
  },
];

/* ------------------------------------------------------------------ helpers */
export const bySlug = (slug: string) => POSTS.find((p) => p.slug === slug);

export const sortedPosts = () => [...POSTS].sort((a, b) => b.date.localeCompare(a.date));

export const featuredPost = () => POSTS.find((p) => p.featured) ?? sortedPosts()[0];

export const relatedTo = (p: Post, n = 3) =>
  POSTS.filter((x) => x.slug !== p.slug)
    .map((x) => ({ x, s: (x.cat === p.cat ? 2 : 0) + x.tags.filter((t) => p.tags.includes(t)).length }))
    .sort((a, b) => b.s - a.s || b.x.date.localeCompare(a.x.date))
    .slice(0, n)
    .map((x) => x.x);

export const prevNext = (p: Post) => {
  const list = sortedPosts();
  const i = list.findIndex((x) => x.slug === p.slug);
  return { prev: list[i + 1], next: list[i - 1] };
};

export const tocOf = (p: Post) => p.blocks.filter((b): b is { t: 'h2'; v: string } => b.t === 'h2');

export const fmtPostDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export const authorsList = Object.entries(AUTHORS).map(([key, a]) => ({ key, ...a }));

/** Keyword search across title, standfirst, tags and body copy. */
export function searchPosts(q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return sortedPosts();
  return sortedPosts()
    .map((p) => {
      const body = p.blocks
        .map((b) => ('v' in b ? (Array.isArray(b.v) ? b.v.join(' ') : b.v) : 'rows' in b ? b.rows.flat().join(' ') : ''))
        .join(' ');
      const hay = `${p.title} ${p.standfirst} ${p.cat} ${p.tags.join(' ')} ${AUTHORS[p.author].name} ${body}`.toLowerCase();
      let score = 0;
      s.split(/\s+/).forEach((t) => {
        if (t.length < 2) return;
        if (p.title.toLowerCase().includes(t)) score += 5;
        else if (p.tags.join(' ').toLowerCase().includes(t)) score += 3;
        else if (hay.includes(t)) score += 1;
      });
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
}

export function mapBackendArticleToPost(p: any): Post {
  return {
    slug: p.slug,
    title: p.title,
    standfirst: p.standfirst,
    cat: p.category || p.cat || 'Buying Guides',
    author: (p.author in AUTHORS ? p.author : 'tanvir') as any,
    date: p.createdAt ? p.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
    read: p.readTime || p.read || 5,
    tags: p.tags || [],
    art: p.art || { kind: 'phone', tone: 'titanium', a: '#716a5f', b: '#cfc8bb', num: '01' },
    blocks: p.blocks || [],
    featured: Boolean(p.featured),
    coverImageUrl: p.coverImageUrl || p.art?.coverImageUrl,
  };
}

export async function syncBlogFromBackend() {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/blog?published=true`);
    if (res.ok) {
      const json = await res.json();
      const list = json?.data || json;
      if (Array.isArray(list) && list.length > 0) {
        POSTS.length = 0;
        for (const p of list) {
          POSTS.push(mapBackendArticleToPost(p));
        }
      }
    }
  } catch {
    /* fallback */
  }
}

