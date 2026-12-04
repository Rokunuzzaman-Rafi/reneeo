const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedAccounting() {
  console.log('🌱 Seeding Double-Entry Chart of Accounts, Bank Accounts, and Journal Ledger...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Chart of Accounts
    const accounts = [
      // ASSETS
      { id: 'acc_1010', code: '1010', name: 'Cash in Hand (Showroom Cash Drawer)', category: 'asset', sub_category: 'current_asset', normal_balance: 'debit', balance: 125000, desc: 'Petty cash on premises' },
      { id: 'acc_1020', code: '1020', name: 'Bank Account - Eastern Bank Ltd (EBL Current)', category: 'asset', sub_category: 'current_asset', normal_balance: 'debit', balance: 3450000, desc: 'Primary corporate checking account' },
      { id: 'acc_1030', code: '1030', name: 'bKash Merchant Gateway Wallet', category: 'asset', sub_category: 'current_asset', normal_balance: 'debit', balance: 420000, desc: 'Direct merchant collection account' },
      { id: 'acc_1040', code: '1040', name: 'Nagad Merchant Wallet', category: 'asset', sub_category: 'current_asset', normal_balance: 'debit', balance: 85000, desc: 'Alternative MFS merchant collection' },
      { id: 'acc_1200', code: '1200', name: 'Merchandise Inventory Asset', category: 'asset', sub_category: 'current_asset', normal_balance: 'debit', balance: 5800000, desc: 'Certified pre-owned and refurbished Apple device stock at landed cost' },
      { id: 'acc_1210', code: '1210', name: 'Spare Parts Inventory Asset', category: 'asset', sub_category: 'current_asset', normal_balance: 'debit', balance: 320000, desc: 'OEM displays, batteries, cameras & flex cables' },
      { id: 'acc_1300', code: '1300', name: 'Accounts Receivable (Trade Debtors)', category: 'asset', sub_category: 'current_asset', normal_balance: 'debit', balance: 1120000, desc: 'Corporate wholesale clients outstanding credit' },
      { id: 'acc_1400', code: '1400', name: 'Prepaid Customs & Import Duties', category: 'asset', sub_category: 'current_asset', normal_balance: 'debit', balance: 150000, desc: 'Clearing deposits at Chittagong / Dhaka Airport' },
      { id: 'acc_1500', code: '1500', name: 'Care Lab Precision Diagnostic Equipment', category: 'asset', sub_category: 'fixed_asset', normal_balance: 'debit', balance: 850000, desc: 'Oscilloscopes, microscopes, laser separators' },

      // LIABILITIES
      { id: 'acc_2010', code: '2010', name: 'Accounts Payable (Overseas Suppliers)', category: 'liability', sub_category: 'current_liability', normal_balance: 'credit', balance: 2600000, desc: 'Amounts owed to Dubai / HK trading houses' },
      { id: 'acc_2020', code: '2020', name: 'Freight & Clearing Payable', category: 'liability', sub_category: 'current_liability', normal_balance: 'credit', balance: 180000, desc: 'Shipping agents unpaid air cargo bills' },
      { id: 'acc_2030', code: '2030', name: 'Customer Advances & Warranty Reserve', category: 'liability', sub_category: 'current_liability', normal_balance: 'credit', balance: 350000, desc: 'Advance orders & 12-month warranty liability' },
      { id: 'acc_2040', code: '2040', name: 'Bangladesh VAT Payable (NBR 5%)', category: 'liability', sub_category: 'current_liability', normal_balance: 'credit', balance: 145000, desc: 'Net Value Added Tax payable to Govt' },
      { id: 'acc_2050', code: '2050', name: 'Accrued Payroll & Staff Commission', category: 'liability', sub_category: 'current_liability', normal_balance: 'credit', balance: 280000, desc: 'Salaries and commissions payable at month-end' },

      // EQUITY
      { id: 'acc_3010', code: '3010', name: "Owner's Paid-in Capital", category: 'equity', sub_category: 'equity', normal_balance: 'credit', balance: 8000000, desc: 'Founders equity capital' },
      { id: 'acc_3020', code: '3020', name: 'Retained Earnings', category: 'equity', sub_category: 'equity', normal_balance: 'credit', balance: 500000, desc: 'Accumulated net profit retained in business' },

      // REVENUES
      { id: 'acc_4010', code: '4010', name: 'Retail Sales Revenue - Devices', category: 'revenue', sub_category: 'operating_revenue', normal_balance: 'credit', balance: 4200000, desc: 'Direct showroom and online device sales' },
      { id: 'acc_4020', code: '4020', name: 'Wholesale Sales Revenue - Corporate B2B', category: 'revenue', sub_category: 'operating_revenue', normal_balance: 'credit', balance: 2200000, desc: 'Bulk supply orders to enterprise clients' },
      { id: 'acc_4030', code: '4030', name: 'Care Center & Lab Servicing Revenue', category: 'revenue', sub_category: 'operating_revenue', normal_balance: 'credit', balance: 280000, desc: 'Repairs, battery/screen swaps out of warranty' },
      { id: 'acc_4040', code: '4040', name: 'Extended Warranty & Care Plan Revenue', category: 'revenue', sub_category: 'operating_revenue', normal_balance: 'credit', balance: 95000, desc: 'Reneoo Care Plus protection sales' },

      // COGS
      { id: 'acc_5010', code: '5010', name: 'Cost of Goods Sold - Retail Devices', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 3400000, desc: 'Landed inventory cost of retail devices sold' },
      { id: 'acc_5020', code: '5020', name: 'Cost of Goods Sold - Wholesale B2B', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 1850000, desc: 'Landed inventory cost of wholesale bulk units' },
      { id: 'acc_5030', code: '5030', name: 'Cost of Spare Parts & Consumables Used', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 140000, desc: 'Cost of screens, batteries and flex installed' },
      { id: 'acc_5040', code: '5040', name: 'Import Customs, Clearing & Port Handling', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 210000, desc: 'Non-recoverable import clearance and handling' },

      // OPERATING EXPENSES
      { id: 'acc_6010', code: '6010', name: 'Staff Salaries & Wages', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 450000, desc: 'Monthly employee compensation' },
      { id: 'acc_6020', code: '6020', name: 'Sales Commissions & Tech Incentives', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 95000, desc: 'Performance commissions based on device units' },
      { id: 'acc_6030', code: '6030', name: 'Showroom & Warehouse Facility Rent', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 220000, desc: 'Banani showroom and Tejgaon central warehouse rent' },
      { id: 'acc_6040', code: '6040', name: 'Utilities, Electricity & Fiber Internet', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 45000, desc: 'DESCO power, fiber broadband' },
      { id: 'acc_6050', code: '6050', name: 'Packaging, Anti-static Bags & Labeling', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 25000, desc: 'Custom unboxing boxes, seals, QR barcodes' },
      { id: 'acc_6060', code: '6060', name: 'Digital Marketing & Social Media Campaigns', category: 'expense', sub_category: 'operating_expense', normal_balance: 'debit', balance: 75000, desc: 'Meta ads, tech creator sponsorships' },
    ];

    for (const a of accounts) {
      await client.query(
        `INSERT INTO "chart_of_accounts" (
          "id", "code", "name", "category", "sub_category", "normal_balance", "current_balance_bdt", "description", "is_active"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
        ON CONFLICT ("id") DO UPDATE SET "current_balance_bdt" = $7`,
        [a.id, a.code, a.name, a.category, a.sub_category, a.normal_balance, a.balance, a.desc]
      );
    }
    console.log(`📘 ${accounts.length} Chart of Accounts registered with standard GL structure.`);

    // 2. Bank Accounts
    const bankList = [
      {
        id: 'bank_ebl_01',
        name: 'Eastern Bank Ltd - Reneoo Tech Ltd',
        number: '1041060029481',
        bank: 'Eastern Bank Ltd (EBL)',
        branch: 'Gulshan Branch, Dhaka',
        type: 'bank_account',
        gl_id: 'acc_1020',
        balance: 3450000,
        routing: '095261358',
      },
      {
        id: 'bank_bkash_01',
        name: 'bKash Merchant Account',
        number: '01819554433',
        bank: 'bKash Bangladesh',
        branch: 'Head Office Corporate',
        type: 'bkash_merchant',
        gl_id: 'acc_1030',
        balance: 420000,
        routing: 'BKASH-CORP',
      },
      {
        id: 'bank_cash_01',
        name: 'Showroom Cash Register Drawer',
        number: 'DRAWER-01',
        bank: 'Physical Vault',
        branch: 'Banani Showroom',
        type: 'cash_drawer',
        gl_id: 'acc_1010',
        balance: 125000,
        routing: 'VAULT-01',
      },
    ];

    for (const b of bankList) {
      await client.query(
        `INSERT INTO "bank_accounts" (
          "id", "account_name", "account_number", "bank_name", "branch", "account_type",
          "gl_account_id", "current_balance_bdt", "routing_number", "is_active"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
        ON CONFLICT ("id") DO UPDATE SET "current_balance_bdt" = $8`,
        [b.id, b.name, b.number, b.bank, b.branch, b.type, b.gl_id, b.balance, b.routing]
      );
    }
    console.log(`🏦 3 Bank & Cash Wallets seeded.`);

    // 3. Tax Settings (Bangladesh VAT & AIT)
    const taxes = [
      { id: 'tax_vat_5', name: 'Standard NBR Electronics VAT (5%)', rate: 5.0, type: 'vat', recoverable: false, applies: 'all' },
      { id: 'tax_ait_import', name: 'Advance Income Tax on Imports (5%)', rate: 5.0, type: 'ait', recoverable: true, applies: 'procurement' },
      { id: 'tax_custom_duty', name: 'Customs Duty & Regulatory Tariff (10%)', rate: 10.0, type: 'custom_duty', recoverable: false, applies: 'procurement' },
    ];

    for (const t of taxes) {
      await client.query(
        `INSERT INTO "tax_settings" (
          "id", "tax_name", "rate_percent", "tax_type", "is_recoverable", "applies_to", "is_active"
        ) VALUES ($1, $2, $3, $4, $5, $6, true)
        ON CONFLICT ("id") DO NOTHING`,
        [t.id, t.name, t.rate, t.type, t.recoverable, t.applies]
      );
    }
    console.log(`🧾 3 Tax & VAT configurations initialized.`);

    // 4. Sample Posted Double-Entry Journal Entries
    const entries = [
      {
        id: 'je_2026_001',
        number: 'JE-2026-0001',
        type: 'manual',
        ref_id: 'init_capital',
        narration: "Owner's Initial Paid-in Capital deposited into Eastern Bank Ltd corporate account",
        debit: 8000000,
        credit: 8000000,
        lines: [
          { account_id: 'acc_1020', debit: 8000000, credit: 0, desc: 'Deposit to EBL Current Account' },
          { account_id: 'acc_3010', debit: 0, credit: 8000000, desc: "Owner's equity contributed" },
        ],
      },
      {
        id: 'je_2026_002',
        number: 'JE-2026-0002',
        type: 'procurement',
        ref_id: 'shp_dxb_001',
        narration: 'Receipt of Shipment SHP-2026-001 (50 units iPhone 15 Pro Max) with landed costs',
        debit: 6010000,
        credit: 6010000,
        lines: [
          { account_id: 'acc_1200', debit: 6010000, credit: 0, desc: 'Landed inventory valuation for 50 units iPhone 15 Pro Max' },
          { account_id: 'acc_2010', debit: 0, credit: 5880000, desc: 'Payable to Apex Mobile Trading LLC Dubai' },
          { account_id: 'acc_2020', debit: 0, credit: 130000, desc: 'Air cargo & customs clearing fee payable to Skyline Freight' },
        ],
      },
      {
        id: 'je_2026_003',
        number: 'JE-2026-0003',
        type: 'sale_wholesale',
        ref_id: 'wo_2026_001',
        narration: 'Wholesale order WO-2026-0001 to TechTrend Ltd (15 units) with 5% VAT',
        debit: 1942500,
        credit: 1942500,
        lines: [
          { account_id: 'acc_1020', debit: 1100000, credit: 0, desc: 'Advance wire transfer received via EBL' },
          { account_id: 'acc_1300', debit: 842500, credit: 0, desc: 'Accounts receivable balance due from TechTrend Ltd' },
          { account_id: 'acc_4020', debit: 0, credit: 1850000, desc: 'Wholesale sales revenue recognized' },
          { account_id: 'acc_2040', debit: 0, credit: 92500, desc: '5% Bangladesh VAT on wholesale supply' },
        ],
      },
      {
        id: 'je_2026_004',
        number: 'JE-2026-0004',
        type: 'service',
        ref_id: 'srv_2026_001',
        narration: 'Care Lab repair invoice for out-of-warranty screen and battery replacement',
        debit: 28500,
        credit: 28500,
        lines: [
          { account_id: 'acc_1030', debit: 28500, credit: 0, desc: 'bKash merchant payment from walk-in client' },
          { account_id: 'acc_4030', debit: 0, credit: 27143, desc: 'Service and labor fee revenue' },
          { account_id: 'acc_2040', debit: 0, credit: 1357, desc: '5% VAT on care center servicing' },
        ],
      },
    ];

    for (const je of entries) {
      await client.query(
        `INSERT INTO "journal_entries" (
          "id", "entry_number", "entry_date", "reference_type", "reference_id",
          "narration", "total_debit_bdt", "total_credit_bdt", "status", "posted_by"
        ) VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, 'posted', 'system')
        ON CONFLICT ("id") DO NOTHING`,
        [je.id, je.number, je.type, je.ref_id, je.narration, je.debit, je.credit]
      );

      for (let i = 0; i < je.lines.length; i++) {
        const line = je.lines[i];
        await client.query(
          `INSERT INTO "ledger_lines" (
            "id", "journal_entry_id", "account_id", "debit_bdt", "credit_bdt", "description"
          ) VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT ("id") DO NOTHING`,
          [`${je.id}_line_${i + 1}`, je.id, line.account_id, line.debit, line.credit, line.desc]
        );
      }
    }
    console.log(`📑 4 Double-Entry Balanced Journal Entries & ${entries.reduce((a, b) => a + b.lines.length, 0)} General Ledger Lines posted.`);

    await client.query('COMMIT');
    console.log('✅ Double-Entry Accounting seeding complete!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding accounting:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedAccounting().catch(console.error);
