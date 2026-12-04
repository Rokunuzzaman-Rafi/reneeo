import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateLocationDto {
  @ApiProperty({ example: 'Uttara Flagship Experience Center' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'SH-UTTARA', description: 'Unique code for branch/warehouse' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'showroom', enum: ['warehouse', 'showroom', 'service_center', 'transit'] })
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiPropertyOptional({ example: 'Sector 7, Road 4, Uttara, Dhaka' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: '+880 1711 889900' })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiPropertyOptional({ example: 'Mahmudul Hasan (Branch Manager)' })
  @IsOptional()
  @IsString()
  managerName?: string;
}
