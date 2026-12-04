import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DispatchOrderDto {
  @ApiProperty({
    example: 'Steadfast',
    description: 'Courier service provider name (Steadfast, Pathao, RedX, Paperfly, In-House Express)',
  })
  @IsString()
  @IsNotEmpty()
  courierName: string;

  @ApiPropertyOptional({ example: 'ST-2688412' })
  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @ApiPropertyOptional({ example: 45000, description: 'COD amount in BDT (defaults to 0 if paid, or order balance if cash on delivery)' })
  @IsOptional()
  @IsNumber()
  codAmount?: number;

  @ApiPropertyOptional({ example: 'Dhaka Flagship Hub (Gulshan 2)' })
  @IsOptional()
  @IsString()
  pickupHub?: string;

  @ApiPropertyOptional({ example: 'FK9X72LM441', description: 'Barcode or Serial Number of device unit packed for customer' })
  @IsOptional()
  @IsString()
  barcodeOrSerial?: string;

  @ApiPropertyOptional({ example: 'Fragile handling sticker applied, signature required upon delivery' })
  @IsOptional()
  @IsString()
  courierNotes?: string;

  @ApiPropertyOptional({ example: '48h', description: 'Pathao delivery type (48h or 12h express)' })
  @IsOptional()
  @IsString()
  deliveryType?: string;

  @ApiPropertyOptional({ example: 0.5, description: 'Weight of parcel in kilograms' })
  @IsOptional()
  @IsNumber()
  parcelWeight?: number;

  @ApiPropertyOptional({ example: 'Md. Rafiqul Islam (VIP Rider #04)', description: 'For In-House VIP express fleet' })
  @IsOptional()
  @IsString()
  assignedRider?: string;

  @ApiPropertyOptional({ example: '8491', description: 'Handover security OTP for customer verification' })
  @IsOptional()
  @IsString()
  deliveryOtp?: string;
}
