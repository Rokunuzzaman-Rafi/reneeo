import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { CreateDeviceUnitDto } from './create-device-unit.dto';

export class BulkIntakeDeviceDto {
  @ApiProperty({ example: 'loc_wh_central', description: 'Destination warehouse or showroom' })
  @IsString()
  @IsNotEmpty()
  currentLocationId: string;

  @ApiPropertyOptional({ example: 'Global Apex Trading (Dubai)' })
  @IsOptional()
  @IsString()
  supplierName?: string;

  @ApiPropertyOptional({ example: 'BATCH-2026-DXB-05' })
  @IsOptional()
  @IsString()
  batchNumber?: string;

  @ApiPropertyOptional({ example: 3000, description: 'Default allocated freight cost per unit' })
  @IsOptional()
  @IsInt()
  freightCostPerUnit?: number;

  @ApiPropertyOptional({ example: 6000, description: 'Default allocated customs cost per unit' })
  @IsOptional()
  @IsInt()
  customsCostPerUnit?: number;

  @ApiProperty({ type: [CreateDeviceUnitDto], description: 'List of scanned hardware devices' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDeviceUnitDto)
  devices: CreateDeviceUnitDto[];
}
