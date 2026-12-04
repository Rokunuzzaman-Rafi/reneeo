const { Client } = require('pg');

async function applyCourierSchema() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
  });

  await client.connect();
  console.log('⚡ Adding Courier Logistics & COD Tracking columns to orders table...');

  try {
    await client.query(`
      ALTER TABLE orders
        ADD COLUMN IF NOT EXISTS courier_name VARCHAR(64),
        ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(128),
        ADD COLUMN IF NOT EXISTS courier_status VARCHAR(64) DEFAULT 'pending_pickup',
        ADD COLUMN IF NOT EXISTS assigned_device_unit_id VARCHAR(64),
        ADD COLUMN IF NOT EXISTS cod_collected_bdt INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS cod_settled BOOLEAN DEFAULT false,
        ADD COLUMN IF NOT EXISTS cod_settled_at TIMESTAMP;
    `);
    console.log('✓ Courier logistics and COD columns ready on table "orders"');

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_orders_tracking ON orders(tracking_number);
      CREATE INDEX IF NOT EXISTS idx_orders_courier ON orders(courier_name);
    `);
    console.log('✓ Courier tracking indexes ready');
  } catch (err) {
    console.error('Error applying courier schema:', err);
  } finally {
    await client.end();
  }
}

applyCourierSchema();
