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
  console.log('🚀 Running Comprehensive RBAC Roles, Permissions & Audit Logging Test Suite...\n');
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
    // 1. Get System Roles
    console.log('--- 1. RBAC Roles Management ---');
    const rolesRes = await request('GET', '/rbac/roles');
    assert(rolesRes.status === 200 && Array.isArray(rolesRes.data) && rolesRes.data.length >= 7, `GET /rbac/roles returned ${rolesRes.data?.length} roles`);

    // 2. Get Modular Permissions Catalog
    console.log('\n--- 2. Permissions Catalog ---');
    const permsRes = await request('GET', '/rbac/permissions');
    assert(permsRes.status === 200 && permsRes.data?.totalPermissions >= 60, `GET /rbac/permissions returned ${permsRes.data?.totalPermissions} granular permissions across ${permsRes.data?.modulesCount} modules`);

    // 3. Create Custom Role
    console.log('\n--- 3. Custom Role Creation & Permission Assignment ---');
    const roleCode = `inspector_${Date.now()}`;
    const createRoleRes = await request('POST', '/rbac/roles', {
      name: `Shelf Quality Inspector ${Math.floor(100 + Math.random() * 900)}`,
      code: roleCode,
      description: 'Conducts shelf stock audits and hardware physical diagnostics',
      permissionIds: ['perm_inventory_view', 'perm_inventory_edit', 'perm_servicing_view'],
    });
    assert(createRoleRes.status === 201 && createRoleRes.data?.id, `POST /rbac/roles created custom role: ${createRoleRes.data?.name} (ID: ${createRoleRes.data?.id})`);
    const customRoleId = createRoleRes.data?.id;

    // 4. Update Role Permission Matrix
    const updateRoleRes = await request('PATCH', `/rbac/roles/${customRoleId}`, {
      description: 'Updated shelf quality inspector with wholesale view access',
      permissionIds: ['perm_inventory_view', 'perm_inventory_edit', 'perm_servicing_view', 'perm_wholesale_view'],
    });
    assert(updateRoleRes.status === 200 && updateRoleRes.data?.permissions?.length === 4, `PATCH /rbac/roles/:id updated permissions matrix (Total: ${updateRoleRes.data?.permissions?.length} permissions)`);

    // 5. Assign Custom Role to User
    console.log('\n--- 4. User Role Assignment & Permission Resolution ---');
    const assignRes = await request('POST', '/rbac/assign-role', {
      userId: 'usr_demo_1',
      roleId: customRoleId,
      assignedBy: 'usr_admin_1',
    });
    assert(assignRes.status === 201 && assignRes.data?.success, `POST /rbac/assign-role assigned role to usr_demo_1`);

    // 6. Get User Effective Permissions
    const userPermsRes = await request('GET', `/rbac/users/usr_demo_1/permissions`);
    assert(userPermsRes.status === 200 && userPermsRes.data?.permissions?.includes('inventory:view'), `GET /rbac/users/:id/permissions resolved effective permissions (Total: ${userPermsRes.data?.permissionsCount})`);

    // 7. Check Permission Endpoint (Positive & Negative)
    console.log('\n--- 5. Dynamic Permission Check Evaluation ---');
    const checkAllowed = await request('POST', '/rbac/check-permission', {
      userId: 'usr_demo_1',
      module: 'inventory',
      action: 'view',
    });
    assert(checkAllowed.status === 201 && checkAllowed.data?.allowed === true, `POST /rbac/check-permission correctly allowed 'inventory:view'`);

    const checkDenied = await request('POST', '/rbac/check-permission', {
      userId: 'usr_demo_1',
      module: 'accounting',
      action: 'delete',
    });
    assert(checkDenied.status === 201 && checkDenied.data?.allowed === false, `POST /rbac/check-permission correctly denied 'accounting:delete'`);

    // Super admin check
    const checkAdmin = await request('POST', '/rbac/check-permission', {
      userId: 'usr_admin_1',
      module: 'accounting',
      action: 'approve',
    });
    assert(checkAdmin.status === 201 && checkAdmin.data?.allowed === true, `POST /rbac/check-permission verified universal access for Super Admin`);

    // 8. Record & Query Audit Logs
    console.log('\n--- 6. Audit Trail Logging Engine ---');
    const logRes = await request('POST', '/rbac/audit-logs', {
      userId: 'usr_admin_1',
      userName: 'Reneoo Operations Manager',
      userRole: 'super_admin',
      module: 'security',
      action: 'export',
      entityType: 'financial_report',
      entityId: 'rep_vat_20261028',
      oldState: null,
      newState: { report: 'Q3_VAT_NBR_Export.xlsx', records: 450 },
      ipAddress: '103.205.180.22',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    });
    assert(logRes.status === 201 && logRes.data?.id, `POST /rbac/audit-logs recorded security audit event: ${logRes.data?.id}`);

    const auditListRes = await request('GET', '/rbac/audit-logs?module=security');
    assert(auditListRes.status === 200 && auditListRes.data?.length >= 1, `GET /rbac/audit-logs filtered security audit logs (Count: ${auditListRes.data?.length})`);

    // 9. Delete Custom Role (and assert system role cannot be deleted)
    console.log('\n--- 7. Role Deletion & System Protection Rules ---');
    const deleteSystemRes = await request('DELETE', '/rbac/roles/role_super_admin');
    assert(deleteSystemRes.status === 400, `DELETE /rbac/roles/role_super_admin correctly blocked deleting system role (HTTP 400)`);

    const deleteCustomRes = await request('DELETE', `/rbac/roles/${customRoleId}`);
    assert(deleteCustomRes.status === 200 && deleteCustomRes.data?.success, `DELETE /rbac/roles/:id deleted custom role successfully`);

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
