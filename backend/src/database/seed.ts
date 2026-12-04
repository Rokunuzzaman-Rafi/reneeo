import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import * as schema from './schema';

dotenv.config();

const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db';

async function seed() {
  console.log('🌱 Starting Reneoo database seed...');
  const pool = new Pool({ connectionString });
  const db = drizzle(pool, { schema });

  try {
    // 1. Seed Users (Admin & Demo Customer)
    console.log('🔑 Seeding users...');
    const adminPasswordHash = await bcrypt.hash('reneooAdmin2026!', 10);
    const demoPasswordHash = await bcrypt.hash('reneoo123', 10);

    await db
      .insert(schema.users)
      .values([
        {
          id: 'usr_admin_1',
          email: 'admin@reneoo.com',
          passwordHash: adminPasswordHash,
          name: 'Reneoo Operations Manager',
          phone: '+880 1700 000000',
          role: 'admin',
          dob: '1990-01-01',
          prefs: {
            payment: 'bKash',
            notifyEmail: true,
            notifySms: true,
            notifyWhatsapp: true,
            newsletter: true,
            twoFactor: true,
          },
        },
        {
          id: 'usr_demo_1',
          email: 'demo@reneoo.com',
          passwordHash: demoPasswordHash,
          name: 'Demo Customer',
          phone: '+880 1711 223344',
          role: 'customer',
          dob: '1998-05-14',
          prefs: {
            payment: 'bKash',
            notifyEmail: true,
            notifySms: true,
            notifyWhatsapp: true,
            newsletter: false,
            twoFactor: false,
          },
        },
      ])
      .onConflictDoNothing();

    // 2. Seed Addresses
    console.log('📍 Seeding sample addresses...');
    await db
      .insert(schema.addresses)
      .values([
        {
          id: 'addr_1',
          userId: 'usr_demo_1',
          label: 'Home',
          name: 'Demo Customer',
          phone: '+880 1711 223344',
          line1: 'House 42, Road 7A',
          area: 'Dhanmondi',
          city: 'Dhaka',
          isDefault: true,
        },
        {
          id: 'addr_2',
          userId: 'usr_demo_1',
          label: 'Office',
          name: 'Demo Customer',
          phone: '+880 1711 223344',
          line1: 'Plot 12, Gulshan Avenue',
          area: 'Gulshan 1',
          city: 'Dhaka',
          isDefault: false,
        },
      ])
      .onConflictDoNothing();

    // 3. Seed Products
    console.log('📱 Seeding products catalogue...');
    const productsData = [
      {
        id: 'ip15pm',
        name: 'iPhone 15 Pro Max',
        brand: 'Apple',
        category: 'Phones',
        kind: 'phone',
        year: 2023,
        colors: ['titanium', 'black', 'silver', 'blue'],
        price: 132000,
        retail: 205000,
        storages: [
          { label: '256 GB', add: 0, storage: '256 GB', ram: '8 GB' },
          { label: '512 GB', add: 16000, storage: '512 GB', ram: '8 GB' },
          { label: '1 TB', add: 34000, storage: '1 TB', ram: '8 GB' },
        ],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.9',
        reviewsCount: 241,
        chip: 'A17 Pro · 5× Telephoto',
        batteryHealth: 96,
        features: ['5G', 'Face ID', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera'],
        stock: 4,
        warranty: 12,
        badge: 'New in',
        co2Saved: 75,
      },
      {
        id: 'ip15pro',
        name: 'iPhone 15 Pro',
        brand: 'Apple',
        category: 'Phones',
        kind: 'phone',
        year: 2023,
        colors: ['titanium', 'black', 'blue'],
        price: 112000,
        retail: 175000,
        storages: [
          { label: '128 GB', add: 0, storage: '128 GB', ram: '8 GB' },
          { label: '256 GB', add: 10000, storage: '256 GB', ram: '8 GB' },
          { label: '512 GB', add: 26000, storage: '512 GB', ram: '8 GB' },
        ],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.9',
        reviewsCount: 312,
        chip: 'A17 Pro · Titanium',
        batteryHealth: 94,
        features: ['5G', 'Face ID', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera'],
        stock: 9,
        warranty: 12,
        badge: 'Best seller',
        co2Saved: 70,
      },
      {
        id: 'ip15',
        name: 'iPhone 15',
        brand: 'Apple',
        category: 'Phones',
        kind: 'phone',
        year: 2023,
        colors: ['pink', 'blue', 'black', 'green'],
        price: 78000,
        retail: 120000,
        storages: [
          { label: '128 GB', add: 0, storage: '128 GB', ram: '6 GB' },
          { label: '256 GB', add: 9000, storage: '256 GB', ram: '6 GB' },
        ],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.8',
        reviewsCount: 198,
        chip: 'A16 Bionic · Dynamic Island',
        batteryHealth: 95,
        features: ['5G', 'Face ID', 'USB-C', 'Wireless charging'],
        stock: 12,
        warranty: 12,
        co2Saved: 68,
      },
      {
        id: 'ip14pro',
        name: 'iPhone 14 Pro',
        brand: 'Apple',
        category: 'Phones',
        kind: 'phone',
        year: 2022,
        colors: ['purple', 'gold', 'black', 'silver'],
        price: 84500,
        retail: 145000,
        storages: [
          { label: '128 GB', add: 0, storage: '128 GB', ram: '6 GB' },
          { label: '256 GB', add: 9000, storage: '256 GB', ram: '6 GB' },
        ],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.8',
        reviewsCount: 486,
        chip: 'A16 Bionic · 120Hz',
        batteryHealth: 92,
        features: ['5G', 'Face ID', 'Wireless charging', '120Hz display', 'Telephoto camera'],
        stock: 7,
        warranty: 12,
        badge: 'Save 42%',
        co2Saved: 70,
      },
      {
        id: 'ip13',
        name: 'iPhone 13',
        brand: 'Apple',
        category: 'Phones',
        kind: 'phone',
        year: 2021,
        colors: ['blue', 'pink', 'midnight', 'starlight'],
        price: 52000,
        retail: 98000,
        storages: [
          { label: '128 GB', add: 0, storage: '128 GB', ram: '4 GB' },
          { label: '256 GB', add: 7000, storage: '256 GB', ram: '4 GB' },
        ],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.8',
        reviewsCount: 721,
        chip: 'A15 Bionic · OLED',
        batteryHealth: 90,
        features: ['5G', 'Face ID', 'Wireless charging'],
        stock: 18,
        warranty: 12,
        co2Saved: 65,
      },
      {
        id: 's24u',
        name: 'Galaxy S24 Ultra',
        brand: 'Samsung',
        category: 'Phones',
        kind: 'phone',
        year: 2024,
        colors: ['titanium', 'black', 'purple'],
        price: 98000,
        retail: 165000,
        storages: [
          { label: '256 GB', add: 0, storage: '256 GB', ram: '12 GB' },
          { label: '512 GB', add: 13000, storage: '512 GB', ram: '12 GB' },
        ],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.8',
        reviewsCount: 132,
        chip: 'Snapdragon 8 Gen 3 · S Pen',
        batteryHealth: 97,
        features: ['5G', 'S Pen', 'USB-C', 'Wireless charging', '120Hz display', 'Telephoto camera', 'Fingerprint'],
        stock: 5,
        warranty: 12,
        badge: 'New in',
        co2Saved: 74,
      },
      {
        id: 'mba-m3',
        name: 'MacBook Air 15″ M3',
        brand: 'Apple',
        category: 'Laptops',
        kind: 'laptop',
        year: 2024,
        colors: ['midnight', 'silver', 'starlight'],
        price: 128000,
        retail: 190000,
        storages: [
          { label: '8 / 256 GB', add: 0, storage: '256 GB', ram: '8 GB' },
          { label: '16 / 512 GB', add: 30000, storage: '512 GB', ram: '16 GB' },
        ],
        grades: ['like-new', 'excellent'],
        rating: '4.9',
        reviewsCount: 61,
        chip: 'Apple M3 · 15.3″ Liquid Retina',
        batteryHealth: 99,
        features: ['Apple silicon', 'Touch ID', 'USB-C', 'Backlit keyboard', 'Fanless'],
        stock: 4,
        warranty: 12,
        badge: 'New in',
        co2Saved: 360,
      },
      {
        id: 'mbp14',
        name: 'MacBook Pro 14″ M1 Pro',
        brand: 'Apple',
        category: 'Laptops',
        kind: 'laptop',
        year: 2021,
        colors: ['silver', 'black'],
        price: 148000,
        retail: 245000,
        storages: [
          { label: '16 / 512 GB', add: 0, storage: '512 GB', ram: '16 GB' },
          { label: '16 / 1 TB', add: 22000, storage: '1 TB', ram: '16 GB' },
          { label: '32 / 1 TB', add: 42000, storage: '1 TB', ram: '32 GB' },
        ],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.9',
        reviewsCount: 97,
        chip: 'M1 Pro · mini-LED 120Hz',
        batteryHealth: 93,
        features: ['Apple silicon', 'Touch ID', 'USB-C', 'Backlit keyboard', '120Hz display', 'HDMI'],
        stock: 3,
        warranty: 12,
        badge: 'Save 40%',
        co2Saved: 380,
      },
      {
        id: 'ipadpro11',
        name: 'iPad Pro 11″ M2',
        brand: 'Apple',
        category: 'Tablets',
        kind: 'tablet',
        year: 2022,
        colors: ['silver', 'black'],
        price: 82000,
        retail: 125000,
        storages: [
          { label: '128 GB', add: 0, storage: '128 GB', ram: '8 GB' },
          { label: '256 GB', add: 10000, storage: '256 GB', ram: '8 GB' },
          { label: '512 GB', add: 22000, storage: '512 GB', ram: '8 GB' },
        ],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.9',
        reviewsCount: 76,
        chip: 'M2 · ProMotion 120Hz',
        batteryHealth: 95,
        features: ['Apple silicon', 'Face ID', 'USB-C', 'Pencil support', '120Hz display'],
        stock: 5,
        warranty: 12,
        co2Saved: 140,
      },
      {
        id: 'awu2',
        name: 'Apple Watch Ultra 2',
        brand: 'Apple',
        category: 'Watches',
        kind: 'watch',
        year: 2023,
        colors: ['titanium'],
        price: 62000,
        retail: 105000,
        storages: [{ label: '49 mm', add: 0 }],
        grades: ['like-new', 'excellent'],
        rating: '4.9',
        reviewsCount: 48,
        chip: 'S9 SiP · Titanium · Cellular',
        batteryHealth: 97,
        features: ['Always-on display', 'ECG', 'GPS', 'Cellular', 'Water resistant'],
        stock: 3,
        warranty: 12,
        badge: 'Premium',
        co2Saved: 45,
      },
      {
        id: 'app2',
        name: 'AirPods Pro 2',
        brand: 'Apple',
        category: 'Audio',
        kind: 'buds',
        year: 2023,
        colors: ['silver'],
        price: 15500,
        retail: 29000,
        storages: [{ label: 'USB-C', add: 0 }, { label: 'Lightning', add: -1500 }],
        grades: ['like-new', 'excellent', 'good'],
        rating: '4.8',
        reviewsCount: 402,
        chip: 'H2 · Adaptive ANC',
        batteryHealth: 97,
        features: ['Noise cancelling', 'Spatial audio', 'Wireless charging', 'Water resistant'],
        stock: 20,
        warranty: 12,
        badge: 'Hot',
        co2Saved: 20,
      },
    ];

    for (const p of productsData) {
      await db.insert(schema.products).values(p).onConflictDoNothing();
    }

    // 4. Seed Blog Articles
    console.log('📰 Seeding articles & guides...');
    const articlesData = [
      {
        id: 'art_1',
        slug: 'refurbished-vs-used-phone-bangladesh',
        title: 'Refurbished vs Used Phone: The Real Difference in Bangladesh',
        standfirst:
          'Why buying directly from classifieds leaves you exposed, and what actually happens when a phone goes through a certified lab overhaul.',
        category: 'Buying Guides',
        author: 'sadia',
        readTime: 6,
        tags: ['iPhone', 'Refurbished', 'Dhaka Market', 'Warranty'],
        art: { kind: 'phone', tone: 'titanium', a: '#716a5f', b: '#cfc8bb', num: '01' },
        featured: true,
        blocks: [
          {
            t: 'p',
            v: 'Every week in Bangladesh, hundreds of people buy a "fresh condition" pre-owned phone from Facebook marketplace or Elephant Road shops, only to find the battery dying in three hours or the Face ID failing after an iOS update.',
          },
          {
            t: 'tip',
            label: 'The Golden Rule',
            v: 'Never buy a device without a written motherboard and display guarantee. Informal verbal promises do not survive after payment.',
          },
        ],
      },
      {
        id: 'art_2',
        slug: 'battery-health-truth-cycles-capacity',
        title: 'Battery Health Truth: Cycles, Percentage & When to Replace',
        standfirst:
          'That 100% battery reading on your pre-owned phone might be reprogrammed. Here is how lab diagnostic cycles reveal the honest story.',
        category: 'Lab Notes',
        author: 'tanvir',
        readTime: 7,
        tags: ['Battery', 'Lab Inspection', 'iPhone', 'Maintenance'],
        art: { kind: 'phone', tone: 'silver', a: '#aeb0bb', b: '#f2f2f6', num: '02' },
        featured: false,
        blocks: [
          {
            t: 'p',
            v: 'One of the most common tricks in used gadget bazaars is using JC battery programmers to artificially reset battery health percentage back to 100% without installing fresh cells.',
          },
          {
            t: 'quote',
            by: 'Tanvir Hasan · Lab Lead',
            v: 'We check cycle count through internal battery controller logs, not just the iOS settings value. True capacity cannot lie to a hardware tester.',
          },
        ],
      },
    ];

    for (const a of articlesData) {
      await db.insert(schema.articles).values(a).onConflictDoNothing();
    }

    // 5. Seed Orders
    console.log('📦 Seeding sample orders...');
    await db
      .insert(schema.orders)
      .values([
        {
          id: 'RN-84920',
          userId: 'usr_demo_1',
          customerName: 'Demo Customer',
          customerEmail: 'demo@reneoo.com',
          customerPhone: '+880 1711 223344',
          status: 'Processing',
          subtotal: 132000,
          deliveryFee: 0,
          total: 132000,
          paymentMethod: 'bKash',
          paymentStatus: 'Paid',
          transactionId: 'BK9A87X21',
          shippingAddress: {
            name: 'Demo Customer',
            phone: '+880 1711 223344',
            email: 'demo@reneoo.com',
            line1: 'House 42, Road 7A',
            area: 'Dhanmondi',
            city: 'Dhaka',
          },
          isPreorder: false,
        },
        {
          id: 'RN-91042',
          userId: 'usr_demo_1',
          customerName: 'Demo Customer',
          customerEmail: 'demo@reneoo.com',
          customerPhone: '+880 1711 223344',
          status: 'Pre-order',
          subtotal: 128000,
          deliveryFee: 0,
          total: 128000,
          paymentMethod: 'Nagad',
          paymentStatus: 'Paid',
          transactionId: 'NG64710Q',
          shippingAddress: {
            name: 'Demo Customer',
            phone: '+880 1711 223344',
            email: 'demo@reneoo.com',
            line1: 'House 42, Road 7A',
            area: 'Dhanmondi',
            city: 'Dhaka',
          },
          isPreorder: true,
          depositAmount: 15000,
          expectedDate: 'In 5-7 business days',
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.orderItems)
      .values([
        {
          id: 'item_1',
          orderId: 'RN-84920',
          productId: 'ip15pm',
          name: 'iPhone 15 Pro Max',
          kind: 'phone',
          tone: 'titanium',
          grade: 'excellent',
          variant: '256 GB',
          quantity: 1,
          unitPrice: 132000,
          retailPrice: 205000,
          warrantyMonths: 12,
          co2Saved: 75,
        },
        {
          id: 'item_2',
          orderId: 'RN-91042',
          productId: 'mba-m3',
          name: 'MacBook Air 15″ M3',
          kind: 'laptop',
          tone: 'midnight',
          grade: 'like-new',
          variant: '8 / 256 GB',
          quantity: 1,
          unitPrice: 128000,
          retailPrice: 190000,
          warrantyMonths: 12,
          co2Saved: 360,
        },
      ])
      .onConflictDoNothing();

    // 6. Seed Servicing Requests
    console.log('🛠️ Seeding servicing requests...');
    await db
      .insert(schema.servicingRequests)
      .values([
        {
          id: 'SR-1024',
          deviceType: 'iphone',
          modelName: 'iPhone 13 Pro',
          issues: ['screen', 'battery'],
          serviceMode: 'pickup',
          preferredSlot: '14:00 – 16:00',
          customerName: 'Rahim Chowdhury',
          customerPhone: '+880 1819 554433',
          customerAddress: 'Banani Block C, Road 11',
          notes: 'Green tint on display after fall. Battery health at 74%.',
          estimatedCost: 11200,
          status: 'Diagnosing',
          assignedTechnician: 'Tanvir Hasan',
        },
        {
          id: 'SR-1025',
          deviceType: 'macbook',
          modelName: 'MacBook Pro 14″ M1 Pro',
          issues: ['keyboard'],
          serviceMode: 'walkin',
          preferredSlot: '10:00 – 12:00',
          customerName: 'Samira Akter',
          customerPhone: '+880 1712 998877',
          customerAddress: 'Dhanmondi Lab Walk-in',
          notes: 'Spacebar sticking and coffee splash on trackpad.',
          estimatedCost: 8500,
          status: 'Pending',
        },
      ])
      .onConflictDoNothing();

    // 7. Seed Exchange Requests
    console.log('🔄 Seeding exchange / trade-in requests...');
    await db
      .insert(schema.exchangeRequests)
      .values([
        {
          id: 'EX-5821',
          mode: 'exchange',
          deviceCategory: 'Phones',
          deviceBrand: 'Apple',
          deviceModel: 'iPhone 12 128GB',
          answers: {
            power: 'Yes, works fine',
            screen: 'Minor scratches',
            body: 'Light wear',
            battery: '80 – 89%',
            func: 'Everything works',
            acc: 'Device only',
          },
          targetProductId: 'ip15pro',
          estimatedValue: 32000,
          payoutMethod: 'bkash',
          payoutAccount: '+880 1711 002233',
          customerName: 'Mahmudul Hasan',
          customerPhone: '+880 1711 002233',
          pickupAddress: 'Uttara Sector 7, Road 4',
          status: 'Lab Inspected',
          finalPayoutAmount: 31500,
        },
      ])
      .onConflictDoNothing();

    console.log('✅ Reneoo database seed completed successfully!');
    await pool.end();
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    await pool.end();
  }
}

seed();
