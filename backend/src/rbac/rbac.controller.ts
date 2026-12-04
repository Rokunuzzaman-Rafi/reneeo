import { Controller, Get, Post, Patch, Delete, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { RbacService } from './rbac.service';
import {
  CreateRoleDto,
  UpdateRoleDto,
  AssignUserRoleDto,
  CheckPermissionDto,
  CreateAuditLogDto,
  AuditLogFilterDto,
} from './dto/rbac.dto';

@ApiTags('Dynamic RBAC Roles, Permissions & Audit Logging')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('rbac')
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  /* =========================================================================
     1. ROLES
     ========================================================================= */

  @Get('roles')
  @ApiOperation({ summary: 'Get all system and custom RBAC roles with user & permission counts' })
  async getRoles() {
    return this.rbacService.getRoles();
  }

  @Get('roles/:id')
  @ApiOperation({ summary: 'Get detailed role with list of granted granular permissions' })
  async getRoleById(@Param('id') id: string) {
    return this.rbacService.getRoleById(id);
  }

  @Post('roles')
  @ApiOperation({ summary: 'Create a new custom administrative role' })
  async createRole(@Body() dto: CreateRoleDto, @Req() req: any) {
    return this.rbacService.createRole(dto, {
      userId: req?.user?.id || 'usr_admin_1',
      userName: req?.user?.name || 'Operations Manager',
      userRole: req?.user?.role || 'super_admin',
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
    });
  }

  @Patch('roles/:id')
  @ApiOperation({ summary: 'Update a role details or reconfigure permission matrix' })
  async updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto, @Req() req: any) {
    return this.rbacService.updateRole(id, dto, {
      userId: req?.user?.id || 'usr_admin_1',
      userName: req?.user?.name || 'Operations Manager',
      userRole: req?.user?.role || 'super_admin',
    });
  }

  @Delete('roles/:id')
  @ApiOperation({ summary: 'Delete a custom role (built-in system roles cannot be deleted)' })
  async deleteRole(@Param('id') id: string, @Req() req: any) {
    return this.rbacService.deleteRole(id, {
      userId: req?.user?.id || 'usr_admin_1',
      userName: req?.user?.name || 'Operations Manager',
      userRole: req?.user?.role || 'super_admin',
    });
  }

  /* =========================================================================
     2. PERMISSIONS
     ========================================================================= */

  @Get('permissions')
  @ApiOperation({ summary: 'Get complete modular permissions catalog grouped by module' })
  async getPermissions() {
    return this.rbacService.getPermissions();
  }

  /* =========================================================================
     3. USER ROLE ASSIGNMENT & PERMISSION CHECK
     ========================================================================= */

  @Get('assignments')
  @ApiOperation({ summary: 'Get all staff and user role assignments' })
  @ApiQuery({ name: 'roleId', required: false })
  async getUserRoleAssignments(@Query('roleId') roleId?: string) {
    return this.rbacService.getUserRoleAssignments(roleId);
  }

  @Post('assign-role')
  @ApiOperation({ summary: 'Assign an RBAC role to a staff user' })
  async assignUserRole(@Body() dto: AssignUserRoleDto, @Req() req: any) {
    return this.rbacService.assignUserRole(dto, {
      userId: req?.user?.id || 'usr_admin_1',
      userName: req?.user?.name || 'Operations Manager',
      userRole: req?.user?.role || 'super_admin',
    });
  }

  @Post('unassign-role')
  @ApiOperation({ summary: 'Unassign an RBAC role from a user' })
  async unassignUserRole(@Body() dto: { userId: string; roleId: string }, @Req() req: any) {
    return this.rbacService.unassignUserRole(dto, {
      userId: req?.user?.id || 'usr_admin_1',
      userName: req?.user?.name || 'Operations Manager',
      userRole: req?.user?.role || 'super_admin',
    });
  }

  @Get('users/:userId/permissions')
  @ApiOperation({ summary: 'Get all resolved effective permissions for a user across assigned roles' })
  async getUserPermissions(@Param('userId') userId: string) {
    return this.rbacService.getUserPermissions(userId);
  }

  @Post('check-permission')
  @ApiOperation({ summary: 'Check if a specific user has permission for a module and action' })
  async checkPermission(@Body() dto: CheckPermissionDto) {
    return this.rbacService.checkPermission(dto);
  }

  /* =========================================================================
     4. AUDIT LOGGING SYSTEM
     ========================================================================= */

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get system audit trail with filtering by module, action, or user' })
  @ApiQuery({ name: 'module', required: false })
  @ApiQuery({ name: 'action', required: false })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAuditLogs(@Query() filter: AuditLogFilterDto) {
    return this.rbacService.getAuditLogs(filter);
  }

  @Post('audit-logs')
  @ApiOperation({ summary: 'Record an administrative audit log event' })
  async logAudit(@Body() dto: CreateAuditLogDto) {
    return this.rbacService.logAudit(dto);
  }
}
