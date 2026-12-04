import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateEmployeeDto {
  @ApiProperty({ example: 'EMP-005', description: 'Unique Employee Code' })
  @IsString()
  @IsNotEmpty()
  employeeCode: string;

  @ApiProperty({ example: 'Mahfuzur Rahman' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'mahfuz.sales@reneoo.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '+880 1711 778899' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({
    example: 'sales',
    enum: ['sales', 'care_lab', 'accounts', 'warehouse', 'management'],
  })
  @IsString()
  @IsNotEmpty()
  department: string;

  @ApiProperty({ example: 'Junior Apple Care Technician' })
  @IsString()
  @IsNotEmpty()
  designation: string;

  @ApiProperty({ example: '2026-10-01T00:00:00Z' })
  @IsDateString()
  @IsNotEmpty()
  joiningDate: string;

  @ApiProperty({ example: 40000, description: 'Monthly basic salary in BDT' })
  @IsInt()
  @Min(0)
  basicSalaryBDT: number;

  @ApiPropertyOptional({ example: 10000, description: 'Monthly housing allowance in BDT' })
  @IsOptional()
  @IsInt()
  @Min(0)
  housingAllowanceBDT?: number;

  @ApiPropertyOptional({ example: 5000, description: 'Monthly transport allowance in BDT' })
  @IsOptional()
  @IsInt()
  @Min(0)
  transportAllowanceBDT?: number;

  @ApiPropertyOptional({ example: 25, description: 'Monthly sales or repair ticket target' })
  @IsOptional()
  @IsInt()
  @Min(0)
  salesTargetUnits?: number;

  @ApiPropertyOptional({ example: 500, description: 'Commission in BDT per unit achieved' })
  @IsOptional()
  @IsInt()
  @Min(0)
  commissionRatePerUnitBDT?: number;

  @ApiPropertyOptional({ example: '1041060099281' })
  @IsOptional()
  @IsString()
  bankAccountNumber?: string;

  @ApiPropertyOptional({ example: 'Eastern Bank Ltd' })
  @IsOptional()
  @IsString()
  bankName?: string;

  @ApiPropertyOptional({ description: 'Staff profile photo URL or base64 data URI' })
  @IsOptional()
  @IsString()
  photoUrl?: string;
}

export class UpdateEmployeeDto {
  @ApiPropertyOptional({ example: 'Senior Lab Technician' })
  @IsOptional()
  @IsString()
  designation?: string;

  @ApiPropertyOptional({ enum: ['sales', 'care_lab', 'accounts', 'warehouse', 'management'] })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ example: '+880 1711 778899' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 45000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  basicSalaryBDT?: number;

  @ApiPropertyOptional({ example: 10000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  housingAllowanceBDT?: number;

  @ApiPropertyOptional({ example: 5000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  transportAllowanceBDT?: number;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsInt()
  @Min(0)
  salesTargetUnits?: number;

  @ApiPropertyOptional({ example: 500 })
  @IsOptional()
  @IsInt()
  @Min(0)
  commissionRatePerUnitBDT?: number;

  @ApiPropertyOptional({ example: '1041060099281' })
  @IsOptional()
  @IsString()
  bankAccountNumber?: string;

  @ApiPropertyOptional({ example: 'Eastern Bank Ltd' })
  @IsOptional()
  @IsString()
  bankName?: string;

  @ApiPropertyOptional({ enum: ['active', 'on_leave', 'resigned', 'terminated'] })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Staff profile photo URL or base64 data URI' })
  @IsOptional()
  @IsString()
  photoUrl?: string;
}
