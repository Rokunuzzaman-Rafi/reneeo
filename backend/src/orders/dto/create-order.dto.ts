import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class OrderItemDto {
  @ApiProperty({ example: 'ip15pm' })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 'iPhone 15 Pro Max' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'phone' })
  @IsString()
  kind: string;

  @ApiProperty({ example: 'titanium' })
  @IsString()
  tone: string;

  @ApiProperty({ example: 'excellent' })
  @IsString()
  grade: string;

  @ApiProperty({ example: '256 GB' })
  @IsString()
  variant: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 132000 })
  @IsNumber()
  unitPrice: number;

  @ApiPropertyOptional({ example: 205000 })
  @IsOptional()
  @IsNumber()
  retailPrice?: number;

  @ApiPropertyOptional({ example: 12 })
  @IsOptional()
  @IsInt()
  warrantyMonths?: number;

  @ApiPropertyOptional({ example: 75 })
  @IsOptional()
  @IsInt()
  co2Saved?: number;
}

export class ShippingAddressDto {
  @ApiProperty({ example: 'Sadia Rahman' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '+880 1711 002233' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ example: 'sadia@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ example: 'House 12, Road 4' })
  @IsString()
  @IsNotEmpty()
  line1: string;

  @ApiProperty({ example: 'Banani' })
  @IsString()
  @IsNotEmpty()
  area: string;

  @ApiProperty({ example: 'Dhaka' })
  @IsString()
  @IsNotEmpty()
  city: string;
}

export class CreateOrderDto {
  @ApiPropertyOptional({ example: 'usr_demo_1' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({ example: 'Sadia Rahman' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiPropertyOptional({ example: 'sadia@example.com' })
  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @ApiProperty({ example: '+880 1711 002233' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiPropertyOptional({ example: 132000 })
  @IsOptional()
  @IsInt()
  subtotal?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  deliveryFee?: number;

  @ApiPropertyOptional({ example: 132000 })
  @IsOptional()
  @IsInt()
  total?: number;

  @ApiProperty({ example: 'bKash' })
  @IsString()
  paymentMethod: string;

  @ApiPropertyOptional({ example: 'BK9A87X21' })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiProperty({ type: ShippingAddressDto })
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress: ShippingAddressDto;

  @ApiPropertyOptional({ example: 'Please call before delivery' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isPreorder?: boolean;

  @ApiPropertyOptional({ example: 15000 })
  @IsOptional()
  @IsInt()
  depositAmount?: number;

  @ApiPropertyOptional({ example: 'In 5-7 business days' })
  @IsOptional()
  @IsString()
  expectedDate?: string;
}
