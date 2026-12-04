const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function applyRetailSchema() {
  console.log('⚡ Applying Retail POS, Trade-In Appraisals & Price History Schema (PostgreSQL 16 Native DDL)...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. POS Sessions
    await client.query(`
      CREATE TABLE IF NOT EXISTS "pos_sessions" (
        "id" VARCHAR(64) PRIMARY KEY,
        "session_number" VARCHAR(64) NOT NULL UNIQUE,
        "location_id" VARCHAR(64) NOT NULL REFERENCES "stock_locations"("id"),
        "cashier_id" VARCHAR(64) NOT NULL REFERENCES "users"("id"),
        "cashier_name" VARCHAR(128) NOT NULL,
        "opening_cash_bdt" INTEGER NOT NULL DEFAULT 0,
        "closing_cash_bdt" INTEGER,
        "total_sales_bdt" INTEGER NOT NULL DEFAULT 0,
        "total_transactions" INTEGER NOT NULL DEFAULT 0,
        "status" VARCHAR(16) NOT NULL DEFAULT 'open',
        "opened_at" TIMESTAMP NOT NULL DEFAULT NOW(),
        "closed_at" TIMESTAMP
      );
    `);
    console.log('✓ Table "pos_sessions" ready');

    // 2. POS Sales
    await client.query(`
      CREATE TABLE IF NOT EXISTS "pos_sales" (
        "id" VARCHAR(64) PRIMARY KEY,
        "invoice_number" VARCHAR(64) NOT NULL UNIQUE,
        "session_id" VARCHAR(64) REFERENCES "pos_sessions"("id"),
        "location_id" VARCHAR(64) NOT NULL REFERENCES "stock_locations"("id"),
        "cashier_id" VARCHAR(64) NOT NULL REFERENCES "users"("id"),
        "customer_id" VARCHAR(64) REFERENCES "users"("id"),
        "customer_name" VARCHAR(128) NOT NULL,
        "customer_phone" VARCHAR(64) NOT NULL,
        "model_name" VARCHAR(128) NOT NULL,
        "serial_number" VARCHAR(64) NOT NULL,
        "device_unit_id" VARCHAR(64) REFERENCES "device_units"("id"),
        "subtotal_bdt" INTEGER NOT NULL,
        "discount_bdt" INTEGER NOT NULL DEFAULT 0,
        "loyalty_points_redeemed" INTEGER NOT NULL DEFAULT 0,
        "vat_bdt" INTEGER NOT NULL DEFAULT 0,
        "total_bdt" INTEGER NOT NULL,
        "payment_method" VARCHAR(32) NOT NULL,
        "payment_reference" VARCHAR(128),
        "warranty_record_id" VARCHAR(64) REFERENCES "warranty_records"("id"),
        "journal_entry_id" VARCHAR(64) REFERENCES "journal_entries"("id"),
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "pos_sales" ready');

    // 3. Trade-In Appraisals
    await client.query(`
      CREATE TABLE IF NOT EXISTS "trade_in_appraisals" (
        "id" VARCHAR(64) PRIMARY KEY,
        "appraisal_number" VARCHAR(64) NOT NULL UNIQUE,
        "customer_name" VARCHAR(128) NOT NULL,
        "customer_phone" VARCHAR(64) NOT NULL,
        "device_category" VARCHAR(32) NOT NULL,
        "model_name" VARCHAR(128) NOT NULL,
        "serial_number_or_imei" VARCHAR(64),
        "storage" VARCHAR(32) NOT NULL,
        "screen_condition" VARCHAR(32) NOT NULL,
        "battery_health_percent" INTEGER NOT NULL,
        "body_condition" VARCHAR(32) NOT NULL,
        "icloud_unlocked" BOOLEAN NOT NULL,
        "genuine_parts_status" VARCHAR(32) NOT NULL,
        "box_and_accessories" VARCHAR(32) NOT NULL,
        "system_suggested_value_bdt" INTEGER NOT NULL,
        "staff_adjusted_value_bdt" INTEGER NOT NULL,
        "status" VARCHAR(16) NOT NULL DEFAULT 'appraised',
        "payout_mode" VARCHAR(32) NOT NULL DEFAULT 'store_credit_voucher',
        "voucher_code" VARCHAR(32),
        "inspected_by" VARCHAR(128) NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "trade_in_appraisals" ready');

    // 4. Product Price History
    await client.query(`
      CREATE TABLE IF NOT EXISTS "product_price_history" (
        "id" VARCHAR(64) PRIMARY KEY,
        "product_id" VARCHAR(64) NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
        "model_name" VARCHAR(128) NOT NULL,
        "old_price_bdt" INTEGER NOT NULL,
        "new_price_bdt" INTEGER NOT NULL,
        "change_percentage" NUMERIC(5, 2) NOT NULL,
        "change_type" VARCHAR(16) NOT NULL,
        "reason" VARCHAR(255) NOT NULL,
        "changed_by" VARCHAR(128) NOT NULL DEFAULT 'admin',
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "product_price_history" ready');

    // Indexes
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_pos_sale_session" ON "pos_sales"("session_id");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_pos_sale_serial" ON "pos_sales"("serial_number");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_tradein_status" ON "trade_in_appraisals"("status");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_price_hist_prod" ON "product_price_history"("product_id");`);
    console.log('✓ Retail indexes created');

    await client.query('COMMIT');
    console.log('✅ Retail POS, Trade-In & Price History schema applied successfully to PostgreSQL 16!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to apply retail schema:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applyRetailSchema().catch(console.error);
