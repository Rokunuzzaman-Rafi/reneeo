import { IsString, IsNotEmpty, IsOptional, IsEnum, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRmaDto {
  @ApiPropertyOptional({ example: 'RN-13281' })
  @IsOptional()
  @IsString()
  orderId?: string;

  @ApiProperty({ example: 'FK9X72LM441' })
  @IsString()
  @IsNotEmpty()
  serialNumber: string;

  @ApiProperty({ example: 'Sabbir Ahmed' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ example: '01712345678' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiProperty({
    example: 'defective_screen',
    enum: ['defective_screen', 'battery_fault', 'dead_pixel', 'buyer_remorse', 'wrong_item'],
  })
  @IsEnum(['defective_screen', 'battery_fault', 'dead_pixel', 'buyer_remorse', 'wrong_item'])
  reason: string;

  @ApiPropertyOptional({ example: 'Screen flickers green when unlocking device' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class InspectRmaDto {
  @ApiProperty({
    example: 'needs_repair',
    enum: ['resellable', 'needs_repair', 'supplier_return_only', 'scrap'],
  })
  @IsEnum(['resellable', 'needs_repair', 'supplier_return_only', 'scrap'])
  conditionInspected: string;

  @ApiProperty({
    example: 'refund',
    enum: ['refund', 'replacement', 'repair'],
  })
  @IsEnum(['refund', 'replacement', 'repair'])
  actionType: string;

  @ApiPropertyOptional({ example: 112000, description: 'Refund amount in BDT if actionType is refund' })
  @IsOptional()
  @IsInt()
  @Min(0)
  refundAmountBDT?: number;

  @ApiPropertyOptional({ example: 'dev_ip15pro_02', description: 'Replacement unit ID if actionType is replacement' })
  @IsOptional()
  @IsString()
  replacementDeviceUnitId?: string;

  @ApiPropertyOptional({ example: 'Certified display component issue. Refund authorized under 7-day guarantee.' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateSupplierRmaDto {
  @ApiProperty({ example: 'sup_apex_dxb' })
  @IsString()
  @IsNotEmpty()
  supplierId: string;

  @ApiProperty({ example: 5, description: 'Number of defective units in batch' })
  @IsInt()
  @Min(1)
  totalUnits: number;

  @ApiProperty({ example: 480000, description: 'Total claim debit value in BDT' })
  @IsInt()
  @Min(0)
  totalClaimValueBDT: number;

  @ApiPropertyOptional({ example: 'CN-DXB-2026-009' })
  @IsOptional()
  @IsString()
  creditNoteReference?: string;

  @ApiPropertyOptional({ example: 'AGT-SKYLINE' })
  @IsOptional()
  @IsString()
  shippingAgentId?: string;

  @ApiPropertyOptional({ example: 'EK-90219412-DXB' })
  @IsOptional()
  @IsString()
  awbNumber?: string;
}
