const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function applyAccountingSchema() {
  console.log('⚡ Applying Double-Entry Accounting Schema (PostgreSQL 16 Native DDL)...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Chart of Accounts
    await client.query(`
      CREATE TABLE IF NOT EXISTS "chart_of_accounts" (
        "id" VARCHAR(64) PRIMARY KEY,
        "code" VARCHAR(32) NOT NULL UNIQUE,
        "name" VARCHAR(128) NOT NULL,
        "category" VARCHAR(32) NOT NULL,
        "sub_category" VARCHAR(64) NOT NULL,
        "normal_balance" VARCHAR(16) NOT NULL,
        "current_balance_bdt" INTEGER NOT NULL DEFAULT 0,
        "description" TEXT,
        "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "chart_of_accounts" ready');

    // 2. Bank Accounts
    await client.query(`
      CREATE TABLE IF NOT EXISTS "bank_accounts" (
        "id" VARCHAR(64) PRIMARY KEY,
        "account_name" VARCHAR(128) NOT NULL,
        "account_number" VARCHAR(64) NOT NULL,
        "bank_name" VARCHAR(128) NOT NULL,
        "branch" VARCHAR(128),
        "account_type" VARCHAR(32) NOT NULL DEFAULT 'bank_account',
        "gl_account_id" VARCHAR(64) REFERENCES "chart_of_accounts"("id"),
        "current_balance_bdt" INTEGER NOT NULL DEFAULT 0,
        "routing_number" VARCHAR(32),
        "last_reconciled_at" TIMESTAMP,
        "reconciled_balance_bdt" INTEGER,
        "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "bank_accounts" ready');

    // 3. Journal Entries
    await client.query(`
      CREATE TABLE IF NOT EXISTS "journal_entries" (
        "id" VARCHAR(64) PRIMARY KEY,
        "entry_number" VARCHAR(64) NOT NULL UNIQUE,
        "entry_date" TIMESTAMP NOT NULL DEFAULT NOW(),
        "reference_type" VARCHAR(32) NOT NULL DEFAULT 'manual',
        "reference_id" VARCHAR(64),
        "narration" TEXT NOT NULL,
        "total_debit_bdt" INTEGER NOT NULL,
        "total_credit_bdt" INTEGER NOT NULL,
        "status" VARCHAR(16) NOT NULL DEFAULT 'posted',
        "posted_by" VARCHAR(64) NOT NULL DEFAULT 'system',
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "journal_entries" ready');

    // 4. Ledger Lines
    await client.query(`
      CREATE TABLE IF NOT EXISTS "ledger_lines" (
        "id" VARCHAR(64) PRIMARY KEY,
        "journal_entry_id" VARCHAR(64) NOT NULL REFERENCES "journal_entries"("id") ON DELETE CASCADE,
        "account_id" VARCHAR(64) NOT NULL REFERENCES "chart_of_accounts"("id"),
        "debit_bdt" INTEGER NOT NULL DEFAULT 0,
        "credit_bdt" INTEGER NOT NULL DEFAULT 0,
        "description" TEXT,
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "ledger_lines" ready');

    // 5. Tax & VAT Settings
    await client.query(`
      CREATE TABLE IF NOT EXISTS "tax_settings" (
        "id" VARCHAR(64) PRIMARY KEY,
        "tax_name" VARCHAR(64) NOT NULL,
        "rate_percent" NUMERIC(5, 2) NOT NULL,
        "tax_type" VARCHAR(32) NOT NULL,
        "is_recoverable" BOOLEAN NOT NULL DEFAULT FALSE,
        "applies_to" VARCHAR(32) NOT NULL DEFAULT 'all',
        "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "tax_settings" ready');

    // Indexes
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_coa_category" ON "chart_of_accounts"("category");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_je_entry_date" ON "journal_entries"("entry_date");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_je_ref" ON "journal_entries"("reference_type", "reference_id");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_ll_journal_entry" ON "ledger_lines"("journal_entry_id");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_ll_account" ON "ledger_lines"("account_id");`);
    console.log('✓ Accounting indexes created');

    await client.query('COMMIT');
    console.log('✅ Double-Entry Accounting schema applied successfully to PostgreSQL 16!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to apply accounting schema:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applyAccountingSchema().catch(console.error);
