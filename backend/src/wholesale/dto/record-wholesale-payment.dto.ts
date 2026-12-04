import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class RecordWholesalePaymentDto {
  @ApiProperty({ example: 'buyer_daraz' })
  @IsString()
  @IsNotEmpty()
  buyerId: string;

  @ApiProperty({ example: 'wo_2026_001' })
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @ApiProperty({ example: 1000000, description: 'Payment amount in BDT' })
  @IsInt()
  @Min(1)
  amountBDT: number;

  @ApiPropertyOptional({ example: 'bank_transfer', enum: ['bank_transfer', 'check', 'cash', 'mfs_bkash'] })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiPropertyOptional({ example: 'BEFTN-CTY-9201948' })
  @IsOptional()
  @IsString()
  transactionReference?: string;

  @ApiProperty({ example: 'Fahim Shahriar (Accounts Lead)' })
  @IsString()
  @IsNotEmpty()
  receivedBy: string;

  @ApiPropertyOptional({ example: '50% advance payment received via City Bank' })
  @IsOptional()
  @IsString()
  notes?: string;
}
