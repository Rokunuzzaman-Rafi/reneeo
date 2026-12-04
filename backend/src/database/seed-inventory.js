const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedInventory() {
  console.log('🌱 Seeding Warehouses, Showrooms, and Serial/IMEI Device Units...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Seed Stock Locations
    const locations = [
      {
        id: 'loc_wh_central',
        name: 'Central Warehouse & Logistics Hub',
        code: 'WH-CENTRAL',
        type: 'warehouse',
        address: 'Plot 18, Tejgaon I/A, Dhaka-1208',
        contact_phone: '+880 1700 112233',
        manager_name: 'Tanvir Ahmed (Warehouse Operations Lead)',
      },
      {
        id: 'loc_sh_dhanmondi',
        name: 'Dhanmondi Flagship Experience Showroom',
        code: 'SH-DHANMONDI',
        type: 'showroom',
        address: 'House 42, Road 7A, Dhanmondi, Dhaka-1209',
        contact_phone: '+880 1711 334455',
        manager_name: 'Sadia Rahman (Showroom Manager)',
      },
      {
        id: 'loc_sh_banani',
        name: 'Banani Tech Lounge & Showroom',
        code: 'SH-BANANI',
        type: 'showroom',
        address: 'Plot 55, Road 11, Block D, Banani, Dhaka-1213',
        contact_phone: '+880 1722 556677',
        manager_name: 'Kabir Chowdhury (Retail Lead)',
      },
      {
        id: 'loc_care_lab',
        name: 'Reneoo Care Central Diagnostic Lab',
        code: 'LAB-BENCH',
        type: 'service_center',
        address: 'Level 4, Plot 18, Tejgaon I/A, Dhaka',
        contact_phone: '+880 1733 778899',
        manager_name: 'Tanvir Hasan (Lead Lab Technician)',
      },
    ];

    for (const loc of locations) {
      await client.query(
        `INSERT INTO "stock_locations" ("id", "name", "code", "type", "address", "contact_phone", "manager_name")
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT ("id") DO NOTHING`,
        [loc.id, loc.name, loc.code, loc.type, loc.address, loc.contact_phone, loc.manager_name]
      );
    }
    console.log('📍 4 Multi-Location Facilities seeded (Central Warehouse, Dhanmondi, Banani, Care Lab).');

    // 2. Seed Individual Device Units with Serial/IMEI, Landed Costs, and Locations
    const sampleDevices = [
      {
        id: 'dev_ip15pm_01',
        serial_number: 'H0GJ82AK091',
        imei_1: '358942110294812',
        imei_2: '358942110294813',
        product_id: 'ip15pm',
        model_name: 'iPhone 15 Pro Max',
        storage: '256 GB',
        color: 'Natural Titanium',
        grade: 'excellent',
        battery_health: 97,
        battery_cycles: 112,
        purchase_cost: 108000,
        freight_cost: 3200,
        customs_cost: 6500,
        landed_cost: 117700,
        retail_price: 132000,
        current_location_id: 'loc_sh_dhanmondi',
        status: 'in_stock',
        warranty_months: 12,
        source_type: 'supplier_import',
        supplier_name: 'Global Apex Trading (Dubai)',
        batch_number: 'BATCH-2026-DXB-04',
        qc_passed: true,
        qc_notes: 'Flawless display, OEM battery, TrueTone active, 100% genuine parts.',
      },
      {
        id: 'dev_ip15pm_02',
        serial_number: 'H0GJ82AK092',
        imei_1: '358942110294814',
        imei_2: '358942110294815',
        product_id: 'ip15pm',
        model_name: 'iPhone 15 Pro Max',
        storage: '512 GB',
        color: 'Blue Titanium',
        grade: 'like-new',
        battery_health: 99,
        battery_cycles: 48,
        purchase_cost: 122000,
        freight_cost: 3200,
        customs_cost: 7100,
        landed_cost: 132300,
        retail_price: 148000,
        current_location_id: 'loc_wh_central',
        status: 'in_stock',
        warranty_months: 12,
        source_type: 'supplier_import',
        supplier_name: 'Global Apex Trading (Dubai)',
        batch_number: 'BATCH-2026-DXB-04',
        qc_passed: true,
        qc_notes: 'Mint condition, battery cycles verified via hardware analyzer.',
      },
      {
        id: 'dev_ip15pro_01',
        serial_number: 'FK9X72LM441',
        imei_1: '357192084920192',
        imei_2: '357192084920193',
        product_id: 'ip15pro',
        model_name: 'iPhone 15 Pro',
        storage: '128 GB',
        color: 'Black Titanium',
        grade: 'excellent',
        battery_health: 94,
        battery_cycles: 185,
        purchase_cost: 92000,
        freight_cost: 2800,
        customs_cost: 5500,
        landed_cost: 100300,
        retail_price: 112000,
        current_location_id: 'loc_sh_banani',
        status: 'in_stock',
        warranty_months: 12,
        source_type: 'supplier_import',
        supplier_name: 'HK Tech Logistics (Hong Kong)',
        batch_number: 'BATCH-2026-HK-11',
        qc_passed: true,
        qc_notes: 'All buttons responsive, titanium frame pristine.',
      },
      {
        id: 'dev_ip14pro_01',
        serial_number: 'DK4920AM881',
        imei_1: '354891028472910',
        imei_2: '354891028472911',
        product_id: 'ip14pro',
        model_name: 'iPhone 14 Pro',
        storage: '128 GB',
        color: 'Deep Purple',
        grade: 'good',
        battery_health: 89,
        battery_cycles: 310,
        purchase_cost: 68000,
        freight_cost: 2500,
        customs_cost: 4500,
        landed_cost: 75000,
        retail_price: 84500,
        current_location_id: 'loc_care_lab',
        status: 'in_service',
        warranty_months: 12,
        source_type: 'customer_trade_in',
        supplier_name: 'Reneoo Exchange Desk',
        batch_number: 'TRADEIN-DHANMONDI',
        qc_passed: true,
        qc_notes: 'Undergoing battery replacement to 100% original cell before showroom stocking.',
      },
      {
        id: 'dev_mba_m3_01',
        serial_number: 'C02GK92QMD6T',
        imei_1: 'MAC-C02GK92QMD6T',
        product_id: 'mba-m3',
        model_name: 'MacBook Air 15″ M3',
        storage: '8 / 256 GB',
        color: 'Midnight',
        grade: 'like-new',
        battery_health: 100,
        battery_cycles: 14,
        purchase_cost: 105000,
        freight_cost: 4500,
        customs_cost: 7500,
        landed_cost: 117000,
        retail_price: 128000,
        current_location_id: 'loc_sh_dhanmondi',
        status: 'in_stock',
        warranty_months: 12,
        source_type: 'supplier_import',
        supplier_name: 'Global Apex Trading (Dubai)',
        batch_number: 'BATCH-2026-DXB-04',
        qc_passed: true,
        qc_notes: 'Original box and 35W Dual USB-C adapter included.',
      },
    ];

    for (const d of sampleDevices) {
      await client.query(
        `INSERT INTO "device_units" (
          "id", "serial_number", "imei_1", "imei_2", "product_id", "model_name", "storage",
          "color", "grade", "battery_health", "battery_cycles", "purchase_cost", "freight_cost",
          "customs_cost", "landed_cost", "retail_price", "current_location_id", "status",
          "warranty_months", "source_type", "supplier_name", "batch_number", "qc_passed", "qc_notes"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24
        ) ON CONFLICT ("id") DO NOTHING`,
        [
          d.id,
          d.serial_number,
          d.imei_1,
          d.imei_2 || null,
          d.product_id,
          d.model_name,
          d.storage,
          d.color,
          d.grade,
          d.battery_health,
          d.battery_cycles,
          d.purchase_cost,
          d.freight_cost,
          d.customs_cost,
          d.landed_cost,
          d.retail_price,
          d.current_location_id,
          d.status,
          d.warranty_months,
          d.source_type,
          d.supplier_name,
          d.batch_number,
          d.qc_passed,
          d.qc_notes,
        ]
      );

      // Log initial intake event
      await client.query(
        `INSERT INTO "device_history_log" (
          "id", "device_unit_id", "event_type", "to_location_id", "performed_by", "description", "metadata"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT ("id") DO NOTHING`,
        [
          `log_intake_${d.id}`,
          d.id,
          'intake',
          d.current_location_id,
          'System Admin',
          `Device Serial ${d.serial_number} intake completed. Landed Cost: ৳${d.landed_cost}`,
          JSON.stringify({ purchaseCost: d.purchase_cost, landedCost: d.landed_cost, batteryHealth: d.battery_health }),
        ]
      );
    }
    console.log(`📱 ${sampleDevices.length} Serial/IMEI tracked units seeded with landed costs & audit history.`);

    await client.query('COMMIT');
    console.log('✅ Inventory seeding complete!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding inventory:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedInventory().catch(console.error);
