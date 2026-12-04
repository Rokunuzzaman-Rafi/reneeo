import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateSparePartDto {
  @ApiProperty({ example: 'PART-BAT-IP15P' })
  @IsString()
  @IsNotEmpty()
  partNumber: string;

  @ApiProperty({ example: 'Original Certified Battery Pack 3274mAh for iPhone 15 Pro' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 'battery',
    enum: ['display', 'battery', 'camera', 'charging_port', 'back_glass', 'logic_board', 'speaker'],
  })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ example: ['iPhone 15 Pro'] })
  @IsArray()
  @IsString({ each: true })
  compatibleModels: string[];

  @ApiProperty({ example: 4500, description: 'Cost price in BDT' })
  @IsInt()
  @Min(0)
  costPriceBDT: number;

  @ApiProperty({ example: 6500, description: 'Selling / billing price in BDT' })
  @IsInt()
  @Min(0)
  sellingPriceBDT: number;

  @ApiPropertyOptional({ example: 15 })
  @IsOptional()
  @IsInt()
  stockQuantity?: number;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @IsInt()
  minStockAlert?: number;

  @ApiPropertyOptional({ example: 'loc_care_lab' })
  @IsOptional()
  @IsString()
  locationId?: string;
}

export class FileWarrantyClaimDto {
  @ApiProperty({ example: 'DK4920AM881', description: 'Hardware Serial Number' })
  @IsString()
  @IsNotEmpty()
  serialNumber: string;

  @ApiPropertyOptional({ example: 'srv_2026_001', description: 'Associated Service Ticket ID' })
  @IsOptional()
  @IsString()
  ticketId?: string;

  @ApiProperty({
    example: 'screen_issue',
    enum: ['screen_issue', 'battery_degradation', 'logic_board_failure', 'camera_malfunction', 'other'],
  })
  @IsString()
  @IsNotEmpty()
  claimType: string;

  @ApiProperty({ example: 22000, description: 'Repair/parts cost covered under warranty in BDT' })
  @IsInt()
  @Min(0)
  coverageAmountBDT: number;

  @ApiProperty({ example: 'Tanvir Hasan (Lead Lab Tech)' })
  @IsString()
  @IsNotEmpty()
  resolvedBy: string;

  @ApiPropertyOptional({ example: 'Replaced OEM OLED panel free of charge under Reneoo Guarantee' })
  @IsOptional()
  @IsString()
  notes?: string;
}
