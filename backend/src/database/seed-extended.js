const { Client } = require('pg');

async function seedExtended() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
  });

  await client.connect();
  console.log('🌱 Seeding RMA Returns, Payment Gateway, Notifications & Vouchers...');

  try {
    // 1. RMA Request
    await client.query(`
      INSERT INTO rma_requests (
        id, rma_number, serial_number, customer_name, customer_phone,
        reason, condition_inspected, status, action_type, refund_amount_bdt,
        notes, created_at, updated_at
      ) VALUES (
        'rma_seed_01', 'RMA-2026-0042', 'FK9X72LM441', 'Sabbir Ahmed', '01712345678',
        'defective_screen', 'needs_repair', 'received_in_lab', 'refund', 112000,
        'Display flickering observed after 4 days of usage. Certified for return/refund.', NOW(), NOW()
      )
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('✓ RMA Request seeded');

    // 2. Supplier RMA Batch
    await client.query(`
      INSERT INTO supplier_rma_shipments (
        id, batch_number, supplier_id, status, total_units,
        total_claim_value_bdt, credit_note_reference, created_at, updated_at
      ) VALUES (
        'sup_rma_seed_01', 'SUP-RMA-2026-04', 'sup_apex_dxb', 'preparing', 5,
        480000, 'CN-DXB-2026-009', NOW(), NOW()
      )
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('✓ Supplier RMA Batch seeded');

    // 3. Payment Transactions
    await client.query(`
      INSERT INTO payment_transactions (
        id, transaction_number, gateway, amount_bdt, status,
        gateway_payment_id, gateway_trx_id, customer_phone, emi_tenure_months,
        callback_data, created_at, updated_at
      ) VALUES (
        'pay_seed_01', 'TXN-BKASH-20261028-091', 'bkash', 112000, 'completed',
        'TR0011928491', 'BK9A87X21', '01712345678', 0,
        '{"status": "Completed", "paymentID": "TR0011928491", "trxID": "BK9A87X21"}', NOW(), NOW()
      )
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('✓ Payment Transaction seeded');

    // 4. Notifications
    await client.query(`
      INSERT INTO notifications (
        id, recipient, channel, template_code, title, content, status, reference_type, reference_id, sent_at
      ) VALUES
      (
        'notif_seed_01', '01712345678', 'sms', 'order_confirmed',
        'Reneoo Order Confirmed', 'Your order #RN-1002 has been confirmed. Total: ৳112,000.',
        'delivered', 'order', 'RN-1002', NOW() - INTERVAL '1 hour'
      ),
      (
        'notif_seed_02', '01712345678', 'whatsapp', 'courier_dispatched',
        'Device Shipped via Pathao', 'Your iPhone 15 Pro is on the way with Pathao Express! Tracking: PTH-98421.',
        'delivered', 'order', 'RN-1002', NOW() - INTERVAL '30 minutes'
      )
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('✓ Notifications seeded');

    // 5. Discount Vouchers
    await client.query(`
      INSERT INTO discount_vouchers (
        id, code, type, value, min_purchase_bdt, max_discount_bdt,
        usage_limit, times_used, expires_at, is_active, created_at
      ) VALUES
      (
        'vouch_seed_01', 'RENEOO-VIP-5000', 'flat_bdt', 5000, 50000, 5000,
        100, 1, NOW() + INTERVAL '30 days', true, NOW()
      ),
      (
        'vouch_seed_02', 'FESTIVE10', 'percentage', 10, 20000, 10000,
        500, 0, NOW() + INTERVAL '60 days', true, NOW()
      )
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('✓ Discount Vouchers seeded');

    console.log('✅ Extended ERP sample data seeded successfully!');
  } catch (err) {
    console.error('Error seeding extended data:', err);
  } finally {
    await client.end();
  }
}

seedExtended();
