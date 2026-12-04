import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class StorageOptionDto {
  @ApiProperty({ example: '256 GB' })
  @IsString()
  label: string;

  @ApiProperty({ example: 10000 })
  @IsNumber()
  add: number;

  @ApiPropertyOptional({ example: '256 GB' })
  @IsOptional()
  @IsString()
  storage?: string;

  @ApiPropertyOptional({ example: '8 GB' })
  @IsOptional()
  @IsString()
  ram?: string;
}

export class CreateProductDto {
  @ApiPropertyOptional({ example: 'ip16pro' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: 'iPhone 16 Pro' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Apple' })
  @IsString()
  @IsNotEmpty()
  brand: string;

  @ApiProperty({ example: 'Phones' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ example: 'phone' })
  @IsString()
  @IsNotEmpty()
  kind: string;

  @ApiProperty({ example: 2024 })
  @IsInt()
  year: number;

  @ApiPropertyOptional({ example: ['titanium', 'black', 'silver', 'gold'] })
  @IsOptional()
  @IsArray()
  colors?: string[];

  @ApiProperty({ example: 135000 })
  @IsInt()
  @Min(0)
  price: number;

  @ApiProperty({ example: 195000 })
  @IsInt()
  @Min(0)
  retail: number;

  @ApiPropertyOptional({
    example: [
      { label: '128 GB', add: 0, storage: '128 GB', ram: '8 GB' },
      { label: '256 GB', add: 12000, storage: '256 GB', ram: '8 GB' },
    ],
  })
  @IsOptional()
  @IsArray()
  storages?: StorageOptionDto[];

  @ApiPropertyOptional({ example: ['like-new', 'excellent', 'good'] })
  @IsOptional()
  @IsArray()
  grades?: string[];

  @ApiPropertyOptional({ example: '4.9' })
  @IsOptional()
  rating?: any;

  @ApiPropertyOptional({ example: 15 })
  @IsOptional()
  @IsInt()
  reviewsCount?: number;

  @ApiPropertyOptional({ example: 'A18 Pro · Titanium' })
  @IsOptional()
  @IsString()
  chip?: string;

  @ApiPropertyOptional({ example: 'RN-SN-IP16P-84920', description: 'Hardware Serial Number for POS scanning & warranty' })
  @IsOptional()
  @IsString()
  serialNumber?: string;

  @ApiPropertyOptional({ example: 98 })
  @IsOptional()
  @IsInt()
  batteryHealth?: number;

  @ApiPropertyOptional({ example: ['5G', 'Face ID', 'USB-C', 'Camera Control button'] })
  @IsOptional()
  @IsArray()
  features?: string[];

  @ApiProperty({ example: 6 })
  @IsInt()
  @Min(0)
  stock: number;

  @ApiProperty({ example: 12 })
  @IsInt()
  warranty: number;

  @ApiPropertyOptional({ example: 'New in' })
  @IsOptional()
  @IsString()
  badge?: string;

  @ApiPropertyOptional({ example: 75 })
  @IsOptional()
  @IsInt()
  co2Saved?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({ example: 'https://images.unsplash.com/...' })
  @IsOptional()
  @IsString()
  featuredImage?: string;

  @ApiPropertyOptional({ example: ['https://images.unsplash.com/...'] })
  @IsOptional()
  @IsArray()
  galleryImages?: string[];

  @ApiPropertyOptional({ example: 'Certified authentic device tested by Reneoo Lab.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'Dynamic AMOLED 2X, built-in S Pen and 200 MP camera.' })
  @IsOptional()
  @IsString()
  tagline?: string;

  @ApiPropertyOptional({ example: ['Device', 'USB-C Cable', 'Warranty card'] })
  @IsOptional()
  @IsArray()
  box?: string[];

  @ApiPropertyOptional({ example: [{ group: 'Display', rows: [['Screen', '6.8 inch']] }] })
  @IsOptional()
  @IsArray()
  specs?: any[];

  @ApiPropertyOptional({ example: [{ label: 'Like-New', add: 5000 }, { label: 'Excellent', add: 0 }, { label: 'Good', add: -4000 }] })
  @IsOptional()
  @IsArray()
  gradeTiers?: { id?: string; label: string; add: number; desc?: string }[];

  @ApiPropertyOptional({ example: [{ id: 'desert-titanium', label: 'Desert Titanium', bg: '#c5b49e' }] })
  @IsOptional()
  @IsArray()
  customColors?: { id: string; label: string; bg: string }[];
}
