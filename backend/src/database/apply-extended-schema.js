const { Client } = require('pg');

async function applyExtendedSchema() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
  });

  await client.connect();
  console.log('⚡ Applying RMA Returns, Payment Gateway, Notifications & Vouchers Schema (PostgreSQL 16 Native DDL)...');

  try {
    // 1. RMA Requests table
    await client.query(`
      CREATE TABLE IF NOT EXISTS rma_requests (
        id VARCHAR(64) PRIMARY KEY,
        rma_number VARCHAR(64) NOT NULL UNIQUE,
        order_id VARCHAR(64) REFERENCES orders(id),
        device_unit_id VARCHAR(64) REFERENCES device_units(id),
        serial_number VARCHAR(128) NOT NULL,
        customer_name VARCHAR(128) NOT NULL,
        customer_phone VARCHAR(64) NOT NULL,
        reason VARCHAR(128) NOT NULL,
        condition_inspected VARCHAR(64),
        status VARCHAR(32) NOT NULL DEFAULT 'requested',
        action_type VARCHAR(32) NOT NULL,
        refund_amount_bdt INTEGER NOT NULL DEFAULT 0,
        replacement_device_unit_id VARCHAR(64) REFERENCES device_units(id),
        journal_entry_id VARCHAR(64) REFERENCES journal_entries(id),
        notes TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "rma_requests" ready');

    // 2. Supplier RMA Shipments table
    await client.query(`
      CREATE TABLE IF NOT EXISTS supplier_rma_shipments (
        id VARCHAR(64) PRIMARY KEY,
        batch_number VARCHAR(64) NOT NULL UNIQUE,
        supplier_id VARCHAR(64) NOT NULL REFERENCES suppliers(id),
        status VARCHAR(32) NOT NULL DEFAULT 'preparing',
        total_units INTEGER NOT NULL,
        total_claim_value_bdt INTEGER NOT NULL,
        credit_note_reference VARCHAR(128),
        shipping_agent_id VARCHAR(64) REFERENCES shipping_agents(id),
        awb_number VARCHAR(128),
        dispatched_at TIMESTAMP,
        resolved_at TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "supplier_rma_shipments" ready');

    // 3. Payment Transactions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS payment_transactions (
        id VARCHAR(64) PRIMARY KEY,
        transaction_number VARCHAR(64) NOT NULL UNIQUE,
        gateway VARCHAR(32) NOT NULL,
        order_id VARCHAR(64) REFERENCES orders(id),
        amount_bdt INTEGER NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'initiated',
        gateway_payment_id VARCHAR(128),
        gateway_trx_id VARCHAR(128),
        customer_phone VARCHAR(64),
        emi_tenure_months INTEGER NOT NULL DEFAULT 0,
        journal_entry_id VARCHAR(64) REFERENCES journal_entries(id),
        callback_data JSONB,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "payment_transactions" ready');

    // 4. Notifications table
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id VARCHAR(64) PRIMARY KEY,
        recipient VARCHAR(128) NOT NULL,
        channel VARCHAR(32) NOT NULL,
        template_code VARCHAR(64) NOT NULL,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'sent',
        reference_type VARCHAR(64),
        reference_id VARCHAR(64),
        sent_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "notifications" ready');

    // 5. Discount Vouchers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS discount_vouchers (
        id VARCHAR(64) PRIMARY KEY,
        code VARCHAR(64) NOT NULL UNIQUE,
        type VARCHAR(32) NOT NULL,
        value INTEGER NOT NULL,
        min_purchase_bdt INTEGER NOT NULL DEFAULT 0,
        max_discount_bdt INTEGER,
        usage_limit INTEGER NOT NULL DEFAULT 1,
        times_used INTEGER NOT NULL DEFAULT 0,
        assigned_user_id VARCHAR(64) REFERENCES users(id),
        expires_at TIMESTAMP NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "discount_vouchers" ready');

    // Indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_rma_serial ON rma_requests(serial_number);
      CREATE INDEX IF NOT EXISTS idx_pay_tx_order ON payment_transactions(order_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient);
      CREATE INDEX IF NOT EXISTS idx_vouchers_code ON discount_vouchers(code);
    `);
    console.log('✓ Indexes for extended modules ready');

    console.log('✅ Extended ERP schema applied successfully to PostgreSQL 16!');
  } catch (err) {
    console.error('Error applying extended schema:', err);
  } finally {
    await client.end();
  }
}

applyExtendedSchema();
