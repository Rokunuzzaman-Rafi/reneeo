const { Client } = require('pg');

async function seedRetail() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
  });

  await client.connect();
  console.log('🌱 Seeding Retail POS, Trade-In Appraisals & Price History...');

  try {
    // 1. Seed Active POS Session for Banani Showroom
    await client.query(`
      INSERT INTO pos_sessions (
        id, session_number, location_id, cashier_id, cashier_name,
        opening_cash_bdt, closing_cash_bdt, total_sales_bdt, total_transactions,
        status, opened_at
      ) VALUES (
        'pos_sess_banani_01', 'POS-BANANI-20261028-01', 'loc_sh_banani', 'usr_admin_1', 'Reneoo Operations Manager',
        15000, NULL, 0, 0,
        'open', NOW()
      )
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('✓ POS Session seeded');

    // 2. Seed Trade-in Appraisal
    await client.query(`
      INSERT INTO trade_in_appraisals (
        id, appraisal_number, customer_name, customer_phone, device_category,
        model_name, serial_number_or_imei, storage, screen_condition,
        battery_health_percent, body_condition, icloud_unlocked,
        genuine_parts_status, box_and_accessories, system_suggested_value_bdt,
        staff_adjusted_value_bdt, status, payout_mode, voucher_code,
        inspected_by, created_at
      ) VALUES (
        'trd_appraisal_01', 'TRD-2026-0041', 'Sabbir Ahmed', '01711223344', 'iphone',
        'iPhone 13', 'FD4K8912M0', '128 GB', 'minor_scratches',
        86, 'light_wear', true,
        'all_oem', 'cable_only', 42000,
        43500, 'accepted', 'store_credit_voucher', 'VOUCH-TRD-43500',
        'Tanvir Hasan (Lead Lab Tech)', NOW()
      )
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('✓ Trade-in Appraisal seeded');

    // 3. Seed Sample Price History for an existing product
    const prodRes = await client.query('SELECT id, name, price FROM products LIMIT 1');
    if (prodRes.rows.length > 0) {
      const prod = prodRes.rows[0];
      await client.query(`
        INSERT INTO product_price_history (
          id, product_id, model_name, old_price_bdt, new_price_bdt,
          change_percentage, change_type, reason, changed_by, created_at
        ) VALUES (
          'pph_seed_01', $1, $2, $3 + 4000, $3,
          -2.63, 'drop', 'Festive season market price alignment', 'Operations Team', NOW() - INTERVAL '3 days'
        )
        ON CONFLICT (id) DO NOTHING;
      `, [prod.id, prod.name, prod.price]);
      console.log('✓ Product price history seeded');
    }

    console.log('✅ Retail POS, Trade-In & Price History seeded successfully!');
  } catch (err) {
    console.error('Error seeding retail data:', err);
  } finally {
    await client.end();
  }
}

seedRetail();
