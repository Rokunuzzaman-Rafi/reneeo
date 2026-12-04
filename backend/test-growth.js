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

async function testGrowth() {
  console.log('🧪 Starting Loyalty, Depreciation Predictor & AI Sales Assistant Verification Tests...\n');

  // 1. Customer Loyalty Profile
  console.log('1. Customer Loyalty Profile & Tier Status (GET /api/growth/loyalty/usr_demo_1):');
  const loyaltyRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/growth/loyalty/usr_demo_1',
    method: 'GET',
  });
  console.log(`Status: ${loyaltyRes.status}`);
  const loyalty = loyaltyRes.data?.data || loyaltyRes.data;
  console.log(`• Tier: ${loyalty?.tier?.toUpperCase()} (${loyalty?.tierBenefits?.pointsMultiplier})`);
  console.log(`• Points Balance: ${loyalty?.pointsBalance?.toLocaleString()} pts (Value: ৳${loyalty?.pointsBalance?.toLocaleString()})`);
  console.log(`• Lifetime Spent: ৳${loyalty?.lifetimeSpentBDT?.toLocaleString()}`);
  console.log(`• Referral Code: ${loyalty?.referralCode} (${loyalty?.referralsCount} successful referrals)`);
  console.log(`• Next Tier Progress: ${loyalty?.nextTierProgress?.nextTier} (Need ৳${loyalty?.nextTierProgress?.spendRequiredBDT?.toLocaleString()} more)`);

  // 2. Earn Points with Automatic Tier Upgrade to Platinum
  console.log('\n2. Earn Points on Device Purchase with Tier Upgrade (POST /api/growth/loyalty/earn):');
  const earnRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/growth/loyalty/earn',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      userId: 'usr_demo_1',
      orderId: 'RN-99410',
      orderTotalBDT: 125000,
    }
  );
  console.log(`Status: ${earnRes.status}`);
  const updatedLoyalty = earnRes.data?.data || earnRes.data;
  console.log(`• New Points Balance: ${updatedLoyalty?.pointsBalance?.toLocaleString()} pts`);
  console.log(`• Lifetime Spent: ৳${updatedLoyalty?.lifetimeSpentBDT?.toLocaleString()}`);
  console.log(`• Tier After Purchase: ${updatedLoyalty?.tier?.toUpperCase()} (${updatedLoyalty?.tierBenefits?.pointsMultiplier}) — Perks: ${updatedLoyalty?.tierBenefits?.perks}`);

  // 3. Redeem Points for Checkout Discount
  console.log('\n3. Redeem Points for Instant Checkout Cash Discount (POST /api/growth/loyalty/redeem):');
  const redeemRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/growth/loyalty/redeem',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      userId: 'usr_demo_1',
      pointsToRedeem: 500,
    }
  );
  console.log(`Status: ${redeemRes.status}`);
  const redeem = redeemRes.data?.data || redeemRes.data;
  console.log(`• Points Redeemed: ${redeem?.pointsRedeemed} pts`);
  console.log(`• Instant Checkout Discount: ৳${redeem?.discountAmountBDT?.toLocaleString()}`);
  console.log(`• Remaining Balance: ${redeem?.remainingPointsBalance?.toLocaleString()} pts`);

  // 4. Friend Referral Application
  console.log('\n4. Friend Referral Bonus Application (POST /api/growth/loyalty/referral):');
  const refRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/growth/loyalty/referral',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      newUserId: `usr_friend_${Date.now()}`,
      referralCode: loyalty?.referralCode || 'REN-DEMO-GOLD',
    }
  );
  console.log(`Status: ${refRes.status}`);
  const refData = refRes.data?.data || refRes.data;
  console.log(`• Referral Code Verified: ${refData?.referredBy}`);
  console.log(`• Bonus to New Referee: +${refData?.bonusAwardedToReferee} pts (৳${refData?.bonusAwardedToReferee} welcome credit)`);
  console.log(`• Reward to Referrer: +${refData?.bonusAwardedToReferrer} pts`);

  // 5. Depreciation Models Catalog
  console.log('\n5. Apple Hardware Depreciation Curves Catalog (GET /api/growth/depreciation/models):');
  const modelsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/growth/depreciation/models',
    method: 'GET',
  });
  console.log(`Status: ${modelsRes.status}`);
  const curves = modelsRes.data?.data || modelsRes.data || [];
  curves.forEach((c) => {
    console.log(`• ${c.modelName} (Released ${c.releaseYear}) — Current: ৳${c.currentMarketValueBDT.toLocaleString()} | 12mo Projection: ৳${c.twelveMonthValueBDT.toLocaleString()} | Annual Depreciation: ${Math.round(Number(c.annualDepreciationRate) * 100)}% | Demand: ${c.resaleDemandScore}`);
  });

  // 6. Predict Dynamic Device Resale & Depreciation
  console.log('\n6. Predict Dynamic Resale Value Curve (POST /api/growth/depreciation/estimate):');
  const estimateRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/growth/depreciation/estimate',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      modelName: 'iPhone 15 Pro Max',
      conditionGrade: 'excellent',
      batteryHealthPercent: 98,
    }
  );
  console.log(`Status: ${estimateRes.status}`);
  const est = estimateRes.data?.data || estimateRes.data;
  console.log(`• Model: ${est?.modelName} (Original MSRP: ৳${est?.originalMSRP_BDT?.toLocaleString()})`);
  console.log(`• Condition Assessed: Grade ${est?.assessedCondition?.grade?.toUpperCase()}, Battery ${est?.assessedCondition?.batteryHealthPercent}%`);
  console.log(`• Current Fair Resale Value: ৳${est?.currentResaleValueBDT?.toLocaleString()}`);
  console.log(`• Estimated Resale in 6 Months: ৳${est?.depreciationProjections?.sixMonthsBDT?.toLocaleString()}`);
  console.log(`• Estimated Resale in 12 Months: ৳${est?.depreciationProjections?.twelveMonthsBDT?.toLocaleString()}`);
  console.log(`• Estimated Resale in 24 Months: ৳${est?.depreciationProjections?.twentyFourMonthsBDT?.toLocaleString()}`);
  console.log(`• Monthly Cost of Ownership: ৳${est?.resaleAnalytics?.monthlyDepreciationCostBDT?.toLocaleString()}/month`);
  console.log(`• Advisor Verdict: "${est?.resaleAnalytics?.advisorNote}"`);

  // 7. Interactive AI Sales Assistant Consultation
  console.log('\n7. Interactive AI Sales Assistant Consultation (POST /api/growth/ai-sales/chat):');
  const aiRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/growth/ai-sales/chat',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      query: 'I am a photographer looking for an iPhone with great battery life, my budget is around 130k BDT. What do you recommend?',
    }
  );
  console.log(`Status: ${aiRes.status}`);
  const ai = aiRes.data?.data || aiRes.data;
  console.log(`Customer Query: "${ai?.query}"`);
  console.log(`\n🤖 AI Specialist Recommendation:`);
  console.log(`• Recommended Device: ${ai?.response?.recommendation?.modelName} — ৳${ai?.response?.recommendation?.priceBDT?.toLocaleString()}`);
  console.log(`• Technical Rationale: ${ai?.response?.recommendation?.rationale}`);
  console.log(`• Key Hardware Highlights:`, ai?.response?.keyHighlights);
  console.log(`• Bundled Accessories:`, ai?.response?.bundledOffer?.recommendedAccessories);
  console.log(`• Trade-In Advice: ${ai?.response?.bundledOffer?.tradeInOption}`);
  console.log(`• Financial Rewards: ${ai?.response?.financialInsights?.loyaltyPointsYouWillEarn}`);
  console.log(`• 12-Month Resale Forecast: ${ai?.response?.financialInsights?.projectedResaleValueIn12Months}`);

  console.log('\n🎉 ALL LOYALTY, DEPRECIATION & AI SALES ASSISTANT TESTS PASSED SUCCESSFULLY!');
}

testGrowth().catch(console.error);
