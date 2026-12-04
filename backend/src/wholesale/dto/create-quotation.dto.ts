import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

export class QuotationItemDto {
  @ApiPropertyOptional({ example: 'ip15pro' })
  @IsOptional()
  @IsString()
  productId?: string;

  @ApiProperty({ example: 'iPhone 15 Pro' })
  @IsString()
  @IsNotEmpty()
  modelName: string;

  @ApiProperty({ example: '128 GB' })
  @IsString()
  @IsNotEmpty()
  storage: string;

  @ApiPropertyOptional({ example: 'excellent' })
  @IsOptional()
  @IsString()
  grade?: string;

  @ApiProperty({ example: 15 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 102000, description: 'Tiered unit price in BDT' })
  @IsInt()
  @Min(0)
  unitPriceBDT: number;
}

export class CreateWholesaleQuotationDto {
  @ApiPropertyOptional({ example: 'lead_2026_001' })
  @IsOptional()
  @IsString()
  leadId?: string;

  @ApiPropertyOptional({ example: 'buyer_daraz' })
  @IsOptional()
  @IsString()
  buyerId?: string;

  @ApiProperty({ example: 'Daraz Bangladesh Corporate Fleet' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiProperty({ example: 'Tanvir Hossain' })
  @IsString()
  @IsNotEmpty()
  contactPerson: string;

  @ApiProperty({ example: '+880 1711 990011' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: 'it.procurement@daraz.com.bd' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({ example: '2026-05-30T00:00:00.000Z' })
  @IsOptional()
  @IsString()
  validUntil?: string;

  @ApiPropertyOptional({ example: 35000, description: 'Special B2B volume discount in BDT' })
  @IsOptional()
  @IsInt()
  discountBDT?: number;

  @ApiPropertyOptional({ example: '50% advance via Bank BEFTN, 50% upon delivery' })
  @IsOptional()
  @IsString()
  paymentTerms?: string;

  @ApiPropertyOptional({ example: '2-3 business days from Tejgaon Central Warehouse' })
  @IsOptional()
  @IsString()
  deliveryLeadTime?: string;

  @ApiPropertyOptional({ example: '12 months hardware replacement warranty with VIP priority' })
  @IsOptional()
  @IsString()
  warrantyTerms?: string;

  @ApiPropertyOptional({ example: 'Includes complimentary 20W power adapters' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: 'Kabir Chowdhury' })
  @IsString()
  @IsNotEmpty()
  preparedBy: string;

  @ApiProperty({ type: [QuotationItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  items: QuotationItemDto[];
}

export class ConvertQuoteToOrderDto {
  @ApiPropertyOptional({ example: 'House 42, Road 7A, Dhanmondi, Dhaka' })
  @IsOptional()
  @IsString()
  deliveryAddress?: string;

  @ApiPropertyOptional({ example: 'loc_wh_central' })
  @IsOptional()
  @IsString()
  assignedWarehouseId?: string;

  @ApiPropertyOptional({ example: 'Formal purchase order confirmed by client' })
  @IsOptional()
  @IsString()
  notes?: string;
}
