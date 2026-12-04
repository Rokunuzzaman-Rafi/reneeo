const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedHR() {
  console.log('🌱 Seeding HR Employees, Attendance, Payslips, and Performance Reviews...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Employees
    const staff = [
      {
        id: 'emp_tanvir_01',
        code: 'EMP-001',
        name: 'Tanvir Hasan',
        email: 'tanvir.lab@reneoo.com',
        phone: '+880 1711 998877',
        department: 'care_lab',
        designation: 'Lead Lab Technician',
        joining_date: new Date('2024-03-01'),
        basic_salary_bdt: 65000,
        housing_allowance_bdt: 15000,
        transport_allowance_bdt: 5000,
        sales_target_units: 40, // 40 tickets/mo
        commission_rate_per_unit_bdt: 400, // ৳400 bonus per closed ticket
        bank_account_number: '1041060088192',
        bank_name: 'Eastern Bank Ltd',
      },
      {
        id: 'emp_kabir_01',
        code: 'EMP-002',
        name: 'Kabir Chowdhury',
        email: 'kabir.sales@reneoo.com',
        phone: '+880 1819 223344',
        department: 'sales',
        designation: 'B2B Wholesale Sales Lead',
        joining_date: new Date('2024-05-15'),
        basic_salary_bdt: 55000,
        housing_allowance_bdt: 12000,
        transport_allowance_bdt: 8000,
        sales_target_units: 50,
        commission_rate_per_unit_bdt: 500, // ৳500 per unit sold
        bank_account_number: '1041060077281',
        bank_name: 'Eastern Bank Ltd',
      },
      {
        id: 'emp_fahim_01',
        code: 'EMP-003',
        name: 'Fahim Shahriar',
        email: 'fahim.accounts@reneoo.com',
        phone: '+880 1912 334455',
        department: 'accounts',
        designation: 'Head of Accounts & Finance',
        joining_date: new Date('2024-01-10'),
        basic_salary_bdt: 70000,
        housing_allowance_bdt: 15000,
        transport_allowance_bdt: 5000,
        sales_target_units: 0,
        commission_rate_per_unit_bdt: 0,
        bank_account_number: '1041060011928',
        bank_name: 'Eastern Bank Ltd',
      },
      {
        id: 'emp_sumaiya_01',
        code: 'EMP-004',
        name: 'Sumaiya Akter',
        email: 'sumaiya.retail@reneoo.com',
        phone: '+880 1611 445566',
        department: 'sales',
        designation: 'Senior Retail Showroom Specialist',
        joining_date: new Date('2024-08-01'),
        basic_salary_bdt: 45000,
        housing_allowance_bdt: 10000,
        transport_allowance_bdt: 5000,
        sales_target_units: 30,
        commission_rate_per_unit_bdt: 600, // ৳600 per device
        bank_account_number: '01819554433',
        bank_name: 'bKash Personal',
      },
    ];

    for (const e of staff) {
      await client.query(
        `INSERT INTO "employees" (
          "id", "employee_code", "name", "email", "phone", "department", "designation",
          "joining_date", "basic_salary_bdt", "housing_allowance_bdt", "transport_allowance_bdt",
          "sales_target_units", "commission_rate_per_unit_bdt", "bank_account_number", "bank_name", "status"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'active')
        ON CONFLICT ("id") DO NOTHING`,
        [
          e.id,
          e.code,
          e.name,
          e.email,
          e.phone,
          e.department,
          e.designation,
          e.joining_date,
          e.basic_salary_bdt,
          e.housing_allowance_bdt,
          e.transport_allowance_bdt,
          e.sales_target_units,
          e.commission_rate_per_unit_bdt,
          e.bank_account_number,
          e.bank_name,
        ]
      );
    }
    console.log(`👥 ${staff.length} Employees registered across Care Lab, Wholesale, Retail & Accounts.`);

    // 2. Attendance for today
    for (const e of staff) {
      await client.query(
        `INSERT INTO "attendance" (
          "id", "employee_id", "date", "check_in", "check_out", "status", "overtime_hours", "notes"
        ) VALUES ($1, $2, NOW(), NOW() - INTERVAL '4 hours', NULL, 'present', 0, 'On-time biometric check-in')
        ON CONFLICT ("id") DO NOTHING`,
        [`att_${e.id}_today`, e.id]
      );
    }
    console.log(`⏰ Attendance logged for all staff members today.`);

    // 3. Leave Request
    await client.query(
      `INSERT INTO "leave_requests" (
        "id", "employee_id", "leave_type", "start_date", "end_date", "total_days", "reason", "status", "approved_by"
      ) VALUES (
        'leave_01', 'emp_kabir_01', 'casual', NOW() + INTERVAL '5 days', NOW() + INTERVAL '7 days', 2,
        'Family wedding event in Chittagong', 'approved', 'emp_fahim_01'
      ) ON CONFLICT ("id") DO NOTHING`
    );
    console.log(`🏖️ Leave request approved for Kabir Chowdhury.`);

    // 4. Performance Reviews & Promotion Recommendations
    const reviews = [
      {
        id: 'rev_tanvir_q3',
        emp_id: 'emp_tanvir_01',
        period: 'Q3 2026',
        units: 0,
        tickets: 46,
        res_hours: 2.8,
        rating: 4.9,
        att_rate: 98.5,
        score: 94.5,
        rec: 'eligible_promotion',
        notes: 'Outstanding technical diagnosis, zero customer warranty re-claims, trained junior technicians. Highly recommended for promotion to Principal Hardware Engineer.',
      },
      {
        id: 'rev_kabir_q3',
        emp_id: 'emp_kabir_01',
        period: 'Q3 2026',
        units: 68,
        tickets: 0,
        res_hours: 0,
        rating: 4.8,
        att_rate: 96.0,
        score: 91.2,
        rec: 'eligible_increment',
        notes: 'Exceeded corporate wholesale target by 36%. Successfully closed Apex Footwear and TechTrend bulk contracts. Recommended for 15% salary increment.',
      },
      {
        id: 'rev_sumaiya_q3',
        emp_id: 'emp_sumaiya_01',
        period: 'Q3 2026',
        units: 38,
        tickets: 0,
        res_hours: 0,
        rating: 4.95,
        att_rate: 100.0,
        score: 88.5,
        rec: 'eligible_increment',
        notes: 'Highest retail customer satisfaction rating in Banani Showroom. Exceptional Apple ecosystem cross-selling.',
      },
    ];

    for (const r of reviews) {
      await client.query(
        `INSERT INTO "performance_reviews" (
          "id", "employee_id", "review_period", "units_sold_achieved", "service_tickets_closed",
          "avg_ticket_resolution_hours", "customer_rating", "attendance_rate_percent", "performance_score",
          "promotion_recommendation", "reviewer_notes", "reviewed_by"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'Super Admin')
        ON CONFLICT ("id") DO NOTHING`,
        [r.id, r.emp_id, r.period, r.units, r.tickets, r.res_hours, r.rating, r.att_rate, r.score, r.rec, r.notes]
      );
    }
    console.log(`⭐ 3 Performance evaluations with promotion recommendations seeded.`);

    // 5. Seed September 2026 Payslips
    const payslipList = [
      {
        id: 'pay_tanvir_sep',
        num: 'PAY-2026-09-001',
        emp_id: 'emp_tanvir_01',
        month: '2026-09',
        basic: 65000,
        allowances: 20000,
        comm: 18400, // 46 tickets * 400
        bonus: 5000,
        ded: 0,
        net: 108400,
      },
      {
        id: 'pay_kabir_sep',
        num: 'PAY-2026-09-002',
        emp_id: 'emp_kabir_01',
        month: '2026-09',
        basic: 55000,
        allowances: 20000,
        comm: 34000, // 68 units * 500
        bonus: 10000,
        ded: 0,
        net: 119000,
      },
    ];

    for (const p of payslipList) {
      await client.query(
        `INSERT INTO "payslips" (
          "id", "payslip_number", "employee_id", "salary_month", "basic_salary_bdt",
          "allowances_bdt", "sales_commission_bdt", "bonus_bdt", "deductions_bdt",
          "net_payable_bdt", "payment_status", "paid_at", "payment_method", "journal_entry_id"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'paid', NOW() - INTERVAL '25 days', 'bank_transfer', 'je_2026_001')
        ON CONFLICT ("id") DO NOTHING`,
        [p.id, p.num, p.emp_id, p.month, p.basic, p.allowances, p.comm, p.bonus, p.ded, p.net]
      );
    }
    console.log(`💳 2 Monthly Payslips with commissions seeded.`);

    await client.query('COMMIT');
    console.log('✅ HR, Attendance, Payslips & Performance seeding complete!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding HR:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedHR().catch(console.error);
