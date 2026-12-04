import { IsString, IsNotEmpty, IsNumber, IsOptional, IsEnum, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OpenPosSessionDto {
  @ApiProperty({ example: 'loc_sh_banani' })
  @IsString()
  @IsNotEmpty()
  locationId: string;

  @ApiProperty({ example: 'usr_admin_1' })
  @IsString()
  @IsNotEmpty()
  cashierId: string;

  @ApiProperty({ example: 'Reneoo Operations Manager' })
  @IsString()
  @IsNotEmpty()
  cashierName: string;

  @ApiProperty({ example: 15000, description: 'Opening cash in drawer in BDT' })
  @IsNumber()
  @Min(0)
  openingCashBDT: number;
}

export class ClosePosSessionDto {
  @ApiProperty({ example: 125000, description: 'Counted physical cash in drawer in BDT' })
  @IsNumber()
  @Min(0)
  closingCashBDT: number;

  @ApiPropertyOptional({ example: 'Drawer balanced, cash deposited to safe.' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreatePosSaleDto {
  @ApiProperty({ example: 'pos_sess_banani_01' })
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @ApiProperty({ example: 'loc_sh_banani' })
  @IsString()
  @IsNotEmpty()
  locationId: string;

  @ApiProperty({ example: 'usr_admin_1' })
  @IsString()
  @IsNotEmpty()
  cashierId: string;

  @ApiProperty({ example: 'Asif Rahman' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ example: '01712345678' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiPropertyOptional({ example: 'usr_demo_1' })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ example: 'FK9X72LM441', description: 'Barcode or Serial Number of the device' })
  @IsString()
  @IsNotEmpty()
  barcodeOrSerial: string;

  @ApiPropertyOptional({ example: 2000, default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountBDT?: number;

  @ApiPropertyOptional({ example: 50, default: 0, description: 'Loyalty points to redeem (each 1 pt = 2 BDT)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  loyaltyPointsToRedeem?: number;

  @ApiPropertyOptional({ example: 0, default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  vatBDT?: number;

  @ApiProperty({ example: 'cash', enum: ['cash', 'card', 'bkash', 'nagad', 'split'] })
  @IsEnum(['cash', 'card', 'bkash', 'nagad', 'split'])
  paymentMethod: 'cash' | 'card' | 'bkash' | 'nagad' | 'split';

  @ApiPropertyOptional({ example: 'TXN-BKASH-991245' })
  @IsOptional()
  @IsString()
  paymentReference?: string;
}
