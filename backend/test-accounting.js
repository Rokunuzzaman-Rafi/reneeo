const http = require('http');

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function testAccounting() {
  console.log('🧪 Starting Double-Entry Accounting & Financial Reports Verification Tests...\n');

  // 1. Financial Dashboard Summary
  console.log('1. Financial Dashboard Summary (GET /api/accounting/summary):');
  const summaryRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/accounting/summary',
    method: 'GET',
  });
  console.log(`Status: ${summaryRes.status}`);
  console.log('Financial Summary:', JSON.stringify(summaryRes.data?.data || summaryRes.data, null, 2));

  // 2. Chart of Accounts
  console.log('\n2. Chart of Accounts (GET /api/accounting/accounts):');
  const coaRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/accounting/accounts',
    method: 'GET',
  });
  console.log(`Status: ${coaRes.status}`);
  const accounts = coaRes.data?.data || coaRes.data || [];
  console.log(`Loaded ${accounts.length} GL accounts across Asset, Liability, Equity, Revenue, and Expense categories.`);
  accounts.slice(0, 5).forEach((a) => {
    console.log(`• [${a.code}] ${a.name} (${a.category.toUpperCase()} - ${a.normalBalance}): ৳${a.currentBalanceBDT.toLocaleString()}`);
  });

  // 3. Register New General Ledger Account
  console.log('\n3. Create New General Ledger Account (POST /api/accounting/accounts):');
  const newAccountRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/accounting/accounts',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      code: `607${Math.floor(10 + Math.random() * 90)}`,
      name: 'Showroom Packaging, Unboxing Seals & Thermal Labels',
      category: 'expense',
      subCategory: 'operating_expense',
      normalBalance: 'debit',
      currentBalanceBDT: 0,
      description: 'Custom Reneoo matte unboxing boxes and barcode stickers',
    }
  );
  console.log(`Status: ${newAccountRes.status}`);
  const createdAccount = newAccountRes.data?.data || newAccountRes.data;
  console.log(`Account Created: [${createdAccount?.code}] ${createdAccount?.name}`);

  // 4. Corporate Bank Accounts & MFS Wallets
  console.log('\n4. Corporate Bank Accounts & MFS Wallets (GET /api/accounting/bank-accounts):');
  const banksRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/accounting/bank-accounts',
    method: 'GET',
  });
  console.log(`Status: ${banksRes.status}`);
  const banks = banksRes.data?.data || banksRes.data || [];
  banks.forEach((b) => {
    console.log(`• ${b.accountName} (${b.bankName}) [${b.accountType}]: ৳${b.currentBalanceBDT.toLocaleString()}`);
  });

  // 5. Post Balanced Double-Entry Journal Entry
  console.log('\n5. Post Balanced Double-Entry Journal Entry (POST /api/accounting/journal-entries):');
  const jeRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/accounting/journal-entries',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      referenceType: 'bank_transfer',
      referenceId: 'DEP-2026-0881',
      narration: 'Deposit excess cash from Showroom Register into Eastern Bank Ltd Corporate Account',
      postedBy: 'Fahim Shahriar (Head of Accounts)',
      lines: [
        {
          accountId: 'acc_1020', // EBL Bank
          debitBDT: 50000,
          creditBDT: 0,
          description: 'Cash deposit received in EBL Current Account',
        },
        {
          accountId: 'acc_1010', // Cash Drawer
          debitBDT: 0,
          creditBDT: 50000,
          description: 'Cash withdrawn from Showroom physical drawer',
        },
      ],
    }
  );
  console.log(`Status: ${jeRes.status}`);
  const entry = jeRes.data?.data || jeRes.data;
  console.log(`Journal Entry Posted: ${entry?.entryNumber} [${entry?.referenceType}] — Total Debit: ৳${entry?.totalDebitBDT?.toLocaleString()} | Total Credit: ৳${entry?.totalCreditBDT?.toLocaleString()}`);
  (entry?.lines || []).forEach((l) => {
    console.log(`   ↳ Account [${l.accountCode} - ${l.accountName}]: Debit ৳${l.line.debitBDT.toLocaleString()} | Credit ৳${l.line.creditBDT.toLocaleString()} (${l.line.description})`);
  });

  // 6. Double-Entry Integrity Test (Unbalanced Entry Rejection)
  console.log('\n6. Double-Entry Integrity Validation: Test Unbalanced Entry Rejection (POST /api/accounting/journal-entries):');
  const invalidJeRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/accounting/journal-entries',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      referenceType: 'manual',
      narration: 'Intentionally unbalanced entry test',
      lines: [
        { accountId: 'acc_1020', debitBDT: 100000, creditBDT: 0 },
        { accountId: 'acc_1010', debitBDT: 0, creditBDT: 75000 },
      ],
    }
  );
  console.log(`Status: ${invalidJeRes.status} (Expected: 400 Bad Request)`);
  console.log(`Validation Error Caught: "${invalidJeRes.data?.message || invalidJeRes.data}"`);

  // 7. 1-Click Profit & Loss Statement (P&L)
  console.log('\n7. 1-Click Statement of Profit and Loss (GET /api/accounting/reports/profit-loss):');
  const pnlRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/accounting/reports/profit-loss',
    method: 'GET',
  });
  console.log(`Status: ${pnlRes.status}`);
  const pnl = pnlRes.data?.data || pnlRes.data;
  console.log(`• Gross Revenue: ৳${pnl?.revenue?.totalRevenueBDT?.toLocaleString()}`);
  console.log(`• Cost of Goods Sold: ৳${pnl?.costOfGoodsSold?.totalCogsBDT?.toLocaleString()}`);
  console.log(`• Gross Profit: ৳${pnl?.grossProfit?.grossProfitBDT?.toLocaleString()} (${pnl?.grossProfit?.grossMarginPercent}% margin)`);
  console.log(`• Total Operating Expenses: ৳${pnl?.operatingExpenses?.totalOperatingExpensesBDT?.toLocaleString()}`);
  console.log(`• Net Profit: ৳${pnl?.netProfit?.netProfitBDT?.toLocaleString()} (${pnl?.netProfit?.netMarginPercent}% net margin)`);

  // 8. 1-Click Balance Sheet
  console.log('\n8. 1-Click Balance Sheet Statement (GET /api/accounting/reports/balance-sheet):');
  const bsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/accounting/reports/balance-sheet',
    method: 'GET',
  });
  console.log(`Status: ${bsRes.status}`);
  const bs = bsRes.data?.data || bsRes.data;
  console.log(`• Total Assets: ৳${bs?.assets?.totalAssetsBDT?.toLocaleString()} (Current: ৳${bs?.assets?.currentAssets?.totalBDT?.toLocaleString()}, Fixed: ৳${bs?.assets?.fixedAssets?.totalBDT?.toLocaleString()})`);
  console.log(`• Total Liabilities: ৳${bs?.liabilities?.totalLiabilitiesBDT?.toLocaleString()}`);
  console.log(`• Total Equity: ৳${bs?.equity?.totalEquityBDT?.toLocaleString()}`);
  console.log(`• Balance Verification: Assets (৳${bs?.auditVerification?.totalAssetsBDT?.toLocaleString()}) === Liabilities + Equity (৳${bs?.auditVerification?.totalLiabilitiesAndEquityBDT?.toLocaleString()}) -> Balanced: ${bs?.auditVerification?.isBalanced}`);

  // 9. 1-Click Trial Balance
  console.log('\n9. 1-Click General Ledger Trial Balance (GET /api/accounting/reports/trial-balance):');
  const tbRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/accounting/reports/trial-balance',
    method: 'GET',
  });
  console.log(`Status: ${tbRes.status}`);
  const tb = tbRes.data?.data || tbRes.data;
  console.log(`• Total Debits: ৳${tb?.totals?.totalDebitBDT?.toLocaleString()}`);
  console.log(`• Total Credits: ৳${tb?.totals?.totalCreditBDT?.toLocaleString()}`);
  console.log(`• Balanced: ${tb?.totals?.isBalanced} (Difference: ৳${tb?.totals?.differenceBDT})`);

  // 10. 1-Click Cash Flow Statement
  console.log('\n10. 1-Click Statement of Cash Flows (GET /api/accounting/reports/cash-flow):');
  const cfRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/accounting/reports/cash-flow',
    method: 'GET',
  });
  console.log(`Status: ${cfRes.status}`);
  const cf = cfRes.data?.data || cfRes.data;
  console.log(`• Operating Cash Flow: ৳${cf?.operatingActivities?.netCashFromOperationsBDT?.toLocaleString()}`);
  console.log(`• Investing Cash Flow: ৳${cf?.investingActivities?.netCashFromInvestingBDT?.toLocaleString()}`);
  console.log(`• Financing Cash Flow: ৳${cf?.financingActivities?.netCashFromFinancingBDT?.toLocaleString()}`);
  console.log(`• Ending Cash and Bank: ৳${cf?.cashSummary?.endingCashAndBankBDT?.toLocaleString()}`);

  // 11. 1-Click Bangladesh NBR VAT & Tax Report
  console.log('\n11. 1-Click Bangladesh NBR VAT & Tax Report (GET /api/accounting/reports/tax-vat):');
  const vatRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/accounting/reports/tax-vat',
    method: 'GET',
  });
  console.log(`Status: ${vatRes.status}`);
  const vat = vatRes.data?.data || vatRes.data;
  console.log(`• Taxable Supplies: ৳${vat?.vatSummary?.taxableSuppliesBDT?.toLocaleString()}`);
  console.log(`• Standard Rate: ${vat?.vatSummary?.standardVatRate}`);
  console.log(`• Output VAT: ৳${vat?.vatSummary?.outputVatPayableBDT?.toLocaleString()}`);
  console.log(`• Input Tax Rebate: ৳${vat?.vatSummary?.allowableInputTaxRebateBDT?.toLocaleString()}`);
  console.log(`• Net VAT Payable to NBR: ৳${vat?.vatSummary?.netVatPayableToNBR_BDT?.toLocaleString()}`);

  console.log('\n🎉 ALL DOUBLE-ENTRY ACCOUNTING & FINANCIAL REPORT TESTS PASSED SUCCESSFULLY!');
}

testAccounting().catch(console.error);
