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
  console.log('🚀 Running E-Commerce Orders, Courier Logistics & COD Settlement Test Suite...\n');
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
    // 1. Create a new Cash on Delivery Order
    console.log('--- 1. Order Placement ---');
    const productsRes = await request('GET', '/products');
    const prodList = productsRes.data?.products ? productsRes.data.products : productsRes.data;
    const product = prodList[0];

    const orderRes = await request('POST', '/orders', {
      customerName: 'Nasir Uddin',
      customerPhone: '01711998877',
      customerEmail: 'nasir.u@example.com',
      paymentMethod: 'Cash on delivery',
      subtotal: product.price,
      deliveryFee: 150,
      total: product.price + 150,
      shippingAddress: {
        name: 'Nasir Uddin',
        phone: '01711998877',
        line1: 'House 14, Road 5, Sector 4',
        area: 'Uttara',
        city: 'Dhaka',
      },
      items: [
        {
          productId: product.id,
          name: product.name,
          kind: product.kind || 'phone',
          tone: 'Natural Titanium',
          grade: 'excellent',
          variant: '256 GB',
          quantity: 1,
          unitPrice: product.price,
        },
      ],
    });
    assert(orderRes.status === 201 && orderRes.data?.id, `POST /orders created order: ${orderRes.data?.id} (Total: ৳${orderRes.data?.total})`);
    const orderId = orderRes.data?.id;

    // 2. Dispatch via Courier (Pathao) with tracking number & device serial
    console.log('\n--- 2. Courier Dispatch & Hardware Serial Binding ---');
    const invRes = await request('GET', '/inventory/devices?status=in_stock');
    const unit = invRes.data?.[0];

    const dispatchRes = await request('POST', `/orders/${orderId}/dispatch`, {
      courierName: 'Pathao',
      barcodeOrSerial: unit?.serialNumber,
      courierNotes: 'Handle with care: Certified Pre-Owned Apple Device',
    });
    assert(dispatchRes.status === 201 && dispatchRes.data?.consignment?.trackingNumber, `POST /orders/:id/dispatch assigned tracking #${dispatchRes.data?.consignment?.trackingNumber} via ${dispatchRes.data?.consignment?.courier}`);
    assert(dispatchRes.data?.order?.status === 'Shipped', `Order status progressed to '${dispatchRes.data?.order?.status}'`);

    // 3. Settle COD Remittance & GL Auto-Posting
    console.log('\n--- 3. Courier COD Remittance & GL Auto-Posting ---');
    const codRes = await request('POST', `/orders/${orderId}/cod-settlement`, {
      collectedAmountBDT: orderRes.data.total,
      courierFeeBDT: 250,
      bankAccountId: 'acc_1020',
      bankReference: 'PATHAO-REMIT-0091',
      notes: 'COD remittance received via bank wire',
    });
    assert(codRes.status === 201 && codRes.data?.order?.paymentStatus === 'Paid', `POST /orders/:id/cod-settlement marked order as '${codRes.data?.order?.paymentStatus}'`);
    assert(codRes.data?.settlement?.journalEntryId, `Auto-posted balanced double-entry GL journal entry: ${codRes.data?.settlement?.journalEntryId}`);
    assert(codRes.data?.settlement?.netBankDepositBDT === orderRes.data.total - 250, `Reconciled net remittance: ৳${codRes.data?.settlement?.netBankDepositBDT}`);

    // 4. Logistics COD Receivables Summary
    console.log('\n--- 4. Logistics COD Receivables Summary ---');
    const summaryRes = await request('GET', '/orders/logistics/cod-summary');
    assert(summaryRes.status === 200 && summaryRes.data?.totalCodOrders >= 1, `GET /orders/logistics/cod-summary aggregated ${summaryRes.data?.totalCodOrders} COD orders`);
    assert(summaryRes.data?.byCourierPartner?.Pathao !== undefined, `Found Pathao courier partner receivables entry`);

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
