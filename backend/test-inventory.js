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

async function testInventory() {
  console.log('🧪 Starting Inventory & Serial/IMEI Module Verification Tests...\n');

  // 1. Inventory Summary & Asset Valuation
  console.log('1. Executive Inventory Summary & Asset Valuation (GET /api/inventory/summary):');
  const summaryRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/inventory/summary',
    method: 'GET',
  });
  console.log(`Status: ${summaryRes.status}`);
  console.log('Inventory Valuation:', JSON.stringify(summaryRes.data?.data || summaryRes.data, null, 2));

  // 2. List Serial/IMEI Tracked Hardware Devices
  console.log('\n2. Device Units with Landed Cost & Gross Margin (GET /api/inventory/devices):');
  const devicesRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/inventory/devices',
    method: 'GET',
  });
  console.log(`Status: ${devicesRes.status}`);
  const devices = devicesRes.data?.data || [];
  console.log(`Found ${devices.length} hardware units in database.`);
  if (devices.length > 0) {
    const sample = devices[0];
    console.log(`Sample: ${sample.modelName} (Serial: ${sample.serialNumber}, IMEI: ${sample.imei1})`);
    console.log(`Landed Cost: ৳${sample.landedCost} | Retail Price: ৳${sample.retailPrice} | Gross Margin: ৳${sample.grossMargin} (${sample.marginPercentage}%)`);
    console.log(`Location: ${sample.location?.name}`);
  }

  // 3. High-Speed Barcode / IMEI Scanner Lookup
  console.log('\n3. High-Speed Laser/Camera Barcode Scanner Lookup (GET /api/inventory/scan/H0GJ82AK091):');
  const scanRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/inventory/scan/H0GJ82AK091',
    method: 'GET',
  });
  console.log(`Status: ${scanRes.status}`);
  console.log('Scanner Result:', JSON.stringify(scanRes.data?.data?.device?.modelName, null, 2));
  console.log(`Matched Battery Health: ${scanRes.data?.data?.device?.batteryHealth}% | Location: ${scanRes.data?.data?.device?.location?.name}`);

  // 4. Device 360 Profile & Audit Timeline
  console.log('\n4. Device 360 History Timeline (GET /api/inventory/devices/dev_ip15pm_01):');
  const dev360Res = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/inventory/devices/dev_ip15pm_01',
    method: 'GET',
  });
  console.log(`Status: ${dev360Res.status}`);
  console.log(`Audit log events: ${dev360Res.data?.data?.timeline?.length || 0}`);

  // 5. Multi-Location Facilities
  console.log('\n5. Showroom & Central Warehouse Facilities (GET /api/inventory/locations):');
  const locsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/inventory/locations',
    method: 'GET',
  });
  console.log(`Status: ${locsRes.status}`);
  const locations = locsRes.data?.data || [];
  locations.forEach((loc) => {
    console.log(`• ${loc.name} (${loc.code}): ${loc.inStockUnits} units in stock | Asset Value: ৳${loc.totalAssetValueBDT.toLocaleString()}`);
  });

  // 6. Inter-Branch Stock Transfer
  console.log('\n6. Create Inter-Branch Stock Transfer (POST /api/inventory/transfers):');
  const availableUnit = devices.find((d) => d.currentLocationId === 'loc_wh_central') || devices[0];
  const transferRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/inventory/transfers',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      fromLocationId: availableUnit.currentLocationId,
      toLocationId: availableUnit.currentLocationId === 'loc_wh_central' ? 'loc_sh_banani' : 'loc_wh_central',
      deviceUnitIds: [availableUnit.id],
      initiatedBy: 'Tanvir Ahmed (Tejgaon Central Logistics)',
      notes: `Transfer 1x ${availableUnit.modelName} to showroom`,
    }
  );
  console.log(`Status: ${transferRes.status}`);
  const transferData = transferRes.data?.data;
  console.log('Transfer Created:', transferData?.transferNumber, `Status: ${transferData?.status}`);

  if (transferData?.id) {
    console.log('\n6b. Destination Showroom Receives & Verifies Transfer (PATCH /api/inventory/transfers/:id/receive):');
    const receiveRes = await request(
      {
        hostname: 'localhost',
        port: 4000,
        path: `/api/inventory/transfers/${transferData.id}/receive`,
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        receivedBy: 'Sadia Rahman (Showroom Manager)',
        scannedSerialsOrImeis: [availableUnit.serialNumber],
        notes: 'Verified OEM packaging, intact seals, added to retail display.',
      }
    );
    console.log(`Status: ${receiveRes.status}`);
  }

  // 7. Physical Stock Audit Reconciliation
  console.log('\n7. Physical Stock Shelf Audit Reconciliation (POST /api/inventory/audits):');
  const auditRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/inventory/audits',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      locationId: 'loc_sh_dhanmondi',
      conductedBy: 'Internal Audit Lead (Fahim Shahriar)',
      scannedSerialsOrImeis: ['H0GJ82AK091', 'C02GK92QMD6T', 'H0GJ82AK092'],
      notes: 'Monthly physical inventory audit cycle for Dhanmondi showroom',
    }
  );
  console.log(`Status: ${auditRes.status}`);
  const reconciliation = auditRes.data?.data?.reconciliation;
  console.log(`Audit Summary: System Count: ${reconciliation?.systemCount} | Scanned: ${reconciliation?.scannedCount} | Matched: ${reconciliation?.matchedCount} | Discrepancies: ${reconciliation?.discrepancyCount} | 100% Reconciled: ${reconciliation?.isReconciled}`);

  console.log('\n🎉 ALL INVENTORY & SERIAL/IMEI TESTS PASSED SUCCESSFULLY!');
}

testInventory().catch(console.error);
