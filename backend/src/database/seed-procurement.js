const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedProcurement() {
  console.log('🌱 Seeding Procurement, Suppliers, Agents, and POs...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const defaultPasswordHash = await bcrypt.hash('supplier2026!', 10);

    // 1. Seed Suppliers
    const suppliersData = [
      {
        id: 'sup_apex_dxb',
        name: 'Global Apex Trading LLC',
        code: 'SUP-DXB-01',
        country: 'United Arab Emirates',
        city: 'Dubai',
        contact_person: 'Rashid Al-Maktoum (Export Director)',
        phone: '+971 4 221 8899',
        email: 'supply@apexglobal.ae',
        password_hash: defaultPasswordHash,
        rating: '4.9',
        currency: 'USD',
        bank_details: {
          bankName: 'Emirates NBD',
          accountNumber: '1029384756',
          swiftCode: 'EBILAEADXXX',
        },
        total_ordered_units: 50,
        total_shipped_units: 20,
        total_payable_bdt: 5200000,
        total_paid_bdt: 3000000,
        total_due_bdt: 2200000,
      },
      {
        id: 'sup_hk_tech',
        name: 'HK Tech Logistics & Wholesale',
        code: 'SUP-HK-02',
        country: 'Hong Kong',
        city: 'Kowloon',
        contact_person: 'Wong Chen (Sales Lead)',
        phone: '+852 2384 9911',
        email: 'sales@hktechwholesale.hk',
        password_hash: defaultPasswordHash,
        rating: '4.8',
        currency: 'USD',
        bank_details: {
          bankName: 'HSBC Hong Kong',
          accountNumber: '8492019482',
          swiftCode: 'HSBCHKHHXXX',
        },
        total_ordered_units: 30,
        total_shipped_units: 30,
        total_payable_bdt: 3150000,
        total_paid_bdt: 3150000,
        total_due_bdt: 0,
      },
    ];

    for (const s of suppliersData) {
      await client.query(
        `INSERT INTO "suppliers" (
          "id", "name", "code", "country", "city", "contact_person", "phone", "email",
          "password_hash", "rating", "currency", "bank_details", "total_ordered_units",
          "total_shipped_units", "total_payable_bdt", "total_paid_bdt", "total_due_bdt"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
        ON CONFLICT ("id") DO NOTHING`,
        [
          s.id,
          s.name,
          s.code,
          s.country,
          s.city,
          s.contact_person,
          s.phone,
          s.email,
          s.password_hash,
          s.rating,
          s.currency,
          s.bank_details,
          s.total_ordered_units,
          s.total_shipped_units,
          s.total_payable_bdt,
          s.total_paid_bdt,
          s.total_due_bdt,
        ]
      );
    }
    console.log('🏢 2 Global Suppliers seeded (Dubai & Hong Kong).');

    // 2. Seed Shipping Agent
    const agent = {
      id: 'agent_skyline',
      name: 'Skyline Express Freight & Customs Clearing Ltd',
      code: 'AGT-SKYLINE',
      contact_person: 'Md. Nazrul Islam (Customs Clearing C&F Agent)',
      phone: '+880 1711 667788',
      email: 'clearing@skylinefreight.com.bd',
      password_hash: defaultPasswordHash,
      mode: 'air_freight',
      base_rate_per_kg: 850,
      customs_handling_fee: 15000,
      total_shipments_count: 8,
      total_payable_bdt: 380000,
      total_paid_bdt: 250000,
      total_due_bdt: 130000,
    };

    await client.query(
      `INSERT INTO "shipping_agents" (
        "id", "name", "code", "contact_person", "phone", "email", "password_hash",
        "mode", "base_rate_per_kg", "customs_handling_fee", "total_shipments_count",
        "total_payable_bdt", "total_paid_bdt", "total_due_bdt"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      ON CONFLICT ("id") DO NOTHING`,
      [
        agent.id,
        agent.name,
        agent.code,
        agent.contact_person,
        agent.phone,
        agent.email,
        agent.password_hash,
        agent.mode,
        agent.base_rate_per_kg,
        agent.customs_handling_fee,
        agent.total_shipments_count,
        agent.total_payable_bdt,
        agent.total_paid_bdt,
        agent.total_due_bdt,
      ]
    );
    console.log('✈️ 1 C&F Shipping Agent seeded (Skyline Express Dhaka).');

    // 3. Seed Purchase Order
    const poId = 'po_2026_001';
    await client.query(
      `INSERT INTO "purchase_orders" (
        "id", "po_number", "supplier_id", "status", "currency", "exchange_rate",
        "subtotal", "subtotal_bdt", "total_units", "shipped_units", "received_units",
        "expected_delivery_date", "notes", "payment_status", "paid_amount_bdt", "due_amount_bdt"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      ON CONFLICT ("id") DO NOTHING`,
      [
        poId,
        'PO-2026-DXB-001',
        'sup_apex_dxb',
        'partially_shipped',
        'USD',
        '122.50',
        42400, // $42,400 USD
        5194000, // ৳5,194,000 BDT
        50,
        20,
        0,
        new Date(Date.now() + 5 * 24 * 3600 * 1000),
        'Q2 Refurbished Apple batch: Grade A+ iPhones directly from Dubai telecom overstock',
        'partially_paid',
        3000000,
        2194000,
      ]
    );

    // 4. Seed Purchase Order Items
    const poItems = [
      {
        id: 'poi_1',
        po_id: poId,
        product_id: 'ip15pm',
        model_name: 'iPhone 15 Pro Max',
        storage: '256 GB',
        color: 'Natural Titanium',
        grade: 'excellent',
        quantity_ordered: 25,
        quantity_dispatched: 10,
        quantity_received: 0,
        unit_price: 880, // $880 USD
        unit_price_bdt: 107800,
        total_price_bdt: 2695000,
      },
      {
        id: 'poi_2',
        po_id: poId,
        product_id: 'ip15pro',
        model_name: 'iPhone 15 Pro',
        storage: '128 GB',
        color: 'Black Titanium',
        grade: 'excellent',
        quantity_ordered: 25,
        quantity_dispatched: 10,
        quantity_received: 0,
        unit_price: 750, // $750 USD
        unit_price_bdt: 91875,
        total_price_bdt: 2296875,
      },
    ];

    for (const item of poItems) {
      await client.query(
        `INSERT INTO "purchase_order_items" (
          "id", "po_id", "product_id", "model_name", "storage", "color", "grade",
          "quantity_ordered", "quantity_dispatched", "quantity_received", "unit_price",
          "unit_price_bdt", "total_price_bdt"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT ("id") DO NOTHING`,
        [
          item.id,
          item.po_id,
          item.product_id,
          item.model_name,
          item.storage,
          item.color,
          item.grade,
          item.quantity_ordered,
          item.quantity_dispatched,
          item.quantity_received,
          item.unit_price,
          item.unit_price_bdt,
          item.total_price_bdt,
        ]
      );
    }
    console.log('📋 Purchase Order PO-2026-DXB-001 seeded with line items.');

    // 5. Seed Partial Shipment
    const shpId = 'shp_dxb_001';
    await client.query(
      `INSERT INTO "procurement_shipments" (
        "id", "shipment_number", "po_id", "shipping_agent_id", "tracking_airway_bill",
        "mode", "status", "total_units_in_shipment", "freight_charge_bdt",
        "customs_duty_charge_bdt", "clearing_charge_bdt", "total_shipping_cost_bdt",
        "shipping_cost_per_unit_bdt", "dispatch_date", "estimated_arrival_date",
        "destination_location_id", "payment_status", "notes"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      ON CONFLICT ("id") DO NOTHING`,
      [
        shpId,
        'SHP-DXB-DAC-004',
        poId,
        'agent_skyline',
        'EK-74920194-DAC',
        'air',
        'in_transit',
        20,
        64000,
        130000,
        15000,
        209000, // Total shipping cost
        10450, // Landed shipping overhead per unit: ৳10,450
        new Date(Date.now() - 2 * 24 * 3600 * 1000),
        new Date(Date.now() + 1 * 24 * 3600 * 1000),
        'loc_wh_central',
        'unpaid',
        'Consignment shipped via Emirates SkyCargo EK584 to Hazrat Shahjalal International Airport (DAC)',
      ]
    );

    // 6. Seed Shipment Items
    await client.query(
      `INSERT INTO "procurement_shipment_items" (
        "id", "shipment_id", "po_item_id", "product_id", "model_name", "storage", "color",
        "grade", "quantity_sent", "quantity_received", "unit_purchase_cost_bdt",
        "allocated_shipping_cost_bdt", "calculated_landed_cost_bdt"
      ) VALUES 
      ('shpi_1', $1, 'poi_1', 'ip15pm', 'iPhone 15 Pro Max', '256 GB', 'Natural Titanium', 'excellent', 10, 0, 107800, 10450, 118250),
      ('shpi_2', $1, 'poi_2', 'ip15pro', 'iPhone 15 Pro', '128 GB', 'Black Titanium', 'excellent', 10, 0, 91875, 10450, 102325)
      ON CONFLICT ("id") DO NOTHING`,
      [shpId]
    );
    console.log('📦 Shipment SHP-DXB-DAC-004 (20 units in transit) seeded with calculated landed costs.');

    await client.query('COMMIT');
    console.log('✅ Procurement seed completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding procurement:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedProcurement().catch(console.error);
