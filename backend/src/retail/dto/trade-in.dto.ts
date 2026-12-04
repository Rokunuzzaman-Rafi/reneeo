import { IsString, IsNotEmpty, IsNumber, IsOptional, IsEnum, IsBoolean, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTradeInAppraisalDto {
  @ApiProperty({ example: 'Sabbir Ahmed' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ example: '01711223344' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiProperty({ example: 'iphone', enum: ['iphone', 'macbook', 'ipad', 'watch'] })
  @IsEnum(['iphone', 'macbook', 'ipad', 'watch'])
  deviceCategory: string;

  @ApiProperty({ example: 'iPhone 13' })
  @IsString()
  @IsNotEmpty()
  modelName: string;

  @ApiPropertyOptional({ example: 'FD4K8912M0' })
  @IsOptional()
  @IsString()
  serialNumberOrImei?: string;

  @ApiProperty({ example: '128 GB' })
  @IsString()
  @IsNotEmpty()
  storage: string;

  @ApiProperty({ example: 'minor_scratches', enum: ['flawless', 'mint', 'minor_scratches', 'deep_scratches', 'cracked'] })
  @IsEnum(['flawless', 'mint', 'minor_scratches', 'deep_scratches', 'cracked'])
  screenCondition: string;

  @ApiProperty({ example: 86, description: 'Battery maximum capacity percentage (0-100)' })
  @IsNumber()
  @Min(0)
  @Max(100)
  batteryHealthPercent: number;

  @ApiProperty({ example: 'light_wear', enum: ['flawless', 'mint', 'light_wear', 'dents_scuffs', 'bent'] })
  @IsEnum(['flawless', 'mint', 'light_wear', 'dents_scuffs', 'bent'])
  bodyCondition: string;

  @ApiProperty({ example: true, description: 'True if iCloud account is signed out and activation lock removed' })
  @IsBoolean()
  icloudUnlocked: boolean;

  @ApiProperty({ example: 'all_oem', enum: ['all_oem', 'all_original', 'screen_replaced', 'battery_replaced', 'unknown'] })
  @IsEnum(['all_oem', 'all_original', 'screen_replaced', 'battery_replaced', 'unknown'])
  genuinePartsStatus: string;

  @ApiProperty({ example: 'cable_only', enum: ['full_box_and_cable', 'cable_only', 'device_only'] })
  @IsEnum(['full_box_and_cable', 'cable_only', 'device_only'])
  boxAndAccessories: string;

  @ApiPropertyOptional({ example: 43500, description: 'Staff adjusted valuation in BDT' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  staffAdjustedValueBDT?: number;

  @ApiPropertyOptional({ example: 'store_credit_voucher', enum: ['store_credit_voucher', 'bkash', 'cash'] })
  @IsOptional()
  @IsEnum(['store_credit_voucher', 'bkash', 'cash'])
  payoutMode?: string;

  @ApiProperty({ example: 'Tanvir Hasan (Lead Lab Tech)' })
  @IsString()
  @IsNotEmpty()
  inspectedBy: string;
}

export class UpdatePriceDto {
  @ApiProperty({ example: 'prod_1' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 145000, description: 'New retail price in BDT' })
  @IsNumber()
  @Min(0)
  newPriceBDT: number;

  @ApiProperty({ example: 'Competitor pricing match and holiday promotion' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ example: 'Reneoo Operations Manager' })
  @IsOptional()
  @IsString()
  changedBy?: string;
}
