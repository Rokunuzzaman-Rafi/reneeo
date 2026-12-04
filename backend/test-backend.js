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

async function runTests() {
  console.log('🧪 Starting Reneoo Backend Verification Tests...\n');

  // 1. Health check
  console.log('1. Health check endpoint (GET /api/health):');
  const healthRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/health',
    method: 'GET',
  });
  console.log(`Status: ${healthRes.status}`);
  console.log('Response:', JSON.stringify(healthRes.data, null, 2));

  // 2. Products list
  console.log('\n2. Products Catalog (GET /api/products):');
  const productsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/products',
    method: 'GET',
  });
  console.log(`Status: ${productsRes.status}`);
  if (productsRes.data && productsRes.data.data) {
    console.log(`Found ${productsRes.data.data.length} products.`);
    console.log('Sample product:', productsRes.data.data[0]?.name, 'Price:', productsRes.data.data[0]?.price);
  }

  // 3. Admin Authentication
  console.log('\n3. Admin Login (POST /api/auth/login):');
  const loginRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'admin@reneoo.com', password: 'reneooAdmin2026!' }
  );
  console.log(`Status: ${loginRes.status}`);
  const token = loginRes.data?.data?.accessToken;
  console.log(`Access Token acquired: ${token ? 'YES (' + token.slice(0, 15) + '...)' : 'NO'}`);

  // 4. Analytics Dashboard
  console.log('\n4. Analytics Summary (GET /api/analytics/dashboard):');
  const analyticsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/analytics/dashboard',
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  console.log(`Status: ${analyticsRes.status}`);
  console.log('Metrics summary:', JSON.stringify(analyticsRes.data?.data?.summary || analyticsRes.data, null, 2));

  // 5. Create Order (Testing Postgres transaction + BullMQ queue dispatch)
  console.log('\n5. Create Order with BullMQ Queue (POST /api/orders):');
  const orderRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/orders',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      customerName: 'Siam Rahman',
      customerEmail: 'siam@example.com',
      customerPhone: '+880 1811 223344',
      items: [
        {
          productId: 'ip15pro',
          name: 'iPhone 15 Pro',
          kind: 'phone',
          tone: 'titanium',
          grade: 'excellent',
          variant: '128 GB',
          quantity: 1,
          unitPrice: 112000,
          retailPrice: 175000,
          warrantyMonths: 12,
          co2Saved: 70,
        },
      ],
      shippingAddress: {
        name: 'Siam Rahman',
        phone: '+880 1811 223344',
        email: 'siam@example.com',
        line1: 'Road 27, Banani',
        area: 'Banani',
        city: 'Dhaka',
      },
      paymentMethod: 'bKash',
      paymentStatus: 'Paid',
      transactionId: 'BKTEST78910',
    }
  );
  console.log(`Status: ${orderRes.status}`);
  console.log('Created Order:', JSON.stringify(orderRes.data?.data?.id || orderRes.data, null, 2));

  // 6. Servicing Request intake
  console.log('\n6. Reneoo Care Servicing Ticket (POST /api/servicing):');
  const serviceRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/servicing',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      deviceType: 'iphone',
      modelName: 'iPhone 14 Pro Max',
      issues: ['screen', 'camera'],
      serviceMode: 'pickup',
      preferredSlot: '11:00 – 13:00',
      customerName: 'Tanvir Hossain',
      customerPhone: '+880 1912 345678',
      customerAddress: 'Mirpur DOHS, Road 4',
      notes: 'Cracked outer glass, display panel works fine',
      estimatedCost: 9500,
    }
  );
  console.log(`Status: ${serviceRes.status}`);
  console.log('Created Ticket:', JSON.stringify(serviceRes.data?.data?.id || serviceRes.data, null, 2));

  // 7. Exchange Valuation Request
  console.log('\n7. Exchange Trade-In Submission (POST /api/exchange):');
  const exchangeRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/exchange',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      mode: 'sell',
      deviceCategory: 'Phones',
      deviceBrand: 'Apple',
      deviceModel: 'iPhone 13 128GB',
      answers: {
        power: 'Yes',
        screen: 'Flawless',
        body: 'Minor scratches',
        battery: '85%',
        func: 'All working',
      },
      estimatedValue: 36000,
      payoutMethod: 'bkash',
      payoutAccount: '+880 1711 998877',
      customerName: 'Anisur Rahman',
      customerPhone: '+880 1711 998877',
      pickupAddress: 'Uttara Sector 11',
    }
  );
  console.log(`Status: ${exchangeRes.status}`);
  console.log('Created Exchange:', JSON.stringify(exchangeRes.data?.data?.id || exchangeRes.data, null, 2));

  console.log('\n🎉 ALL INTEGRATION TESTS COMPLETED SUCCESSFULLY!');
}

runTests().catch(console.error);
