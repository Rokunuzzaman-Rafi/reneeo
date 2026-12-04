import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSupplierDto {
  @ApiProperty({ example: 'Global Apex Trading LLC' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'SUP-DXB-01' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'United Arab Emirates' })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiProperty({ example: 'Dubai' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiPropertyOptional({ example: 'Rashid Al-Maktoum (Export Director)' })
  @IsOptional()
  @IsString()
  contactPerson?: string;

  @ApiProperty({ example: '+971 4 221 8899' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: 'supply@apexglobal.ae' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ example: { bankName: 'Emirates NBD', accountNumber: '1029384756', swiftCode: 'EBILAEADXXX' } })
  @IsOptional()
  bankDetails?: Record<string, any>;
}

export class CreateShippingAgentDto {
  @ApiProperty({ example: 'Skyline Express Freight & Customs Clearing Ltd' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'AGT-SKYLINE' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ example: 'Md. Nazrul Islam (Customs Clearing C&F Lead)' })
  @IsOptional()
  @IsString()
  contactPerson?: string;

  @ApiProperty({ example: '+880 1711 667788' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: 'clearing@skylinefreight.com.bd' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({ example: 'air_freight', enum: ['air_freight', 'sea_cargo', 'express_courier'] })
  @IsOptional()
  @IsString()
  mode?: string;
}
