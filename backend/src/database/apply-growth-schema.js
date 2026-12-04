const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function applyGrowthSchema() {
  console.log('⚡ Applying Loyalty, Depreciation & AI Sales Schema (PostgreSQL 16 Native DDL)...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Loyalty Accounts
    await client.query(`
      CREATE TABLE IF NOT EXISTS "loyalty_accounts" (
        "id" VARCHAR(64) PRIMARY KEY,
        "user_id" VARCHAR(64) NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
        "tier" VARCHAR(16) NOT NULL DEFAULT 'silver',
        "points_balance" INTEGER NOT NULL DEFAULT 0,
        "lifetime_points_earned" INTEGER NOT NULL DEFAULT 0,
        "lifetime_points_redeemed" INTEGER NOT NULL DEFAULT 0,
        "lifetime_spent_bdt" INTEGER NOT NULL DEFAULT 0,
        "referral_code" VARCHAR(32) NOT NULL UNIQUE,
        "referred_by_code" VARCHAR(32),
        "referrals_count" INTEGER NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "loyalty_accounts" ready');

    // 2. Loyalty Transactions
    await client.query(`
      CREATE TABLE IF NOT EXISTS "loyalty_transactions" (
        "id" VARCHAR(64) PRIMARY KEY,
        "loyalty_account_id" VARCHAR(64) NOT NULL REFERENCES "loyalty_accounts"("id") ON DELETE CASCADE,
        "type" VARCHAR(32) NOT NULL,
        "points" INTEGER NOT NULL,
        "reference_type" VARCHAR(32),
        "reference_id" VARCHAR(64),
        "description" TEXT NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "loyalty_transactions" ready');

    // 3. Device Depreciation Curves
    await client.query(`
      CREATE TABLE IF NOT EXISTS "device_depreciation_curves" (
        "id" VARCHAR(64) PRIMARY KEY,
        "model_name" VARCHAR(128) NOT NULL UNIQUE,
        "release_year" INTEGER NOT NULL,
        "original_msrp_bdt" INTEGER NOT NULL,
        "current_market_value_bdt" INTEGER NOT NULL,
        "annual_depreciation_rate" NUMERIC(4, 2) NOT NULL,
        "six_month_value_bdt" INTEGER NOT NULL,
        "twelve_month_value_bdt" INTEGER NOT NULL,
        "twenty_four_month_value_bdt" INTEGER NOT NULL,
        "resale_demand_score" VARCHAR(16) NOT NULL DEFAULT 'very_high',
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "device_depreciation_curves" ready');

    // 4. AI Sales Conversations
    await client.query(`
      CREATE TABLE IF NOT EXISTS "ai_sales_conversations" (
        "id" VARCHAR(64) PRIMARY KEY,
        "session_id" VARCHAR(64) NOT NULL,
        "user_id" VARCHAR(64) REFERENCES "users"("id"),
        "customer_query" TEXT NOT NULL,
        "recommended_product_id" VARCHAR(64),
        "recommended_model" VARCHAR(128),
        "ai_response" TEXT NOT NULL,
        "feedback" VARCHAR(16),
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "ai_sales_conversations" ready');

    // Indexes
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_loyalty_user" ON "loyalty_accounts"("user_id");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_loyalty_ref_code" ON "loyalty_accounts"("referral_code");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_loyalty_tx_account" ON "loyalty_transactions"("loyalty_account_id");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_ai_session" ON "ai_sales_conversations"("session_id");`);
    console.log('✓ Growth indexes created');

    await client.query('COMMIT');
    console.log('✅ Loyalty, Depreciation & AI Sales schema applied successfully to PostgreSQL 16!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to apply growth schema:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applyGrowthSchema().catch(console.error);
