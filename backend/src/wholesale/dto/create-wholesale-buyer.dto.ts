import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateWholesaleBuyerDto {
  @ApiProperty({ example: 'Daraz Bangladesh Corporate Fleet' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiPropertyOptional({ example: 'TRAD/DN/029104/2023' })
  @IsOptional()
  @IsString()
  tradeLicenseNo?: string;

  @ApiPropertyOptional({ example: '748291048201' })
  @IsOptional()
  @IsString()
  tinNumber?: string;

  @ApiProperty({ example: 'Tanvir Hossain (Head of IT Procurement)' })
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

  @ApiPropertyOptional({ example: 'Asfia Tower, 4th Floor, Road 11, Banani' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Dhaka' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 1000000, description: 'Approved credit limit in BDT' })
  @IsOptional()
  @IsInt()
  creditLimitBDT?: number;
}
