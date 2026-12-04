const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function applyServicing() {
  console.log('📦 Applying Service, Warranty, and Spare Parts Schema...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Service Tickets (6-Stage Care Center)
    await client.query(`
      CREATE TABLE IF NOT EXISTS "service_tickets" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "ticket_number" varchar(64) NOT NULL UNIQUE,
        "device_unit_id" varchar(64) REFERENCES "device_units"("id") ON DELETE SET NULL,
        "serial_number" varchar(128) NOT NULL,
        "imei" varchar(32),
        "device_type" varchar(64) NOT NULL,
        "model_name" varchar(255) NOT NULL,
        "issues" jsonb NOT NULL,
        "issue_description" text,
        "photos" jsonb,
        "service_mode" varchar(64) DEFAULT 'walkin' NOT NULL,
        "preferred_slot" varchar(128),
        "customer_id" varchar(64) REFERENCES "users"("id") ON DELETE SET NULL,
        "customer_name" varchar(255) NOT NULL,
        "customer_phone" varchar(64) NOT NULL,
        "customer_email" varchar(255),
        "customer_address" text,
        "status" varchar(32) DEFAULT 'received' NOT NULL,
        "warranty_status" varchar(32) DEFAULT 'under_warranty' NOT NULL,
        "warranty_abuse_flag" boolean DEFAULT false NOT NULL,
        "assigned_technician" varchar(128),
        "bench_number" varchar(32),
        "technician_notes" text,
        "parts_cost_bdt" integer DEFAULT 0 NOT NULL,
        "labor_charge_bdt" integer DEFAULT 0 NOT NULL,
        "total_cost_bdt" integer DEFAULT 0 NOT NULL,
        "warranty_covered_amount_bdt" integer DEFAULT 0 NOT NULL,
        "customer_payable_bdt" integer DEFAULT 0 NOT NULL,
        "is_paid" boolean DEFAULT false NOT NULL,
        "completed_at" timestamp,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 2. Spare Parts Catalog
    await client.query(`
      CREATE TABLE IF NOT EXISTS "spare_parts" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "part_number" varchar(64) NOT NULL UNIQUE,
        "name" varchar(255) NOT NULL,
        "category" varchar(64) NOT NULL,
        "compatible_models" jsonb NOT NULL,
        "cost_price_bdt" integer NOT NULL,
        "selling_price_bdt" integer NOT NULL,
        "stock_quantity" integer DEFAULT 10 NOT NULL,
        "min_stock_alert" integer DEFAULT 3 NOT NULL,
        "location_id" varchar(64) DEFAULT 'loc_care_lab' NOT NULL REFERENCES "stock_locations"("id"),
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 3. Service Ticket Parts Used
    await client.query(`
      CREATE TABLE IF NOT EXISTS "service_ticket_parts" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "ticket_id" varchar(64) NOT NULL REFERENCES "service_tickets"("id") ON DELETE CASCADE,
        "spare_part_id" varchar(64) NOT NULL REFERENCES "spare_parts"("id"),
        "quantity_used" integer DEFAULT 1 NOT NULL,
        "unit_cost_bdt" integer NOT NULL,
        "unit_price_bdt" integer NOT NULL,
        "installed_by_technician" varchar(128),
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 4. Warranty Records
    await client.query(`
      CREATE TABLE IF NOT EXISTS "warranty_records" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "device_unit_id" varchar(64) REFERENCES "device_units"("id") ON DELETE SET NULL,
        "serial_number" varchar(128) NOT NULL UNIQUE,
        "product_id" varchar(64) REFERENCES "products"("id"),
        "model_name" varchar(255) NOT NULL,
        "order_id" varchar(64) REFERENCES "orders"("id") ON DELETE SET NULL,
        "customer_id" varchar(64) REFERENCES "users"("id") ON DELETE SET NULL,
        "customer_name" varchar(255) NOT NULL,
        "customer_phone" varchar(64) NOT NULL,
        "warranty_months" integer DEFAULT 12 NOT NULL,
        "start_date" timestamp DEFAULT now() NOT NULL,
        "expiry_date" timestamp NOT NULL,
        "status" varchar(32) DEFAULT 'active' NOT NULL,
        "claims_count" integer DEFAULT 0 NOT NULL,
        "total_claims_value_bdt" integer DEFAULT 0 NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 5. Warranty Claims
    await client.query(`
      CREATE TABLE IF NOT EXISTS "warranty_claims" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "claim_number" varchar(64) NOT NULL UNIQUE,
        "warranty_id" varchar(64) NOT NULL REFERENCES "warranty_records"("id") ON DELETE CASCADE,
        "ticket_id" varchar(64) REFERENCES "service_tickets"("id") ON DELETE SET NULL,
        "serial_number" varchar(128) NOT NULL,
        "customer_id" varchar(64) REFERENCES "users"("id") ON DELETE SET NULL,
        "claim_date" timestamp DEFAULT now() NOT NULL,
        "claim_type" varchar(64) NOT NULL,
        "status" varchar(32) DEFAULT 'approved' NOT NULL,
        "rejection_reason" text,
        "coverage_amount_bdt" integer DEFAULT 0 NOT NULL,
        "resolved_by" varchar(128) NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // Performance Indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_service_tickets_serial ON "service_tickets"("serial_number");
      CREATE INDEX IF NOT EXISTS idx_service_tickets_status ON "service_tickets"("status");
      CREATE INDEX IF NOT EXISTS idx_service_tickets_tech ON "service_tickets"("assigned_technician");
      CREATE INDEX IF NOT EXISTS idx_warranty_records_serial ON "warranty_records"("serial_number");
      CREATE INDEX IF NOT EXISTS idx_spare_parts_category ON "spare_parts"("category");
    `);

    await client.query('COMMIT');
    console.log('✅ Service, Warranty & Spare Parts Schema applied to PostgreSQL!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to apply servicing schema:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applyServicing().catch(console.error);
