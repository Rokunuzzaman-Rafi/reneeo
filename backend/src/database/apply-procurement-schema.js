const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function applyProcurement() {
  console.log('📦 Applying Procurement & Supply Chain Schema...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Suppliers
    await client.query(`
      CREATE TABLE IF NOT EXISTS "suppliers" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "name" varchar(255) NOT NULL,
        "code" varchar(32) NOT NULL UNIQUE,
        "country" varchar(64) NOT NULL,
        "city" varchar(64) NOT NULL,
        "contact_person" varchar(128),
        "phone" varchar(64) NOT NULL,
        "email" varchar(255) NOT NULL UNIQUE,
        "password_hash" varchar(255),
        "rating" numeric(3, 1) DEFAULT '4.8',
        "currency" varchar(8) DEFAULT 'USD' NOT NULL,
        "bank_details" jsonb,
        "total_ordered_units" integer DEFAULT 0 NOT NULL,
        "total_shipped_units" integer DEFAULT 0 NOT NULL,
        "total_payable_bdt" integer DEFAULT 0 NOT NULL,
        "total_paid_bdt" integer DEFAULT 0 NOT NULL,
        "total_due_bdt" integer DEFAULT 0 NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 2. Shipping Agents
    await client.query(`
      CREATE TABLE IF NOT EXISTS "shipping_agents" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "name" varchar(255) NOT NULL,
        "code" varchar(32) NOT NULL UNIQUE,
        "contact_person" varchar(128),
        "phone" varchar(64) NOT NULL,
        "email" varchar(255) NOT NULL UNIQUE,
        "password_hash" varchar(255),
        "mode" varchar(32) DEFAULT 'air_freight' NOT NULL,
        "base_rate_per_kg" integer DEFAULT 0,
        "customs_handling_fee" integer DEFAULT 0,
        "total_shipments_count" integer DEFAULT 0 NOT NULL,
        "total_payable_bdt" integer DEFAULT 0 NOT NULL,
        "total_paid_bdt" integer DEFAULT 0 NOT NULL,
        "total_due_bdt" integer DEFAULT 0 NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 3. Purchase Orders
    await client.query(`
      CREATE TABLE IF NOT EXISTS "purchase_orders" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "po_number" varchar(64) NOT NULL UNIQUE,
        "supplier_id" varchar(64) NOT NULL REFERENCES "suppliers"("id"),
        "status" varchar(32) DEFAULT 'draft' NOT NULL,
        "currency" varchar(8) DEFAULT 'USD' NOT NULL,
        "exchange_rate" numeric(8, 2) DEFAULT '122.50' NOT NULL,
        "subtotal" integer NOT NULL,
        "subtotal_bdt" integer NOT NULL,
        "total_units" integer NOT NULL,
        "shipped_units" integer DEFAULT 0 NOT NULL,
        "received_units" integer DEFAULT 0 NOT NULL,
        "expected_delivery_date" timestamp,
        "notes" text,
        "payment_status" varchar(32) DEFAULT 'unpaid' NOT NULL,
        "paid_amount_bdt" integer DEFAULT 0 NOT NULL,
        "due_amount_bdt" integer DEFAULT 0 NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 4. Purchase Order Items
    await client.query(`
      CREATE TABLE IF NOT EXISTS "purchase_order_items" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "po_id" varchar(64) NOT NULL REFERENCES "purchase_orders"("id") ON DELETE CASCADE,
        "product_id" varchar(64) REFERENCES "products"("id"),
        "model_name" varchar(255) NOT NULL,
        "storage" varchar(64) NOT NULL,
        "color" varchar(64) NOT NULL,
        "grade" varchar(64) DEFAULT 'excellent' NOT NULL,
        "quantity_ordered" integer NOT NULL,
        "quantity_dispatched" integer DEFAULT 0 NOT NULL,
        "quantity_received" integer DEFAULT 0 NOT NULL,
        "unit_price" integer NOT NULL,
        "unit_price_bdt" integer NOT NULL,
        "total_price_bdt" integer NOT NULL
      );
    `);

    // 5. Procurement Shipments
    await client.query(`
      CREATE TABLE IF NOT EXISTS "procurement_shipments" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "shipment_number" varchar(64) NOT NULL UNIQUE,
        "po_id" varchar(64) NOT NULL REFERENCES "purchase_orders"("id"),
        "shipping_agent_id" varchar(64) NOT NULL REFERENCES "shipping_agents"("id"),
        "tracking_airway_bill" varchar(128),
        "mode" varchar(32) DEFAULT 'air' NOT NULL,
        "status" varchar(32) DEFAULT 'agent_received' NOT NULL,
        "total_units_in_shipment" integer NOT NULL,
        "freight_charge_bdt" integer DEFAULT 0 NOT NULL,
        "customs_duty_charge_bdt" integer DEFAULT 0 NOT NULL,
        "clearing_charge_bdt" integer DEFAULT 0 NOT NULL,
        "total_shipping_cost_bdt" integer DEFAULT 0 NOT NULL,
        "shipping_cost_per_unit_bdt" integer DEFAULT 0 NOT NULL,
        "dispatch_date" timestamp,
        "estimated_arrival_date" timestamp,
        "actual_arrival_date" timestamp,
        "destination_location_id" varchar(64) DEFAULT 'loc_wh_central' NOT NULL REFERENCES "stock_locations"("id"),
        "payment_status" varchar(32) DEFAULT 'unpaid' NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 6. Procurement Shipment Items
    await client.query(`
      CREATE TABLE IF NOT EXISTS "procurement_shipment_items" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "shipment_id" varchar(64) NOT NULL REFERENCES "procurement_shipments"("id") ON DELETE CASCADE,
        "po_item_id" varchar(64) NOT NULL REFERENCES "purchase_order_items"("id"),
        "product_id" varchar(64) REFERENCES "products"("id"),
        "model_name" varchar(255) NOT NULL,
        "storage" varchar(64) NOT NULL,
        "color" varchar(64) NOT NULL,
        "grade" varchar(64) DEFAULT 'excellent' NOT NULL,
        "quantity_sent" integer NOT NULL,
        "quantity_received" integer DEFAULT 0 NOT NULL,
        "unit_purchase_cost_bdt" integer NOT NULL,
        "allocated_shipping_cost_bdt" integer DEFAULT 0 NOT NULL,
        "calculated_landed_cost_bdt" integer NOT NULL
      );
    `);

    // 7. Procurement Discrepancies
    await client.query(`
      CREATE TABLE IF NOT EXISTS "procurement_discrepancies" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "report_number" varchar(64) NOT NULL UNIQUE,
        "shipment_id" varchar(64) NOT NULL REFERENCES "procurement_shipments"("id"),
        "po_id" varchar(64) NOT NULL REFERENCES "purchase_orders"("id"),
        "supplier_id" varchar(64) NOT NULL REFERENCES "suppliers"("id"),
        "shipping_agent_id" varchar(64) NOT NULL REFERENCES "shipping_agents"("id"),
        "status" varchar(32) DEFAULT 'pending_review' NOT NULL,
        "expected_count" integer NOT NULL,
        "actual_received_count" integer NOT NULL,
        "discrepancy_type" varchar(64) NOT NULL,
        "affected_serials_or_imeis" jsonb,
        "discrepancy_value_bdt" integer DEFAULT 0 NOT NULL,
        "resolution_notes" text,
        "reported_by" varchar(128) NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // 8. Procurement Payments
    await client.query(`
      CREATE TABLE IF NOT EXISTS "procurement_payments" (
        "id" varchar(64) PRIMARY KEY NOT NULL,
        "payment_number" varchar(64) NOT NULL UNIQUE,
        "payable_type" varchar(32) NOT NULL,
        "supplier_id" varchar(64) REFERENCES "suppliers"("id"),
        "shipping_agent_id" varchar(64) REFERENCES "shipping_agents"("id"),
        "po_id" varchar(64) REFERENCES "purchase_orders"("id"),
        "shipment_id" varchar(64) REFERENCES "procurement_shipments"("id"),
        "amount_bdt" integer NOT NULL,
        "payment_method" varchar(64) DEFAULT 'bank_wire_tt' NOT NULL,
        "transaction_reference" varchar(128),
        "installment_number" integer DEFAULT 1 NOT NULL,
        "payment_date" timestamp DEFAULT now() NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);

    // Performance Indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier ON "purchase_orders"("supplier_id");
      CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON "purchase_orders"("status");
      CREATE INDEX IF NOT EXISTS idx_procurement_shipments_po ON "procurement_shipments"("po_id");
      CREATE INDEX IF NOT EXISTS idx_procurement_shipments_agent ON "procurement_shipments"("shipping_agent_id");
      CREATE INDEX IF NOT EXISTS idx_procurement_shipments_status ON "procurement_shipments"("status");
    `);

    await client.query('COMMIT');
    console.log('✅ Procurement Schema successfully applied to PostgreSQL!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to apply procurement schema:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applyProcurement().catch(console.error);
