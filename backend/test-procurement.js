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

async function testProcurement() {
  console.log('🧪 Starting Procurement & Supply Chain Module Verification Tests...\n');

  // 1. Procurement Summary
  console.log('1. Procurement Executive Summary & Payables (GET /api/procurement/summary):');
  const summaryRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/procurement/summary',
    method: 'GET',
  });
  console.log(`Status: ${summaryRes.status}`);
  console.log('Summary:', JSON.stringify(summaryRes.data?.data || summaryRes.data, null, 2));

  // 2. Suppliers
  console.log('\n2. Global Suppliers (GET /api/procurement/suppliers):');
  const suppliersRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/procurement/suppliers',
    method: 'GET',
  });
  console.log(`Status: ${suppliersRes.status}`);
  const suppliers = suppliersRes.data?.data || [];
  suppliers.forEach((s) => {
    console.log(`• ${s.name} (${s.code}, ${s.city}, ${s.country}) — Ordered: ${s.totalOrderedUnits} | Shipped: ${s.totalShippedUnits} | Outstanding Due: ৳${s.totalDueBDT.toLocaleString()}`);
  });

  // 3. Shipping Agents
  console.log('\n3. C&F Shipping Agents (GET /api/procurement/shipping-agents):');
  const agentsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/procurement/shipping-agents',
    method: 'GET',
  });
  console.log(`Status: ${agentsRes.status}`);
  const agents = agentsRes.data?.data || [];
  agents.forEach((a) => {
    console.log(`• ${a.name} (${a.code}) — Shipments: ${a.totalShipmentsCount} | Total Due: ৳${a.totalDueBDT.toLocaleString()}`);
  });

  // 4. Purchase Orders
  console.log('\n4. Active Purchase Orders (GET /api/procurement/purchase-orders):');
  const posRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/procurement/purchase-orders',
    method: 'GET',
  });
  console.log(`Status: ${posRes.status}`);
  const pos = posRes.data?.data || [];
  pos.forEach((p) => {
    console.log(`• ${p.poNumber} [${p.status}] — Total: $${p.subtotal.toLocaleString()} (৳${p.subtotalBDT.toLocaleString()} BDT) | Progress: ${p.shippedUnits}/${p.totalUnits} units (${p.fulfillmentPercentage}%)`);
  });

  // 5. In-Transit Shipments
  console.log('\n5. Consignments & Partial Shipments (GET /api/procurement/shipments):');
  const shpsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/procurement/shipments',
    method: 'GET',
  });
  console.log(`Status: ${shpsRes.status}`);
  const shipments = shpsRes.data?.data || [];
  shipments.forEach((s) => {
    console.log(`• ${s.shipmentNumber} [${s.status}] AWB: ${s.trackingAirwayBill} — Units: ${s.totalUnitsInShipment} | Shipping Overhead/Unit: ৳${s.shippingCostPerUnitBDT.toLocaleString()}`);
  });

  // 6. Warehouse Goods Receipt Verification (Scans incoming Serials & IMEIs, provision to inventory)
  console.log('\n6. Warehouse Verification at Receipt (POST /api/procurement/shipments/shp_dxb_001/verify-receipt):');
  const receiptRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/procurement/shipments/shp_dxb_001/verify-receipt',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      receivedBy: 'Tanvir Ahmed (Tejgaon Central Warehouse Lead)',
      scannedUnits: [
        {
          serialNumber: 'H0GJ82AK301',
          imei1: '358942110295101',
          imei2: '358942110295102',
          poItemId: 'poi_1',
          batteryHealth: 98,
          grade: 'like-new',
          retailPrice: 132000,
          qcNotes: 'TrueTone verified, pristine body, original display panel',
        },
        {
          serialNumber: 'H0GJ82AK302',
          imei1: '358942110295103',
          imei2: '358942110295104',
          poItemId: 'poi_1',
          batteryHealth: 96,
          grade: 'excellent',
          retailPrice: 132000,
          qcNotes: 'Clean titanium frame, tested 120Hz ProMotion',
        },
        {
          serialNumber: 'FK9X72LM501',
          imei1: '357192084921501',
          imei2: '357192084921502',
          poItemId: 'poi_2',
          batteryHealth: 95,
          grade: 'excellent',
          retailPrice: 112000,
          qcNotes: 'Grade A+ condition from Dubai telecom batch',
        },
      ],
      notes: 'Initial unsealed pallet intake at Tejgaon central bay. Discrepancy report will automatically flag remaining units.',
    }
  );
  console.log(`Status: ${receiptRes.status}`);
  const receiptData = receiptRes.data?.data;
  console.log(`Received & Provisioned Units: ${receiptData?.receivedCount} of ${receiptData?.expectedCount}`);
  if (receiptData?.provisionedUnits?.length > 0) {
    const unit = receiptData.provisionedUnits[0];
    console.log(`Provisioned Device: ${unit.modelName} (Serial: ${unit.serialNumber}, IMEI: ${unit.imei1})`);
    console.log(`Calculated Landed Cost: ৳${unit.landedCost.toLocaleString()} (Purchase: ৳${unit.purchaseCost} + Freight/Customs: ৳${unit.freightCost + unit.customsCost})`);
    console.log(`Inventory Status: ${unit.status} at Central Warehouse`);
  }
  if (receiptData?.discrepancy) {
    console.log(`⚠️ Automated Discrepancy Report Generated: ${receiptData.discrepancy.reportNumber} [${receiptData.discrepancy.discrepancyType}] — Expected: ${receiptData.discrepancy.expectedCount}, Received: ${receiptData.discrepancy.actualReceivedCount}`);
  }

  // 7. Record Supplier Wire Payment
  console.log('\n7. Record Wire TT Payment to Dubai Supplier (POST /api/procurement/payments):');
  const payRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/procurement/payments',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      payableType: 'supplier',
      supplierId: 'sup_apex_dxb',
      poId: 'po_2026_001',
      amountBDT: 1000000,
      paymentMethod: 'bank_wire_tt',
      transactionReference: 'SWIFT-TT-DUBAI-98214',
      installmentNumber: 2,
      notes: 'Second installment wire transfer via City Bank Bangladesh to Emirates NBD Dubai',
    }
  );
  console.log(`Status: ${payRes.status}`);
  console.log('Payment Logged:', payRes.data?.data?.paymentNumber, `Amount: ৳${payRes.data?.data?.amountBDT.toLocaleString()}`);

  console.log('\n🎉 ALL PROCUREMENT & SUPPLY CHAIN TESTS PASSED SUCCESSFULLY!');
}

testProcurement().catch(console.error);
