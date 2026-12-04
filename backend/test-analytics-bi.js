const http = require('http');

function request(method, path) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port: 4000,
        path: `/api${path}`,
        method,
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let resData = '';
        res.on('data', (chunk) => (resData += chunk));
        res.on('end', () => {
          try {
            const parsed = resData ? JSON.parse(resData) : null;
            const unwrapped = parsed && parsed.data !== undefined ? parsed.data : parsed;
            resolve({ status: res.statusCode, data: unwrapped });
          } catch (e) {
            resolve({ status: res.statusCode, raw: resData });
          }
        });
      },
    );

    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  console.log('🚀 Running Executive BI & Business Intelligence Analytics Test Suite...\n');
  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
    }
  }

  try {
    // 1. Executive Dashboard Overview
    console.log('--- 1. 360° Executive Dashboard Overview ---');
    const overviewRes = await request('GET', '/analytics/overview');
    assert(overviewRes.status === 200 && overviewRes.data?.revenueKPIs, 'GET /analytics/overview returned executive revenue KPIs');
    console.log(`• Grand Total Revenue: ৳${overviewRes.data?.revenueKPIs?.grandTotalRevenueBDT?.toLocaleString()}`);
    console.log(`• Retail POS: ৳${overviewRes.data?.revenueKPIs?.breakdown?.posRetailBDT?.toLocaleString()} | E-Commerce: ৳${overviewRes.data?.revenueKPIs?.breakdown?.eCommerceOnlineBDT?.toLocaleString()} | Wholesale: ৳${overviewRes.data?.revenueKPIs?.breakdown?.b2bWholesaleBDT?.toLocaleString()}`);
    console.log(`• Inventory Asset Valuation: ৳${overviewRes.data?.inventoryKPIs?.totalAssetCostBDT?.toLocaleString()} (Landed Cost) -> ৳${overviewRes.data?.inventoryKPIs?.potentialRetailValueBDT?.toLocaleString()} (Retail Value, ${overviewRes.data?.inventoryKPIs?.grossMarginPercentage}% Margin)`);
    console.log(`• Liquid Cash in Bank: ৳${overviewRes.data?.treasuryKPIs?.liquidCashAndBankBDT?.toLocaleString()}`);

    // 2. Hardware Stock Aging Report
    console.log('\n--- 2. Hardware Stock Aging Report ---');
    const agingRes = await request('GET', '/analytics/stock-aging');
    assert(agingRes.status === 200 && agingRes.data?.summary, 'GET /analytics/stock-aging returned stock age brackets');
    console.log(`• Total Units: ${agingRes.data?.summary?.totalInStockUnits}`);
    console.log(`• Fresh (0-30 days): ${agingRes.data?.summary?.freshCount} | Normal (31-60 days): ${agingRes.data?.summary?.normalCount}`);
    console.log(`• Slow Moving (61-90 days): ${agingRes.data?.summary?.slowMovingCount} | Stagnant (>90 days): ${agingRes.data?.summary?.stagnantCount}`);

    // 3. Top Selling Models
    console.log('\n--- 3. Top Selling Hardware Models ---');
    const topRes = await request('GET', '/analytics/top-selling');
    assert(topRes.status === 200 && Array.isArray(topRes.data?.topPerformers), 'GET /analytics/top-selling returned top performers');
    console.log(`• Top performers tracked: ${topRes.data?.topPerformers?.length}`);

    // 4. Care Lab Technician Performance
    console.log('\n--- 4. Care Lab Technician Performance ---');
    const techRes = await request('GET', '/analytics/technician-performance');
    assert(techRes.status === 200 && Array.isArray(techRes.data?.technicianRoster), 'GET /analytics/technician-performance returned technician roster');
    console.log(`• Active bench technicians: ${techRes.data?.totalTechnicians}`);

    // 5. Wholesale Corporate Receivables Exposure
    console.log('\n--- 5. Wholesale Corporate Receivables Exposure ---');
    const wholesaleRes = await request('GET', '/analytics/wholesale-receivables');
    assert(wholesaleRes.status === 200 && wholesaleRes.data?.portfolioSummary, 'GET /analytics/wholesale-receivables returned portfolio summary');
    console.log(`• Total Corporate Buyers: ${wholesaleRes.data?.portfolioSummary?.totalCorporateBuyers}`);
    console.log(`• Total Credit Facility: ৳${wholesaleRes.data?.portfolioSummary?.totalCreditFacilityBDT?.toLocaleString()}`);
    console.log(`• Total Outstanding Due: ৳${wholesaleRes.data?.portfolioSummary?.totalOutstandingDueBDT?.toLocaleString()} (${wholesaleRes.data?.portfolioSummary?.overallExposurePercentage} portfolio utilization)`);

    console.log(`\n==================================================`);
    console.log(`Test Results: ${passed}/${total} assertions passed (${Math.round((passed / total) * 100)}%)`);
    console.log(`==================================================\n`);

    if (passed === total) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

runTests();
