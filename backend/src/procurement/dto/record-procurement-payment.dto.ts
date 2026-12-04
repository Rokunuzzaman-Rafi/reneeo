import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class RecordProcurementPaymentDto {
  @ApiProperty({ example: 'supplier', enum: ['supplier', 'shipping_agent'] })
  @IsString()
  @IsNotEmpty()
  payableType: string;

  @ApiPropertyOptional({ example: 'sup_apex_dxb' })
  @IsOptional()
  @IsString()
  supplierId?: string;

  @ApiPropertyOptional({ example: 'agent_skyline' })
  @IsOptional()
  @IsString()
  shippingAgentId?: string;

  @ApiPropertyOptional({ example: 'po_2026_001' })
  @IsOptional()
  @IsString()
  poId?: string;

  @ApiPropertyOptional({ example: 'shp_dxb_001' })
  @IsOptional()
  @IsString()
  shipmentId?: string;

  @ApiProperty({ example: 1000000, description: 'Payment amount in BDT' })
  @IsInt()
  @Min(1)
  amountBDT: number;

  @ApiPropertyOptional({ example: 'bank_wire_tt', enum: ['bank_wire_tt', 'lc', 'cash', 'mfs_bkash'] })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiPropertyOptional({ example: 'SWIFT-TT-9482018' })
  @IsOptional()
  @IsString()
  transactionReference?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  installmentNumber?: number;

  @ApiPropertyOptional({ example: '50% advance TT wire payment' })
  @IsOptional()
  @IsString()
  notes?: string;
}
