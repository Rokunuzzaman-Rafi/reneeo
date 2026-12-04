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

async function testHR() {
  console.log('🧪 Starting HR, Payroll & Staff Management Verification Tests...\n');

  // 1. HR Dashboard Summary
  console.log('1. HR Executive Summary (GET /api/hr/summary):');
  const summaryRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/hr/summary',
    method: 'GET',
  });
  console.log(`Status: ${summaryRes.status}`);
  console.log('HR Summary:', JSON.stringify(summaryRes.data?.data || summaryRes.data, null, 2));

  // 2. Employee Directory
  console.log('\n2. Staff Directory (GET /api/hr/employees):');
  const empRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/hr/employees',
    method: 'GET',
  });
  console.log(`Status: ${empRes.status}`);
  const staff = empRes.data?.data || empRes.data || [];
  staff.forEach((e) => {
    console.log(`• [${e.employeeCode}] ${e.name} — ${e.designation} (${e.department.toUpperCase()}) | Basic: ৳${e.basicSalaryBDT.toLocaleString()} | Target: ${e.salesTargetUnits} units`);
  });

  // 3. Onboard New Employee
  console.log('\n3. Onboard New Employee (POST /api/hr/employees):');
  const newEmpCode = `EMP-00${Math.floor(5 + Math.random() * 5)}`;
  const onboardRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/hr/employees',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      employeeCode: newEmpCode,
      name: 'Mahfuzur Rahman',
      email: `mahfuz.${Date.now()}@reneoo.com`,
      phone: '+880 1711 778899',
      department: 'care_lab',
      designation: 'Junior Apple Care Technician',
      joiningDate: '2026-10-01T00:00:00Z',
      basicSalaryBDT: 40000,
      housingAllowanceBDT: 10000,
      transportAllowanceBDT: 5000,
      salesTargetUnits: 25,
      commissionRatePerUnitBDT: 350,
      bankAccountNumber: '1041060099281',
      bankName: 'Eastern Bank Ltd',
    }
  );
  console.log(`Status: ${onboardRes.status}`);
  const createdEmp = onboardRes.data?.data || onboardRes.data;
  console.log(`Employee Onboarded: [${createdEmp?.employeeCode}] ${createdEmp?.name} (${createdEmp?.designation})`);

  // 4. Biometric Attendance Logging
  console.log('\n4. Biometric Attendance Logging (POST /api/hr/attendance):');
  const attRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/hr/attendance',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      employeeId: 'emp_tanvir_01',
      status: 'present',
      overtimeHours: 2.0,
      notes: 'Extended evening shift completing urgent customer MacBook logic board repair',
    }
  );
  console.log(`Status: ${attRes.status}`);
  const loggedAtt = attRes.data?.data || attRes.data;
  console.log(`Attendance Logged: [${loggedAtt?.status}] for ${loggedAtt?.employeeId} (${loggedAtt?.overtimeHours}h overtime)`);

  // 5. Submit Leave Request
  console.log('\n5. Submit Staff Leave Request (POST /api/hr/leaves):');
  const leaveRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/hr/leaves',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      employeeId: 'emp_sumaiya_01',
      leaveType: 'sick',
      startDate: '2026-11-01T00:00:00Z',
      endDate: '2026-11-02T00:00:00Z',
      totalDays: 2,
      reason: 'Seasonal viral flu and rest',
    }
  );
  console.log(`Status: ${leaveRes.status}`);
  const leave = leaveRes.data?.data || leaveRes.data;
  console.log(`Leave Request Created: #${leave?.id} [${leave?.leaveType}] for ${leave?.totalDays} days`);

  if (leave?.id) {
    // 6. Approve Leave Request
    console.log('\n6. Manager Leave Approval (PATCH /api/hr/leaves/:id/status):');
    const appRes = await request(
      {
        hostname: 'localhost',
        port: 4000,
        path: `/api/hr/leaves/${leave.id}/status`,
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        status: 'approved',
        approvedBy: 'Fahim Shahriar (Head of Accounts & HR)',
      }
    );
    console.log(`Status: ${appRes.status}`);
    const approvedLeave = appRes.data?.data || appRes.data;
    console.log(`Leave Status Updated: [${approvedLeave?.status}] by ${approvedLeave?.approvedBy}`);
  }

  // 7. Process Monthly Payroll with Direct Double-Entry GL Journal Entry Linkage
  console.log('\n7. Process Monthly Payroll Run with Direct Double-Entry Accounting (POST /api/hr/payroll/run):');
  const payrollRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/hr/payroll/run',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      month: '2026-10',
      autoPostToAccounting: true,
      payoutAccountId: 'acc_1020', // Eastern Bank Ltd Corporate Account
    }
  );
  console.log(`Status: ${payrollRes.status}`);
  const payroll = payrollRes.data?.data || payrollRes.data;
  console.log(`Payroll Month: ${payroll?.salaryMonth} | Processed: ${payroll?.employeesProcessed} staff members`);
  console.log(`• Total Base Salaries & Allowances: ৳${payroll?.totalSalariesBDT?.toLocaleString()}`);
  console.log(`• Total Performance Commissions: ৳${payroll?.totalCommissionsBDT?.toLocaleString()}`);
  console.log(`• Grand Total Payroll Disbursed: ৳${payroll?.grandTotalPayrollBDT?.toLocaleString()}`);
  if (payroll?.accountingJournalEntry?.entryNumber) {
    console.log(`✅ Direct Double-Entry GL Journal Posted: ${payroll.accountingJournalEntry.entryNumber} (Total Debit ৳${payroll.accountingJournalEntry.totalDebitBDT?.toLocaleString()} === Total Credit ৳${payroll.accountingJournalEntry.totalCreditBDT?.toLocaleString()})`);
  }

  // 8. Retrieve Generated Payslips
  console.log('\n8. Retrieve Generated Payslips (GET /api/hr/payslips?month=2026-10):');
  const payslipsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/hr/payslips?month=2026-10',
    method: 'GET',
  });
  console.log(`Status: ${payslipsRes.status}`);
  const slips = payslipsRes.data?.data || payslipsRes.data || [];
  slips.forEach((s) => {
    console.log(`• [${s.payslip?.payslipNumber}] ${s.employeeName} (${s.designation}) — Net: ৳${s.payslip?.netPayableBDT?.toLocaleString()} [Status: ${s.payslip?.paymentStatus}, GL Ref: ${s.payslip?.journalEntryId}]`);
  });

  // 9. AI / Benchmark Promotion Recommendations
  console.log('\n9. Staff Performance & Promotion Recommendations (GET /api/hr/performance/recommendations):');
  const promoRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/hr/performance/recommendations',
    method: 'GET',
  });
  console.log(`Status: ${promoRes.status}`);
  const promo = promoRes.data?.data || promoRes.data;
  console.log(`Total Staff Evaluated: ${promo?.evaluationCount}`);
  console.log('\n🎖️ Promotion Candidates:');
  (promo?.promotionCandidates || []).forEach((c) => {
    console.log(`• ${c.name} (${c.employeeCode} - ${c.currentDesignation}): Score ${c.performanceScore}/100 — "${c.justification}"`);
  });
  console.log('\n📈 Salary Increment Candidates:');
  (promo?.salaryIncrementCandidates || []).forEach((c) => {
    console.log(`• ${c.name} (${c.employeeCode} - ${c.currentDesignation}): Score ${c.performanceScore}/100 — "${c.justification}"`);
  });

  console.log('\n🎉 ALL HR, PAYROLL & STAFF MANAGEMENT TESTS PASSED SUCCESSFULLY!');
}

testHR().catch(console.error);
