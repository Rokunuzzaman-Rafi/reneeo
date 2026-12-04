import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateExchangeDto {
  @ApiProperty({ example: 'sell', enum: ['sell', 'exchange'] })
  @IsString()
  @IsNotEmpty()
  mode: string;

  @ApiProperty({ example: 'Phones' })
  @IsString()
  @IsNotEmpty()
  deviceCategory: string;

  @ApiProperty({ example: 'Apple' })
  @IsString()
  @IsNotEmpty()
  deviceBrand: string;

  @ApiProperty({ example: 'iPhone 13 128GB' })
  @IsString()
  @IsNotEmpty()
  deviceModel: string;

  @ApiProperty({
    example: {
      power: 'Yes, works fine',
      screen: 'Flawless',
      body: 'Light wear',
      battery: '90% +',
      func: 'Everything works',
      acc: 'Box + charger',
    },
  })
  @IsObject()
  answers: Record<string, any>;

  @ApiPropertyOptional({ example: 'ip15pro' })
  @IsOptional()
  @IsString()
  targetProductId?: string;

  @ApiProperty({ example: 48000 })
  @IsInt()
  estimatedValue: number;

  @ApiProperty({ example: 'bkash', enum: ['bkash', 'nagad', 'bank', 'cash'] })
  @IsString()
  @IsNotEmpty()
  payoutMethod: string;

  @ApiPropertyOptional({ example: '+880 1711 002233' })
  @IsOptional()
  @IsString()
  payoutAccount?: string;

  @ApiProperty({ example: 'Kamrul Hasan' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ example: '+880 1711 002233' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiPropertyOptional({ example: 'Flat 4B, Road 18, Uttara Sector 3' })
  @IsOptional()
  @IsString()
  pickupAddress?: string;
}
