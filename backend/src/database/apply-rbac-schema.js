const { Client } = require('pg');

async function applyRbacSchema() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/reneoo_db',
  });

  await client.connect();
  console.log('⚡ Applying RBAC Roles, Permissions & Audit Logging Schema (PostgreSQL 16 Native DDL)...');

  try {
    // 1. Roles table
    await client.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE,
        code VARCHAR(32) NOT NULL UNIQUE,
        description TEXT,
        is_system BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "roles" ready');

    // 2. Permissions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS permissions (
        id VARCHAR(64) PRIMARY KEY,
        module VARCHAR(64) NOT NULL,
        action VARCHAR(32) NOT NULL,
        name VARCHAR(128) NOT NULL,
        description TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_permissions_module_action UNIQUE (module, action)
      );
    `);
    console.log('✓ Table "permissions" ready');

    // 3. Role Permissions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS role_permissions (
        id VARCHAR(64) PRIMARY KEY,
        role_id VARCHAR(64) NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
        permission_id VARCHAR(64) NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_role_permission UNIQUE (role_id, permission_id)
      );
    `);
    console.log('✓ Table "role_permissions" ready');

    // 4. User Roles table
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role_id VARCHAR(64) NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
        assigned_by VARCHAR(64),
        assigned_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_user_role UNIQUE (user_id, role_id)
      );
    `);
    console.log('✓ Table "user_roles" ready');

    // 5. Audit Logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
        user_name VARCHAR(128) NOT NULL,
        user_role VARCHAR(64) NOT NULL,
        module VARCHAR(64) NOT NULL,
        action VARCHAR(32) NOT NULL,
        entity_type VARCHAR(64) NOT NULL,
        entity_id VARCHAR(64),
        old_state JSONB,
        new_state JSONB,
        ip_address VARCHAR(64),
        user_agent TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✓ Table "audit_logs" ready');

    // Indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_module ON audit_logs(module);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
      CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);
    `);
    console.log('✓ RBAC & Audit Log indexes ready');

    console.log('✅ RBAC Roles, Permissions & Audit Logging schema applied successfully to PostgreSQL 16!');
  } catch (err) {
    console.error('Error applying RBAC schema:', err);
  } finally {
    await client.end();
  }
}

applyRbacSchema();
