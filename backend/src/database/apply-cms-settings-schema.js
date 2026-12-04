const { Pool } = require('pg');
const fs = require('fs');
const ts = require('typescript');
require('dotenv').config();

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function main() {
  console.log('⚡ Starting CMS, Settings, and Storefront Sync Schema Migration...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Create Tables
    console.log('📦 Creating site_settings, trade_in_models, and servicing_catalog tables...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS "site_settings" (
        "key" VARCHAR(64) PRIMARY KEY,
        "value" JSONB NOT NULL,
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "trade_in_models" (
        "id" VARCHAR(64) PRIMARY KEY,
        "name" VARCHAR(128) NOT NULL,
        "brand" VARCHAR(64) NOT NULL,
        "category" VARCHAR(64) NOT NULL,
        "kind" VARCHAR(64) NOT NULL,
        "base_price" INTEGER NOT NULL,
        "variants" JSONB NOT NULL,
        "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "servicing_catalog" (
        "id" VARCHAR(64) PRIMARY KEY,
        "label" VARCHAR(128) NOT NULL,
        "icon" VARCHAR(64) NOT NULL,
        "base_price" INTEGER NOT NULL,
        "turnaround_hours" NUMERIC(6, 2) NOT NULL DEFAULT 1.0,
        "target_types" JSONB NOT NULL DEFAULT '["all"]'::jsonb,
        "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    // 2. Parse Storefront Data
    console.log('📖 Transpiling src/data.ts to extract real catalog & sell models...');
    const dataTs = fs.readFileSync('src/data.ts', 'utf8');
    const dataJs = ts.transpileModule(dataTs, {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText;
    const dataMod = { exports: {} };
    new Function('module', 'exports', dataJs)(dataMod, dataMod.exports);

    const { PRODUCTS, SELL_MODELS, FREE_DELIVERY_AT, DELIVERY_FEE } = dataMod.exports;

    // 3. Upsert Products
    console.log(`🛍️ Upserting ${PRODUCTS.length} products into products table...`);
    for (const p of PRODUCTS) {
      const chip = p.kind === 'phone' ? (p.brand === 'Apple' ? 'A-Series Bionic / Pro' : 'Snapdragon / Tensor') : p.brand === 'Apple' ? 'Apple Silicon' : 'Intel Core / Ryzen';
      const batteryHealth = 95;
      const features = [
        '40-Point Diagnostic Certified',
        'OEM Genuine OLED / Retina Display',
        'Clean IMEI & Factory Unlocked',
        '12-Month Replacement Warranty',
      ];
      const stock = 12;
      const warranty = 12;
      const badge = p.year >= 2023 ? 'Trending' : 'Best Value';

      await client.query(`
        INSERT INTO "products" (
          "id", "name", "brand", "category", "kind", "year",
          "colors", "price", "retail", "storages", "grades",
          "rating", "reviews_count", "chip", "battery_health",
          "features", "stock", "warranty", "badge", "co2_saved", "is_published", "updated_at"
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11,
          $12, $13, $14, $15,
          $16, $17, $18, $19, $20, $21, NOW()
        )
        ON CONFLICT ("id") DO UPDATE SET
          "name" = EXCLUDED."name",
          "brand" = EXCLUDED."brand",
          "category" = EXCLUDED."category",
          "kind" = EXCLUDED."kind",
          "year" = EXCLUDED."year",
          "colors" = EXCLUDED."colors",
          "price" = EXCLUDED."price",
          "retail" = EXCLUDED."retail",
          "storages" = EXCLUDED."storages",
          "grades" = EXCLUDED."grades",
          "updated_at" = NOW()
      `, [
        p.id, p.name, p.brand, p.cat, p.kind, p.year,
        JSON.stringify(p.colors), p.price, p.retail, JSON.stringify(p.storages), JSON.stringify(p.grades),
        '4.9', 42, chip, batteryHealth,
        JSON.stringify(features), stock, warranty, badge, 68, true
      ]);
    }

    // 4. Upsert Trade-in / Sell Models
    console.log(`🔄 Upserting ${SELL_MODELS.length} trade-in models...`);
    for (const m of SELL_MODELS) {
      await client.query(`
        INSERT INTO "trade_in_models" (
          "id", "name", "brand", "category", "kind", "base_price", "variants", "is_active", "updated_at"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        ON CONFLICT ("id") DO UPDATE SET
          "name" = EXCLUDED."name",
          "brand" = EXCLUDED."brand",
          "category" = EXCLUDED."category",
          "kind" = EXCLUDED."kind",
          "base_price" = EXCLUDED."base_price",
          "variants" = EXCLUDED."variants",
          "updated_at" = NOW()
      `, [
        m.id, m.name, m.brand, m.cat, m.kind, m.base, JSON.stringify(m.variants), true
      ]);
    }

    // 5. Upsert Servicing Catalog
    console.log('🛠️ Upserting Care Lab servicing catalog items...');
    const servicingItems = [
      { id: 'screen', label: 'Screen / display', icon: 'phone', base: 6000, hours: 1, for: ['all'] },
      { id: 'battery', label: 'Battery replacement', icon: 'battery', base: 3200, hours: 0.75, for: ['all'] },
      { id: 'port', label: 'Charging port', icon: 'zap', base: 2000, hours: 1, for: ['iphone', 'samsung', 'android', 'macbook', 'windows', 'tablet'] },
      { id: 'camera', label: 'Camera', icon: 'camera', base: 4200, hours: 1, for: ['iphone', 'samsung', 'android', 'tablet'] },
      { id: 'back', label: 'Back glass', icon: 'sparkle', base: 3500, hours: 2, for: ['iphone', 'samsung', 'android'] },
      { id: 'audio', label: 'Speaker / mic', icon: 'sound', base: 1800, hours: 1, for: ['all'] },
      { id: 'water', label: 'Water damage', icon: 'drop', base: 3000, hours: 24, for: ['all'] },
      { id: 'software', label: 'Software / OS', icon: 'refresh', base: 800, hours: 0.5, for: ['all'] },
      { id: 'faceid', label: 'Face ID / Touch ID', icon: 'lock', base: 5000, hours: 3, for: ['iphone', 'tablet'] },
      { id: 'keyboard', label: 'Keyboard / trackpad', icon: 'laptop', base: 5500, hours: 4, for: ['macbook', 'windows'] },
      { id: 'board', label: 'Motherboard repair', icon: 'chip', base: 8000, hours: 48, for: ['all'] },
    ];

    for (const item of servicingItems) {
      await client.query(`
        INSERT INTO "servicing_catalog" (
          "id", "label", "icon", "base_price", "turnaround_hours", "target_types", "is_active", "updated_at"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
        ON CONFLICT ("id") DO UPDATE SET
          "label" = EXCLUDED."label",
          "icon" = EXCLUDED."icon",
          "base_price" = EXCLUDED."base_price",
          "turnaround_hours" = EXCLUDED."turnaround_hours",
          "target_types" = EXCLUDED."target_types",
          "updated_at" = NOW()
      `, [
        item.id, item.label, item.icon, item.base, item.hours, JSON.stringify(item.for), true
      ]);
    }

    // 6. Upsert Blog Articles
    console.log('📝 Transpiling src/blog.ts to extract all 10 blog posts...');
    const blogTs = fs.readFileSync('src/blog.ts', 'utf8');
    const blogJs = ts.transpileModule(blogTs, {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText;
    const blogMod = { exports: {} };
    new Function('module', 'exports', 'require', blogJs)(blogMod, blogMod.exports, () => ({}));

    const { POSTS } = blogMod.exports;
    console.log(`📰 Upserting ${POSTS.length} blog posts into articles table...`);
    for (const post of POSTS) {
      await client.query(`
        INSERT INTO "articles" (
          "id", "slug", "title", "standfirst", "category", "author", "read_time",
          "tags", "art", "blocks", "featured", "is_published", "created_at", "updated_at"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
        ON CONFLICT ("slug") DO UPDATE SET
          "title" = EXCLUDED."title",
          "standfirst" = EXCLUDED."standfirst",
          "category" = EXCLUDED."category",
          "author" = EXCLUDED."author",
          "read_time" = EXCLUDED."read_time",
          "tags" = EXCLUDED."tags",
          "art" = EXCLUDED."art",
          "blocks" = EXCLUDED."blocks",
          "featured" = EXCLUDED."featured",
          "updated_at" = NOW()
      `, [
        `art_${post.slug.replace(/-/g, '_').substring(0, 50)}`,
        post.slug,
        post.title,
        post.standfirst,
        post.cat,
        post.author,
        post.read || 5,
        JSON.stringify(post.tags || []),
        JSON.stringify(post.art || {}),
        JSON.stringify(post.blocks || []),
        Boolean(post.featured),
        true,
        post.date ? new Date(post.date) : new Date(),
      ]);
    }

    // 7. Upsert Site Settings
    console.log('⚙️ Upserting default site settings...');
    const settings = [
      {
        key: 'announcement',
        value: {
          enabled: true,
          text: 'Certified Refurbished. 40-Point Inspection. 12-Month Warranty. Free Delivery nationwide on orders over ৳20,000.',
          highlight: 'Free Delivery',
          badgeText: 'LAB CERTIFIED',
        },
      },
      {
        key: 'delivery',
        value: {
          fee: DELIVERY_FEE || 120,
          freeThreshold: FREE_DELIVERY_AT || 20000,
          expressFee: 250,
          cities: ['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh'],
        },
      },
      {
        key: 'contact',
        value: {
          phone: '+880 1711 000000',
          whatsapp: '+880 1711 000000',
          email: 'support@reneoo.com',
          address: 'Plot 18, Block E, Road 11, Banani, Dhaka 1213',
          openHours: 'Everyday 10:00 AM – 8:30 PM',
        },
      },
      {
        key: 'hero',
        value: {
          tag: 'Certified Refurbished Hardware',
          title: 'Raw Prices. Zero Compromise.',
          subtitle: 'Every device undergoes our 40-point diagnostic lab overhaul, 12-month replacement warranty, and nationwide door delivery.',
          ctaPrimary: 'Browse Devices',
          ctaSecondary: 'Sell or Trade-in',
        },
      },
    ];

    for (const s of settings) {
      await client.query(`
        INSERT INTO "site_settings" ("key", "value", "updated_at")
        VALUES ($1, $2, NOW())
        ON CONFLICT ("key") DO UPDATE SET
          "value" = EXCLUDED."value",
          "updated_at" = NOW()
      `, [s.key, JSON.stringify(s.value)]);
    }

    await client.query('COMMIT');
    console.log('✅ CMS, Settings, and Storefront Sync Schema Migration completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
