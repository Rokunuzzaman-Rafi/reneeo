const http = require('http');

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: 'localhost',
        port: 4000,
        path: `/api${path}`,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        },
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
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  console.log('🚀 Running Comprehensive Retail POS, Trade-In & Price History Test Suite...\n');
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
    // 1. Get POS Sessions
    console.log('--- 1. POS Sessions Management ---');
    const sessionsRes = await request('GET', '/retail/pos/sessions');
    assert(sessionsRes.status === 200 && Array.isArray(sessionsRes.data), 'GET /retail/pos/sessions returned 200 OK with session list');

    // 2. Open a new POS Session for Dhanmondi showroom
    const openRes = await request('POST', '/retail/pos/sessions/open', {
      locationId: 'loc_sh_dhanmondi',
      cashierId: 'usr_admin_1',
      cashierName: 'Reneoo Operations Manager',
      openingCashBDT: 20000,
    });
    assert(openRes.status === 201 && openRes.data?.sessionNumber, `POST /retail/pos/sessions/open created session: ${openRes.data?.sessionNumber}`);
    const sessionId = openRes.data?.id;

    // 3. Find an available in-stock device unit to sell
    const invRes = await request('GET', '/inventory/devices?status=in_stock');
    assert(invRes.status === 200 && invRes.data?.length > 0, `Found ${invRes.data?.length || 0} in-stock devices for retail checkout`);
    const unitToSell = invRes.data[0];

    // 4. Retail POS Fast Checkout
    console.log('\n--- 2. Retail POS Fast Checkout ---');
    const checkoutRes = await request('POST', '/retail/pos/checkout', {
      sessionId: sessionId,
      locationId: unitToSell.currentLocationId || 'loc_sh_dhanmondi',
      cashierId: 'usr_admin_1',
      customerName: 'Sabbir Ahmed',
      customerPhone: '01799887766',
      customerId: 'usr_demo_1',
      barcodeOrSerial: unitToSell.serialNumber,
      discountBDT: 1000,
      vatBDT: 5000,
      paymentMethod: 'cash',
      paymentReference: 'CASH-DRAWER-PAY',
    });
    assert(checkoutRes.status === 201 && checkoutRes.data?.sale?.invoiceNumber, `POST /retail/pos/checkout generated invoice: ${checkoutRes.data?.sale?.invoiceNumber}`);
    assert(checkoutRes.data?.warranty?.id, `Auto-activated 12-month warranty: ${checkoutRes.data?.warranty?.id}`);
    assert(checkoutRes.data?.accounting?.journalEntryId, `Auto-posted double-entry GL journal entry: ${checkoutRes.data?.accounting?.journalEntryId}`);

    // 5. Close POS Session with Cash Reconciliation
    console.log('\n--- 3. POS Session Closing & Drawer Reconciliation ---');
    const closeRes = await request('POST', `/retail/pos/sessions/${sessionId}/close`, {
      closingCashBDT: 20000 + (checkoutRes.data?.sale?.totalBDT || 0),
      notes: 'Evening shift end drawer balanced',
    });
    assert(closeRes.status === 201 && closeRes.data?.reconciliation?.status === 'balanced', `POST /retail/pos/sessions/:id/close reconciled cash drawer (Status: ${closeRes.data?.reconciliation?.status})`);

    // 6. 6-Point Trade-In Inspection Checklist
    console.log('\n--- 4. 6-Point Trade-In Inspection Checklist ---');
    const tradeInRes = await request('POST', '/retail/trade-in/appraise', {
      customerName: 'Mahmudur Rahman',
      customerPhone: '01811223344',
      deviceCategory: 'iphone',
      modelName: 'iPhone 14 Pro',
      serialNumberOrImei: 'H04K9921AM',
      storage: '256 GB',
      screenCondition: 'flawless',
      batteryHealthPercent: 88,
      bodyCondition: 'light_wear',
      icloudUnlocked: true,
      genuinePartsStatus: 'all_oem',
      boxAndAccessories: 'full_box_and_cable',
      staffAdjustedValueBDT: 74000,
      payoutMode: 'store_credit_voucher',
      inspectedBy: 'Tanvir Hasan (Lead Lab Tech)',
    });
    assert(tradeInRes.status === 201 && tradeInRes.data?.appraisal?.appraisalNumber, `POST /retail/trade-in/appraise appraised unit: ${tradeInRes.data?.appraisal?.appraisalNumber}`);
    assert(tradeInRes.data?.checklistAnalysis?.voucherGenerated, `Issued store credit voucher: ${tradeInRes.data?.checklistAnalysis?.voucherGenerated}`);

    const tradeInListRes = await request('GET', '/retail/trade-in/appraisals');
    assert(tradeInListRes.status === 200 && tradeInListRes.data?.length >= 1, `GET /retail/trade-in/appraisals returned ${tradeInListRes.data?.length} appraisals`);

    // 7. Product Price History Tracking
    console.log('\n--- 5. Product Price History Tracking ---');
    const productsRes = await request('GET', '/products');
    const prodList = productsRes.data?.products ? productsRes.data.products : productsRes.data;
    const testProduct = prodList[0];

    const priceUpdateRes = await request('POST', '/retail/price-history/update', {
      productId: testProduct.id,
      newPriceBDT: testProduct.price - 2000,
      reason: 'Weekend flash promotional price markdown',
      changedBy: 'Pricing Team Admin',
    });
    assert(priceUpdateRes.status === 201 && priceUpdateRes.data?.historyEntry?.id, `POST /retail/price-history/update adjusted price to ${priceUpdateRes.data?.summary?.newPriceBDT} BDT (${priceUpdateRes.data?.summary?.changePercentage})`);

    const priceHistoryRes = await request('GET', `/retail/price-history/${testProduct.id}`);
    assert(priceHistoryRes.status === 200 && priceHistoryRes.data?.length >= 1, `GET /retail/price-history/:id logged ${priceHistoryRes.data?.length} price audit changes`);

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
