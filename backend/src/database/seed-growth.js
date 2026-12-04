const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedGrowth() {
  console.log('🌱 Seeding Depreciation Curves, Loyalty Accounts & AI Sales Defaults...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Depreciation Curves
    const curves = [
      {
        id: 'curv_ip15pm',
        model_name: 'iPhone 15 Pro Max',
        release_year: 2023,
        original_msrp_bdt: 185000,
        current_market_value_bdt: 125000,
        annual_depreciation_rate: 0.18,
        six_month_value_bdt: 114000,
        twelve_month_value_bdt: 102500,
        twenty_four_month_value_bdt: 83000,
        resale_demand_score: 'very_high',
      },
      {
        id: 'curv_ip15p',
        model_name: 'iPhone 15 Pro',
        release_year: 2023,
        original_msrp_bdt: 165000,
        current_market_value_bdt: 108000,
        annual_depreciation_rate: 0.18,
        six_month_value_bdt: 98000,
        twelve_month_value_bdt: 88500,
        twenty_four_month_value_bdt: 71000,
        resale_demand_score: 'very_high',
      },
      {
        id: 'curv_ip14p',
        model_name: 'iPhone 14 Pro',
        release_year: 2022,
        original_msrp_bdt: 145000,
        current_market_value_bdt: 82000,
        annual_depreciation_rate: 0.20,
        six_month_value_bdt: 74000,
        twelve_month_value_bdt: 65500,
        twenty_four_month_value_bdt: 52000,
        resale_demand_score: 'high',
      },
      {
        id: 'curv_mbp14m3',
        model_name: 'MacBook Pro 14" M3',
        release_year: 2023,
        original_msrp_bdt: 240000,
        current_market_value_bdt: 175000,
        annual_depreciation_rate: 0.15,
        six_month_value_bdt: 162000,
        twelve_month_value_bdt: 148500,
        twenty_four_month_value_bdt: 125000,
        resale_demand_score: 'very_high',
      },
    ];

    for (const c of curves) {
      await client.query(
        `INSERT INTO "device_depreciation_curves" (
          "id", "model_name", "release_year", "original_msrp_bdt", "current_market_value_bdt",
          "annual_depreciation_rate", "six_month_value_bdt", "twelve_month_value_bdt", "twenty_four_month_value_bdt",
          "resale_demand_score"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT ("model_name") DO UPDATE SET
          "current_market_value_bdt" = $5,
          "six_month_value_bdt" = $7,
          "twelve_month_value_bdt" = $8,
          "twenty_four_month_value_bdt" = $9`,
        [
          c.id,
          c.model_name,
          c.release_year,
          c.original_msrp_bdt,
          c.current_market_value_bdt,
          c.annual_depreciation_rate,
          c.six_month_value_bdt,
          c.twelve_month_value_bdt,
          c.twenty_four_month_value_bdt,
          c.resale_demand_score,
        ]
      );
    }
    console.log(`📉 ${curves.length} Apple Hardware Depreciation Curves seeded.`);

    // 2. Loyalty Account for Demo User
    const [user] = (await client.query(`SELECT id FROM "users" LIMIT 1`)).rows;
    if (user) {
      const loyaltyId = `loy_${user.id}`;
      await client.query(
        `INSERT INTO "loyalty_accounts" (
          "id", "user_id", "tier", "points_balance", "lifetime_points_earned",
          "lifetime_points_redeemed", "lifetime_spent_bdt", "referral_code", "referrals_count"
        ) VALUES ($1, $2, 'gold', 1850, 2350, 500, 185000, 'REN-DEMO-GOLD', 3)
        ON CONFLICT ("user_id") DO UPDATE SET "points_balance" = 1850, "tier" = 'gold'`,
        [loyaltyId, user.id]
      );

      // Seed sample loyalty transaction
      await client.query(
        `INSERT INTO "loyalty_transactions" (
          "id", "loyalty_account_id", "type", "points", "reference_type", "reference_id", "description"
        ) VALUES (
          'tx_loy_01', $1, 'purchase_earn', 1250, 'order', 'RN-84920', 'Earned from purchase of iPhone 15 Pro Max (Gold 1.5x Multiplier)'
        ) ON CONFLICT ("id") DO NOTHING`,
        [loyaltyId]
      );

      await client.query(
        `INSERT INTO "loyalty_transactions" (
          "id", "loyalty_account_id", "type", "points", "reference_type", "reference_id", "description"
        ) VALUES (
          'tx_loy_02', $1, 'referral_bonus', 500, 'referral', 'ref_user_2', 'Referral bonus: Friend completed first purchase'
        ) ON CONFLICT ("id") DO NOTHING`,
        [loyaltyId]
      );

      console.log(`🎖️ Gold Tier Loyalty Account with 1,850 points seeded for demo user.`);
    }

    await client.query('COMMIT');
    console.log('✅ Growth, Depreciation & Loyalty seeding complete!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding growth module:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedGrowth().catch(console.error);
