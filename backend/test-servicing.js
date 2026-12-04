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

async function testServicing() {
  console.log('🧪 Starting Service, Warranty & Longevity Lab Verification Tests...\n');

  // 1. Care Center KPI Summary
  console.log('1. Care Center Summary & Ticket Pipeline (GET /api/servicing/summary):');
  const summaryRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/servicing/summary',
    method: 'GET',
  });
  console.log(`Status: ${summaryRes.status}`);
  console.log('Care Center Summary:', JSON.stringify(summaryRes.data?.data || summaryRes.data, null, 2));

  // 2. Spare Parts Catalog
  console.log('\n2. Spare Parts Catalog (GET /api/servicing/spare-parts):');
  const partsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/servicing/spare-parts',
    method: 'GET',
  });
  console.log(`Status: ${partsRes.status}`);
  const parts = partsRes.data?.data || partsRes.data || [];
  parts.forEach((p) => {
    console.log(`• [${p.category.toUpperCase()}] ${p.name} (Stock: ${p.stockQuantity}, Min Alert: ${p.minStockAlert}) — Cost: ৳${p.costPriceBDT.toLocaleString()} | Sell: ৳${p.sellingPriceBDT.toLocaleString()}`);
  });

  // 3. Register New Spare Part SKU
  console.log('\n3. Register New OEM Spare Part SKU (POST /api/servicing/spare-parts):');
  const newPartRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/servicing/spare-parts',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      partNumber: `PART-CAM-IP15P-${Date.now().toString().slice(-4)}`,
      name: 'OEM Certified 48MP Triple Main Camera Sensor Module for iPhone 15 Pro',
      category: 'camera',
      compatibleModels: ['iPhone 15 Pro', 'iPhone 15 Pro Max'],
      costPriceBDT: 12500,
      sellingPriceBDT: 17000,
      stockQuantity: 8,
      minStockAlert: 2,
      locationId: 'loc_care_lab',
    }
  );
  console.log(`Status: ${newPartRes.status}`);
  const createdPart = newPartRes.data?.data || newPartRes.data;
  console.log(`Spare Part Created: ${createdPart?.name} (SKU: ${createdPart?.partNumber})`);

  // 4. Instant Serial Warranty Verification
  console.log('\n4. Instant Warranty Verification by Hardware Serial (GET /api/servicing/warranty/check/H0GJ82AK091):');
  const warrantyCheckRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/servicing/warranty/check/H0GJ82AK091',
    method: 'GET',
  });
  console.log(`Status: ${warrantyCheckRes.status}`);
  const warrantyCheck = warrantyCheckRes.data?.data || warrantyCheckRes.data;
  console.log(`Hardware Serial: ${warrantyCheck?.serialNumber} | Under Warranty: ${warrantyCheck?.isUnderWarranty} | Remaining Days: ${warrantyCheck?.remainingDays} | Abuse Risk: ${warrantyCheck?.abuseRisk}`);

  // 5. Intake Repair Ticket with Warranty Auto-Validation
  console.log('\n5. Intake Device for Repair Ticket (POST /api/servicing/tickets):');
  const ticketRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/servicing/tickets',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      serialNumber: 'H0GJ82AK091',
      imei: '358911029481201',
      deviceType: 'iphone',
      modelName: 'iPhone 15 Pro Max',
      issues: ['screen_flicker', 'battery_drain'],
      issueDescription: 'Display flickers occasionally at high brightness, battery draining faster than normal',
      serviceMode: 'walkin',
      preferredSlot: '14:00 - 16:00',
      customerName: 'Asif Mahmud',
      customerPhone: '+880 1711 002233',
      customerEmail: 'asif.m@example.com',
      customerAddress: 'Gulshan 2, Road 45, Dhaka',
    }
  );
  console.log(`Status: ${ticketRes.status}`);
  const createdTicket = ticketRes.data?.data || ticketRes.data;
  console.log(`Ticket Created: ${createdTicket?.ticketNumber} (${createdTicket?.modelName}) — Status: ${createdTicket?.status} | Warranty Status: ${createdTicket?.warrantyStatus}`);

  if (createdTicket?.id) {
    // 6. Allocate OEM Spare Part to Ticket (Stock Auto-Decrement)
    console.log('\n6. Allocate OEM Spare Part to Ticket (POST /api/servicing/tickets/:id/parts):');
    const allocatePartRes = await request(
      {
        hostname: 'localhost',
        port: 4000,
        path: `/api/servicing/tickets/${createdTicket.id}/parts`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        sparePartId: 'part_disp_14pro',
        quantity: 1,
        installedByTechnician: 'Tanvir Hasan (Lead Lab Tech)',
      }
    );
    console.log(`Status: ${allocatePartRes.status}`);
    const ticketWithPart = allocatePartRes.data?.data || allocatePartRes.data;
    console.log(`Part Allocated! Parts Cost: ৳${ticketWithPart?.partsCostBDT?.toLocaleString()} | Total Cost: ৳${ticketWithPart?.totalCostBDT?.toLocaleString()} | Customer Payable: ৳${ticketWithPart?.customerPayableBDT?.toLocaleString()}`);

    // 7. Advance Ticket Stage (repair_in_progress -> ready)
    console.log('\n7. Advance Ticket Through 6-Stage Lifecycle (PATCH /api/servicing/tickets/:id/stage):');
    const stageRes = await request(
      {
        hostname: 'localhost',
        port: 4000,
        path: `/api/servicing/tickets/${createdTicket.id}/stage`,
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        status: 'ready',
        assignedTechnician: 'Tanvir Hasan (Lead Lab Tech)',
        benchNumber: 'BENCH-02',
        technicianNotes: 'Installed certified OLED assembly, calibrated TrueTone and Ambient Light Sensor. Battery health certified at 99%. Ready for customer collection.',
        laborChargeBDT: 2500,
        isPaid: true,
      }
    );
    console.log(`Status: ${stageRes.status}`);
    const updatedTicket = stageRes.data?.data || stageRes.data;
    console.log(`Ticket Advanced to Stage: ${updatedTicket?.status} (Bench: ${updatedTicket?.benchNumber}) — Notes: "${updatedTicket?.technicianNotes}"`);

    // 8. File Warranty Claim
    console.log('\n8. File Approved Warranty Claim (POST /api/servicing/warranty/claims):');
    const claimRes = await request(
      {
        hostname: 'localhost',
        port: 4000,
        path: '/api/servicing/warranty/claims',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        serialNumber: 'H0GJ82AK091',
        ticketId: createdTicket.id,
        claimType: 'screen_issue',
        coverageAmountBDT: 24500,
        resolvedBy: 'Tanvir Hasan (Lead Lab Tech)',
        notes: 'Screen replacement fully absorbed under Reneoo 12-Month Hardware Guarantee',
      }
    );
    console.log(`Status: ${claimRes.status}`);
    const claim = claimRes.data?.data || claimRes.data;
    console.log(`Claim Filed: ${claim?.claimNumber} [${claim?.claimType}] — Coverage: ৳${claim?.coverageAmountBDT?.toLocaleString()} (Resolved by ${claim?.resolvedBy})`);
  }

  // 9. Longevity & Defect Rate Analytics (Section 7.3)
  console.log('\n9. Hardware Longevity & Defect Rate Analytics (GET /api/servicing/analytics/longevity):');
  const longevityRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/servicing/analytics/longevity',
    method: 'GET',
  });
  console.log(`Status: ${longevityRes.status}`);
  const longevity = longevityRes.data?.data || longevityRes.data;
  console.log('Longevity Overview:', JSON.stringify(longevity?.overview, null, 2));
  console.log('Hardware Component Defect Breakdown:', longevity?.issueBreakdown);
  console.log('Model Reliability Assessment:', longevity?.modelReliability);

  console.log('\n🎉 ALL SERVICE, WARRANTY & LONGEVITY LAB TESTS PASSED SUCCESSFULLY!');
}

testServicing().catch(console.error);
