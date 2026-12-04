import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

export class PurchaseOrderItemDto {
  @ApiPropertyOptional({ example: 'ip15pm' })
  @IsOptional()
  @IsString()
  productId?: string;

  @ApiProperty({ example: 'iPhone 15 Pro Max' })
  @IsString()
  @IsNotEmpty()
  modelName: string;

  @ApiProperty({ example: '256 GB' })
  @IsString()
  @IsNotEmpty()
  storage: string;

  @ApiProperty({ example: 'Natural Titanium' })
  @IsString()
  @IsNotEmpty()
  color: string;

  @ApiPropertyOptional({ example: 'excellent' })
  @IsOptional()
  @IsString()
  grade?: string;

  @ApiProperty({ example: 25 })
  @IsInt()
  @Min(1)
  quantityOrdered: number;

  @ApiProperty({ example: 880, description: 'Price in foreign currency (e.g. USD)' })
  @IsNumber()
  @Min(0)
  unitPrice: number;
}

export class CreatePurchaseOrderDto {
  @ApiProperty({ example: 'sup_apex_dxb', description: 'Supplier ID' })
  @IsString()
  @IsNotEmpty()
  supplierId: string;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ example: 122.50, description: 'Conversion rate to BDT' })
  @IsOptional()
  @IsNumber()
  exchangeRate?: number;

  @ApiPropertyOptional({ example: '2026-05-15T00:00:00.000Z' })
  @IsOptional()
  @IsString()
  expectedDeliveryDate?: string;

  @ApiPropertyOptional({ example: 'Refurbished Apple bulk order from Dubai' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ type: [PurchaseOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PurchaseOrderItemDto)
  items: PurchaseOrderItemDto[];
}
