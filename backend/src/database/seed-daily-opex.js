const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
});

async function seedDailyOpEx() {
  console.log('⚡ Seeding Daily Operations & Office Expenses GL Accounts and Journal Entries...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Ensure Standard Office Operational Expense GL Accounts
    const opexAccounts = [
      {
        id: 'acc_6070',
        code: '6070',
        name: 'Daily Office Refreshment & Pantry',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'Tea, coffee, biscuits, snacks and mineral water jars for staff',
      },
      {
        id: 'acc_6080',
        code: '6080',
        name: 'Office Stationeries, Printing & Admin Supplies',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'A4 paper reams, printer toners, receipts, packaging tape & envelopes',
      },
      {
        id: 'acc_6090',
        code: '6090',
        name: 'Daily Conveyance, Errand Fares & Local Logistics',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'Staff errand conveyance, local courier parcel dispatches (Pathao/Steadfast)',
      },
      {
        id: 'acc_6100',
        code: '6100',
        name: 'Office Repairs, Maintenance & Housekeeping',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'AC servicing, electrician, plumbing, office deep cleaning & waste disposal',
      },
      {
        id: 'acc_6110',
        code: '6110',
        name: 'Generator Fuel & Emergency Power',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'Diesel fuel for central hub generator & backup power batteries',
      },
      {
        id: 'acc_6120',
        code: '6120',
        name: 'Software Subscriptions, Cloud SaaS & IT Tools',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'Google Workspace, Cloud servers, POS licenses, internet gateways',
      },
      {
        id: 'acc_6130',
        code: '6130',
        name: 'Bank Charges, MFS Commission & Gateway Fees',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'bKash/Nagad 1.5% fee, POS card swipe fees, bank ledger charges',
      },
      {
        id: 'acc_6140',
        code: '6140',
        name: 'Entertainment, Hospitality & Client Meetings',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'Client refreshments, wholesale buyers VIP hospitality',
      },
      {
        id: 'acc_6150',
        code: '6150',
        name: 'Staff Welfare, Medical & Emergency Petty Cash',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'First-aid medical kits, staff emergency allowance',
      },
      {
        id: 'acc_6160',
        code: '6160',
        name: 'Miscellaneous Office & Incidental Expenses',
        category: 'expense',
        sub_category: 'operating_expense',
        normal_balance: 'debit',
        desc: 'Other incidental and unclassified office operational expenditures',
      },
    ];

    for (const a of opexAccounts) {
      await client.query(
        `INSERT INTO "chart_of_accounts" (
          "id", "code", "name", "category", "sub_category", "normal_balance",
          "current_balance_bdt", "description", "is_active", "created_at", "updated_at"
        ) VALUES ($1, $2, $3, $4, $5, $6, 0, $7, true, NOW(), NOW())
        ON CONFLICT ("code") DO UPDATE SET
          "name" = EXCLUDED.name,
          "description" = EXCLUDED.description,
          "updated_at" = NOW()`,
        [a.id, a.code, a.name, a.category, a.sub_category, a.normal_balance, a.desc]
      );
    }
    console.log(`✓ ${opexAccounts.length} OpEx & Daily Cost Accounts verified in Chart of Accounts.`);

    // 2. Sample Realistic Daily Operations Vouchers
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const yesterday = new Date(now.getTime() - 24 * 3600 * 1000).toISOString().slice(0, 10);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const twelveDaysAgo = new Date(now.getTime() - 12 * 24 * 3600 * 1000).toISOString().slice(0, 10);

    const vouchers = [
      {
        id: 'je_opex_2026_01',
        number: 'OPEX-2026-1129-01',
        date: todayStr,
        ref_id: 'VCHR-DK-901',
        narration: 'Daily Office Refreshments: Morning and afternoon tea, Marie biscuits, milk & sugar for 14 staff',
        debit_acc: 'acc_6070',
        credit_acc: 'acc_1010',
        amount: 850,
        posted_by: 'Tanvir Hasan (Store Operations)',
      },
      {
        id: 'je_opex_2026_02',
        number: 'OPEX-2026-1129-02',
        date: todayStr,
        ref_id: 'VCHR-DK-902',
        narration: 'Office Drinking Water: 4x 20L Kinley Mineral Water Jars for Dhanmondi Hub water dispensers',
        debit_acc: 'acc_6070',
        credit_acc: 'acc_1010',
        amount: 360,
        posted_by: 'Tanvir Hasan (Store Operations)',
      },
      {
        id: 'je_opex_2026_03',
        number: 'OPEX-2026-1129-03',
        date: todayStr,
        ref_id: 'VCHR-DK-903',
        narration: 'Urgent Dispatch Conveyance: Pathao Parcel delivery for 3 warranty replacement handsets to Uttara & Mirpur',
        debit_acc: 'acc_6090',
        credit_acc: 'acc_1010',
        amount: 450,
        posted_by: 'Logistics Desk',
      },
      {
        id: 'je_opex_2026_04',
        number: 'OPEX-2026-1129-04',
        date: todayStr,
        ref_id: 'VCHR-DK-904',
        narration: 'Office Supplies: 2x HP LaserJet 85A toner refills and box of thermal POS barcode sticker rolls',
        debit_acc: 'acc_6080',
        credit_acc: 'acc_1010',
        amount: 3200,
        posted_by: 'Tanvir Hasan (Store Operations)',
      },
      {
        id: 'je_opex_2026_05',
        number: 'OPEX-2026-1128-01',
        date: yesterday,
        ref_id: 'VCHR-DK-898',
        narration: 'Central Hub Generator Backup: 35 Litres Diesel fuel purchased from Padma Oil filling station',
        debit_acc: 'acc_6110',
        credit_acc: 'acc_1010',
        amount: 3850,
        posted_by: 'Facility Manager',
      },
      {
        id: 'je_opex_2026_06',
        number: 'OPEX-2026-1127-01',
        date: threeDaysAgo,
        ref_id: 'VCHR-DK-892',
        narration: 'Facility Maintenance: Central Hub inverter AC coil cleaning, jet wash & R32 refrigerant gas top-up',
        debit_acc: 'acc_6100',
        credit_acc: 'acc_1010',
        amount: 4500,
        posted_by: 'Facility Manager',
      },
      {
        id: 'je_opex_2026_07',
        number: 'OPEX-2026-1125-01',
        date: fiveDaysAgo,
        ref_id: 'VCHR-DK-885',
        narration: 'IT Cloud & Subscriptions: Google Workspace Enterprise 15-seat email license & AWS cloud backup',
        debit_acc: 'acc_6120',
        credit_acc: 'acc_1020',
        amount: 5400,
        posted_by: 'IT Operations',
      },
      {
        id: 'je_opex_2026_08',
        number: 'OPEX-2026-1120-01',
        date: tenDaysAgo,
        ref_id: 'VCHR-DK-871',
        narration: 'Staff Welfare: First aid station refill (Savlon, bandages, burn relief gel, paracetamol, saline)',
        debit_acc: 'acc_6150',
        credit_acc: 'acc_1010',
        amount: 1200,
        posted_by: 'HR & Staff Ops',
      },
      {
        id: 'je_opex_2026_09',
        number: 'OPEX-2026-1118-01',
        date: twelveDaysAgo,
        ref_id: 'VCHR-DK-865',
        narration: 'Client Hospitality: VIP corporate wholesale partner meeting refreshments & executive tea at Dhanmondi Hub',
        debit_acc: 'acc_6140',
        credit_acc: 'acc_1030',
        amount: 2800,
        posted_by: 'B2B Sales Desk',
      },
    ];

    for (const v of vouchers) {
      // Check if entry exists
      const res = await client.query('SELECT id FROM "journal_entries" WHERE "entry_number" = $1', [v.number]);
      if (res.rows.length === 0) {
        await client.query(
          `INSERT INTO "journal_entries" (
            "id", "entry_number", "entry_date", "reference_type", "reference_id",
            "narration", "total_debit_bdt", "total_credit_bdt", "status", "posted_by", "created_at", "updated_at"
          ) VALUES ($1, $2, $3, 'daily_opex', $4, $5, $6, $6, 'posted', $7, NOW(), NOW())`,
          [v.id, v.number, v.date, v.ref_id, v.narration, v.amount, v.posted_by]
        );

        // Debit line
        await client.query(
          `INSERT INTO "ledger_lines" (
            "id", "journal_entry_id", "account_id", "debit_bdt", "credit_bdt", "description"
          ) VALUES ($1, $2, $3, $4, 0, $5)`,
          [`${v.id}_dr`, v.id, v.debit_acc, v.amount, v.narration]
        );

        // Credit line
        await client.query(
          `INSERT INTO "ledger_lines" (
            "id", "journal_entry_id", "account_id", "debit_bdt", "credit_bdt", "description"
          ) VALUES ($1, $2, $3, 0, $4, $5)`,
          [`${v.id}_cr`, v.id, v.credit_acc, v.amount, v.narration]
        );

        // Update debit account balance (Expense increases with debit)
        await client.query(
          `UPDATE "chart_of_accounts" SET "current_balance_bdt" = "current_balance_bdt" + $1, "updated_at" = NOW() WHERE "id" = $2`,
          [v.amount, v.debit_acc]
        );

        // Update credit account balance (Asset decreases with credit)
        await client.query(
          `UPDATE "chart_of_accounts" SET "current_balance_bdt" = GREATEST(0, "current_balance_bdt" - $1), "updated_at" = NOW() WHERE "id" = $2`,
          [v.amount, v.credit_acc]
        );

        // Also update bank_accounts table if credit account is linked
        await client.query(
          `UPDATE "bank_accounts" SET "current_balance_bdt" = GREATEST(0, "current_balance_bdt" - $1), "updated_at" = NOW() WHERE "gl_account_id" = $2`,
          [v.amount, v.credit_acc]
        );
      }
    }

    console.log(`✓ ${vouchers.length} Daily OpEx Vouchers posted and general ledger updated.`);

    await client.query('COMMIT');
    console.log('✅ Daily OpEx seeding successfully finished!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding daily opex:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedDailyOpEx().catch(console.error);
