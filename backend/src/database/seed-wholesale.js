const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedWholesale() {
  console.log('🌱 Seeding Wholesale & B2B CRM Data...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Seed Wholesale Buyers
    const buyers = [
      {
        id: 'buyer_daraz',
        company_name: 'Daraz Bangladesh Corporate Fleet',
        trade_license_no: 'TRAD/DN/029104/2023',
        tin_number: '748291048201',
        contact_person: 'Tanvir Hossain (Head of IT Procurement)',
        phone: '+880 1711 990011',
        email: 'it.procurement@daraz.com.bd',
        address: 'Asfia Tower, 4th Floor, Road 11, Banani',
        city: 'Dhaka',
        credit_limit_bdt: 2000000,
        total_orders_count: 3,
        total_purchased_bdt: 3600000,
        total_paid_bdt: 2800000,
        total_due_bdt: 800000,
      },
      {
        id: 'buyer_chaldal',
        company_name: 'Chaldal Limited',
        trade_license_no: 'TRAD/DN/018294/2022',
        tin_number: '849201849201',
        contact_person: 'Nafis Chowdhury (Operations Manager)',
        phone: '+880 1722 881122',
        email: 'procurement@chaldal.com',
        address: 'House 3, Road 17, Sector 3, Uttara',
        city: 'Dhaka',
        credit_limit_bdt: 1500000,
        total_orders_count: 2,
        total_purchased_bdt: 1850000,
        total_paid_bdt: 1850000,
        total_due_bdt: 0,
      },
    ];

    for (const b of buyers) {
      await client.query(
        `INSERT INTO "wholesale_buyers" (
          "id", "company_name", "trade_license_no", "tin_number", "contact_person",
          "phone", "email", "address", "city", "credit_limit_bdt", "total_orders_count",
          "total_purchased_bdt", "total_paid_bdt", "total_due_bdt"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        ON CONFLICT ("id") DO NOTHING`,
        [
          b.id,
          b.company_name,
          b.trade_license_no,
          b.tin_number,
          b.contact_person,
          b.phone,
          b.email,
          b.address,
          b.city,
          b.credit_limit_bdt,
          b.total_orders_count,
          b.total_purchased_bdt,
          b.total_paid_bdt,
          b.total_due_bdt,
        ]
      );
    }
    console.log('🏢 2 Corporate B2B Buyers seeded (Daraz & Chaldal).');

    // 2. Seed Wholesale Price Tiers
    const priceTiers = [
      { id: 'tier_ip15pm_1', product_id: 'ip15pm', model_name: 'iPhone 15 Pro Max', min_quantity: 5, max_quantity: 9, wholesale_unit_price_bdt: 124000, notes: '5-9 units (Save ৳8,000/unit)' },
      { id: 'tier_ip15pm_2', product_id: 'ip15pm', model_name: 'iPhone 15 Pro Max', min_quantity: 10, max_quantity: 24, wholesale_unit_price_bdt: 120000, notes: '10-24 units (Save ৳12,000/unit)' },
      { id: 'tier_ip15pm_3', product_id: 'ip15pm', model_name: 'iPhone 15 Pro Max', min_quantity: 25, max_quantity: null, wholesale_unit_price_bdt: 116000, notes: '25+ units Master Volume (Save ৳16,000/unit)' },
      { id: 'tier_ip15pro_1', product_id: 'ip15pro', model_name: 'iPhone 15 Pro', min_quantity: 5, max_quantity: 9, wholesale_unit_price_bdt: 106000, notes: '5-9 units (Save ৳6,000/unit)' },
      { id: 'tier_ip15pro_2', product_id: 'ip15pro', model_name: 'iPhone 15 Pro', min_quantity: 10, max_quantity: 24, wholesale_unit_price_bdt: 102000, notes: '10-24 units (Save ৳10,000/unit)' },
      { id: 'tier_mba_m3_1', product_id: 'mba-m3', model_name: 'MacBook Air 15″ M3', min_quantity: 5, max_quantity: null, wholesale_unit_price_bdt: 121000, notes: '5+ units Enterprise tier (Save ৳7,000/unit)' },
    ];

    for (const t of priceTiers) {
      await client.query(
        `INSERT INTO "wholesale_price_tiers" (
          "id", "product_id", "model_name", "min_quantity", "max_quantity", "wholesale_unit_price_bdt", "notes"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT ("id") DO NOTHING`,
        [t.id, t.product_id, t.model_name, t.min_quantity, t.max_quantity, t.wholesale_unit_price_bdt, t.notes]
      );
    }
    console.log('🏷️ 6 Volume-discounted wholesale price tiers seeded.');

    // 3. Seed Website Inbound Lead
    const leadId = 'lead_2026_001';
    await client.query(
      `INSERT INTO "wholesale_leads" (
        "id", "lead_number", "company_name", "contact_person", "phone", "email",
        "requested_models", "total_quantity_requested", "estimated_budget_bdt",
        "status", "assigned_to", "next_follow_up_date", "notes", "source"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      ON CONFLICT ("id") DO NOTHING`,
      [
        leadId,
        'LEAD-2026-0042',
        'Shwapno Superstores (ACI Logistics)',
        'Fahad Mahmud (Retail Asset Lead)',
        '+880 1733 445566',
        'fahad.mahmud@shwapno.net',
        JSON.stringify([
          { modelName: 'iPhone 15 Pro', quantity: 15, storage: '128 GB', targetPrice: 102000 },
          { modelName: 'MacBook Air 15″ M3', quantity: 5, storage: '8 / 256 GB', targetPrice: 121000 },
        ]),
        20,
        2135000,
        'in_discussion',
        'Kabir Chowdhury (B2B Accounts Lead)',
        new Date(Date.now() + 2 * 24 * 3600 * 1000),
        'Customer needs 20 certified devices for executive field supervisors. Requested warranty breakdown and bulk invoice.',
        'website_form',
      ]
    );

    // Activity log for this lead
    await client.query(
      `INSERT INTO "wholesale_lead_activities" (
        "id", "lead_id", "type", "performed_by", "description", "next_action"
      ) VALUES 
      ('act_1', $1, 'call', 'Kabir Chowdhury', 'Introductory call with Fahad Mahmud. Clarified 12-month motherboard/display guarantee terms.', 'Prepare formal quotation with 10+ unit tier pricing'),
      ('act_2', $1, 'whatsapp', 'Kabir Chowdhury', 'Shared catalog PDF and battery diagnostic sample reports via WhatsApp Business.', 'Awaiting management sign-off on payment terms')
      ON CONFLICT ("id") DO NOTHING`,
      [leadId]
    );
    console.log('📋 Inbound Lead LEAD-2026-0042 seeded with CRM activity logs.');

    // 4. Seed Quotation
    const quotId = 'quo_2026_001';
    await client.query(
      `INSERT INTO "wholesale_quotations" (
        "id", "quotation_number", "lead_id", "buyer_id", "company_name", "contact_person",
        "phone", "email", "status", "valid_until", "subtotal_bdt", "discount_bdt", "total_bdt",
        "payment_terms", "delivery_lead_time", "warranty_terms", "notes", "prepared_by"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      ON CONFLICT ("id") DO NOTHING`,
      [
        quotId,
        'QUO-2026-0089',
        leadId,
        'buyer_daraz',
        'Daraz Bangladesh Corporate Fleet',
        'Tanvir Hossain (Head of IT Procurement)',
        '+880 1711 990011',
        'it.procurement@daraz.com.bd',
        'sent',
        new Date(Date.now() + 14 * 24 * 3600 * 1000),
        2135000,
        35000, // Special B2B discount
        2100000,
        '50% advance via Bank BEFTN, 50% upon Tejgaon warehouse delivery',
        '2 business days from order confirmation',
        '12 months hardware replacement warranty with Reneoo Care VIP priority lane',
        'Includes complimentary tempered glass and 20W USB-C power adapters',
        'Kabir Chowdhury',
      ]
    );

    await client.query(
      `INSERT INTO "wholesale_quotation_items" (
        "id", "quotation_id", "product_id", "model_name", "storage", "grade", "quantity", "unit_price_bdt", "total_price_bdt"
      ) VALUES
      ('quoi_1', $1, 'ip15pro', 'iPhone 15 Pro', '128 GB', 'excellent', 15, 102000, 1530000),
      ('quoi_2', $1, 'mba-m3', 'MacBook Air 15″ M3', '8 / 256 GB', 'like-new', 5, 121000, 605000)
      ON CONFLICT ("id") DO NOTHING`,
      [quotId]
    );
    console.log('📄 Quotation QUO-2026-0089 (৳2,100,000) seeded.');

    await client.query('COMMIT');
    console.log('✅ Wholesale & B2B CRM seeding completed!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding wholesale:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedWholesale().catch(console.error);
