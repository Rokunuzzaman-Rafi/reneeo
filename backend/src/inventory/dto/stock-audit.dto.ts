import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class PerformStockAuditDto {
  @ApiProperty({ example: 'loc_sh_dhanmondi', description: 'Location being physically counted' })
  @IsString()
  @IsNotEmpty()
  locationId: string;

  @ApiProperty({ example: 'Audit Team (KPMG / Internal Audit Lead)' })
  @IsString()
  @IsNotEmpty()
  conductedBy: string;

  @ApiProperty({
    example: ['H0GJ82AK091', '358942110294812'],
    description: 'All serial numbers or IMEIs scanned during the physical shelf count',
  })
  @IsArray()
  @IsString({ each: true })
  scannedSerialsOrImeis: string[];

  @ApiPropertyOptional({ example: 'Monthly physical inventory audit cycle' })
  @IsOptional()
  @IsString()
  notes?: string;
}
