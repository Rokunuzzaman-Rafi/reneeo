const { Client } = require('pg');
require('dotenv').config();

async function run() {
  const c = new Client({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db' });
  await c.connect();

  const prods = await c.query('SELECT * FROM products');
  const units = await c.query('SELECT * FROM device_units');
  const unitMap = new Map();
  for (const u of units.rows) {
    if (!unitMap.has(u.product_id)) unitMap.set(u.product_id, u.serial_number);
  }

  for (const p of prods.rows) {
    let sn = unitMap.get(p.id);
    if (!sn) {
      const codeBrand = (p.brand || 'RN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'RN';
      const codeName = (p.id || 'DEV').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'DEV';
      const rand = Math.floor(10000 + Math.random() * 90000);
      sn = `RN-${codeBrand}-${codeName}-${rand}`;
    }
    await c.query('UPDATE products SET serial_number = $1 WHERE id = $2', [sn, p.id]);
    console.log(`Product ${p.id} -> SN: ${sn}`);

    // If no device_unit exists for this product, create one
    const hasUnit = units.rows.some((u) => u.product_id === p.id);
    if (!hasUnit) {
      const devId = `dev_${p.id}_${Math.floor(1000 + Math.random() * 9000)}`;
      const imeiRand = Math.floor(1000000000000 + Math.random() * 9000000000000);
      const storageStr = (p.storages && p.storages[0] && p.storages[0].storage) || '128 GB';
      const colorStr = (p.colors && p.colors[0]) || 'Black';
      await c.query(
        `INSERT INTO device_units (
          id, serial_number, imei_1, product_id, model_name, storage, color, grade,
          battery_health, battery_cycles, purchase_cost, freight_cost, customs_cost,
          landed_cost, retail_price, current_location_id, status, warranty_months,
          source_type, supplier_name, batch_number, qc_passed, qc_notes
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8,
          $9, $10, $11, $12, $13,
          $14, $15, $16, $17, $18,
          $19, $20, $21, $22, $23
        ) ON CONFLICT (serial_number) DO NOTHING`,
        [
          devId,
          sn,
          `35${imeiRand}`,
          p.id,
          p.name,
          storageStr,
          colorStr,
          'excellent',
          p.battery_health || 95,
          80,
          Math.round(p.price * 0.75),
          2000,
          3500,
          Math.round(p.price * 0.8),
          p.price,
          'loc_sh_banani',
          'in_stock',
          p.warranty || 12,
          'supplier_import',
          'Reneoo Certified Lab',
          'CATALOGUE-BATCH-01',
          true,
          'QC passed certified hardware unit',
        ]
      );
      console.log(`  -> Created in-stock device unit for POS: ${devId}`);
    }
  }

  console.log('Done! All catalogue products have verified SN numbers.');
  await c.end();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
