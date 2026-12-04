const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function apply() {
  console.log('📦 Applying Inventory & Device Units Schema...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Stock Locations
    await client.query(`
      CREATE TABLE IF NOT EXISTS "stock_locations" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "name" varchar(255) NOT NULL,
        "code" varchar(32) NOT NULL UNIQUE,
        "type" varchar(32) DEFAULT 'warehouse' NOT NULL,
        "address" text,
        "contact_phone" varchar(64),
        "manager_name" varchar(128),
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 2. Device Units (Serial/IMEI level)
    await client.query(`
      CREATE TABLE IF NOT EXISTS "device_units" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "serial_number" varchar(128) NOT NULL UNIQUE,
        "imei_1" varchar(32) NOT NULL UNIQUE,
        "imei_2" varchar(32),
        "product_id" varchar(64) NOT NULL REFERENCES "products"("id"),
        "model_name" varchar(255) NOT NULL,
        "storage" varchar(64) NOT NULL,
        "color" varchar(64) NOT NULL,
        "grade" varchar(64) DEFAULT 'excellent' NOT NULL,
        "battery_health" integer DEFAULT 95 NOT NULL,
        "battery_cycles" integer DEFAULT 100,
        "purchase_cost" integer DEFAULT 0 NOT NULL,
        "freight_cost" integer DEFAULT 0 NOT NULL,
        "customs_cost" integer DEFAULT 0 NOT NULL,
        "landed_cost" integer DEFAULT 0 NOT NULL,
        "retail_price" integer DEFAULT 0 NOT NULL,
        "current_location_id" varchar(64) NOT NULL REFERENCES "stock_locations"("id"),
        "status" varchar(32) DEFAULT 'in_stock' NOT NULL,
        "sold_order_id" varchar(64) REFERENCES "orders"("id") ON DELETE SET NULL,
        "sold_at" timestamp,
        "sold_to_customer_id" varchar(64) REFERENCES "users"("id") ON DELETE SET NULL,
        "warranty_months" integer DEFAULT 12 NOT NULL,
        "warranty_expiry" timestamp,
        "source_type" varchar(32) DEFAULT 'supplier_import' NOT NULL,
        "supplier_name" varchar(128),
        "batch_number" varchar(64),
        "qc_passed" boolean DEFAULT true NOT NULL,
        "qc_notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 3. Stock Transfers
    await client.query(`
      CREATE TABLE IF NOT EXISTS "stock_transfers" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "transfer_number" varchar(64) NOT NULL UNIQUE,
        "from_location_id" varchar(64) NOT NULL REFERENCES "stock_locations"("id"),
        "to_location_id" varchar(64) NOT NULL REFERENCES "stock_locations"("id"),
        "status" varchar(32) DEFAULT 'draft' NOT NULL,
        "initiated_by" varchar(128) NOT NULL,
        "received_by" varchar(128),
        "notes" text,
        "dispatched_at" timestamp,
        "received_at" timestamp,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 4. Stock Transfer Items
    await client.query(`
      CREATE TABLE IF NOT EXISTS "stock_transfer_items" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "transfer_id" varchar(64) NOT NULL REFERENCES "stock_transfers"("id") ON DELETE CASCADE,
        "device_unit_id" varchar(64) NOT NULL REFERENCES "device_units"("id"),
        "verified_at_destination" boolean DEFAULT false NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 5. Stock Audits
    await client.query(`
      CREATE TABLE IF NOT EXISTS "stock_audits" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "audit_number" varchar(64) NOT NULL UNIQUE,
        "location_id" varchar(64) NOT NULL REFERENCES "stock_locations"("id"),
        "conducted_by" varchar(128) NOT NULL,
        "status" varchar(32) DEFAULT 'in_progress' NOT NULL,
        "system_count" integer DEFAULT 0 NOT NULL,
        "scanned_count" integer DEFAULT 0 NOT NULL,
        "matched_count" integer DEFAULT 0 NOT NULL,
        "discrepancy_count" integer DEFAULT 0 NOT NULL,
        "discrepancy_details" jsonb,
        "notes" text,
        "completed_at" timestamp,
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 6. Device History Log
    await client.query(`
      CREATE TABLE IF NOT EXISTS "device_history_log" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "device_unit_id" varchar(64) NOT NULL REFERENCES "device_units"("id") ON DELETE CASCADE,
        "event_type" varchar(64) NOT NULL,
        "from_location_id" varchar(64) REFERENCES "stock_locations"("id"),
        "to_location_id" varchar(64) REFERENCES "stock_locations"("id"),
        "performed_by" varchar(128) NOT NULL,
        "description" text NOT NULL,
        "metadata" jsonb,
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // Add indexes for fast IMEI / Serial scanning and lookups
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_device_units_imei1 ON "device_units"("imei_1");
      CREATE INDEX IF NOT EXISTS idx_device_units_serial ON "device_units"("serial_number");
      CREATE INDEX IF NOT EXISTS idx_device_units_status ON "device_units"("status");
      CREATE INDEX IF NOT EXISTS idx_device_units_location ON "device_units"("current_location_id");
      CREATE INDEX IF NOT EXISTS idx_device_units_product ON "device_units"("product_id");
    `);

    await client.query('COMMIT');
    console.log('✅ Inventory & Device Units Schema successfully applied to PostgreSQL!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to apply inventory schema:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

apply().catch(console.error);
