const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function applyWholesale() {
  console.log('📦 Applying Wholesale & B2B CRM Schema...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Wholesale Buyers
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_buyers" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "company_name" varchar(255) NOT NULL,
        "trade_license_no" varchar(128),
        "tin_number" varchar(128),
        "contact_person" varchar(128) NOT NULL,
        "phone" varchar(64) NOT NULL,
        "email" varchar(255) NOT NULL UNIQUE,
        "address" text,
        "city" varchar(128) DEFAULT 'Dhaka' NOT NULL,
        "credit_limit_bdt" integer DEFAULT 500000 NOT NULL,
        "total_orders_count" integer DEFAULT 0 NOT NULL,
        "total_purchased_bdt" integer DEFAULT 0 NOT NULL,
        "total_paid_bdt" integer DEFAULT 0 NOT NULL,
        "total_due_bdt" integer DEFAULT 0 NOT NULL,
        "status" varchar(32) DEFAULT 'active' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 2. Wholesale Leads
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_leads" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "lead_number" varchar(64) NOT NULL UNIQUE,
        "company_name" varchar(255) NOT NULL,
        "contact_person" varchar(128) NOT NULL,
        "phone" varchar(64) NOT NULL,
        "email" varchar(255) NOT NULL,
        "buyer_id" varchar(64) REFERENCES "wholesale_buyers"("id") ON DELETE SET NULL,
        "requested_models" jsonb NOT NULL,
        "total_quantity_requested" integer NOT NULL,
        "estimated_budget_bdt" integer DEFAULT 0,
        "status" varchar(32) DEFAULT 'new' NOT NULL,
        "assigned_to" varchar(128),
        "next_follow_up_date" timestamp,
        "notes" text,
        "source" varchar(64) DEFAULT 'website_form' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 3. Wholesale Lead Activities
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_lead_activities" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "lead_id" varchar(64) NOT NULL REFERENCES "wholesale_leads"("id") ON DELETE CASCADE,
        "type" varchar(32) NOT NULL,
        "performed_by" varchar(128) NOT NULL,
        "description" text NOT NULL,
        "next_action" text,
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 4. Wholesale Price Tiers
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_price_tiers" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "product_id" varchar(64) NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
        "model_name" varchar(255) NOT NULL,
        "min_quantity" integer NOT NULL,
        "max_quantity" integer,
        "wholesale_unit_price_bdt" integer NOT NULL,
        "notes" varchar(255)
      );
    `);

    // 5. Wholesale Quotations
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_quotations" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "quotation_number" varchar(64) NOT NULL UNIQUE,
        "lead_id" varchar(64) REFERENCES "wholesale_leads"("id") ON DELETE SET NULL,
        "buyer_id" varchar(64) REFERENCES "wholesale_buyers"("id") ON DELETE SET NULL,
        "company_name" varchar(255) NOT NULL,
        "contact_person" varchar(128) NOT NULL,
        "phone" varchar(64) NOT NULL,
        "email" varchar(255) NOT NULL,
        "status" varchar(32) DEFAULT 'draft' NOT NULL,
        "valid_until" timestamp,
        "subtotal_bdt" integer NOT NULL,
        "discount_bdt" integer DEFAULT 0 NOT NULL,
        "total_bdt" integer NOT NULL,
        "payment_terms" varchar(128) DEFAULT '50% advance, 50% upon delivery',
        "delivery_lead_time" varchar(128) DEFAULT '2-3 business days from Central Warehouse',
        "warranty_terms" varchar(128) DEFAULT '12 months B2B hardware replacement warranty',
        "notes" text,
        "prepared_by" varchar(128) NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 6. Wholesale Quotation Items
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_quotation_items" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "quotation_id" varchar(64) NOT NULL REFERENCES "wholesale_quotations"("id") ON DELETE CASCADE,
        "product_id" varchar(64) REFERENCES "products"("id"),
        "model_name" varchar(255) NOT NULL,
        "storage" varchar(64) NOT NULL,
        "grade" varchar(64) DEFAULT 'excellent' NOT NULL,
        "quantity" integer NOT NULL,
        "unit_price_bdt" integer NOT NULL,
        "total_price_bdt" integer NOT NULL
      );
    `);

    // 7. Wholesale Orders
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_orders" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "order_number" varchar(64) NOT NULL UNIQUE,
        "quotation_id" varchar(64) REFERENCES "wholesale_quotations"("id") ON DELETE SET NULL,
        "buyer_id" varchar(64) NOT NULL REFERENCES "wholesale_buyers"("id"),
        "company_name" varchar(255) NOT NULL,
        "contact_person" varchar(128) NOT NULL,
        "phone" varchar(64) NOT NULL,
        "status" varchar(32) DEFAULT 'confirmed' NOT NULL,
        "total_units" integer NOT NULL,
        "subtotal_bdt" integer NOT NULL,
        "delivery_fee_bdt" integer DEFAULT 0 NOT NULL,
        "total_bdt" integer NOT NULL,
        "paid_amount_bdt" integer DEFAULT 0 NOT NULL,
        "due_amount_bdt" integer DEFAULT 0 NOT NULL,
        "payment_status" varchar(32) DEFAULT 'unpaid' NOT NULL,
        "delivery_address" text,
        "assigned_warehouse_id" varchar(64) DEFAULT 'loc_wh_central' NOT NULL REFERENCES "stock_locations"("id"),
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 8. Wholesale Order Items
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_order_items" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "order_id" varchar(64) NOT NULL REFERENCES "wholesale_orders"("id") ON DELETE CASCADE,
        "product_id" varchar(64) REFERENCES "products"("id"),
        "model_name" varchar(255) NOT NULL,
        "storage" varchar(64) NOT NULL,
        "grade" varchar(64) DEFAULT 'excellent' NOT NULL,
        "quantity" integer NOT NULL,
        "unit_price_bdt" integer NOT NULL,
        "total_price_bdt" integer NOT NULL,
        "assigned_device_unit_ids" jsonb
      );
    `);

    // 9. Wholesale Payments
    await client.query(`
      CREATE TABLE IF NOT EXISTS "wholesale_payments" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "payment_number" varchar(64) NOT NULL UNIQUE,
        "buyer_id" varchar(64) NOT NULL REFERENCES "wholesale_buyers"("id"),
        "order_id" varchar(64) NOT NULL REFERENCES "wholesale_orders"("id"),
        "amount_bdt" integer NOT NULL,
        "payment_method" varchar(64) DEFAULT 'bank_transfer' NOT NULL,
        "transaction_reference" varchar(128),
        "payment_date" timestamp DEFAULT now() NOT NULL,
        "received_by" varchar(128) NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // Indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_wholesale_leads_status ON "wholesale_leads"("status");
      CREATE INDEX IF NOT EXISTS idx_wholesale_leads_buyer ON "wholesale_leads"("buyer_id");
      CREATE INDEX IF NOT EXISTS idx_wholesale_orders_buyer ON "wholesale_orders"("buyer_id");
      CREATE INDEX IF NOT EXISTS idx_wholesale_orders_status ON "wholesale_orders"("status");
      CREATE INDEX IF NOT EXISTS idx_wholesale_quotations_lead ON "wholesale_quotations"("lead_id");
    `);

    await client.query('COMMIT');
    console.log('✅ Wholesale & B2B CRM Schema successfully applied to PostgreSQL!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to apply wholesale schema:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applyWholesale().catch(console.error);
