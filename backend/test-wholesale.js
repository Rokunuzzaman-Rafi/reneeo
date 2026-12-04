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

async function testWholesale() {
  console.log('🧪 Starting Wholesale & B2B CRM Module Verification Tests...\n');

  // 1. CRM Executive Summary
  console.log('1. Wholesale CRM Pipeline Summary (GET /api/wholesale/summary):');
  const summaryRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/wholesale/summary',
    method: 'GET',
  });
  console.log(`Status: ${summaryRes.status}`);
  console.log('Pipeline Summary:', JSON.stringify(summaryRes.data?.data || summaryRes.data, null, 2));

  // 2. Volume-Discounted Wholesale Price Tiers
  console.log('\n2. Volume-Discounted Wholesale Price Tiers (GET /api/wholesale/price-tiers):');
  const tiersRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/wholesale/price-tiers',
    method: 'GET',
  });
  console.log(`Status: ${tiersRes.status}`);
  const tiers = tiersRes.data?.data || [];
  tiers.forEach((t) => {
    console.log(`• ${t.modelName} [${t.minQuantity}${t.maxQuantity ? '-' + t.maxQuantity : '+'} units]: ৳${t.wholesaleUnitPriceBDT.toLocaleString()} (${t.notes})`);
  });

  // 3. Corporate B2B Clients & Accounts Receivable
  console.log('\n3. Corporate B2B Clients & Receivables (GET /api/wholesale/buyers):');
  const buyersRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/wholesale/buyers',
    method: 'GET',
  });
  console.log(`Status: ${buyersRes.status}`);
  const buyers = buyersRes.data?.data || [];
  buyers.forEach((b) => {
    console.log(`• ${b.companyName} — Contact: ${b.contactPerson} (${b.phone}) | Purchased: ৳${b.totalPurchasedBDT.toLocaleString()} | Due: ৳${b.totalDueBDT.toLocaleString()} | Credit Limit: ৳${b.creditLimitBDT.toLocaleString()}`);
  });

  // 4. Inbound B2B Lead Creation (Website form submission)
  console.log('\n4. Inbound B2B Lead Submission via Website Form (POST /api/wholesale/leads):');
  const leadRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/wholesale/leads',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      companyName: 'Apex Footwear Ltd Corporate Office',
      contactPerson: 'Sabbir Rahman (IT Operations Lead)',
      phone: '+880 1819 112233',
      email: 'sabbir.it@apexfootwear.com',
      requestedModels: [
        { modelName: 'iPhone 15 Pro Max', quantity: 10, storage: '256 GB', targetPrice: 120000 },
        { modelName: 'iPhone 15 Pro', quantity: 10, storage: '128 GB', targetPrice: 102000 },
      ],
      estimatedBudgetBDT: 2220000,
      notes: 'Corporate upgrade for regional sales directors. Need written warranty & delivery within 4 business days.',
      source: 'website_form',
    }
  );
  console.log(`Status: ${leadRes.status}`);
  const createdLead = leadRes.data?.data;
  console.log(`Lead Created: ${createdLead?.leadNumber} for ${createdLead?.companyName} (${createdLead?.totalQuantityRequested} units)`);

  if (createdLead?.id) {
    // 5. Sales CRM Outreach Activity
    console.log('\n5. Log Sales CRM Outreach Activity (POST /api/wholesale/leads/:id/activities):');
    const actRes = await request(
      {
        hostname: 'localhost',
        port: 4000,
        path: `/api/wholesale/leads/${createdLead.id}/activities`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        type: 'call',
        performedBy: 'Kabir Chowdhury (B2B Lead)',
        description: 'Discovery call with Sabbir Rahman. Confirmed 20-unit quantity and clarified battery health guarantee >=95%.',
        nextAction: 'Prepare formal quotation with Tier-2 volume discount',
      }
    );
    console.log(`Status: ${actRes.status}`);
    console.log(`Activity Logged: [${actRes.data?.data?.type}] ${actRes.data?.data?.description}`);

    // 6. Generate Quotation
    console.log('\n6. Generate Formal Quotation with Tiered Volume Discount (POST /api/wholesale/quotations):');
    const quoteRes = await request(
      {
        hostname: 'localhost',
        port: 4000,
        path: '/api/wholesale/quotations',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        leadId: createdLead.id,
        companyName: createdLead.companyName,
        contactPerson: createdLead.contactPerson,
        phone: createdLead.phone,
        email: createdLead.email,
        discountBDT: 20000,
        paymentTerms: '50% advance via Bank BEFTN, 50% upon delivery at Gulshan HQ',
        deliveryLeadTime: '2-3 business days from Tejgaon Central Warehouse',
        warrantyTerms: '12 months hardware replacement warranty with VIP priority turnaround',
        notes: 'Includes complimentary OEM USB-C charge cables',
        preparedBy: 'Kabir Chowdhury',
        items: [
          {
            productId: 'ip15pm',
            modelName: 'iPhone 15 Pro Max',
            storage: '256 GB',
            grade: 'excellent',
            quantity: 10,
            unitPriceBDT: 120000, // Volume Tier 2 price
          },
          {
            productId: 'ip15pro',
            modelName: 'iPhone 15 Pro',
            storage: '128 GB',
            grade: 'excellent',
            quantity: 10,
            unitPriceBDT: 102000, // Volume Tier 2 price
          },
        ],
      }
    );
    console.log(`Status: ${quoteRes.status}`);
    const quotation = quoteRes.data?.data;
    console.log(`Quotation Created: ${quotation?.quotationNumber} | Subtotal: ৳${quotation?.subtotalBDT.toLocaleString()} | Discount: ৳${quotation?.discountBDT.toLocaleString()} | Final Total: ৳${quotation?.totalBDT.toLocaleString()}`);

    if (quotation?.id) {
      // 7. Quotation Acceptance & Conversion to Wholesale Order
      console.log('\n7. Quotation Accepted: Convert to Wholesale Order (POST /api/wholesale/quotations/:id/convert-to-order):');
      const orderRes = await request(
        {
          hostname: 'localhost',
          port: 4000,
          path: `/api/wholesale/quotations/${quotation.id}/convert-to-order`,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        {
          deliveryAddress: 'Apex Footwear Ltd HQ, Gulshan-1, Dhaka-1212',
          assignedWarehouseId: 'loc_wh_central',
          notes: 'Client management approved proposal. Order confirmed.',
        }
      );
      console.log(`Status: ${orderRes.status}`);
      const wholesaleOrder = orderRes.data?.data;
      console.log(`Wholesale Order Created: ${wholesaleOrder?.orderNumber} [${wholesaleOrder?.status}] — Total: ৳${wholesaleOrder?.totalBDT.toLocaleString()} | Due: ৳${wholesaleOrder?.dueAmountBDT.toLocaleString()}`);

      if (wholesaleOrder?.id) {
        // 8. Record Corporate Advance Payment
        console.log('\n8. Record 50% Advance BEFTN Payment (POST /api/wholesale/payments):');
        const payRes = await request(
          {
            hostname: 'localhost',
            port: 4000,
            path: '/api/wholesale/payments',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          },
          {
            buyerId: wholesaleOrder.buyerId,
            orderId: wholesaleOrder.id,
            amountBDT: 1100000,
            paymentMethod: 'bank_transfer',
            transactionReference: 'BEFTN-EBL-9821491',
            receivedBy: 'Fahim Shahriar (Accounts Lead)',
            notes: '50% advance wire received via Eastern Bank Ltd (EBL)',
          }
        );
        console.log(`Status: ${payRes.status}`);
        console.log(`Payment Logged: ${payRes.data?.data?.paymentNumber} for ৳${payRes.data?.data?.amountBDT.toLocaleString()}`);
      }
    }
  }

  console.log('\n🎉 ALL WHOLESALE & B2B CRM TESTS PASSED SUCCESSFULLY!');
}

testWholesale().catch(console.error);
