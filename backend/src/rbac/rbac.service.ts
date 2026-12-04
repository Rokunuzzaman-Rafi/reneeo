import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  roles,
  permissions,
  rolePermissions,
  userRoles,
  auditLogs,
  users,
  employees,
} from '../database/schema';
import { eq, desc, and, sql, inArray } from 'drizzle-orm';
import { RedisService } from '../redis/redis.service';
import {
  CreateRoleDto,
  UpdateRoleDto,
  AssignUserRoleDto,
  CheckPermissionDto,
  CreateAuditLogDto,
  AuditLogFilterDto,
} from './dto/rbac.dto';

@Injectable()
export class RbacService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly redis: RedisService,
  ) {}

  /* =========================================================================
     1. ROLES MANAGEMENT
     ========================================================================= */

  async getRoles() {
    const allRoles = await this.db.select().from(roles).orderBy(roles.isSystem, roles.name);
    const allRolePerms = await this.db.select().from(rolePermissions);
    const permsByRole = new Map<string, string[]>();
    for (const rp of allRolePerms) {
      const arr = permsByRole.get(rp.roleId) || [];
      arr.push(rp.permissionId);
      permsByRole.set(rp.roleId, arr);
    }

    // Fetch counts for permissions and users per role
    const results = await Promise.all(
      allRoles.map(async (r) => {
        const permissionIds = permsByRole.get(r.id) || [];

        const [usersCount] = await this.db
          .select({ count: sql<number>`count(*)::int` })
          .from(userRoles)
          .where(eq(userRoles.roleId, r.id));

        return {
          ...r,
          permissionIds,
          permissionsCount: permissionIds.length,
          assignedUsersCount: usersCount?.count || 0,
        };
      }),
    );

    return results;
  }

  async getRoleById(id: string) {
    const [role] = await this.db.select().from(roles).where(eq(roles.id, id)).limit(1);
    if (!role) {
      throw new NotFoundException(`Role with ID '${id}' not found`);
    }

    // Join permissions
    const perms = await this.db
      .select({
        id: permissions.id,
        module: permissions.module,
        action: permissions.action,
        name: permissions.name,
        description: permissions.description,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, id));

    return {
      ...role,
      permissions: perms,
    };
  }

  async createRole(dto: CreateRoleDto, actor?: any) {
    const [existing] = await this.db.select().from(roles).where(eq(roles.code, dto.code)).limit(1);
    if (existing) {
      throw new BadRequestException(`Role with code '${dto.code}' already exists`);
    }

    const id = `role_${dto.code.toLowerCase().replace(/[^a-z0-9_]/g, '_')}`;

    await this.db.transaction(async (tx) => {
      await tx.insert(roles).values({
        id,
        name: dto.name,
        code: dto.code,
        description: dto.description || null,
        isSystem: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      if (dto.permissionIds && dto.permissionIds.length > 0) {
        const validPerms = await tx
          .select({ id: permissions.id })
          .from(permissions)
          .where(inArray(permissions.id, dto.permissionIds));
        const validIds = validPerms.map((p) => p.id);

        for (const pId of validIds) {
          await tx
            .insert(rolePermissions)
            .values({
              id: `rp_${id}_${pId}`,
              roleId: id,
              permissionId: pId,
              createdAt: new Date(),
            })
            .onConflictDoNothing();
        }
      }
    });

    // Log to Audit Trail
    await this.logAudit({
      userId: actor?.userId || 'usr_admin_1',
      userName: actor?.userName || 'Operations Admin',
      userRole: actor?.userRole || 'super_admin',
      module: 'roles',
      action: 'create',
      entityType: 'role',
      entityId: id,
      newState: { name: dto.name, code: dto.code, permissions: dto.permissionIds },
      ipAddress: actor?.ipAddress,
      userAgent: actor?.userAgent,
    });

    return this.getRoleById(id);
  }

  async updateRole(id: string, dto: UpdateRoleDto, actor?: any) {
    const role = await this.getRoleById(id);

    const [updated] = await this.db
      .update(roles)
      .set({
        name: dto.name || role.name,
        description: dto.description !== undefined ? dto.description : role.description,
        updatedAt: new Date(),
      })
      .where(eq(roles.id, id))
      .returning();

    if (dto.permissionIds) {
      await this.db.transaction(async (tx) => {
        // Clear old permissions and assign validated ones
        await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, id));

        if (dto.permissionIds && dto.permissionIds.length > 0) {
          const validPerms = await tx
            .select({ id: permissions.id })
            .from(permissions)
            .where(inArray(permissions.id, dto.permissionIds));

          for (const p of validPerms) {
            await tx
              .insert(rolePermissions)
              .values({
                id: `rp_${id}_${p.id}`,
                roleId: id,
                permissionId: p.id,
                createdAt: new Date(),
              })
              .onConflictDoNothing();
          }
        }
      });

      // Flush Redis permission cache
      await this.redis.del('rbac:*');
    }

    // Audit Log
    await this.logAudit({
      userId: actor?.userId || 'usr_admin_1',
      userName: actor?.userName || 'Operations Admin',
      userRole: actor?.userRole || 'super_admin',
      module: 'roles',
      action: 'update',
      entityType: 'role',
      entityId: id,
      oldState: { name: role.name, permissionsCount: role.permissions.length },
      newState: { name: dto.name, permissionsCount: dto.permissionIds?.length },
    });

    return this.getRoleById(id);
  }

  async deleteRole(id: string, actor?: any) {
    const role = await this.getRoleById(id);
    if (role.isSystem) {
      throw new BadRequestException(`Cannot delete built-in system role '${role.name}'`);
    }

    await this.db.delete(roles).where(eq(roles.id, id));
    await this.redis.del('rbac:*');

    // Audit Log
    await this.logAudit({
      userId: actor?.userId || 'usr_admin_1',
      userName: actor?.userName || 'Operations Admin',
      userRole: actor?.userRole || 'super_admin',
      module: 'roles',
      action: 'delete',
      entityType: 'role',
      entityId: id,
      oldState: role,
    });

    return { success: true, message: `Role '${role.name}' deleted successfully` };
  }

  /* =========================================================================
     2. PERMISSIONS CATALOG
     ========================================================================= */

  async getPermissions() {
    const all = await this.db.select().from(permissions).orderBy(permissions.module, permissions.action);

    // Group permissions by module
    const grouped: Record<string, any[]> = {};
    for (const p of all) {
      if (!grouped[p.module]) grouped[p.module] = [];
      grouped[p.module].push(p);
    }

    return {
      totalPermissions: all.length,
      modulesCount: Object.keys(grouped).length,
      byModule: grouped,
      list: all,
    };
  }

  /* =========================================================================
     3. USER ROLE ASSIGNMENT & PERMISSION RESOLUTION
     ========================================================================= */

  async assignUserRole(dto: AssignUserRoleDto, actor?: any) {
    // 1. Resolve role by ID, code, or name
    let [role] = await this.db.select().from(roles).where(eq(roles.id, dto.roleId)).limit(1);
    if (!role) {
      role = (await this.db.select().from(roles).where(eq(roles.code, dto.roleId)).limit(1))[0];
    }
    if (!role) {
      role = (await this.db.select().from(roles).where(sql`LOWER(${roles.name}) = LOWER(${dto.roleId})`).limit(1))[0];
    }
    if (!role) {
      const roleAliases: Record<string, string> = {
        store_manager: 'manager',
        role_store_manager: 'manager',
        sales_lead: 'sales',
        role_sales_lead: 'sales',
        warehouse_auditor: 'warehouse',
        role_warehouse_auditor: 'warehouse',
        warehouse_officer: 'warehouse',
        role_warehouse_officer: 'warehouse',
        lab_technician: 'technician',
        role_lab_technician: 'technician',
        'store manager': 'manager',
        'sales lead': 'sales',
        'warehouse officer': 'warehouse',
        'lab technician': 'technician',
      };
      const cleanKey = dto.roleId.toLowerCase().trim();
      const alias = roleAliases[cleanKey];
      if (alias) {
        role = (await this.db.select().from(roles).where(eq(roles.code, alias)).limit(1))[0];
      }
    }
    if (!role) {
      role = (await this.db.select().from(roles).where(sql`${roles.name} ILIKE ${'%' + dto.roleId + '%'} OR ${roles.code} ILIKE ${'%' + dto.roleId + '%'}`).limit(1))[0];
    }
    if (!role) {
      throw new NotFoundException(`Role '${dto.roleId}' not found`);
    }

    // 2. Resolve user by ID, email, or employee match
    let [user] = await this.db.select().from(users).where(eq(users.id, dto.userId)).limit(1);
    if (!user) {
      user = (await this.db.select().from(users).where(eq(users.email, dto.userId)).limit(1))[0];
    }
    if (!user && dto.userEmail) {
      user = (await this.db.select().from(users).where(eq(users.email, dto.userEmail)).limit(1))[0];
    }

    // Look for employee record
    const [emp] = await this.db
      .select()
      .from(employees)
      .where(
        sql`${employees.id} = ${dto.userId} OR ${employees.email} = ${dto.userId} OR ${employees.email} = ${dto.userEmail || ''}`,
      )
      .limit(1);

    if (emp) {
      if (!user) {
        user = (await this.db.select().from(users).where(eq(users.email, emp.email)).limit(1))[0];
      }
      if (!user) {
        const newUserId = `usr_${emp.id}`;
        const [created] = await this.db
          .insert(users)
          .values({
            id: newUserId,
            name: emp.name,
            email: emp.email,
            phone: emp.phone,
            passwordHash: 'staff_auto_provisioned',
            role: role.code,
          })
          .returning();
        user = created;
      }
      await this.db.update(employees).set({ userId: user.id }).where(eq(employees.id, emp.id));
    }

    // 3. Auto-provision user if still not found
    if (!user) {
      const email =
        dto.userEmail ||
        (dto.userId.includes('@') ? dto.userId : `${dto.userId.toLowerCase().replace(/[^a-z0-9]/g, '')}@reneoo.com`);
      const name = dto.userName || dto.userId;
      const cleanId = dto.userId.startsWith('usr_')
        ? dto.userId
        : `usr_${dto.userId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

      // Check if user with that email already exists
      const [existingByEmail] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
      if (existingByEmail) {
        user = existingByEmail;
      } else {
        const [created] = await this.db
          .insert(users)
          .values({
            id: cleanId,
            name,
            email,
            passwordHash: 'staff_auto_provisioned',
            role: role.code,
          })
          .returning();
        user = created;
      }
    }

    const resolvedUserId = user.id;

    // 4. Clean prior user_roles assignment for this user to avoid conflicting multiple roles
    await this.db.delete(userRoles).where(eq(userRoles.userId, resolvedUserId));

    const id = `ur_${resolvedUserId}_${role.id}`;
    await this.db
      .insert(userRoles)
      .values({
        id,
        userId: resolvedUserId,
        roleId: role.id,
        assignedBy: dto.assignedBy || actor?.userId || 'usr_admin_1',
        assignedAt: new Date(),
      })
      .onConflictDoNothing();

    // 5. Synchronize primary role code on users table
    await this.db.update(users).set({ role: role.code, updatedAt: new Date() }).where(eq(users.id, resolvedUserId));

    // 6. Invalidate Redis cache
    await this.redis.del(`rbac:user_perms:${resolvedUserId}`);

    // 7. Tamper-proof Audit Log
    await this.logAudit({
      userId: actor?.userId || 'usr_admin_1',
      userName: actor?.userName || 'Operations Admin',
      userRole: actor?.userRole || 'super_admin',
      module: 'users',
      action: 'approve',
      entityType: 'user_role_assignment',
      entityId: resolvedUserId,
      newState: { assignedRole: role.name, roleCode: role.code },
    });

    return {
      success: true,
      user: { id: user.id, name: user.name, email: user.email, role: role.code },
      assignedRole: role,
    };
  }

  async getUserRoleAssignments(roleId?: string) {
    const query = this.db
      .select({
        id: userRoles.id,
        userId: userRoles.userId,
        userName: users.name,
        userEmail: users.email,
        userPhone: users.phone,
        roleId: userRoles.roleId,
        roleName: roles.name,
        roleCode: roles.code,
        assignedAt: userRoles.assignedAt,
        assignedBy: userRoles.assignedBy,
      })
      .from(userRoles)
      .innerJoin(users, eq(userRoles.userId, users.id))
      .innerJoin(roles, eq(userRoles.roleId, roles.id));

    if (roleId) {
      return query.where(eq(userRoles.roleId, roleId));
    }
    return query.orderBy(desc(userRoles.assignedAt));
  }

  async unassignUserRole(dto: { userId: string; roleId: string }, actor?: any) {
    let [role] = await this.db.select().from(roles).where(eq(roles.id, dto.roleId)).limit(1);
    if (!role) {
      role = (await this.db.select().from(roles).where(eq(roles.code, dto.roleId)).limit(1))[0];
    }
    const targetRoleId = role ? role.id : dto.roleId;

    await this.db
      .delete(userRoles)
      .where(and(eq(userRoles.userId, dto.userId), eq(userRoles.roleId, targetRoleId)));

    await this.redis.del(`rbac:user_perms:${dto.userId}`);

    await this.logAudit({
      userId: actor?.userId || 'usr_admin_1',
      userName: actor?.userName || 'Operations Admin',
      userRole: actor?.userRole || 'super_admin',
      module: 'users',
      action: 'delete',
      entityType: 'user_role_assignment',
      entityId: dto.userId,
      oldState: { revokedRoleId: targetRoleId },
    });

    return { success: true, message: 'User role removed' };
  }

  async getUserPermissions(userId: string) {
    const cacheKey = `rbac:user_perms:${userId}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      throw new NotFoundException(`User '${userId}' not found`);
    }

    // If user has admin/super_admin role, grant all powers
    if (user.role === 'admin' || user.role === 'super_admin') {
      const allPerms = await this.db.select().from(permissions);
      const permKeys = allPerms.map((p) => `${p.module}:${p.action}`);
      const result = {
        userId: user.id,
        userName: user.name,
        role: user.role,
        isSuperAdmin: true,
        permissionsCount: permKeys.length,
        permissions: permKeys,
      };
      await this.redis.set(cacheKey, result, 600); // 10 minutes cache
      return result;
    }

    // Resolve user's roles
    const userRoleEntries = await this.db
      .select({ roleId: userRoles.roleId })
      .from(userRoles)
      .where(eq(userRoles.userId, userId));

    const roleIds = userRoleEntries.map((r) => r.roleId);

    if (roleIds.length === 0) {
      const result = {
        userId: user.id,
        userName: user.name,
        role: user.role,
        isSuperAdmin: false,
        permissionsCount: 0,
        permissions: [],
      };
      await this.redis.set(cacheKey, result, 600);
      return result;
    }

    // Fetch permissions for all assigned roles
    const perms = await this.db
      .select({
        module: permissions.module,
        action: permissions.action,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(inArray(rolePermissions.roleId, roleIds));

    const uniqueKeys = Array.from(new Set(perms.map((p) => `${p.module}:${p.action}`)));

    const result = {
      userId: user.id,
      userName: user.name,
      role: user.role,
      isSuperAdmin: false,
      permissionsCount: uniqueKeys.length,
      permissions: uniqueKeys,
    };

    await this.redis.set(cacheKey, result, 600);
    return result;
  }

  async checkPermission(dto: CheckPermissionDto) {
    const userPerms = await this.getUserPermissions(dto.userId);

    if (userPerms.isSuperAdmin) {
      return {
        allowed: true,
        userId: dto.userId,
        module: dto.module,
        action: dto.action,
        reason: 'Super Admin holds universal unrestricted access',
      };
    }

    const key = `${dto.module}:${dto.action}`;
    const allowed = userPerms.permissions.includes(key);

    return {
      allowed,
      userId: dto.userId,
      module: dto.module,
      action: dto.action,
      reason: allowed ? 'Granted via assigned RBAC role' : `Missing permission '${key}'`,
    };
  }

  /* =========================================================================
     4. AUDIT LOGGING SYSTEM (Section 13)
     ========================================================================= */

  async logAudit(dto: CreateAuditLogDto) {
    const id = `aud_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

    const [entry] = await this.db
      .insert(auditLogs)
      .values({
        id,
        userId: dto.userId || null,
        userName: dto.userName,
        userRole: dto.userRole,
        module: dto.module,
        action: dto.action,
        entityType: dto.entityType,
        entityId: dto.entityId || null,
        oldState: dto.oldState || null,
        newState: dto.newState || null,
        ipAddress: dto.ipAddress || '127.0.0.1',
        userAgent: dto.userAgent || 'Reneoo Core API/1.0',
        createdAt: new Date(),
      })
      .returning();

    return entry;
  }

  async getAuditLogs(filter: AuditLogFilterDto) {
    let query = this.db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(filter.limit || 50);

    const conditions: any[] = [];
    if (filter.module) conditions.push(eq(auditLogs.module, filter.module));
    if (filter.action) conditions.push(eq(auditLogs.action, filter.action));
    if (filter.userId) conditions.push(eq(auditLogs.userId, filter.userId));

    if (conditions.length > 0) {
      return this.db
        .select()
        .from(auditLogs)
        .where(and(...conditions))
        .orderBy(desc(auditLogs.createdAt))
        .limit(filter.limit || 50);
    }

    return query;
  }
}
