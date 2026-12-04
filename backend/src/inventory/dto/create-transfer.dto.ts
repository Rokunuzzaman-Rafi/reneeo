import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTransferDto {
  @ApiProperty({ example: 'loc_wh_central', description: 'Origin location ID' })
  @IsString()
  @IsNotEmpty()
  fromLocationId: string;

  @ApiProperty({ example: 'loc_sh_dhanmondi', description: 'Destination showroom or warehouse ID' })
  @IsString()
  @IsNotEmpty()
  toLocationId: string;

  @ApiProperty({ example: ['dev_ip15pm_02'], description: 'List of device unit IDs to transfer' })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  deviceUnitIds: string[];

  @ApiProperty({ example: 'Tanvir Ahmed (Tejgaon Logistics)' })
  @IsString()
  @IsNotEmpty()
  initiatedBy: string;

  @ApiPropertyOptional({ example: 'Showroom stock replenishment for weekend rush' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReceiveTransferDto {
  @ApiProperty({ example: 'Sadia Rahman (Dhanmondi Showroom)' })
  @IsString()
  @IsNotEmpty()
  receivedBy: string;

  @ApiPropertyOptional({ example: ['H0GJ82AK092'], description: 'Scanned serial or IMEI numbers at destination to verify' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scannedSerialsOrImeis?: string[];

  @ApiPropertyOptional({ example: 'All units received in mint condition with verified seals' })
  @IsOptional()
  @IsString()
  notes?: string;
}
