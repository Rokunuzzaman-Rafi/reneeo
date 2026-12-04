import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateDeviceUnitDto {
  @ApiProperty({ example: 'H0GJ82AK091', description: 'Apple Hardware Serial Number' })
  @IsString()
  @IsNotEmpty()
  serialNumber: string;

  @ApiProperty({ example: '358942110294812', description: 'Primary 15-digit IMEI' })
  @IsString()
  @IsNotEmpty()
  imei1: string;

  @ApiPropertyOptional({ example: '358942110294813', description: 'Secondary eSIM IMEI' })
  @IsOptional()
  @IsString()
  imei2?: string;

  @ApiProperty({ example: 'ip15pm', description: 'Product ID reference in catalog' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 'iPhone 15 Pro Max' })
  @IsString()
  @IsNotEmpty()
  modelName: string;

  @ApiProperty({ example: '256 GB' })
  @IsString()
  @IsNotEmpty()
  storage: string;

  @ApiProperty({ example: 'Natural Titanium' })
  @IsString()
  @IsNotEmpty()
  color: string;

  @ApiPropertyOptional({ example: 'excellent', enum: ['like-new', 'excellent', 'good'] })
  @IsOptional()
  @IsString()
  grade?: string;

  @ApiPropertyOptional({ example: 97, description: 'Diagnostic battery health percentage' })
  @IsOptional()
  @IsInt()
  @Min(50)
  batteryHealth?: number;

  @ApiPropertyOptional({ example: 120, description: 'Diagnostic charge cycle count' })
  @IsOptional()
  @IsInt()
  batteryCycles?: number;

  @ApiProperty({ example: 108000, description: 'Supplier purchase price in BDT' })
  @IsInt()
  @Min(0)
  purchaseCost: number;

  @ApiPropertyOptional({ example: 3200, description: 'Allocated freight/shipping cost' })
  @IsOptional()
  @IsInt()
  freightCost?: number;

  @ApiPropertyOptional({ example: 6500, description: 'Allocated customs/duty clearing cost' })
  @IsOptional()
  @IsInt()
  customsCost?: number;

  @ApiProperty({ example: 132000, description: 'Target retail sale price in BDT' })
  @IsInt()
  @Min(0)
  retailPrice: number;

  @ApiProperty({ example: 'loc_wh_central', description: 'Initial warehouse or showroom location ID' })
  @IsString()
  @IsNotEmpty()
  currentLocationId: string;

  @ApiPropertyOptional({ example: 'supplier_import', enum: ['supplier_import', 'customer_trade_in', 'retail_return'] })
  @IsOptional()
  @IsString()
  sourceType?: string;

  @ApiPropertyOptional({ example: 'Global Apex Trading (Dubai)' })
  @IsOptional()
  @IsString()
  supplierName?: string;

  @ApiPropertyOptional({ example: 'BATCH-2026-DXB-04' })
  @IsOptional()
  @IsString()
  batchNumber?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  qcPassed?: boolean;

  @ApiPropertyOptional({ example: 'Screen tested, OEM TrueTone active, clean frame' })
  @IsOptional()
  @IsString()
  qcNotes?: string;
}
