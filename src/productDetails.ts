import { type GradeId, type Kind, type Product } from './data';

export interface SpecGroup {
  group: string;
  rows: [string, string][];
}
export interface Detail {
  tagline: string;
  desc: string[];
  specs: SpecGroup[];
  box: string[];
}

export const hash = (s: string) => s.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/* ------------------------------------------------------------ spec builders */
interface PhoneS { display: string; refresh: string; chip: string; ram: string; rear: string; front: string; video: string; battery: string; charging: string; network: string; bio: string; water: string; dims: string; weight: string; os: string }
const phone = (s: PhoneS): SpecGroup[] => [
  { group: 'Display', rows: [['Screen', s.display], ['Refresh rate', s.refresh]] },
  { group: 'Performance', rows: [['Chip', s.chip], ['Memory', s.ram], ['Software', s.os]] },
  { group: 'Camera', rows: [['Rear', s.rear], ['Front', s.front], ['Video', s.video]] },
  { group: 'Battery & charging', rows: [['Battery', s.battery], ['Charging', s.charging]] },
  { group: 'Connectivity & security', rows: [['Network', s.network], ['Biometrics', s.bio], ['Water resistance', s.water]] },
  { group: 'Design', rows: [['Dimensions', s.dims], ['Weight', s.weight]] },
];

interface LaptopS { display: string; chip: string; gpu: string; memory: string; storage: string; battery: string; ports: string; keyboard: string; camera: string; audio: string; dims: string; weight: string; os: string }
const laptop = (s: LaptopS): SpecGroup[] => [
  { group: 'Display', rows: [['Screen', s.display]] },
  { group: 'Performance', rows: [['Processor', s.chip], ['Graphics', s.gpu], ['Memory', s.memory], ['Storage', s.storage], ['Software', s.os]] },
  { group: 'Battery & ports', rows: [['Battery life', s.battery], ['Ports', s.ports]] },
  { group: 'Input & media', rows: [['Keyboard', s.keyboard], ['Camera', s.camera], ['Audio', s.audio]] },
  { group: 'Design', rows: [['Dimensions', s.dims], ['Weight', s.weight]] },
];

interface TabletS { display: string; chip: string; ram: string; storage: string; rear: string; front: string; battery: string; port: string; pencil: string; bio: string; dims: string; weight: string; os: string }
const tablet = (s: TabletS): SpecGroup[] => [
  { group: 'Display', rows: [['Screen', s.display]] },
  { group: 'Performance', rows: [['Chip', s.chip], ['Memory', s.ram], ['Storage', s.storage], ['Software', s.os]] },
  { group: 'Camera', rows: [['Rear', s.rear], ['Front', s.front]] },
  { group: 'Battery & connectivity', rows: [['Battery', s.battery], ['Port', s.port], ['Accessories', s.pencil], ['Biometrics', s.bio]] },
  { group: 'Design', rows: [['Dimensions', s.dims], ['Weight', s.weight]] },
];

interface WatchS { size: string; display: string; chip: string; sensors: string; battery: string; water: string; conn: string; weight: string; os: string }
const watch = (s: WatchS): SpecGroup[] => [
  { group: 'Display', rows: [['Case', s.size], ['Screen', s.display]] },
  { group: 'Performance', rows: [['Chip', s.chip], ['Software', s.os]] },
  { group: 'Health & sensors', rows: [['Sensors', s.sensors]] },
  { group: 'Battery & durability', rows: [['Battery', s.battery], ['Water resistance', s.water]] },
  { group: 'Connectivity', rows: [['Wireless', s.conn]] },
  { group: 'Design', rows: [['Weight', s.weight]] },
];

interface BudsS { chip: string; anc: string; battery: string; charging: string; water: string; audio: string; conn: string; weight: string }
const buds = (s: BudsS): SpecGroup[] => [
  { group: 'Audio', rows: [['Chip', s.chip], ['Noise control', s.anc], ['Sound', s.audio]] },
  { group: 'Battery', rows: [['Listening time', s.battery], ['Charging', s.charging]] },
  { group: 'Connectivity & durability', rows: [['Wireless', s.conn], ['Water resistance', s.water]] },
  { group: 'Design', rows: [['Weight', s.weight]] },
];

interface HeadS { driver: string; anc: string; battery: string; charging: string; controls: string; conn: string; weight: string }
const headphones = (s: HeadS): SpecGroup[] => [
  { group: 'Audio', rows: [['Driver', s.driver], ['Noise control', s.anc]] },
  { group: 'Battery', rows: [['Listening time', s.battery], ['Charging', s.charging]] },
  { group: 'Controls & connectivity', rows: [['Controls', s.controls], ['Wireless', s.conn]] },
  { group: 'Design', rows: [['Weight', s.weight]] },
];

/* ------------------------------------------------------------ box contents */
const BOX: Record<Kind, string[]> = {
  phone: ['Device', 'USB-C charging cable', 'SIM ejector tool', 'Reneoo certification report', 'Warranty card'],
  laptop: ['Laptop', 'Power adapter', 'USB-C charging cable', 'Microfibre cloth', 'Reneoo certification report', 'Warranty card'],
  tablet: ['Tablet', 'USB-C charging cable', '20W power adapter', 'Reneoo certification report', 'Warranty card'],
  watch: ['Watch', 'Band (S/M & M/L)', 'Magnetic fast-charging cable', 'Reneoo certification report', 'Warranty card'],
  buds: ['Earbuds', 'Charging case', 'New silicone ear tips (XS/S/M/L)', 'USB-C cable', 'Reneoo certification report', 'Warranty card'],
  headphones: ['Headphones', 'Carrying case', 'USB-C charging cable', '3.5 mm audio cable', 'Reneoo certification report', 'Warranty card'],
};
const LIGHTNING = new Set(['ip14pro', 'ip13', 'ip12', 'ipse']);

/* ------------------------------------------------------------ per-product copy & specs */
type Entry = Omit<Detail, 'box'> & { box?: string[] };

const D: Record<string, Entry> = {
  ip15pm: {
    tagline: 'The biggest, brightest, most capable iPhone — recertified.',
    desc: [
      'Aerospace-grade titanium makes the 15 Pro Max the lightest Pro Max ever, while the A17 Pro chip brings console-class gaming and a 5× tetraprism telephoto that gets you closer than any iPhone before it.',
      'Every unit passes our 40-point lab inspection with verified battery health, a clean factory-unlocked IMEI and the Action button fully tested — ready for any SIM in Bangladesh.',
    ],
    specs: phone({ display: '6.7″ Super Retina XDR OLED, 2796 × 1290, 2000 nits peak', refresh: '120Hz ProMotion · Always-On', chip: 'A17 Pro (3 nm) · 6-core GPU', ram: '8 GB', rear: '48 MP main · 12 MP ultra-wide · 12 MP 5× tetraprism', front: '12 MP TrueDepth', video: '4K60 Dolby Vision · ProRes · Log', battery: '4,441 mAh · up to 29 h video', charging: 'USB-C (USB 3) · MagSafe 15W', network: '5G · Wi-Fi 6E · Bluetooth 5.3 · NFC', bio: 'Face ID', water: 'IP68 (6 m, 30 min)', dims: '159.9 × 76.7 × 8.25 mm', weight: '221 g', os: 'iOS 17 · upgradeable' }),
  },
  ip15pro: {
    tagline: 'Pro power in a lighter titanium frame.',
    desc: [
      'The Action button, USB-C with USB 3 speeds and the A17 Pro chip make this the most versatile 6.1-inch iPhone yet. ProMotion 120Hz and Always-On keep it feeling effortless.',
      'Our best seller for a reason: flagship performance for years to come, at roughly a third off the new price.',
    ],
    specs: phone({ display: '6.1″ Super Retina XDR OLED, 2556 × 1179, 2000 nits peak', refresh: '120Hz ProMotion · Always-On', chip: 'A17 Pro (3 nm) · 6-core GPU', ram: '8 GB', rear: '48 MP main · 12 MP ultra-wide · 12 MP 3× telephoto', front: '12 MP TrueDepth', video: '4K60 Dolby Vision · ProRes · Log', battery: '3,274 mAh · up to 23 h video', charging: 'USB-C (USB 3) · MagSafe 15W', network: '5G · Wi-Fi 6E · Bluetooth 5.3 · NFC', bio: 'Face ID', water: 'IP68 (6 m, 30 min)', dims: '146.6 × 70.6 × 8.25 mm', weight: '187 g', os: 'iOS 17 · upgradeable' }),
  },
  ip15: {
    tagline: 'Dynamic Island, 48 MP camera and USB-C — the sweet spot.',
    desc: [
      'The iPhone 15 inherits the Pro’s Dynamic Island and a 48 MP main camera with 2× optical-quality zoom, all in a contoured aluminium design with colour-infused glass.',
      'Great battery life, a brilliant display and years of iOS updates — the ideal everyday iPhone.',
    ],
    specs: phone({ display: '6.1″ Super Retina XDR OLED, 2556 × 1179, 2000 nits peak', refresh: '60Hz', chip: 'A16 Bionic · 5-core GPU', ram: '6 GB', rear: '48 MP main · 12 MP ultra-wide', front: '12 MP TrueDepth', video: '4K60 Dolby Vision · Cinematic mode', battery: '3,349 mAh · up to 20 h video', charging: 'USB-C (USB 2) · MagSafe 15W', network: '5G · Wi-Fi 6 · Bluetooth 5.3 · NFC', bio: 'Face ID', water: 'IP68 (6 m, 30 min)', dims: '147.6 × 71.6 × 7.8 mm', weight: '171 g', os: 'iOS 17 · upgradeable' }),
  },
  ip14pro: {
    tagline: 'The first Dynamic Island. Still a pro-camera powerhouse.',
    desc: [
      'With its 48 MP main camera, Always-On ProMotion display and A16 Bionic, the 14 Pro remains one of the most complete phones you can buy — now at a 42% saving.',
      'Deep Purple, Gold, Space Black and Silver in stock, all with verified battery health of 90% or above.',
    ],
    specs: phone({ display: '6.1″ Super Retina XDR OLED, 2556 × 1179, 2000 nits peak', refresh: '120Hz ProMotion · Always-On', chip: 'A16 Bionic · 5-core GPU', ram: '6 GB', rear: '48 MP main · 12 MP ultra-wide · 12 MP 3× telephoto', front: '12 MP TrueDepth', video: '4K60 Dolby Vision · ProRes · Action mode', battery: '3,200 mAh · up to 23 h video', charging: 'Lightning · MagSafe 15W', network: '5G · Wi-Fi 6 · Bluetooth 5.3 · NFC', bio: 'Face ID', water: 'IP68 (6 m, 30 min)', dims: '147.5 × 71.5 × 7.85 mm', weight: '206 g', os: 'iOS 17 · upgradeable' }),
  },
  ip13: {
    tagline: 'The everyday iPhone that still feels brand new.',
    desc: [
      'Cinematic mode, sensor-shift stabilisation and an all-day battery made the iPhone 13 a classic. Super Retina XDR OLED and the A15 Bionic keep it fast and fluid.',
      'Our most-reviewed device, with over 700 happy owners across Bangladesh.',
    ],
    specs: phone({ display: '6.1″ Super Retina XDR OLED, 2532 × 1170, 1200 nits HDR', refresh: '60Hz', chip: 'A15 Bionic · 4-core GPU', ram: '4 GB', rear: '12 MP main (sensor-shift OIS) · 12 MP ultra-wide', front: '12 MP TrueDepth', video: '4K60 Dolby Vision · Cinematic mode', battery: '3,240 mAh · up to 19 h video', charging: 'Lightning · MagSafe 15W', network: '5G · Wi-Fi 6 · Bluetooth 5.0 · NFC', bio: 'Face ID', water: 'IP68 (6 m, 30 min)', dims: '146.7 × 71.5 × 7.65 mm', weight: '174 g', os: 'iOS 17 · upgradeable' }),
  },
  ip12: {
    tagline: '5G, OLED and MagSafe for less than a mid-range Android.',
    desc: [
      'The iPhone 12 introduced flat edges, Ceramic Shield and a gorgeous OLED display. It still handles everything from banking apps to 4K video with ease.',
      'Currently sold out — tap the heart to save it and check back soon; we restock every Friday.',
    ],
    specs: phone({ display: '6.1″ Super Retina XDR OLED, 2532 × 1170', refresh: '60Hz', chip: 'A14 Bionic · 4-core GPU', ram: '4 GB', rear: '12 MP main · 12 MP ultra-wide', front: '12 MP TrueDepth', video: '4K60 Dolby Vision HDR', battery: '2,815 mAh · up to 17 h video', charging: 'Lightning · MagSafe 15W', network: '5G · Wi-Fi 6 · Bluetooth 5.0 · NFC', bio: 'Face ID', water: 'IP68 (6 m, 30 min)', dims: '146.7 × 71.5 × 7.4 mm', weight: '164 g', os: 'iOS 17 · upgradeable' }),
  },
  ipse: {
    tagline: 'Flagship chip. Classic design. Entry-level price.',
    desc: [
      'The same A15 Bionic as the iPhone 13 inside a compact, one-hand-friendly body with Touch ID. 5G, wireless charging and IP67 included.',
      'Perfect as a first iPhone, a work phone or a gift.',
    ],
    specs: phone({ display: '4.7″ Retina HD LCD, 1334 × 750, True Tone', refresh: '60Hz', chip: 'A15 Bionic · 4-core GPU', ram: '4 GB', rear: '12 MP wide, Smart HDR 4', front: '7 MP', video: '4K60', battery: '2,018 mAh · up to 15 h video', charging: 'Lightning · Qi wireless', network: '5G · Wi-Fi 6 · Bluetooth 5.0 · NFC', bio: 'Touch ID', water: 'IP67 (1 m, 30 min)', dims: '138.4 × 67.3 × 7.3 mm', weight: '144 g', os: 'iOS 17 · upgradeable' }),
  },
  s24u: {
    tagline: 'Galaxy AI, a built-in S Pen and a 200 MP camera.',
    desc: [
      'Titanium frame, a flat 6.8-inch QHD+ display that stays visible in harsh sunlight, and Snapdragon 8 Gen 3 performance. Circle to Search, Live Translate and Note Assist come built in.',
      'Seven years of OS updates mean this phone will stay current longer than almost anything else.',
    ],
    specs: phone({ display: '6.8″ Dynamic AMOLED 2X, QHD+ 3120 × 1440, 2600 nits', refresh: '1–120Hz adaptive', chip: 'Snapdragon 8 Gen 3 for Galaxy', ram: '12 GB', rear: '200 MP main · 12 MP ultra-wide · 50 MP 5× · 10 MP 3×', front: '12 MP', video: '8K30 · 4K120', battery: '5,000 mAh', charging: '45W wired · 15W wireless · reverse wireless', network: '5G · Wi-Fi 7 · Bluetooth 5.3 · NFC · UWB', bio: 'Ultrasonic fingerprint · S Pen', water: 'IP68', dims: '162.3 × 79 × 8.6 mm', weight: '232 g', os: 'Android 14 · One UI 6.1 · 7 years of updates' }),
  },
  s23u: {
    tagline: 'The Ultra that set the standard — at half price.',
    desc: [
      '200 MP main camera, 10× optical zoom, the S Pen and a 5,000 mAh battery. The S23 Ultra is still the phone to beat for productivity and photography.',
      'Each unit is tested for display burn-in and S Pen latency as part of our Samsung-specific checklist.',
    ],
    specs: phone({ display: '6.8″ Dynamic AMOLED 2X, QHD+ 3088 × 1440, 1750 nits', refresh: '1–120Hz adaptive', chip: 'Snapdragon 8 Gen 2 for Galaxy', ram: '12 GB', rear: '200 MP main · 12 MP ultra-wide · 10 MP 10× · 10 MP 3×', front: '12 MP', video: '8K30 · 4K60', battery: '5,000 mAh', charging: '45W wired · 15W wireless', network: '5G · Wi-Fi 6E · Bluetooth 5.3 · NFC · UWB', bio: 'Ultrasonic fingerprint · S Pen', water: 'IP68', dims: '163.4 × 78.1 × 8.9 mm', weight: '234 g', os: 'Android 14 · One UI 6' }),
  },
  pixel8p: {
    tagline: 'The smartest camera in any phone.',
    desc: [
      'Tensor G3 powers Magic Editor, Best Take and Audio Magic Eraser, while the Super Actua display reaches 2,400 nits. Seven years of updates promised by Google.',
      'Factory unlocked and eSIM-ready, with a clean, bloat-free Android experience.',
    ],
    specs: phone({ display: '6.7″ Super Actua LTPO OLED, 2992 × 1344, 2400 nits', refresh: '1–120Hz adaptive', chip: 'Google Tensor G3 · Titan M2', ram: '12 GB', rear: '50 MP main · 48 MP ultra-wide · 48 MP 5× telephoto', front: '10.5 MP', video: '4K60 · Video Boost', battery: '5,050 mAh', charging: '30W wired · 23W wireless', network: '5G · Wi-Fi 7 · Bluetooth 5.3 · NFC · UWB', bio: 'Under-display fingerprint · Face unlock', water: 'IP68', dims: '162.6 × 76.5 × 8.8 mm', weight: '213 g', os: 'Android 14 · 7 years of updates' }),
  },
  op12: {
    tagline: 'Flagship speed with 100W charging.',
    desc: [
      'Snapdragon 8 Gen 3, a 2K 120Hz LTPO display with 4,500 nits peak and Hasselblad-tuned cameras. A full charge takes under 30 minutes.',
      'Up to 16 GB RAM and 512 GB storage — the power-user’s choice.',
    ],
    specs: phone({ display: '6.82″ LTPO AMOLED, 3168 × 1440, 4500 nits peak', refresh: '1–120Hz adaptive', chip: 'Snapdragon 8 Gen 3', ram: '12 / 16 GB', rear: '50 MP main · 48 MP ultra-wide · 64 MP 3× periscope', front: '32 MP', video: '8K24 · 4K60 Dolby Vision', battery: '5,400 mAh', charging: '100W SUPERVOOC · 50W wireless', network: '5G · Wi-Fi 7 · Bluetooth 5.4 · NFC', bio: 'In-display fingerprint', water: 'IP65', dims: '164.3 × 75.8 × 9.15 mm', weight: '220 g', os: 'OxygenOS 14 · Android 14' }),
  },
  'mba-m3': {
    tagline: 'Fifteen inches of Liquid Retina. Still impossibly thin.',
    desc: [
      'The M3 MacBook Air pairs a spacious 15.3-inch display with a fanless design, 18-hour battery and a six-speaker Spatial Audio system.',
      'Supports two external displays with the lid closed — ideal for creators and remote teams.',
    ],
    specs: laptop({ display: '15.3″ Liquid Retina, 2880 × 1864, 500 nits, P3 wide colour', chip: 'Apple M3 · 8-core CPU', gpu: '10-core GPU · hardware ray tracing', memory: '8 / 16 GB unified', storage: '256 / 512 GB SSD', battery: 'Up to 18 hours', ports: '2× Thunderbolt / USB 4 · MagSafe 3 · 3.5 mm jack', keyboard: 'Magic Keyboard with Touch ID · backlit', camera: '1080p FaceTime HD', audio: 'Six speakers · Spatial Audio · 3-mic array', dims: '34.04 × 23.76 × 1.15 cm', weight: '1.51 kg', os: 'macOS Sonoma · upgradeable' }),
  },
  'mba-m2': {
    tagline: 'The laptop that redefined thin and light.',
    desc: [
      'M2 performance, a 13.6-inch Liquid Retina display, MagSafe charging and 18 hours of battery life — all in a 1.24 kg aluminium unibody.',
      'Our editor’s pick for students and professionals alike; every unit comes with a verified SSD health report and full keyboard sweep.',
    ],
    specs: laptop({ display: '13.6″ Liquid Retina, 2560 × 1664, 500 nits, P3 wide colour', chip: 'Apple M2 · 8-core CPU', gpu: '8 / 10-core GPU', memory: '8 / 16 GB unified', storage: '256 / 512 GB SSD', battery: 'Up to 18 hours', ports: '2× Thunderbolt / USB 4 · MagSafe 3 · 3.5 mm jack', keyboard: 'Magic Keyboard with Touch ID · backlit', camera: '1080p FaceTime HD', audio: 'Four speakers · Spatial Audio', dims: '30.41 × 21.5 × 1.13 cm', weight: '1.24 kg', os: 'macOS Sonoma · upgradeable' }),
  },
  mbp14: {
    tagline: 'Pro-level power, mini-LED brilliance.',
    desc: [
      'The M1 Pro chip, a 120Hz Liquid Retina XDR display with 1,000 nits sustained brightness, and a full set of ports including HDMI and SDXC.',
      'Handles 4K video editing, Xcode builds and heavy multitasking without breaking a sweat.',
    ],
    specs: laptop({ display: '14.2″ Liquid Retina XDR mini-LED, 3024 × 1964, 1000 nits sustained, ProMotion 120Hz', chip: 'Apple M1 Pro · 8 / 10-core CPU', gpu: '14 / 16-core GPU', memory: '16 / 32 GB unified', storage: '512 GB / 1 TB SSD', battery: 'Up to 17 hours', ports: '3× Thunderbolt 4 · HDMI · SDXC · MagSafe 3 · 3.5 mm jack', keyboard: 'Magic Keyboard with Touch ID · backlit', camera: '1080p FaceTime HD', audio: 'Six speakers · Spatial Audio · studio mics', dims: '31.26 × 22.12 × 1.55 cm', weight: '1.6 kg', os: 'macOS Sonoma · upgradeable' }),
  },
  xps13: {
    tagline: 'A stunning 3.5K OLED in a minimalist shell.',
    desc: [
      'Edge-to-edge glass trackpad, a seamless capacitive function row and a 13th-gen Core i7 make the XPS 13 Plus a design statement that performs.',
      'Windows 11 with Dell’s premium build quality — at a 45% saving over new.',
    ],
    specs: laptop({ display: '13.4″ 3.5K OLED touch, 3456 × 2160, 400 nits, DisplayHDR 500', chip: 'Intel Core i7-1360P · 12 cores', gpu: 'Intel Iris Xe', memory: '16 / 32 GB LPDDR5', storage: '512 GB / 1 TB NVMe SSD', battery: 'Up to 10 hours', ports: '2× Thunderbolt 4 (USB-C)', keyboard: 'Zero-lattice backlit · capacitive function row · fingerprint', camera: '720p HD · Windows Hello IR', audio: 'Quad speakers · Waves MaxxAudio', dims: '29.5 × 19.9 × 1.5 cm', weight: '1.26 kg', os: 'Windows 11 Home' }),
  },
  x1c: {
    tagline: 'The business legend, lighter than ever.',
    desc: [
      'At 1.12 kg with a 14-inch 16:10 display, a legendary keyboard and MIL-STD durability, the X1 Carbon is built for a life on the move.',
      'Fingerprint reader, IR camera and Thunderbolt 4 — enterprise security without the enterprise price.',
    ],
    specs: laptop({ display: '14″ WUXGA IPS, 1920 × 1200, 400 nits, low blue light', chip: 'Intel Core i7-1260P · 12 cores', gpu: 'Intel Iris Xe', memory: '16 GB LPDDR5', storage: '512 GB / 1 TB NVMe SSD', battery: 'Up to 12 hours · Rapid Charge', ports: '2× Thunderbolt 4 · 2× USB-A · HDMI 2.0b · 3.5 mm jack', keyboard: 'ThinkPad backlit · TrackPoint · fingerprint', camera: '1080p · IR Windows Hello · privacy shutter', audio: 'Dolby Atmos speakers · 360° mics', dims: '31.5 × 22.2 × 1.49 cm', weight: '1.12 kg', os: 'Windows 11 Pro' }),
  },
  ipadpro11: {
    tagline: 'M2 power in the most portable Pro.',
    desc: [
      'ProMotion 120Hz, Apple Pencil hover, Thunderbolt and a LiDAR scanner. The 11-inch iPad Pro is a laptop replacement that fits in one hand.',
      'Pairs with Magic Keyboard and Apple Pencil 2 (sold separately).',
    ],
    specs: tablet({ display: '11″ Liquid Retina, 2388 × 1668, ProMotion 120Hz, 600 nits', chip: 'Apple M2 · 8-core CPU · 10-core GPU', ram: '8 GB', storage: '128 / 256 / 512 GB', rear: '12 MP wide · 10 MP ultra-wide · LiDAR', front: '12 MP ultra-wide · Center Stage', battery: 'Up to 10 hours', port: 'USB-C with Thunderbolt / USB 4', pencil: 'Apple Pencil 2 · Magic Keyboard', bio: 'Face ID', dims: '24.76 × 17.85 × 0.59 cm', weight: '466 g', os: 'iPadOS 17 · upgradeable' }),
  },
  'ipad-air': {
    tagline: 'M1 performance in a light, colourful design.',
    desc: [
      'The iPad Air brings the M1 chip, a 10.9-inch Liquid Retina display and Center Stage front camera to a thin, all-screen body in five colours.',
      'Supports Apple Pencil 2 and Magic Keyboard — great for notes, sketches and streaming.',
    ],
    specs: tablet({ display: '10.9″ Liquid Retina, 2360 × 1640, 500 nits, True Tone', chip: 'Apple M1 · 8-core CPU · 8-core GPU', ram: '8 GB', storage: '64 / 256 GB', rear: '12 MP wide', front: '12 MP ultra-wide · Center Stage', battery: 'Up to 10 hours', port: 'USB-C (USB 3.1 Gen 2)', pencil: 'Apple Pencil 2 · Magic Keyboard', bio: 'Touch ID (top button)', dims: '24.76 × 17.85 × 0.61 cm', weight: '461 g', os: 'iPadOS 17 · upgradeable' }),
  },
  ipad10: {
    tagline: 'All-screen design, now with USB-C.',
    desc: [
      'The 10th-gen iPad features a 10.9-inch Liquid Retina display, a landscape front camera built for video calls and the A14 Bionic chip.',
      'The best-value iPad for students and families.',
    ],
    specs: tablet({ display: '10.9″ Liquid Retina, 2360 × 1640, 500 nits, True Tone', chip: 'A14 Bionic · 6-core CPU', ram: '4 GB', storage: '64 / 256 GB', rear: '12 MP wide', front: '12 MP landscape ultra-wide · Center Stage', battery: 'Up to 10 hours', port: 'USB-C (USB 2)', pencil: 'Apple Pencil (1st gen, USB-C adapter) · Magic Keyboard Folio', bio: 'Touch ID (top button)', dims: '24.86 × 17.95 × 0.7 cm', weight: '477 g', os: 'iPadOS 17 · upgradeable' }),
  },
  tabs9: {
    tagline: 'A Dynamic AMOLED canvas with the S Pen included.',
    desc: [
      'An 11-inch 120Hz AMOLED display, Snapdragon 8 Gen 2 and IP68 water resistance. The S Pen comes in the box and attaches magnetically.',
      'DeX mode turns it into a desktop with a keyboard and mouse.',
    ],
    specs: tablet({ display: '11″ Dynamic AMOLED 2X, 2560 × 1600, 120Hz, HDR10+', chip: 'Snapdragon 8 Gen 2 for Galaxy', ram: '8 / 12 GB', storage: '128 / 256 GB · microSD up to 1 TB', rear: '13 MP autofocus', front: '12 MP ultra-wide', battery: '8,400 mAh · 45W fast charging', port: 'USB-C 3.2', pencil: 'S Pen included (IP68)', bio: 'In-display fingerprint', dims: '25.4 × 16.5 × 0.59 cm', weight: '498 g', os: 'Android 14 · One UI 6' }),
    box: ['Tablet', 'S Pen', 'USB-C cable', 'Reneoo certification report', 'Warranty card'],
  },
  awu2: {
    tagline: 'Built for the extreme. Recertified for every day.',
    desc: [
      'A 49 mm titanium case, the brightest Apple display ever at 3,000 nits, precision dual-frequency GPS and up to 72 hours in Low Power Mode.',
      'Depth gauge, 100 m water resistance and cellular connectivity included.',
    ],
    specs: watch({ size: '49 mm aerospace-grade titanium', display: 'Always-On Retina LTPO OLED · 3000 nits · sapphire crystal', chip: 'S9 SiP · 64-bit dual-core · Double Tap', sensors: 'ECG · blood oxygen · temperature · depth gauge · water temperature · 3-axis gyro · high-g accelerometer', battery: 'Up to 36 h · 72 h Low Power Mode', water: '100 m · EN13319 · IP6X dust', conn: 'Precision dual-frequency GPS · LTE · Wi-Fi · Bluetooth 5.3 · NFC', weight: '61.4 g', os: 'watchOS 10 · upgradeable' }),
    box: ['Watch', 'Alpine Loop / Ocean Band', 'Magnetic fast-charging cable', 'Reneoo certification report', 'Warranty card'],
  },
  aw9: {
    tagline: 'Brighter, smarter and Double Tap.',
    desc: [
      'The S9 SiP enables on-device Siri and the Double Tap gesture, while the Always-On Retina display reaches 2,000 nits.',
      'ECG, blood oxygen and temperature sensing — all verified in our lab.',
    ],
    specs: watch({ size: '41 mm / 45 mm aluminium', display: 'Always-On Retina LTPO OLED · 2000 nits · Ion-X glass', chip: 'S9 SiP · 64-bit dual-core · Double Tap', sensors: 'ECG · blood oxygen · temperature · 3-axis gyro · accelerometer · compass · altimeter', battery: 'Up to 18 h · 36 h Low Power Mode', water: '50 m (WR50) · IP6X dust', conn: 'GPS · Wi-Fi · Bluetooth 5.3 · NFC', weight: '31.9 g (41 mm) · 38.7 g (45 mm)', os: 'watchOS 10 · upgradeable' }),
  },
  gw6: {
    tagline: 'Sleep coaching and heart health on your wrist.',
    desc: [
      'A larger, brighter sapphire-crystal display, advanced sleep tracking and body composition analysis with up to 40 hours of battery life.',
      'Works with any Android phone; best with Galaxy.',
    ],
    specs: watch({ size: '40 mm / 44 mm aluminium', display: 'Super AMOLED · sapphire crystal · Always-On', chip: 'Exynos W930 dual-core · 2 GB RAM · 16 GB storage', sensors: 'Samsung BioActive (HR · ECG · BIA) · temperature · gyro · barometer', battery: 'Up to 40 hours · WPC fast charging', water: '5 ATM · IP68 · MIL-STD-810H', conn: 'GPS · Wi-Fi · Bluetooth 5.3 · NFC', weight: '28.7 g (40 mm) · 33.3 g (44 mm)', os: 'Wear OS 4 · One UI Watch 5' }),
  },
  app2: {
    tagline: 'Adaptive Audio. Twice the noise cancelling.',
    desc: [
      'The H2 chip delivers up to 2× the Active Noise Cancellation of the original, plus Adaptive Audio and Conversation Awareness. USB-C case with Precision Finding.',
      'Ear tips are replaced with a sealed new set on every unit.',
    ],
    specs: buds({ chip: 'Apple H2', anc: 'Adaptive ANC · Transparency · Conversation Awareness', audio: 'Personalised Spatial Audio · dynamic head tracking · Adaptive EQ', battery: 'Up to 6 h (ANC on) · 30 h with case', charging: 'USB-C · MagSafe · Qi · Apple Watch charger', water: 'IP54 (buds and case)', conn: 'Bluetooth 5.3 · Find My with Precision Finding', weight: '5.3 g per bud · 50.8 g case' }),
  },
  apmax: {
    tagline: 'High-fidelity audio, computational sound.',
    desc: [
      'Custom 40 mm drivers, computational audio and industry-leading ANC inside a stainless-steel and knit-mesh design that lasts 20 hours.',
      'Includes the Smart Case and Lightning cable.',
    ],
    specs: headphones({ driver: '40 mm Apple-designed dynamic driver · dual H1 chips', anc: 'Active Noise Cancellation · Transparency', battery: 'Up to 20 hours (ANC on)', charging: 'Lightning · 5 min = 1.5 h', controls: 'Digital Crown · noise control button · on-head detection', conn: 'Bluetooth 5.0 · automatic switching · Spatial Audio', weight: '384.8 g' }),
    box: ['Headphones', 'Smart Case', 'Lightning to USB-C cable', 'Reneoo certification report', 'Warranty card'],
  },
  xm5: {
    tagline: 'The gold standard in noise cancelling.',
    desc: [
      'Eight microphones and two processors deliver Sony’s best noise cancelling ever, with 30-hour battery and a three-minute quick charge for three hours of play.',
      'Multipoint connection, Speak-to-Chat and LDAC hi-res support.',
    ],
    specs: headphones({ driver: '30 mm carbon-fibre composite driver', anc: 'Integrated Processor V1 + HD NC QN1 · 8 mics · Auto NC Optimizer', battery: 'Up to 30 h (ANC on) · 40 h off', charging: 'USB-C · 3 min = 3 h', controls: 'Touch panel · Speak-to-Chat · wear detection', conn: 'Bluetooth 5.2 · LDAC · multipoint · 3.5 mm wired', weight: '250 g' }),
  },
  gbp2: {
    tagline: 'Hi-Fi sound in a tiny, comfortable fit.',
    desc: [
      '24-bit Hi-Fi audio, intelligent ANC and 360 Audio with head tracking, in buds 15% smaller than before.',
      'Currently sold out — save to your wishlist and we’ll restock soon.',
    ],
    specs: buds({ chip: 'Samsung custom · 24-bit Hi-Fi', anc: 'Intelligent ANC · Ambient sound · Voice Detect', audio: '2-way (10 mm woofer + 5.3 mm tweeter) · 360 Audio', battery: 'Up to 5 h (ANC on) · 18 h with case', charging: 'USB-C · Qi wireless', water: 'IPX7', conn: 'Bluetooth 5.3 · Auto Switch · SmartThings Find', weight: '5.5 g per bud · 43.4 g case' }),
  },
};

export function detailFor(p: Product): Detail {
  const d = D[p.id];

  // Dynamic box contents
  let box: string[] = [];
  if (Array.isArray(p.box) && p.box.length > 0) {
    box = p.box;
  } else if (typeof (p as any).box === 'string' && (p as any).box.trim()) {
    try {
      const parsed = JSON.parse((p as any).box);
      box = Array.isArray(parsed) ? parsed : [(p as any).box];
    } catch {
      box = (p as any).box.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean);
    }
  } else {
    box =
      d?.box ??
      (p.kind === 'phone' && LIGHTNING.has(p.id)
        ? BOX.phone.map((x) => (x === 'USB-C charging cable' ? 'USB-C to Lightning cable' : x))
        : (BOX[p.kind] || BOX.phone));
  }

  // Dynamic tagline
  const tagline = p.tagline?.trim() || d?.tagline || `${p.name} — Certified Refurbished Flagship.`;

  // Dynamic description paragraphs
  let desc: string[] = [];
  if (p.description && typeof p.description === 'string' && p.description.trim()) {
    desc = p.description.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  } else if (Array.isArray(p.description) && (p.description as any).length > 0) {
    desc = p.description as any;
  } else if (d?.desc && d.desc.length > 0) {
    desc = d.desc;
  } else {
    desc = [
      `${p.name} certified refurbished by Reneoo Lab. Powered by ${p.chip || 'advanced flagship silicon'} and inspected to perform like new.`,
      `Every unit passes our strict 40-point diagnostics, including battery health verification, full sensor check, and genuine parts inspection. Backed by our ${p.warranty || 12}-month replacement warranty.`,
    ];
  }

  // Dynamic specs groups
  let specs: SpecGroup[] = [];
  if (p.specs && Array.isArray(p.specs) && p.specs.length > 0) {
    specs = p.specs;
  } else if (d?.specs && d.specs.length > 0) {
    specs = d.specs;
  } else {
    const displayFeat = p.features.find((f) => /display|oled|120hz|screen|retina/i.test(f)) || 'Pro-grade high refresh panel';
    const chargeFeat = p.features.find((f) => /charging|usb|magsafe|fast/i.test(f)) || 'Fast charging & intelligent power management';
    const osName =
      p.brand === 'Apple'
        ? p.kind === 'laptop'
          ? 'macOS Sonoma · upgradeable'
          : p.kind === 'tablet'
            ? 'iPadOS · upgradeable'
            : 'iOS 18 · upgradeable'
        : 'Android 14 / One UI · latest updates';

    specs = [
      {
        group: 'Performance',
        rows: [
          ['Processor', p.chip || 'High-performance chipset'],
          ['Configurations', p.storages.map((s) => s.label).join(' · ')],
          ['Operating System', osName],
        ],
      },
      {
        group: 'Display',
        rows: [
          ['Display Tech', displayFeat],
          ['Calibration', 'True-tone colour calibrated · Flawless digitizer'],
        ],
      },
      {
        group: 'Battery & charging',
        rows: [
          ['Battery health', `${p.battery || 95}% Verified Capacity`],
          ['Charging', chargeFeat],
        ],
      },
      {
        group: 'Connectivity & security',
        rows: [
          ['Network', p.features.find((f) => /5g/i.test(f)) ? '5G · LTE · Wi-Fi · Bluetooth' : 'Wi-Fi · Bluetooth · GPS'],
          ['Biometrics & Security', p.features.find((f) => /face id|fingerprint|touch id/i.test(f)) || 'Secure Biometric Authentication'],
        ],
      },
      {
        group: 'Certification & warranty',
        rows: [
          ['Diagnostics', '40-Point Reneoo Lab Certification (Passed)'],
          ['Warranty', `${p.warranty || 12} Months Replacement Warranty`],
        ],
      },
    ];
  }

  return {
    tagline,
    desc,
    specs,
    box,
  };
}

/* ------------------------------------------------------------ inspection report */
export interface InspItem {
  name: string;
  result: string;
  warn?: boolean;
}
export interface InspGroup {
  group: string;
  items: InspItem[];
}

const COSMETIC: Record<GradeId, string> = { 'like-new': 'Flawless', excellent: 'Micro marks', good: 'Light wear' };

export function inspectionFor(p: Product, grade: GradeId): InspGroup[] {
  const cycles = 60 + (hash(p.id) % 240);
  const ok = (name: string, result = 'Pass'): InspItem => ({ name, result });
  const cos = (name: string): InspItem => ({ name, result: COSMETIC[grade], warn: grade === 'good' });
  const bat = [
    ok('Battery health', `${p.battery}%`),
    ok('Cycle count', `${cycles} cycles`),
    ok('Charge curve under load', 'Optimal'),
    ok('Thermal performance', 'Normal'),
  ];
  const bio = p.features.includes('Face ID') ? 'Face ID' : p.features.includes('Touch ID') ? 'Touch ID' : 'Fingerprint sensor';
  const tele = p.features.includes('Telephoto camera') ? 'Telephoto camera' : 'Night mode & HDR';
  const ident = (lock: string) => [
    ok('Serial & model match', 'Verified'),
    ok(lock, 'Removed'),
    ok('Original parts', 'Genuine'),
  ];

  switch (p.kind) {
    case 'phone':
      return [
        { group: 'Identity & security', items: [ok('IMEI blacklist check', 'Clean'), ok('Activation lock (iCloud / FRP)', 'Removed'), ok('Carrier lock', 'Unlocked'), ok('Serial & model match', 'Verified'), ok('Original parts', 'Genuine')] },
        { group: 'Battery', items: bat },
        { group: 'Display', items: [ok('Dead / stuck pixels', '0 found'), ok('Burn-in & image retention', 'None'), ok('Brightness & uniformity'), ok('Colour calibration / True Tone'), ok('Multi-touch (10-point)'), ok('Oleophobic coating')] },
        { group: 'Cameras', items: [ok('Main camera'), ok('Ultra-wide camera'), ok(tele), ok('Front camera'), ok('Flash & stabilisation')] },
        { group: 'Sensors', items: [ok(bio), ok('Gyroscope & accelerometer'), ok('Proximity sensor'), ok('Ambient light sensor'), ok('Compass'), ok('Barometer')] },
        { group: 'Audio', items: [ok('Earpiece'), ok('Loudspeaker'), ok('Microphones (×3)'), ok('Haptic engine')] },
        { group: 'Connectivity', items: [ok('Wi-Fi'), ok('Bluetooth'), ok('5G / LTE signal'), ok('GPS lock'), ok('NFC')] },
        { group: 'Ports & buttons', items: [ok('Charging port & data'), ok('Wireless charging'), ok('Buttons & switch')] },
        { group: 'Cosmetic & seals', items: [cos('Frame & back glass'), ok('Water-resistance seals', 'Intact')] },
      ];
    case 'laptop':
      return [
        { group: 'Identity & firmware', items: [...ident('Activation lock / BIOS password'), ok('Firmware & OS', 'Latest')] },
        { group: 'Battery & power', items: [...bat, ok('Charger & cable')] },
        { group: 'Display', items: [ok('Dead / stuck pixels', '0 found'), ok('Backlight uniformity'), ok('Peak brightness'), ok('Colour calibration'), ok('Hinge tension'), ok('Lid sensor')] },
        { group: 'Input', items: [ok('All keys (full sweep)'), ok('Keyboard backlight'), ok('Trackpad & gestures'), ok(p.features.includes('Touch ID') ? 'Touch ID' : 'Fingerprint reader'), ok('Function row')] },
        { group: 'Internals', items: [ok('CPU stress test'), ok('GPU benchmark'), ok('Memory test'), ok('SSD health (SMART)', `${97 + (hash(p.id) % 3)}%`), ok('Storage speed'), ok('Logic board inspection')] },
        { group: 'Audio & camera', items: [ok('Speakers'), ok('Microphones'), ok('Webcam'), ok('Headphone jack')] },
        { group: 'Connectivity', items: [ok('Wi-Fi'), ok('Bluetooth'), ok('Thunderbolt / USB-C ports'), ok('HDMI / card reader'), ok('Charging port')] },
        { group: 'Cosmetic', items: [cos('Lid'), cos('Base & feet'), cos('Palm rest'), ok('Screen bezel'), ok('Ports & edges')] },
      ];
    case 'tablet':
      return [
        { group: 'Identity & firmware', items: [...ident('Activation lock'), ok('Firmware & OS', 'Latest')] },
        { group: 'Battery', items: bat },
        { group: 'Display', items: [ok('Dead / stuck pixels', '0 found'), ok('Burn-in & image retention', 'None'), ok('Brightness & uniformity'), ok('Colour calibration'), ok('Multi-touch (10-point)'), ok('Pencil latency & pressure'), ok('Oleophobic coating')] },
        { group: 'Cameras', items: [ok('Rear camera'), ok('Front camera'), ok('Autofocus'), ok('Video recording')] },
        { group: 'Sensors', items: [ok(bio), ok('Gyroscope & accelerometer'), ok('Ambient light sensor'), ok('Compass'), ok('Barometer')] },
        { group: 'Audio', items: [ok('Top speakers'), ok('Bottom speakers'), ok('Microphones'), ok('Volume & balance')] },
        { group: 'Connectivity', items: [ok('Wi-Fi'), ok('Bluetooth'), ok('Cellular / eSIM'), ok('GPS lock'), ok('Pencil pairing')] },
        { group: 'Ports & accessories', items: [ok('USB-C port & data'), ok('Smart Connector'), ok('Buttons'), ok('Magnetic attach')] },
        { group: 'Cosmetic', items: [cos('Back & frame'), cos('Screen glass'), ok('Edges & corners')] },
      ];
    case 'watch':
      return [
        { group: 'Identity', items: ident('Activation lock') },
        { group: 'Battery', items: bat },
        { group: 'Display', items: [ok('Dead / stuck pixels', '0 found'), ok('Peak brightness'), ok('Always-On mode'), ok('Touch response'), ok('Crystal clarity')] },
        { group: 'Health sensors', items: [ok('Heart rate'), ok('ECG'), ok('Blood oxygen'), ok('Temperature'), ok('Gyroscope & accelerometer'), ok('Compass'), ok('Altimeter')] },
        { group: 'Audio & haptics', items: [ok('Speaker'), ok('Microphone'), ok('Taptic engine')] },
        { group: 'Connectivity', items: [ok('GPS lock'), ok('Bluetooth'), ok('Wi-Fi'), ok('NFC / cellular')] },
        { group: 'Controls', items: [ok('Digital Crown'), ok('Side button')] },
        { group: 'Cosmetic & seals', items: [cos('Case & crystal'), ok('Water-resistance seals', 'Intact')] },
      ];
    case 'buds':
      return [
        { group: 'Identity', items: [ok('Serial & model match', 'Verified'), ok('Pairing lock', 'Removed')] },
        { group: 'Battery', items: [ok('Left bud', `${p.battery}%`), ok('Right bud', `${p.battery - 1}%`), ok('Charging case', `${p.battery + 1 > 100 ? 100 : p.battery + 1}%`), ok('Charging circuit')] },
        { group: 'Audio', items: [ok('Left driver'), ok('Right driver'), ok('Channel balance'), ok('Noise cancellation'), ok('Transparency mode'), ok('Microphones')] },
        { group: 'Sensors', items: [ok('In-ear detection'), ok('Touch / force sensor'), ok('Motion sensors'), ok('Spatial audio')] },
        { group: 'Connectivity', items: [ok('Bluetooth'), ok('Device switching'), ok('Find My / locate')] },
        { group: 'Case', items: [ok('Hinge'), ok('Lid magnet'), ok('Charging port')] },
        { group: 'Cosmetic', items: [cos('Earbuds'), cos('Case')] },
      ];
    default:
      return [
        { group: 'Identity', items: [ok('Serial & model match', 'Verified'), ok('Pairing lock', 'Removed')] },
        { group: 'Battery', items: [ok('Battery capacity', `${p.battery}%`), ok('Charging circuit'), ok('Standby drain', 'Normal')] },
        { group: 'Audio', items: [ok('Left driver'), ok('Right driver'), ok('Channel balance'), ok('Noise cancellation'), ok('Transparency mode'), ok('Microphones')] },
        { group: 'Controls', items: [ok('Buttons'), ok('Touch panel'), ok('Wear detection'), ok('Volume control')] },
        { group: 'Connectivity', items: [ok('Bluetooth'), ok('Multipoint'), ok('Wired input')] },
        { group: 'Mechanical', items: [ok('Headband'), ok('Hinges'), ok('Ear cushions', 'Replaced'), ok('Fold & swivel')] },
        { group: 'Cosmetic', items: [cos('Ear cups'), cos('Headband')] },
      ];
  }
}

/* ------------------------------------------------------------ reviews */
export interface Review {
  name: string;
  city: string;
  rating: number;
  date: string;
  text: string;
  grade: string;
}

const NAMES = ['Rafi Ahmed', 'Nusrat Jahan', 'Tanvir Hasan', 'Sadia Islam', 'Mehedi Hasan', 'Farhana Akter', 'Imran Hossain', 'Tasnim Rahman', 'Arif Chowdhury', 'Sumaiya Khan', 'Shakib Al Mamun', 'Priya Das'];
const CITIES = ['Dhaka', 'Chattogram', 'Sylhet', 'Khulna', 'Rajshahi', 'Gazipur', 'Narayanganj', 'Cumilla'];
const DATES = ['2 days ago', '1 week ago', '2 weeks ago', '3 weeks ago', '1 month ago', '2 months ago'];
const GRADE_NAMES = ['Like New', 'Excellent', 'Good'];

const TEXTS: Record<Kind, string[]> = {
  phone: [
    'Looked brand new out of the box — not a single scratch. Battery health matched the listing exactly. Saved a fortune compared to buying new.',
    'Second phone I’ve bought from Reneoo. The inspection report gave me confidence and the {name} has been flawless for three months.',
    'Delivery arrived in Dhaka the next morning. Cameras, biometrics, everything works perfectly. Only a tiny mark on the frame, exactly as described.',
    'Honestly better than I expected for a refurbished device. Packaging was premium and the warranty card was included.',
    'Great value. The only reason it’s not 5 stars is the cable wasn’t original — but support sent one for free within two days.',
  ],
  laptop: [
    'Keyboard, trackpad and screen are perfect. Battery cycle count was even lower than advertised. Feels like a new machine.',
    'Bought the {name} for university. Fast, silent and the SSD health report was a nice touch.',
    'Compared prices everywhere — Reneoo was cheapest and the condition grade was accurate.',
    'Minor scuff under the base as described in the Good grade. Otherwise immaculate and blazing fast.',
    'Support helped me migrate my data from my old laptop. Above and beyond.',
  ],
  tablet: [
    'My daughter uses the {name} for school. Screen is flawless and the Pencil pairs instantly.',
    'Perfect for streaming and reading. Battery lasts days. Zero complaints.',
    'Arrived well packed with a charger included. Exactly as described.',
    'Looks and feels brand new. Biometrics work perfectly every time.',
  ],
  watch: [
    'Battery health as promised and the strap was brand new. Love it.',
    'Pairing was instant and all sensors work. You genuinely can’t tell it’s refurbished.',
    'Great price for the {name}. They even applied a screen protector for free.',
  ],
  buds: [
    'New ear tips and the case looks new. Noise cancelling on the {name} is incredible.',
    'Paired instantly, battery lasts all day. Half the price of a new pair.',
    'Minor scuff on the case, as described. Sound is perfect.',
  ],
  headphones: [
    'Ear cushions were replaced and they sound amazing. Blocks out Dhaka traffic completely.',
    'Comfortable for long flights. Battery life exactly as advertised.',
    'Great condition, included the case and both cables.',
  ],
};

export function reviewsFor(p: Product): Review[] {
  const h = hash(p.id);
  const pool = TEXTS[p.kind];
  const n = Math.min(3, pool.length);
  return Array.from({ length: n }, (_, i) => ({
    name: NAMES[(h + i * 5) % NAMES.length],
    city: CITIES[(h + i * 3) % CITIES.length],
    rating: (h + i) % 4 === 0 ? 4 : 5,
    date: DATES[(h + i * 2) % DATES.length],
    text: pool[(h + i) % pool.length].replace('{name}', p.name),
    grade: GRADE_NAMES[(h + i) % 3],
  }));
}

export function ratingSplit(r: number): number[] {
  const five = Math.round(Math.min(92, Math.max(40, (r - 4) * 100 + 5)));
  const four = Math.round((100 - five) * 0.68);
  const three = Math.round((100 - five - four) * 0.6);
  const two = Math.round((100 - five - four - three) * 0.5);
  const one = Math.max(0, 100 - five - four - three - two);
  return [five, four, three, two, one];
}
