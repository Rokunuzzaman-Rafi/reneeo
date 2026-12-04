import { IsString, IsNotEmpty, IsOptional, IsArray, IsBoolean, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRoleDto {
  @ApiProperty({ example: 'Inventory Inspector' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'inventory_inspector' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ example: 'Authorized to conduct shelf stock audits and inspect physical device units' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: ['perm_inventory_view', 'perm_inventory_edit'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  permissionIds?: string[];
}

export class UpdateRoleDto {
  @ApiPropertyOptional({ example: 'Senior Inventory Inspector' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'Updated description for inspector role' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: ['perm_inventory_view', 'perm_inventory_create', 'perm_inventory_edit'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  permissionIds?: string[];
}

export class AssignUserRoleDto {
  @ApiProperty({ example: 'usr_demo_1' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 'role_sales' })
  @IsString()
  @IsNotEmpty()
  roleId: string;

  @ApiPropertyOptional({ example: 'Sadman Sakib' })
  @IsOptional()
  @IsString()
  userName?: string;

  @ApiPropertyOptional({ example: 'sadman@reneoo.com' })
  @IsOptional()
  @IsString()
  userEmail?: string;

  @ApiPropertyOptional({ example: 'usr_admin_1' })
  @IsOptional()
  @IsString()
  assignedBy?: string;
}

export class CheckPermissionDto {
  @ApiProperty({ example: 'usr_admin_1' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 'accounting' })
  @IsString()
  @IsNotEmpty()
  module: string;

  @ApiProperty({ example: 'approve' })
  @IsString()
  @IsNotEmpty()
  action: string;
}

export class CreateAuditLogDto {
  @ApiPropertyOptional({ example: 'usr_admin_1' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({ example: 'Reneoo Operations Manager' })
  @IsString()
  @IsNotEmpty()
  userName: string;

  @ApiProperty({ example: 'super_admin' })
  @IsString()
  @IsNotEmpty()
  userRole: string;

  @ApiProperty({ example: 'accounting' })
  @IsString()
  @IsNotEmpty()
  module: string;

  @ApiProperty({ example: 'approve' })
  @IsString()
  @IsNotEmpty()
  action: string;

  @ApiProperty({ example: 'journal_entry' })
  @IsString()
  @IsNotEmpty()
  entityType: string;

  @ApiPropertyOptional({ example: 'je_1793172434434' })
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional({ example: { status: 'draft' } })
  @IsOptional()
  oldState?: any;

  @ApiPropertyOptional({ example: { status: 'posted' } })
  @IsOptional()
  newState?: any;

  @ApiPropertyOptional({ example: '103.205.180.22' })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional({ example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' })
  @IsOptional()
  @IsString()
  userAgent?: string;
}

export class AuditLogFilterDto {
  @ApiPropertyOptional({ example: 'accounting' })
  @IsOptional()
  @IsString()
  module?: string;

  @ApiPropertyOptional({ example: 'approve' })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiPropertyOptional({ example: 'usr_admin_1' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ example: 50, default: 50 })
  @IsOptional()
  @IsInt()
  @Min(1)
  limit?: number;
}
