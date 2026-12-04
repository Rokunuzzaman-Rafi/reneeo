import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateServicingDto {
  @ApiProperty({ example: 'iphone' })
  @IsString()
  @IsNotEmpty()
  deviceType: string;

  @ApiProperty({ example: 'iPhone 14 Pro Max' })
  @IsString()
  @IsNotEmpty()
  modelName: string;

  @ApiProperty({ example: ['screen', 'battery'] })
  @IsArray()
  issues: string[];

  @ApiProperty({ example: 'pickup', enum: ['walkin', 'pickup', 'express'] })
  @IsString()
  @IsNotEmpty()
  serviceMode: string;

  @ApiPropertyOptional({ example: '14:00 – 16:00' })
  @IsOptional()
  @IsString()
  preferredSlot?: string;

  @ApiProperty({ example: 'Tanvir Hossain' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ example: '+880 1711 998877' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiPropertyOptional({ example: 'House 14, Road 3, Dhanmondi, Dhaka' })
  @IsOptional()
  @IsString()
  customerAddress?: string;

  @ApiPropertyOptional({ example: 'Screen flickers when brightness is above 50%' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 12500 })
  @IsOptional()
  @IsInt()
  estimatedCost?: number;
}
