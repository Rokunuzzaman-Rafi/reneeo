import { IsString, IsNotEmpty, IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateVoucherDto {
  @ApiProperty({ example: 'RENEOO-FESTIVE-3000' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'flat_bdt', enum: ['flat_bdt', 'percentage', 'trade_in_credit', 'gift_card'] })
  @IsEnum(['flat_bdt', 'percentage', 'trade_in_credit', 'gift_card'])
  type: string;

  @ApiProperty({ example: 3000, description: 'Discount value in BDT or percentage' })
  @IsInt()
  @Min(1)
  value: number;

  @ApiPropertyOptional({ example: 35000, description: 'Minimum order cart value in BDT', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  minPurchaseBDT?: number;

  @ApiPropertyOptional({ example: 5000, description: 'Maximum cap on percentage discount' })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxDiscountBDT?: number;

  @ApiPropertyOptional({ example: 100, description: 'Maximum usage count', default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  usageLimit?: number;

  @ApiPropertyOptional({ example: 30, description: 'Validity duration in days from today', default: 30 })
  @IsOptional()
  @IsInt()
  @Min(1)
  expiresInDays?: number;
}

export class ValidateVoucherDto {
  @ApiProperty({ example: 'RENEOO-VIP-5000' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 85000, description: 'Total cart amount before discount in BDT' })
  @IsInt()
  @Min(1)
  purchaseAmountBDT: number;

  @ApiPropertyOptional({ example: 'usr_demo_1' })
  @IsOptional()
  @IsString()
  userId?: string;
}
