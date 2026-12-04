const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedServicing() {
  console.log('🌱 Seeding Service, Spare Parts & Warranty Records...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Seed Spare Parts
    const parts = [
      {
        id: 'part_disp_15pm',
        part_number: 'PART-SCR-IP15PM',
        name: 'OEM Super Retina XDR OLED Display for iPhone 15 Pro Max',
        category: 'display',
        compatible_models: ['iPhone 15 Pro Max'],
        cost_price_bdt: 22000,
        selling_price_bdt: 28000,
        stock_quantity: 8,
        min_stock_alert: 2,
        location_id: 'loc_care_lab',
      },
      {
        id: 'part_disp_14pro',
        part_number: 'PART-SCR-IP14P',
        name: 'OEM OLED 120Hz ProMotion Display for iPhone 14 Pro',
        category: 'display',
        compatible_models: ['iPhone 14 Pro'],
        cost_price_bdt: 16500,
        selling_price_bdt: 22000,
        stock_quantity: 6,
        min_stock_alert: 2,
        location_id: 'loc_care_lab',
      },
      {
        id: 'part_bat_15pro',
        part_number: 'PART-BAT-IP15P',
        name: 'Original Certified Battery Pack 3274mAh for iPhone 15 Pro',
        category: 'battery',
        compatible_models: ['iPhone 15 Pro'],
        cost_price_bdt: 4500,
        selling_price_bdt: 6500,
        stock_quantity: 15,
        min_stock_alert: 4,
        location_id: 'loc_care_lab',
      },
      {
        id: 'part_bat_14pro',
        part_number: 'PART-BAT-IP14P',
        name: 'Original Certified Battery Pack 3200mAh for iPhone 14 Pro',
        category: 'battery',
        compatible_models: ['iPhone 14 Pro'],
        cost_price_bdt: 3800,
        selling_price_bdt: 5500,
        stock_quantity: 12,
        min_stock_alert: 3,
        location_id: 'loc_care_lab',
      },
      {
        id: 'part_cam_14pro',
        part_number: 'PART-CAM-IP14P',
        name: '48MP Main Quad-Pixel Camera Module for iPhone 14 Pro',
        category: 'camera',
        compatible_models: ['iPhone 14 Pro'],
        cost_price_bdt: 8500,
        selling_price_bdt: 12000,
        stock_quantity: 4,
        min_stock_alert: 1,
        location_id: 'loc_care_lab',
      },
      {
        id: 'part_port_15pm',
        part_number: 'PART-USB-IP15PM',
        name: 'USB-C Charging Flex & Microphone Array for iPhone 15 Pro Max',
        category: 'charging_port',
        compatible_models: ['iPhone 15 Pro Max'],
        cost_price_bdt: 2200,
        selling_price_bdt: 3500,
        stock_quantity: 10,
        min_stock_alert: 3,
        location_id: 'loc_care_lab',
      },
    ];

    for (const p of parts) {
      await client.query(
        `INSERT INTO "spare_parts" (
          "id", "part_number", "name", "category", "compatible_models",
          "cost_price_bdt", "selling_price_bdt", "stock_quantity", "min_stock_alert", "location_id"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT ("id") DO NOTHING`,
        [p.id, p.part_number, p.name, p.category, JSON.stringify(p.compatible_models), p.cost_price_bdt, p.selling_price_bdt, p.stock_quantity, p.min_stock_alert, p.location_id]
      );
    }
    console.log('🔧 6 Certified OEM Spare Parts seeded in Central Care Lab inventory.');

    // 2. Seed Active Warranties
    const warranties = [
      {
        id: 'war_1',
        device_unit_id: 'dev_ip15pm_01',
        serial_number: 'H0GJ82AK091',
        product_id: 'ip15pm',
        model_name: 'iPhone 15 Pro Max',
        order_id: 'RN-84920',
        customer_id: 'usr_demo_1',
        customer_name: 'Demo Customer',
        customer_phone: '+880 1711 223344',
        warranty_months: 12,
        start_date: new Date(Date.now() - 30 * 24 * 3600 * 1000),
        expiry_date: new Date(Date.now() + 335 * 24 * 3600 * 1000),
        status: 'active',
        claims_count: 0,
        total_claims_value_bdt: 0,
      },
      {
        id: 'war_2',
        device_unit_id: 'dev_ip15pro_01',
        serial_number: 'FK9X72LM441',
        product_id: 'ip15pro',
        model_name: 'iPhone 15 Pro',
        customer_id: 'usr_demo_1',
        customer_name: 'Sadia Rahman',
        customer_phone: '+880 1711 002233',
        warranty_months: 12,
        start_date: new Date(Date.now() - 60 * 24 * 3600 * 1000),
        expiry_date: new Date(Date.now() + 305 * 24 * 3600 * 1000),
        status: 'active',
        claims_count: 1,
        total_claims_value_bdt: 6500,
      },
    ];

    for (const w of warranties) {
      await client.query(
        `INSERT INTO "warranty_records" (
          "id", "device_unit_id", "serial_number", "product_id", "model_name",
          "order_id", "customer_id", "customer_name", "customer_phone",
          "warranty_months", "start_date", "expiry_date", "status", "claims_count", "total_claims_value_bdt"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        ON CONFLICT ("id") DO NOTHING`,
        [
          w.id,
          w.device_unit_id,
          w.serial_number,
          w.product_id,
          w.model_name,
          w.order_id || null,
          w.customer_id,
          w.customer_name,
          w.customer_phone,
          w.warranty_months,
          w.start_date,
          w.expiry_date,
          w.status,
          w.claims_count,
          w.total_claims_value_bdt,
        ]
      );
    }
    console.log('🛡️ 2 Active 12-Month Hardware Warranties seeded.');

    // 3. Seed Service Ticket
    const ticketId = 'srv_2026_001';
    await client.query(
      `INSERT INTO "service_tickets" (
        "id", "ticket_number", "device_unit_id", "serial_number", "imei", "device_type",
        "model_name", "issues", "issue_description", "service_mode", "customer_id",
        "customer_name", "customer_phone", "customer_email", "status", "warranty_status",
        "assigned_technician", "bench_number", "parts_cost_bdt", "labor_charge_bdt",
        "total_cost_bdt", "warranty_covered_amount_bdt", "customer_payable_bdt"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
      ON CONFLICT ("id") DO NOTHING`,
      [
        ticketId,
        'SRV-2026-0042',
        'dev_ip14pro_01',
        'DK4920AM881',
        '354891028472910',
        'iphone',
        'iPhone 14 Pro',
        JSON.stringify(['battery_drain', 'screen_tint']),
        'Device shuts down at 20% battery. Green vertical line on OLED after accidental drop.',
        'walkin',
        'usr_demo_1',
        'Rahim Chowdhury',
        '+880 1819 554433',
        'rahim@example.com',
        'repair_in_progress',
        'under_warranty',
        'Tanvir Hasan (Lead Lab Technician)',
        'BENCH-02',
        22000,
        2500,
        24500,
        24500, // 100% covered under Reneoo Motherboard & Display Warranty
        0,
      ]
    );

    // Seed Part used for this ticket
    await client.query(
      `INSERT INTO "service_ticket_parts" (
        "id", "ticket_id", "spare_part_id", "quantity_used", "unit_cost_bdt", "unit_price_bdt", "installed_by_technician"
      ) VALUES ('stp_1', $1, 'part_disp_14pro', 1, 16500, 22000, 'Tanvir Hasan')
      ON CONFLICT ("id") DO NOTHING`,
      [ticketId]
    );

    // Seed Warranty Claim for this ticket
    await client.query(
      `INSERT INTO "warranty_claims" (
        "id", "claim_number", "warranty_id", "ticket_id", "serial_number",
        "customer_id", "claim_type", "status", "coverage_amount_bdt", "resolved_by", "notes"
      ) VALUES (
        'clm_1', 'CLM-2026-0034', 'war_2', $1, 'DK4920AM881',
        'usr_demo_1', 'screen_issue', 'approved', 22000, 'Tanvir Hasan', 'Genuine OLED panel replacement under standard 12-month warranty'
      ) ON CONFLICT ("id") DO NOTHING`,
      [ticketId]
    );

    console.log('🛠️ Service Ticket SRV-2026-0042 in progress seeded at BENCH-02.');

    await client.query('COMMIT');
    console.log('✅ Service, Warranty & Spare Parts seeding complete!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding servicing:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedServicing().catch(console.error);
