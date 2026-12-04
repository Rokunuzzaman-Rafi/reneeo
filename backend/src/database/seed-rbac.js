const { Client } = require('pg');

async function seedRbac() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
  });

  await client.connect();
  console.log('🌱 Seeding RBAC Roles, Permissions, Role-Permissions & Audit Logs...');

  try {
    // 1. Seed Roles
    const rolesData = [
      { id: 'role_super_admin', name: 'Super Admin', code: 'super_admin', desc: 'Full administrative control over all modules and financial data', isSystem: true },
      { id: 'role_manager', name: 'Operations Manager', code: 'manager', desc: 'General manager overseeing retail, wholesale, inventory, and servicing', isSystem: true },
      { id: 'role_sales', name: 'Sales & POS Specialist', code: 'sales', desc: 'Showroom retail POS cashiering, trade-in intake, and customer leads', isSystem: true },
      { id: 'role_warehouse', name: 'Warehouse Logistics Lead', code: 'warehouse', desc: 'Stock transfers, device barcode scanning, and supplier shipment verification', isSystem: true },
      { id: 'role_technician', name: 'Diagnostic Lab Technician', code: 'technician', desc: 'Hardware diagnostics bench, parts inventory usage, and warranty repair lifecycle', isSystem: true },
      { id: 'role_accountant', name: 'Financial Accountant', code: 'accountant', desc: 'Double-entry general ledger, bank reconciliations, P&L, VAT & tax reporting', isSystem: true },
      { id: 'role_hr', name: 'HR & Payroll Specialist', code: 'hr', desc: 'Staff employee profiles, biometric attendance, leaves, and monthly payroll distribution', isSystem: true },
    ];

    for (const r of rolesData) {
      await client.query(`
        INSERT INTO roles (id, name, code, description, is_system, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET name = $2, description = $4;
      `, [r.id, r.name, r.code, r.desc, r.isSystem]);
    }
    console.log(`✓ Seeded ${rolesData.length} core roles`);

    // 2. Seed Granular Permissions for 10 Modules
    const modules = [
      'inventory',
      'procurement',
      'wholesale',
      'retail_pos',
      'servicing',
      'accounting',
      'hr',
      'growth',
      'users',
      'settings',
    ];
    const actions = ['view', 'create', 'edit', 'delete', 'approve', 'export'];

    let permCount = 0;
    const allPermIds = [];

    for (const mod of modules) {
      for (const act of actions) {
        const permId = `perm_${mod}_${act}`;
        const name = `${act.charAt(0).toUpperCase() + act.slice(1)} ${mod.replace('_', ' ').toUpperCase()}`;
        allPermIds.push(permId);

        await client.query(`
          INSERT INTO permissions (id, module, action, name, description, created_at)
          VALUES ($1, $2, $3, $4, $5, NOW())
          ON CONFLICT (id) DO NOTHING;
        `, [permId, mod, act, name, `Permission to ${act} in ${mod} module`]);
        permCount++;
      }
    }
    console.log(`✓ Seeded ${permCount} permissions across 10 modules`);

    // 3. Grant all permissions to Super Admin
    for (const pId of allPermIds) {
      await client.query(`
        INSERT INTO role_permissions (id, role_id, permission_id, created_at)
        VALUES ($1, 'role_super_admin', $2, NOW())
        ON CONFLICT (role_id, permission_id) DO NOTHING;
      `, [`rp_super_${pId}`, pId]);
    }

    // Grant relevant permissions to Accountant
    const acctPerms = allPermIds.filter((p) => p.includes('accounting') || p.includes('retail_pos') || p.includes('wholesale'));
    for (const pId of acctPerms) {
      await client.query(`
        INSERT INTO role_permissions (id, role_id, permission_id, created_at)
        VALUES ($1, 'role_accountant', $2, NOW())
        ON CONFLICT (role_id, permission_id) DO NOTHING;
      `, [`rp_acct_${pId}`, pId]);
    }

    // Grant relevant permissions to Sales
    const salesPerms = allPermIds.filter((p) => p.includes('retail_pos') || p.includes('wholesale') || p.includes('growth') || (p.includes('inventory') && p.includes('view')));
    for (const pId of salesPerms) {
      await client.query(`
        INSERT INTO role_permissions (id, role_id, permission_id, created_at)
        VALUES ($1, 'role_sales', $2, NOW())
        ON CONFLICT (role_id, permission_id) DO NOTHING;
      `, [`rp_sales_${pId}`, pId]);
    }
    console.log('✓ Seeded role-permissions matrix');

    // 4. Assign usr_admin_1 to Super Admin role
    await client.query(`
      INSERT INTO user_roles (id, user_id, role_id, assigned_by, assigned_at)
      VALUES ('ur_admin_1_super', 'usr_admin_1', 'role_super_admin', 'system_init', NOW())
      ON CONFLICT (user_id, role_id) DO NOTHING;
    `);
    console.log('✓ Assigned usr_admin_1 to Super Admin role');

    // 5. Seed Initial Audit Logs
    await client.query(`
      INSERT INTO audit_logs (
        id, user_id, user_name, user_role, module, action,
        entity_type, entity_id, old_state, new_state, ip_address, user_agent, created_at
      ) VALUES
      (
        'aud_init_01', 'usr_admin_1', 'Reneoo Operations Manager', 'super_admin', 'security', 'login',
        'auth_session', 'sess_init_01', NULL, '{"method": "2fa_totp", "status": "authenticated"}',
        '103.205.180.22', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '2 hours'
      ),
      (
        'aud_init_02', 'usr_admin_1', 'Reneoo Operations Manager', 'super_admin', 'inventory', 'approve',
        'stock_transfer', 'TRF-2026-0012', '{"status": "pending_approval"}', '{"status": "in_transit", "dispatched_units": 4}',
        '103.205.180.22', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL '1 hour'
      )
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('✓ Initial audit logs seeded');

    console.log('✅ RBAC Roles, Permissions & Audit Logging seeded successfully!');
  } catch (err) {
    console.error('Error seeding RBAC data:', err);
  } finally {
    await client.end();
  }
}

seedRbac();
