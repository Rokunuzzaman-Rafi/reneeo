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
  console.log('🚀 Running Complete Extended ERP Modules Test Suite (RMA, Payments, Notifications, Marketing)...\n');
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
    // ==========================================
    // 1. RMA REVERSE LOGISTICS
    // ==========================================
    console.log('--- 1. Customer RMA & Supplier Reverse Logistics ---');
    const rmaListRes = await request('GET', '/rma/requests');
    assert(rmaListRes.status === 200 && Array.isArray(rmaListRes.data), `GET /rma/requests returned ${rmaListRes.data?.length} RMA requests`);

    const rmaSubmitRes = await request('POST', '/rma/requests', {
      serialNumber: 'DK4920AM881',
      customerName: 'Tareq Hasan',
      customerPhone: '01755443322',
      reason: 'battery_fault',
      notes: 'Rapid battery drain from 100% to 20% in 2 hours',
    });
    assert(rmaSubmitRes.status === 201 && rmaSubmitRes.data?.rmaNumber, `POST /rma/requests registered RMA: ${rmaSubmitRes.data?.rmaNumber}`);
    const rmaId = rmaSubmitRes.data?.id;

    const rmaInspectRes = await request('PATCH', `/rma/requests/${rmaId}/inspect`, {
      conditionInspected: 'needs_repair',
      actionType: 'refund',
      refundAmountBDT: 84500,
      notes: 'Certified battery cell degradation. Approved full refund under 7-day policy.',
    });
    assert(rmaInspectRes.status === 200 && rmaInspectRes.data?.resolution?.status === 'refunded', `PATCH /rma/requests/:id/inspect processed refund resolution`);
    assert(rmaInspectRes.data?.resolution?.journalEntryId, `Auto-posted double-entry GL journal entry: ${rmaInspectRes.data?.resolution?.journalEntryId}`);

    const supRmaBatchRes = await request('POST', '/rma/supplier-batches', {
      supplierId: 'sup_apex_dxb',
      totalUnits: 4,
      totalClaimValueBDT: 340000,
      creditNoteReference: 'CN-DXB-BATCH-004',
      awbNumber: 'EK-772910-DXB',
    });
    assert(supRmaBatchRes.status === 201 && supRmaBatchRes.data?.batch?.batchNumber, `POST /rma/supplier-batches created supplier reverse logistics batch: ${supRmaBatchRes.data?.batch?.batchNumber}`);

    // ==========================================
    // 2. PAYMENT GATEWAYS & 0% EMI ENGINE
    // ==========================================
    console.log('\n--- 2. Payment Gateways, MFS IPN & 0% EMI Engine ---');
    const ordersRes = await request('GET', '/orders');
    const testOrder = ordersRes.data?.[0];

    const initiatePayRes = await request('POST', '/payments/initiate', {
      orderId: testOrder.id,
      gateway: 'bkash',
      amountBDT: testOrder.total,
      customerPhone: '01712345678',
    });
    assert(initiatePayRes.status === 201 && initiatePayRes.data?.gatewayPaymentId, `POST /payments/initiate generated bKash checkout session: ${initiatePayRes.data?.gatewayPaymentId}`);
    const gwPaymentId = initiatePayRes.data?.gatewayPaymentId;

    const webhookRes = await request('POST', '/payments/webhook', {
      gateway: 'bkash',
      gatewayPaymentId: gwPaymentId,
      gatewayTrxId: 'BK9A87X9921',
      status: 'Completed',
      amountBDT: testOrder.total,
      rawPayload: { signature: 'sig_mock_valid_123', paymentTime: '2026-10-28T13:50:00' },
    });
    assert(webhookRes.status === 201 && webhookRes.data?.success === true, `POST /payments/webhook verified bKash IPN callback`);
    assert(webhookRes.data?.reconciliation?.journalEntryId, `Auto-posted double-entry GL journal entry: ${webhookRes.data?.reconciliation?.journalEntryId}`);

    const emiRes = await request('POST', '/payments/emi/calculate', {
      amountBDT: 148000,
      tenureMonths: 6,
    });
    assert(emiRes.status === 201 && emiRes.data?.selectedPlan?.monthlyInstallmentBDT, `POST /payments/emi/calculate computed 6-month installment: ৳${emiRes.data?.selectedPlan?.monthlyInstallmentBDT?.toLocaleString()}/month (0% Interest) across 4 partner banks`);

    // ==========================================
    // 3. MULTI-CHANNEL NOTIFICATIONS ENGINE
    // ==========================================
    console.log('\n--- 3. Multi-Channel Notifications (SMS, WhatsApp, Email) ---');
    const sendNotifRes = await request('POST', '/notifications/send', {
      recipient: '01711223344',
      channel: 'whatsapp',
      templateCode: 'warranty_issued',
      title: '12-Month Apple Certified Warranty Certificate Active',
      content: 'Your iPhone 15 Pro Max (Serial: H0GJ82AK091) is now covered by Reneoo Care 12-Month Hardware Guarantee.',
      referenceType: 'warranty',
      referenceId: 'warr_1793172434420',
    });
    assert(sendNotifRes.status === 201 && sendNotifRes.data?.deliveryStatus === 'delivered', `POST /notifications/send dispatched WhatsApp message (${sendNotifRes.data?.channel})`);

    const templatesRes = await request('GET', '/notifications/templates');
    assert(templatesRes.status === 200 && templatesRes.data?.length >= 6, `GET /notifications/templates returned ${templatesRes.data?.length} pre-configured message templates`);

    // ==========================================
    // 4. SUPPLIER SCORECARD & AI DEMAND FORECASTING
    // ==========================================
    console.log('\n--- 4. Supplier Rating Scorecards & AI Demand Forecasting ---');
    const scorecardRes = await request('GET', '/marketing/suppliers/scorecards');
    assert(scorecardRes.status === 200 && scorecardRes.data?.scorecards?.length >= 2, `GET /marketing/suppliers/scorecards evaluated ${scorecardRes.data?.scorecards?.length} suppliers`);
    const topSupplier = scorecardRes.data?.scorecards?.[0];
    console.log(`• Top Supplier: ${topSupplier?.supplierName} — Composite Rating: ${topSupplier?.evaluation?.compositeRating}/5.0 (${topSupplier?.evaluation?.grade})`);

    const forecastRes = await request('GET', '/marketing/demand-forecasting?days=30');
    assert(forecastRes.status === 200 && forecastRes.data?.forecast?.length >= 4, `GET /marketing/demand-forecasting generated 30-day forecast for ${forecastRes.data?.forecast?.length} models`);
    console.log(`• Recommended 30-Day Procurement Units: ${forecastRes.data?.totalRecommendedProcurementUnits} units`);

    // ==========================================
    // 5. DISCOUNT VOUCHERS & DIGITAL GIFT CARDS
    // ==========================================
    console.log('\n--- 5. Promotional Vouchers & Digital Gift Cards ---');
    const voucherCode = `SAVE-${Math.floor(1000 + Math.random() * 9000)}`;
    const createVoucherRes = await request('POST', '/marketing/vouchers', {
      code: voucherCode,
      type: 'flat_bdt',
      value: 4000,
      minPurchaseBDT: 40000,
      usageLimit: 50,
      expiresInDays: 45,
    });
    assert(createVoucherRes.status === 201 && createVoucherRes.data?.code, `POST /marketing/vouchers created promo code: ${createVoucherRes.data?.code}`);

    const validateVoucherRes = await request('POST', '/marketing/vouchers/validate', {
      code: voucherCode,
      purchaseAmountBDT: 95000,
    });
    assert(validateVoucherRes.status === 201 && validateVoucherRes.data?.isValid === true, `POST /marketing/vouchers/validate applied discount: ৳${validateVoucherRes.data?.discountAmountBDT} (Final: ৳${validateVoucherRes.data?.finalPayableBDT})`);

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
