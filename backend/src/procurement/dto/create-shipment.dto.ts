import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

export class ShipmentItemDto {
  @ApiProperty({ example: 'poi_1', description: 'Purchase Order Item ID' })
  @IsString()
  @IsNotEmpty()
  poItemId: string;

  @ApiProperty({ example: 10, description: 'Quantity dispatched in this consignment' })
  @IsInt()
  @Min(1)
  quantitySent: number;
}

export class CreateShipmentDto {
  @ApiProperty({ example: 'po_2026_001', description: 'Associated Purchase Order ID' })
  @IsString()
  @IsNotEmpty()
  poId: string;

  @ApiProperty({ example: 'agent_skyline', description: 'Assigned C&F Shipping Agent ID' })
  @IsString()
  @IsNotEmpty()
  shippingAgentId: string;

  @ApiPropertyOptional({ example: 'EK-74920194-DAC', description: 'Airway Bill or Tracking No.' })
  @IsOptional()
  @IsString()
  trackingAirwayBill?: string;

  @ApiPropertyOptional({ example: 'air', enum: ['air', 'sea', 'hand_carry'] })
  @IsOptional()
  @IsString()
  mode?: string;

  @ApiPropertyOptional({ example: 64000, description: 'Freight & carriage charge in BDT' })
  @IsOptional()
  @IsInt()
  freightChargeBDT?: number;

  @ApiPropertyOptional({ example: 130000, description: 'Customs duty charge in BDT' })
  @IsOptional()
  @IsInt()
  customsDutyChargeBDT?: number;

  @ApiPropertyOptional({ example: 15000, description: 'Port clearing charge in BDT' })
  @IsOptional()
  @IsInt()
  clearingChargeBDT?: number;

  @ApiPropertyOptional({ example: '2026-05-10T00:00:00.000Z' })
  @IsOptional()
  @IsString()
  estimatedArrivalDate?: string;

  @ApiPropertyOptional({ example: 'loc_wh_central' })
  @IsOptional()
  @IsString()
  destinationLocationId?: string;

  @ApiPropertyOptional({ example: 'Partial consignment 1 of 2 via Emirates SkyCargo' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ type: [ShipmentItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShipmentItemDto)
  items: ShipmentItemDto[];
}

export class ScannedReceiptItemDto {
  @ApiProperty({ example: 'H0GJ82AK101', description: 'Apple Serial number scanned' })
  @IsString()
  @IsNotEmpty()
  serialNumber: string;

  @ApiProperty({ example: '358942110294901', description: 'Scanned 15-digit IMEI' })
  @IsString()
  @IsNotEmpty()
  imei1: string;

  @ApiPropertyOptional({ example: '358942110294902' })
  @IsOptional()
  @IsString()
  imei2?: string;

  @ApiProperty({ example: 'poi_1', description: 'PO item reference' })
  @IsString()
  @IsNotEmpty()
  poItemId: string;

  @ApiPropertyOptional({ example: 98, description: 'Diagnosed battery health %' })
  @IsOptional()
  @IsInt()
  batteryHealth?: number;

  @ApiPropertyOptional({ example: 'like-new' })
  @IsOptional()
  @IsString()
  grade?: string;

  @ApiPropertyOptional({ example: 132000, description: 'Suggested target retail price in BDT' })
  @IsOptional()
  @IsInt()
  retailPrice?: number;

  @ApiPropertyOptional({ example: 'Verified OEM seals, 100% battery, no scratches' })
  @IsOptional()
  @IsString()
  qcNotes?: string;
}

export class VerifyGoodsReceiptDto {
  @ApiProperty({ example: 'Tanvir Ahmed (Warehouse Operations Lead)' })
  @IsString()
  @IsNotEmpty()
  receivedBy: string;

  @ApiProperty({ type: [ScannedReceiptItemDto], description: 'List of scanned physical devices' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScannedReceiptItemDto)
  scannedUnits: ScannedReceiptItemDto[];

  @ApiPropertyOptional({ example: 'Shipment container unsealed at Tejgaon Central Warehouse' })
  @IsOptional()
  @IsString()
  notes?: string;
}
