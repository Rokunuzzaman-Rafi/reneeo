import { IsString, IsNotEmpty, IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class InitiatePaymentDto {
  @ApiProperty({ example: 'RN-13281' })
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @ApiProperty({ example: 'bkash', enum: ['bkash', 'nagad', 'sslcommerz', 'card_emi'] })
  @IsEnum(['bkash', 'nagad', 'sslcommerz', 'card_emi'])
  gateway: string;

  @ApiProperty({ example: 125000, description: 'Amount to be paid in BDT' })
  @IsInt()
  @Min(1)
  amountBDT: number;

  @ApiPropertyOptional({ example: '01712345678' })
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiPropertyOptional({ example: 6, description: 'EMI tenure in months (0 for full pay, 3, 6, 9, 12 months)', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(12)
  emiTenureMonths?: number;
}

export class PaymentWebhookDto {
  @ApiProperty({ example: 'bkash', enum: ['bkash', 'nagad', 'sslcommerz', 'card_emi'] })
  @IsEnum(['bkash', 'nagad', 'sslcommerz', 'card_emi'])
  gateway: string;

  @ApiProperty({ example: 'TR0011928491' })
  @IsString()
  @IsNotEmpty()
  gatewayPaymentId: string;

  @ApiPropertyOptional({ example: 'BK9A87X21' })
  @IsOptional()
  @IsString()
  gatewayTrxId?: string;

  @ApiProperty({ example: 'Completed', enum: ['Completed', 'Failed', 'Cancelled'] })
  @IsEnum(['Completed', 'Failed', 'Cancelled'])
  status: string;

  @ApiPropertyOptional({ example: 125000 })
  @IsOptional()
  @IsInt()
  amountBDT?: number;

  @ApiPropertyOptional({ example: { signature: 'sig_valid_hash_928' } })
  @IsOptional()
  rawPayload?: any;
}

export class CalculateEmiDto {
  @ApiProperty({ example: 135000, description: 'Product purchase total in BDT' })
  @IsInt()
  @Min(10000)
  amountBDT: number;

  @ApiPropertyOptional({ example: 6, enum: [3, 6, 9, 12], default: 6 })
  @IsOptional()
  @IsInt()
  tenureMonths?: number;
}
