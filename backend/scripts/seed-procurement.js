const { Pool } = require('pg');
require('dotenv').config({ path: __dirname + '/../.env' });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedProcurement() {
  console.log('🚀 Seeding Procurement & Global Supply Chain Data in PostgreSQL...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 0. Fetch existing products to map valid product_ids
    const existingProds = await client.query('SELECT id, name FROM products');
    const findProdId = (keyword) => {
      const match = existingProds.rows.find((p) => p.name.toLowerCase().includes(keyword.toLowerCase()));
      return match ? match.id : null;
    };

    const ip15proId = findProdId('iPhone 15 Pro') || null;
    const ip13Id = findProdId('iPhone 13') || null;
    const s24Id = findProdId('S24') || findProdId('Samsung') || null;
    const macAirId = findProdId('MacBook') || null;
    const pixelId = findProdId('Pixel') || null;

    // 1. Ensure central warehouse location exists
    await client.query(`
      INSERT INTO stock_locations (id, name, code, type, address, contact_phone, manager_name, is_active)
      VALUES 
        ('loc_wh_central', 'Central Warehouse & Logistics Hub', 'WH-CENTRAL', 'warehouse', 'Plot 18, Tejgaon I/A, Dhaka-1208', '+880 1700 112233', 'Tanvir Ahmed (Warehouse Operations Lead)', true),
        ('loc_hub_gulshan', 'Gulshan 2 Flagship Hub', 'HUB-GULSHAN', 'showroom', 'Road 71, Gulshan 2, Dhaka-1212', '+880 1711 001122', 'Sabbir Hossain (Store Manager)', true)
      ON CONFLICT (id) DO UPDATE SET 
        name = EXCLUDED.name,
        address = EXCLUDED.address,
        manager_name = EXCLUDED.manager_name;
    `);

    // 2. Global Suppliers (Dubai, Hong Kong, USA, Japan)
    await client.query(`
      INSERT INTO suppliers (
        id, name, code, country, city, contact_person, phone, email, rating, currency, bank_details,
        total_ordered_units, total_shipped_units, total_payable_bdt, total_paid_bdt, total_due_bdt, is_active
      ) VALUES
        (
          'sup_apex_dxb',
          'Global Apex Trading LLC',
          'SUP-DXB-01',
          'United Arab Emirates',
          'Dubai',
          'Rashid Al-Maktoum (Export Director)',
          '+971 4 221 8899',
          'supply@apexglobal.ae',
          4.9,
          'AED',
          '{"bankName": "Emirates NBD", "swiftCode": "EBILAEADXXX", "accountNumber": "1029384756"}',
          120,
          95,
          12450000,
          10800000,
          1650000,
          true
        ),
        (
          'sup_hk_tech',
          'Pacific Core Tech Ltd',
          'SUP-HKG-02',
          'Hong Kong',
          'Kowloon',
          'David Chen (Head of Global Wholesale)',
          '+852 2341 8900',
          'chen.d@pacificorehk.com',
          4.9,
          'USD',
          '{"bankName": "HSBC Hong Kong", "swiftCode": "HSBCHKHHXXX", "accountNumber": "8821940192"}',
          90,
          65,
          19800000,
          17200000,
          2600000,
          true
        ),
        (
          'sup_usa_mce',
          'Manhattan Certified Exchange Inc.',
          'SUP-USA-03',
          'United States',
          'New York',
          'Sarah Jenkins (Enterprise Accounts)',
          '+1 212 555 0192',
          's.jenkins@mancertified.com',
          4.8,
          'USD',
          '{"bankName": "JPMorgan Chase", "swiftCode": "CHASUS33XXX", "accountNumber": "4491029481"}',
          40,
          40,
          8900000,
          8900000,
          0,
          true
        ),
        (
          'sup_jpn_tokyo',
          'Tokyo Shinjuku Re-Device Corp',
          'SUP-JPN-04',
          'Japan',
          'Tokyo',
          'Kenji Sato (Refurbished Division)',
          '+81 3 5550 4910',
          'kenji.sato@redevice-jp.com',
          4.7,
          'USD',
          '{"bankName": "MUFG Bank Tokyo", "swiftCode": "BOTKJPJTXXX", "accountNumber": "1940192841"}',
          30,
          15,
          4100000,
          2500000,
          1600000,
          true
        )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        code = EXCLUDED.code,
        country = EXCLUDED.country,
        city = EXCLUDED.city,
        contact_person = EXCLUDED.contact_person,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        rating = EXCLUDED.rating,
        currency = EXCLUDED.currency,
        bank_details = EXCLUDED.bank_details,
        total_ordered_units = EXCLUDED.total_ordered_units,
        total_shipped_units = EXCLUDED.total_shipped_units,
        total_payable_bdt = EXCLUDED.total_payable_bdt,
        total_paid_bdt = EXCLUDED.total_paid_bdt,
        total_due_bdt = EXCLUDED.total_due_bdt;
    `);

    // 3. Shipping Agents & C&F Freight Forwarders
    await client.query(`
      INSERT INTO shipping_agents (
        id, name, code, contact_person, phone, email, mode, base_rate_per_kg, customs_handling_fee,
        total_shipments_count, total_payable_bdt, total_paid_bdt, total_due_bdt, is_active
      ) VALUES
        (
          'agent_skyline',
          'Skyline Express Freight & Customs Clearing Ltd',
          'AGT-SKYLINE',
          'Md. Nazrul Islam (Customs Clearing C&F Lead)',
          '+880 1711 667788',
          'clearing@skylinefreight.com.bd',
          'air_freight',
          850,
          15000,
          42,
          480000,
          350000,
          130000,
          true
        ),
        (
          'agent_fastwing',
          'FastWing Express Logistics BD',
          'AGT-FASTWING',
          'Zakir Hossain (Air Cargo Specialist)',
          '+880 1711 889900',
          'zakir@fastwingbd.com',
          'air_freight',
          890,
          18000,
          38,
          560000,
          420000,
          140000,
          true
        ),
        (
          'agent_oceangate',
          'OceanGate Clearing & Forwarding Ltd',
          'AGT-OCEANGATE',
          'Nurul Islam (Sea Port Clearing Officer)',
          '+880 1819 223344',
          'nurul@oceangate-ctg.com',
          'sea_cargo',
          320,
          25000,
          18,
          290000,
          200000,
          90000,
          true
        )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        code = EXCLUDED.code,
        contact_person = EXCLUDED.contact_person,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        mode = EXCLUDED.mode,
        base_rate_per_kg = EXCLUDED.base_rate_per_kg,
        customs_handling_fee = EXCLUDED.customs_handling_fee,
        total_shipments_count = EXCLUDED.total_shipments_count,
        total_payable_bdt = EXCLUDED.total_payable_bdt,
        total_paid_bdt = EXCLUDED.total_paid_bdt,
        total_due_bdt = EXCLUDED.total_due_bdt;
    `);

    // 4. Purchase Orders
    await client.query(`
      INSERT INTO purchase_orders (
        id, po_number, supplier_id, status, currency, exchange_rate, subtotal, subtotal_bdt,
        total_units, shipped_units, received_units, expected_delivery_date, notes, payment_status,
        paid_amount_bdt, due_amount_bdt
      ) VALUES
        (
          'po_2026_089',
          'PO-2026-089',
          'sup_apex_dxb',
          'partially_shipped',
          'AED',
          32.80,
          132500,
          4346000,
          50,
          35,
          0,
          NOW() + INTERVAL '5 days',
          'Direct from Dubai JAFZA hub. Inspected with 42-point diagnostic. Battery health strictly > 92%. Original trays included.',
          'partially_paid',
          3000000,
          1346000
        ),
        (
          'po_2026_090',
          'PO-2026-090',
          'sup_hk_tech',
          'supplier_preparing',
          'USD',
          121.50,
          18000,
          2187000,
          25,
          0,
          0,
          NOW() + INTERVAL '9 days',
          'HK export customs documentation clearance in progress. Includes OEM MagSafe charging cables.',
          'partially_paid',
          1000000,
          1187000
        ),
        (
          'po_2026_091',
          'PO-2026-091',
          'sup_usa_mce',
          'completed',
          'USD',
          121.50,
          14400,
          1749600,
          40,
          40,
          40,
          NOW() - INTERVAL '3 days',
          'Fully cleared through Dhaka Airport Cargo customs. IMEI serialized into Central Warehouse stock.',
          'paid',
          1749600,
          0
        ),
        (
          'po_2026_092',
          'PO-2026-092',
          'sup_apex_dxb',
          'partially_shipped',
          'AED',
          32.80,
          63000,
          2066400,
          20,
          10,
          0,
          NOW() + INTERVAL '7 days',
          'Middle Eastern international unlocked models (Dual SIM physical + eSIM). BTRC pre-clearance completed.',
          'paid',
          2066400,
          0
        ),
        (
          'po_2026_093',
          'PO-2026-093',
          'sup_jpn_tokyo',
          'placed',
          'USD',
          122.50,
          25000,
          3062500,
          30,
          0,
          0,
          NOW() + INTERVAL '14 days',
          'Japanese pristine grade inventory: Pixel 8 Pro & Galaxy S24 Ultra batch.',
          'unpaid',
          0,
          3062500
        )
      ON CONFLICT (id) DO UPDATE SET
        po_number = EXCLUDED.po_number,
        supplier_id = EXCLUDED.supplier_id,
        status = EXCLUDED.status,
        currency = EXCLUDED.currency,
        exchange_rate = EXCLUDED.exchange_rate,
        subtotal = EXCLUDED.subtotal,
        subtotal_bdt = EXCLUDED.subtotal_bdt,
        total_units = EXCLUDED.total_units,
        shipped_units = EXCLUDED.shipped_units,
        received_units = EXCLUDED.received_units,
        notes = EXCLUDED.notes,
        payment_status = EXCLUDED.payment_status,
        paid_amount_bdt = EXCLUDED.paid_amount_bdt,
        due_amount_bdt = EXCLUDED.due_amount_bdt;
    `);

    // 5. Purchase Order Line Items
    await client.query(`
      INSERT INTO purchase_order_items (
        id, po_id, product_id, model_name, storage, color, grade, quantity_ordered,
        quantity_dispatched, quantity_received, unit_price, unit_price_bdt, total_price_bdt
      ) VALUES
        ('poi_89_1', 'po_2026_089', $1, 'iPhone 15 Pro', '128 GB', 'Natural Titanium', 'Grade A+ Pristine', 30, 20, 0, 2500, 82000, 2460000),
        ('poi_89_2', 'po_2026_089', $1, 'iPhone 15 Pro', '256 GB', 'Black Titanium', 'Grade A+ Pristine', 20, 15, 0, 2875, 94300, 1886000),
        ('poi_90_1', 'po_2026_090', $2, 'MacBook Air M2', '256 GB', 'Space Gray', 'Grade A Like-New', 15, 0, 0, 700, 85050, 1275750),
        ('poi_90_2', 'po_2026_090', $2, 'MacBook Air M2', '512 GB', 'Starlight', 'Grade A Like-New', 10, 0, 0, 750, 91125, 911250),
        ('poi_91_1', 'po_2026_091', $3, 'iPhone 13', '128 GB', 'Midnight', 'Grade A Refurbished', 40, 40, 40, 360, 43740, 1749600),
        ('poi_92_1', 'po_2026_092', $4, 'Samsung Galaxy S24 Ultra', '256 GB', 'Titanium Black', 'Brand New Sealed', 20, 10, 0, 3150, 103320, 2066400),
        ('poi_93_1', 'po_2026_093', $4, 'Samsung Galaxy S24 Ultra', '512 GB', 'Titanium Gray', 'Like-New Pristine', 15, 0, 0, 850, 104125, 1561875),
        ('poi_93_2', 'po_2026_093', $5, 'Google Pixel 8 Pro', '256 GB', 'Obsidian', 'Certified Excellent', 15, 0, 0, 520, 63700, 955500)
      ON CONFLICT (id) DO UPDATE SET
        model_name = EXCLUDED.model_name,
        storage = EXCLUDED.storage,
        color = EXCLUDED.color,
        grade = EXCLUDED.grade,
        quantity_ordered = EXCLUDED.quantity_ordered,
        quantity_dispatched = EXCLUDED.quantity_dispatched,
        quantity_received = EXCLUDED.quantity_received,
        unit_price = EXCLUDED.unit_price,
        unit_price_bdt = EXCLUDED.unit_price_bdt,
        total_price_bdt = EXCLUDED.total_price_bdt;
    `, [ip15proId, macAirId, ip13Id, s24Id, pixelId]);

    // 6. Procurement Shipments
    await client.query(`
      INSERT INTO procurement_shipments (
        id, shipment_number, po_id, shipping_agent_id, tracking_airway_bill, mode, status,
        total_units_in_shipment, freight_charge_bdt, customs_duty_charge_bdt, clearing_charge_bdt,
        total_shipping_cost_bdt, shipping_cost_per_unit_bdt, dispatch_date, estimated_arrival_date,
        destination_location_id, payment_status, notes
      ) VALUES
        (
          'shp_dxb_9921',
          'SHP-DXB-9921',
          'po_2026_089',
          'agent_fastwing',
          'EK-74920194-DAC',
          'air',
          'in_transit',
          35,
          112000,
          225000,
          25000,
          362000,
          10342,
          NOW() - INTERVAL '2 days',
          NOW() + INTERVAL '3 days',
          'loc_wh_central',
          'unpaid',
          'Consignment via Emirates SkyCargo EK584 to Dhaka (DAC). Awaiting customs landing verification.'
        ),
        (
          'shp_hkg_4412',
          'SHP-HKG-4412',
          'po_2026_090',
          'agent_skyline',
          'CX-88301928-DAC',
          'air',
          'agent_received',
          25,
          85000,
          175000,
          20000,
          280000,
          11200,
          NOW() - INTERVAL '1 day',
          NOW() + INTERVAL '7 days',
          'loc_wh_central',
          'unpaid',
          'Cathay Pacific Cargo consignment from Hong Kong International Airport.'
        ),
        (
          'shp_nyc_1092',
          'SHP-NYC-1092',
          'po_2026_091',
          'agent_skyline',
          'QR-99014281-DAC',
          'air',
          'verified_and_stocked',
          40,
          145000,
          260000,
          30000,
          435000,
          10875,
          NOW() - INTERVAL '7 days',
          NOW() - INTERVAL '3 days',
          'loc_wh_central',
          'paid',
          'Full consignment verified, inspected and ingested into Central Warehouse stock.'
        ),
        (
          'shp_dxb_9940',
          'SHP-DXB-9940',
          'po_2026_092',
          'agent_fastwing',
          'EK-99042182-DAC',
          'air',
          'customs_cleared',
          10,
          38000,
          95000,
          12000,
          145000,
          14500,
          NOW() - INTERVAL '3 days',
          NOW() + INTERVAL '1 day',
          'loc_wh_central',
          'unpaid',
          'Customs cleared at Dhaka Cargo terminal. Transporting to Tejgaon Central bay.'
        )
      ON CONFLICT (id) DO UPDATE SET
        shipment_number = EXCLUDED.shipment_number,
        po_id = EXCLUDED.po_id,
        shipping_agent_id = EXCLUDED.shipping_agent_id,
        tracking_airway_bill = EXCLUDED.tracking_airway_bill,
        mode = EXCLUDED.mode,
        status = EXCLUDED.status,
        total_units_in_shipment = EXCLUDED.total_units_in_shipment,
        freight_charge_bdt = EXCLUDED.freight_charge_bdt,
        customs_duty_charge_bdt = EXCLUDED.customs_duty_charge_bdt,
        clearing_charge_bdt = EXCLUDED.clearing_charge_bdt,
        total_shipping_cost_bdt = EXCLUDED.total_shipping_cost_bdt,
        shipping_cost_per_unit_bdt = EXCLUDED.shipping_cost_per_unit_bdt,
        notes = EXCLUDED.notes;
    `);

    // 7. Shipment Items
    await client.query(`
      INSERT INTO procurement_shipment_items (
        id, shipment_id, po_item_id, product_id, model_name, storage, color, grade,
        quantity_sent, quantity_received, unit_purchase_cost_bdt, allocated_shipping_cost_bdt, calculated_landed_cost_bdt
      ) VALUES
        ('shpi_dxb_1', 'shp_dxb_9921', 'poi_89_1', $1, 'iPhone 15 Pro', '128 GB', 'Natural Titanium', 'Grade A+ Pristine', 20, 0, 82000, 10342, 92342),
        ('shpi_dxb_2', 'shp_dxb_9921', 'poi_89_2', $1, 'iPhone 15 Pro', '256 GB', 'Black Titanium', 'Grade A+ Pristine', 15, 0, 94300, 10342, 104642),
        ('shpi_hkg_1', 'shp_hkg_4412', 'poi_90_1', $2, 'MacBook Air M2', '256 GB', 'Space Gray', 'Grade A Like-New', 15, 0, 85050, 11200, 96250),
        ('shpi_hkg_2', 'shp_hkg_4412', 'poi_90_2', $2, 'MacBook Air M2', '512 GB', 'Starlight', 'Grade A Like-New', 10, 0, 91125, 11200, 102325),
        ('shpi_nyc_1', 'shp_nyc_1092', 'poi_91_1', $3, 'iPhone 13', '128 GB', 'Midnight', 'Grade A Refurbished', 40, 40, 43740, 10875, 54615),
        ('shpi_dxb_3', 'shp_dxb_9940', 'poi_92_1', $4, 'Samsung Galaxy S24 Ultra', '256 GB', 'Titanium Black', 'Brand New Sealed', 10, 0, 103320, 14500, 117820)
      ON CONFLICT (id) DO UPDATE SET
        quantity_sent = EXCLUDED.quantity_sent,
        quantity_received = EXCLUDED.quantity_received,
        calculated_landed_cost_bdt = EXCLUDED.calculated_landed_cost_bdt;
    `, [ip15proId, macAirId, ip13Id, s24Id]);

    // 8. Procurement Payments
    await client.query(`
      INSERT INTO procurement_payments (
        id, payment_number, payable_type, supplier_id, shipping_agent_id, po_id, shipment_id,
        amount_bdt, payment_method, transaction_reference, installment_number, payment_date, notes
      ) VALUES
        ('pmt_1', 'PMT-DXB-001', 'supplier', 'sup_apex_dxb', null, 'po_2026_089', null, 3000000, 'bank_wire_tt', 'SWIFT-TT-948201', 1, NOW() - INTERVAL '6 days', 'Advance 50% TT payment for PO-2026-089'),
        ('pmt_2', 'PMT-HKG-002', 'supplier', 'sup_hk_tech', null, 'po_2026_090', null, 1000000, 'bank_wire_tt', 'SWIFT-TT-102948', 1, NOW() - INTERVAL '4 days', 'Initial booking deposit'),
        ('pmt_3', 'PMT-NYC-003', 'supplier', 'sup_usa_mce', null, 'po_2026_091', null, 1749600, 'bank_wire_tt', 'CHASE-WIRE-88410', 1, NOW() - INTERVAL '5 days', 'Full settlement for iPhone 13 batch'),
        ('pmt_4', 'PMT-AGT-004', 'shipping_agent', null, 'agent_skyline', null, 'shp_nyc_1092', 435000, 'bank_wire_tt', 'EBL-TRF-392019', 1, NOW() - INTERVAL '2 days', 'Customs duty and freight settlement')
      ON CONFLICT (id) DO NOTHING;
    `);

    // 9. Discrepancy Record for testing
    await client.query(`
      INSERT INTO procurement_discrepancies (
        id, report_number, shipment_id, po_id, supplier_id, shipping_agent_id, status,
        expected_count, actual_received_count, discrepancy_type, affected_serials_or_imeis,
        discrepancy_value_bdt, resolution_notes, reported_by
      ) VALUES
        (
          'disc_001',
          'DISC-2026-001',
          'shp_dxb_9940',
          'po_2026_092',
          'sup_apex_dxb',
          'agent_fastwing',
          'pending_review',
          10,
          9,
          'shortage_at_customs',
          '["358942110294910"]',
          117820,
          '1 unit Samsung S24 Ultra package missing during pallet unsealing at airport customs bay. Claim lodged with C&F agent.',
          'Tanvir Ahmed (Warehouse Operations Lead)'
        )
      ON CONFLICT (id) DO UPDATE SET
        status = EXCLUDED.status,
        resolution_notes = EXCLUDED.resolution_notes;
    `);

    await client.query('COMMIT');
    console.log('✅ Procurement seed data successfully committed to PostgreSQL database!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error during procurement seed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedProcurement().catch(console.error);
