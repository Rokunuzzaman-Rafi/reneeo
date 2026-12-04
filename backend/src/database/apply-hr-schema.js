const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function applyHRSchema() {
  console.log('⚡ Applying HR, Payroll & Staff Commission Schema (PostgreSQL 16 Native DDL)...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Employees
    await client.query(`
      CREATE TABLE IF NOT EXISTS "employees" (
        "id" VARCHAR(64) PRIMARY KEY,
        "employee_code" VARCHAR(32) NOT NULL UNIQUE,
        "user_id" VARCHAR(64) REFERENCES "users"("id"),
        "name" VARCHAR(128) NOT NULL,
        "email" VARCHAR(255) NOT NULL UNIQUE,
        "phone" VARCHAR(64) NOT NULL,
        "department" VARCHAR(64) NOT NULL,
        "designation" VARCHAR(128) NOT NULL,
        "joining_date" TIMESTAMP NOT NULL,
        "basic_salary_bdt" INTEGER NOT NULL,
        "housing_allowance_bdt" INTEGER NOT NULL DEFAULT 0,
        "transport_allowance_bdt" INTEGER NOT NULL DEFAULT 0,
        "sales_target_units" INTEGER NOT NULL DEFAULT 0,
        "commission_rate_per_unit_bdt" INTEGER NOT NULL DEFAULT 0,
        "bank_account_number" VARCHAR(64),
        "bank_name" VARCHAR(128),
        "photo_url" TEXT,
        "status" VARCHAR(16) NOT NULL DEFAULT 'active',
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "employees" ready');

    // 2. Attendance
    await client.query(`
      CREATE TABLE IF NOT EXISTS "attendance" (
        "id" VARCHAR(64) PRIMARY KEY,
        "employee_id" VARCHAR(64) NOT NULL REFERENCES "employees"("id") ON DELETE CASCADE,
        "date" TIMESTAMP NOT NULL,
        "check_in" TIMESTAMP,
        "check_out" TIMESTAMP,
        "status" VARCHAR(16) NOT NULL DEFAULT 'present',
        "overtime_hours" NUMERIC(4, 2) NOT NULL DEFAULT '0.00',
        "notes" TEXT,
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "attendance" ready');

    // 3. Leave Requests
    await client.query(`
      CREATE TABLE IF NOT EXISTS "leave_requests" (
        "id" VARCHAR(64) PRIMARY KEY,
        "employee_id" VARCHAR(64) NOT NULL REFERENCES "employees"("id") ON DELETE CASCADE,
        "leave_type" VARCHAR(32) NOT NULL,
        "start_date" TIMESTAMP NOT NULL,
        "end_date" TIMESTAMP NOT NULL,
        "total_days" INTEGER NOT NULL,
        "reason" TEXT NOT NULL,
        "status" VARCHAR(16) NOT NULL DEFAULT 'pending',
        "approved_by" VARCHAR(64),
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "leave_requests" ready');

    // 4. Payslips
    await client.query(`
      CREATE TABLE IF NOT EXISTS "payslips" (
        "id" VARCHAR(64) PRIMARY KEY,
        "payslip_number" VARCHAR(64) NOT NULL UNIQUE,
        "employee_id" VARCHAR(64) NOT NULL REFERENCES "employees"("id") ON DELETE CASCADE,
        "salary_month" VARCHAR(16) NOT NULL,
        "basic_salary_bdt" INTEGER NOT NULL,
        "allowances_bdt" INTEGER NOT NULL DEFAULT 0,
        "sales_commission_bdt" INTEGER NOT NULL DEFAULT 0,
        "bonus_bdt" INTEGER NOT NULL DEFAULT 0,
        "deductions_bdt" INTEGER NOT NULL DEFAULT 0,
        "net_payable_bdt" INTEGER NOT NULL,
        "payment_status" VARCHAR(16) NOT NULL DEFAULT 'unpaid',
        "paid_at" TIMESTAMP,
        "payment_method" VARCHAR(32) DEFAULT 'bank_transfer',
        "journal_entry_id" VARCHAR(64) REFERENCES "journal_entries"("id"),
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "payslips" ready');

    // 5. Performance Reviews
    await client.query(`
      CREATE TABLE IF NOT EXISTS "performance_reviews" (
        "id" VARCHAR(64) PRIMARY KEY,
        "employee_id" VARCHAR(64) NOT NULL REFERENCES "employees"("id") ON DELETE CASCADE,
        "review_period" VARCHAR(32) NOT NULL,
        "units_sold_achieved" INTEGER NOT NULL DEFAULT 0,
        "service_tickets_closed" INTEGER NOT NULL DEFAULT 0,
        "avg_ticket_resolution_hours" NUMERIC(5, 2) NOT NULL DEFAULT '0.00',
        "customer_rating" NUMERIC(3, 2) NOT NULL DEFAULT '5.00',
        "attendance_rate_percent" NUMERIC(5, 2) NOT NULL DEFAULT '100.00',
        "performance_score" NUMERIC(5, 2) NOT NULL,
        "promotion_recommendation" VARCHAR(32) NOT NULL,
        "reviewer_notes" TEXT,
        "reviewed_by" VARCHAR(64),
        "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "performance_reviews" ready');

    // Indexes
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_emp_dept" ON "employees"("department");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_att_emp_date" ON "attendance"("employee_id", "date");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_leave_emp" ON "leave_requests"("employee_id");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_payslip_emp_month" ON "payslips"("employee_id", "salary_month");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "idx_rev_emp" ON "performance_reviews"("employee_id");`);
    console.log('✓ HR Indexes created');

    await client.query('COMMIT');
    console.log('✅ HR & Staff Management schema applied successfully to PostgreSQL 16!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to apply HR schema:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applyHRSchema().catch(console.error);
