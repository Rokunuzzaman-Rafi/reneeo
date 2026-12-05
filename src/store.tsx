'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  DELIVERY_FEE,
  FREE_DELIVERY_AT,
  GRADES,
  PRODUCTS,
  priceFor,
  roundPrice,
  type GradeId,
  type Kind,
  type Tone,
} from './data';

/* ------------------------------------------------------------ types */
export interface Address {
  id: string;
  label: string;
  name: string;
  phone: string;
  line1: string;
  area: string;
  city: string;
  isDefault: boolean;
}
export interface Prefs {
  payment: string;
  notifyEmail: boolean;
  notifySms: boolean;
  notifyWhatsapp: boolean;
  newsletter: boolean;
  twoFactor: boolean;
}
export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  joined: string;
  dob: string;
  avatar?: string;
  addresses: Address[];
  prefs: Prefs;
}
interface StoredUser extends User {
  pw: string;
}
export interface OrderItem {
  productId: string;
  name: string;
  kind: Kind;
  tone: Tone;
  grade: string;
  variant: string;
  qty: number;
  unit: number;
  price: number;
  retail: number;
  plan: boolean;
  warranty: number;
  co2: number;
}
export interface ShipTo {
  name: string;
  phone: string;
  email?: string;
  line1: string;
  area: string;
  city: string;
}
export interface Order {
  id: string;
  userId: string;
  placedAt: string;
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  total: number;
  payment: string;
  address: ShipTo;
  note?: string;
  cancelled?: boolean;
  /** Pre-orders: a deposit is paid now, the device is sourced and ships after `expectedAt`. */
  preorder?: boolean;
  deposit?: number;
  expectedAt?: string;
}
export interface Toast {
  msg: string;
  action?: { label: string; run: () => void };
}
export type Status = 'Pre-order' | 'Processing' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';

/* ------------------------------------------------------------ constants */
export const PAYMENTS = ['bKash', 'Nagad', 'Card (0% EMI)', 'Cash on delivery'];
export const CITIES = ['Dhaka', 'Chattogram', 'Sylhet', 'Khulna', 'Rajshahi', 'Barishal', 'Rangpur', 'Mymensingh', 'Gazipur', 'Narayanganj', 'Cumilla'];
export const DEMO = { email: 'demo@reneoo.com', pw: 'reneoo123' };
export const DEFAULT_PREFS: Prefs = {
  payment: 'bKash',
  notifyEmail: true,
  notifySms: true,
  notifyWhatsapp: true,
  newsletter: false,
  twoFactor: false,
};

/** Order progress is simulated from the order's age so the tracker moves on its own. */
export const STEPS: { label: string; after: number }[] = [
  { label: 'Order placed', after: 0 },
  { label: 'Confirmed', after: 2 * 60e3 },
  { label: 'Packed & inspected', after: 15 * 60e3 },
  { label: 'Out for delivery', after: 2 * 3600e3 },
  { label: 'Delivered', after: 24 * 3600e3 },
];
export const STATUS_STYLE: Record<Status, string> = {
  Processing: 'bg-amber-400/15 text-amber-300',
  Packed: 'bg-sky-400/15 text-sky-300',
  Shipped: 'bg-indigo-400/15 text-indigo-300',
  Delivered: 'bg-emerald-400/15 text-emerald-300',
  Cancelled: 'bg-white/10 text-zinc-400',
  'Pre-order': 'bg-fuchsia-400/15 text-fuchsia-300',
};
export const TIERS = [
  { name: 'Bronze', min: 0 },
  { name: 'Silver', min: 50000 },
  { name: 'Gold', min: 150000 },
  { name: 'Platinum', min: 400000 },
];

/* ------------------------------------------------------------ helpers */
/** Timeline origin: regular orders start when placed; pre-orders start when the device is expected in. */
export const orderBase = (o: Order) => new Date(o.preorder && o.expectedAt ? o.expectedAt : o.placedAt).getTime();
export const isReserved = (o: Order) => !!o.preorder && !o.cancelled && Date.now() < orderBase(o);

export function orderStep(o: Order) {
  if (isReserved(o)) return 0;
  const age = Date.now() - orderBase(o);
  let s = 0;
  STEPS.forEach((st, i) => {
    if (age >= st.after) s = i;
  });
  return s;
}
export function orderStatus(o: Order): Status {
  if (o.cancelled) return 'Cancelled';
  if (isReserved(o)) return 'Pre-order';
  const s = orderStep(o);
  return s >= 4 ? 'Delivered' : s === 3 ? 'Shipped' : s === 2 ? 'Packed' : 'Processing';
}
export const isActiveOrder = (o: Order) => {
  const s = orderStatus(o);
  return s !== 'Delivered' && s !== 'Cancelled';
};
export const etaOf = (o: Order) => new Date(orderBase(o) + (o.address.city === 'Dhaka' ? 1 : 3) * 864e5);
/** Money actually paid so far (pre-orders only count the deposit until they ship). */
export const paidOf = (o: Order) => (o.cancelled ? 0 : isReserved(o) ? (o.deposit ?? 0) : o.total);

/* ------------------------------------------------------------ pre-order rules */
export const depositFor = (price: number) => Math.max(1000, Math.round((price * 0.1) / 100) * 100);
export const sourcingDays = (soldOut: boolean): [number, number] => (soldOut ? [7, 14] : [1, 3]);

export function tierFor(spent: number) {
  let i = 0;
  TIERS.forEach((t, k) => {
    if (spent >= t.min) i = k;
  });
  const tier = TIERS[i];
  const next = TIERS[i + 1];
  const progress = next ? Math.min(100, Math.round(((spent - tier.min) / (next.min - tier.min)) * 100)) : 100;
  return { tier, next, progress };
}

export const fmtDate = (d: string | number | Date) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDateTime = (d: string | number | Date) =>
  new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const uid = () => Math.random().toString(36).slice(2, 10);
export const digits = (s: string) => s.replace(/\D/g, '');
/* Demo-only password obfuscation. A real deployment must use a backend with proper hashing. */
const hp = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return 'h' + h.toString(36);
};

export function mkItem(productId: string, gradeId: GradeId, storageIdx: number, tone: Tone, plan: boolean, qty: number): OrderItem | null {
  const p = PRODUCTS.find((x) => x.id === productId);
  if (!p) return null;
  const grade = GRADES.find((g) => g.id === gradeId) ?? GRADES[1];
  const { price, retail } = priceFor(p, storageIdx, grade);
  const unit = price + (plan ? roundPrice(price * 0.08) : 0);
  return {
    productId,
    name: p.name,
    kind: p.kind,
    tone,
    grade: grade.label,
    variant: p.storages[storageIdx]?.label ?? p.storages[0].label,
    qty,
    unit,
    price,
    retail,
    plan,
    warranty: p.warranty,
    co2: p.co2,
  };
}

/* ------------------------------------------------------------ persistence */
const K = { users: 'reneoo-users', orders: 'reneoo-orders', session: 'reneoo-session', seedV: 'reneoo-seed' };
/** Bump when the demo seed gains new sample orders so existing browsers pick them up. */
const SEED_V = 2;
function read<T>(k: string, fb: T): T {
  try {
    if (typeof window === 'undefined') return fb;
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fb;
  } catch {
    return fb;
  }
}
function write(k: string, v: unknown) {
  try {
    if (typeof window === 'undefined') return;
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

function seed(): { user: StoredUser; orders: Order[] } {
  const name = 'Ayesha Rahman';
  const phone = '01711 000000';
  const home: ShipTo = { name, phone, line1: 'House 12, Road 7A', area: 'Dhanmondi', city: 'Dhaka' };
  const user: StoredUser = {
    id: 'demo',
    name,
    email: DEMO.email,
    phone,
    joined: new Date(Date.now() - 420 * 864e5).toISOString(),
    dob: '1996-08-14',
    pw: hp(DEMO.pw),
    addresses: [
      { id: 'a1', label: 'Home', ...home, isDefault: true },
      { id: 'a2', label: 'Office', name, phone, line1: 'Level 9, Rupayan Tower, Plot 18', area: 'Gulshan 1', city: 'Dhaka', isDefault: false },
    ],
    prefs: { ...DEFAULT_PREFS },
  };
  const mk = (id: string, agoMs: number, items: (OrderItem | null)[], payment: string, extra: Partial<Order> = {}): Order => {
    const its = items.filter((x): x is OrderItem => !!x);
    const subtotal = its.reduce((s, i) => s + i.unit * i.qty, 0);
    const delivery = extra.preorder ? 0 : subtotal >= FREE_DELIVERY_AT ? 0 : DELIVERY_FEE;
    return {
      id,
      userId: 'demo',
      placedAt: new Date(Date.now() - agoMs).toISOString(),
      items: its,
      subtotal,
      delivery,
      total: subtotal + delivery,
      payment,
      address: home,
      ...extra,
    };
  };
  const pre = mkItem('ip12', 'excellent', 1, 'blue', false, 1);
  const preDeposit = depositFor(pre?.unit ?? 0);
  return {
    user,
    orders: [
      mk('RO-284113', 40 * 864e5, [mkItem('ip14pro', 'excellent', 1, 'purple', false, 1), mkItem('app2', 'excellent', 0, 'silver', false, 1)], 'bKash'),
      mk('RO-291877', 12 * 864e5, [mkItem('mba-m2', 'like-new', 2, 'midnight', true, 1)], 'Card (0% EMI)'),
      mk('RO-288420', 25 * 864e5, [mkItem('tabs9', 'like-new', 0, 'black', false, 1)], 'bKash', { cancelled: true }),
      mk('RO-302415', 3 * 3600e3, [mkItem('aw9', 'excellent', 1, 'starlight', false, 1)], 'Cash on delivery'),
      mk('RO-305188', 20 * 60e3, [mkItem('xm5', 'excellent', 0, 'black', false, 1)], 'Nagad'),
      mk('RP-310442', 2 * 864e5, [pre], `bKash · ৳${preDeposit.toLocaleString('en-IN')} deposit`, {
        preorder: true,
        deposit: preDeposit,
        expectedAt: new Date(Date.now() + 8 * 864e5).toISOString(),
      }),
    ],
  };
}

let cache: { users: StoredUser[]; orders: Order[] } | null = null;
function db() {
  if (cache) return cache;
  let users = read<StoredUser[]>(K.users, []);
  let orders = read<Order[]>(K.orders, []);
  const v = read<number>(K.seedV, 0);
  if (!users.some((u) => u.id === 'demo')) {
    const s = seed();
    users = [...users, s.user];
    orders = [...orders.filter((o) => o.userId !== 'demo'), ...s.orders];
  } else if (v < SEED_V) {
    const have = new Set(orders.map((o) => o.id));
    orders = [...orders, ...seed().orders.filter((o) => !have.has(o.id))];
  }
  write(K.users, users);
  write(K.orders, orders);
  write(K.seedV, SEED_V);
  cache = { users, orders };
  return cache;
}

const strip = (u: StoredUser): User => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  joined: u.joined,
  dob: u.dob,
  avatar: u.avatar,
  addresses: u.addresses,
  prefs: u.prefs,
});

/* ------------------------------------------------------------ context */
interface Store {
  user: User | null;
  orders: Order[];
  toast: Toast | null;
  notify: (msg: string | null, action?: Toast['action']) => void;
  login: (email: string, pw: string) => string | null;
  signup: (d: { name: string; email: string; phone: string; pw: string }) => string | null;
  logout: () => void;
  updateUser: (patch: Partial<Omit<User, 'id'>>) => string | null;
  changePassword: (cur: string, nw: string) => string | null;
  deleteAccount: () => void;
  placeOrder: (input: {
    items: OrderItem[];
    payment: string;
    address: ShipTo;
    delivery: number;
    note?: string;
    preorder?: { deposit: number; expectedAt: string };
  }) => Order;
  cancelOrder: (id: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<StoredUser[]>(() => db().users);
  const [orders, setOrders] = useState<Order[]>(() => db().orders);
  const [sessionId, setSessionId] = useState<string | null>(() => read<string | null>(K.session, null));
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef(0);

  useEffect(() => write(K.users, users), [users]);
  useEffect(() => write(K.orders, orders), [orders]);
  useEffect(() => write(K.session, sessionId), [sessionId]);

  const notify = useCallback<Store['notify']>((msg, action) => {
    window.clearTimeout(timer.current);
    if (!msg) {
      setToast(null);
      return;
    }
    setToast({ msg, action });
    timer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const user = useMemo(() => {
    const u = users.find((x) => x.id === sessionId);
    return u ? strip(u) : null;
  }, [users, sessionId]);

  const myOrders = useMemo(
    () => (user ? orders.filter((o) => o.userId === user.id).sort((a, b) => b.placedAt.localeCompare(a.placedAt)) : []),
    [orders, user],
  );

  /* guest orders placed with the same phone number get attached on login / signup */
  const claim = (u: StoredUser) => {
    const d = digits(u.phone);
    if (!d) return;
    setOrders((os) => os.map((o) => (o.userId === 'guest' && digits(o.address.phone) === d ? { ...o, userId: u.id } : o)));
  };

  const login: Store['login'] = (email, pw) => {
    const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u) return 'No account found with that email.';
    if (u.pw !== hp(pw)) return 'Incorrect password. Please try again.';
    setSessionId(u.id);
    claim(u);
    notify(`Welcome back, ${u.name.split(' ')[0]}!`);
    return null;
  };

  const signup: Store['signup'] = ({ name, email, phone, pw }) => {
    const e = email.trim().toLowerCase();
    if (name.trim().length < 2) return 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(e)) return 'Please enter a valid email address.';
    if (digits(phone).length < 10) return 'Please enter a valid phone number.';
    if (pw.length < 6) return 'Password must be at least 6 characters.';
    if (users.some((x) => x.email.toLowerCase() === e)) return 'An account with this email already exists. Try logging in.';
    const u: StoredUser = {
      id: uid(),
      name: name.trim(),
      email: e,
      phone: phone.trim(),
      joined: new Date().toISOString(),
      dob: '',
      addresses: [],
      prefs: { ...DEFAULT_PREFS },
      pw: hp(pw),
    };
    setUsers((us) => [...us, u]);
    setSessionId(u.id);
    claim(u);
    notify(`Welcome to Reneoo, ${u.name.split(' ')[0]}!`);
    return null;
  };

  const logout = () => {
    setSessionId(null);
    notify('You’ve been logged out');
  };

  const updateUser: Store['updateUser'] = (patch) => {
    if (!sessionId) return 'Not logged in.';
    const e = patch.email?.trim().toLowerCase();
    if (e && users.some((u) => u.id !== sessionId && u.email.toLowerCase() === e)) return 'That email is already in use.';
    setUsers((us) => us.map((u) => (u.id === sessionId ? { ...u, ...patch, ...(e ? { email: e } : {}) } : u)));

    // Persist profile changes and avatar to database
    try {
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/users/${sessionId}/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(patch.name ? { name: patch.name } : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
          ...(patch.dob !== undefined ? { dob: patch.dob } : {}),
          ...(patch.avatar !== undefined ? { avatar: patch.avatar } : {}),
        }),
      }).catch(() => {
        /* silent network fallback */
      });
    } catch {
      /* silent */
    }

    return null;
  };

  const changePassword: Store['changePassword'] = (cur, nw) => {
    const u = users.find((x) => x.id === sessionId);
    if (!u) return 'Not logged in.';
    if (u.pw !== hp(cur)) return 'Your current password is incorrect.';
    if (nw.length < 6) return 'New password must be at least 6 characters.';
    setUsers((us) => us.map((x) => (x.id === u.id ? { ...x, pw: hp(nw) } : x)));
    return null;
  };

  const deleteAccount = () => {
    const id = sessionId;
    setUsers((us) => us.filter((u) => u.id !== id));
    setOrders((os) => os.filter((o) => o.userId !== id));
    setSessionId(null);
  };

  const placeOrder: Store['placeOrder'] = ({ items, payment, address, delivery, note, preorder }) => {
    const subtotal = items.reduce((s, i) => s + i.unit * i.qty, 0);
    const o: Order = {
      id: `${preorder ? 'RP' : 'RO'}-${100000 + Math.floor(Math.random() * 899999)}`,
      userId: sessionId ?? 'guest',
      placedAt: new Date().toISOString(),
      items,
      subtotal,
      delivery,
      total: subtotal + delivery,
      payment,
      address,
      note: note?.trim() || undefined,
      ...(preorder ? { preorder: true, deposit: preorder.deposit, expectedAt: preorder.expectedAt } : {}),
    };
    setOrders((os) => [o, ...os]);

    if (typeof window !== 'undefined') {
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: sessionId && sessionId !== 'demo' ? sessionId : undefined,
          customerName: address.name,
          customerPhone: address.phone,
          customerEmail: user?.email,
          paymentMethod: payment,
          subtotal,
          deliveryFee: delivery,
          total: subtotal + delivery,
          note: note?.trim() || undefined,
          isPreorder: Boolean(preorder),
          depositAmount: preorder?.deposit,
          expectedDate: preorder?.expectedAt,
          shippingAddress: {
            name: address.name,
            phone: address.phone,
            line1: address.line1,
            area: address.area,
            city: address.city,
          },
          items: items.map((i) => ({
            productId: i.productId,
            name: i.name,
            kind: i.kind || 'phone',
            tone: i.tone || 'black',
            grade: i.grade || 'excellent',
            variant: i.variant || 'Standard',
            quantity: i.qty,
            unitPrice: i.unit,
            retailPrice: i.retail,
            warrantyMonths: i.warranty || 12,
            co2Saved: i.co2 || 65,
          })),
        }),
      }).catch((err) => {
        console.warn('Sync notice: Order saved locally', err);
      });
    }

    return o;
  };

  const cancelOrder = (id: string) => setOrders((os) => os.map((o) => (o.id === id ? { ...o, cancelled: true } : o)));

  return (
    <Ctx.Provider
      value={{ user, orders: myOrders, toast, notify, login, signup, logout, updateUser, changePassword, deleteAccount, placeOrder, cancelOrder }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
