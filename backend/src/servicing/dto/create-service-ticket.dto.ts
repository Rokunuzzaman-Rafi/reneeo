import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEmail, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, ValidateIf } from 'class-validator';

export class CreateServiceTicketDto {
  @ApiPropertyOptional({ example: 'RN-48210', description: 'Optional client-generated tracking number' })
  @IsOptional()
  @IsString()
  ticketNumber?: string;

  @ApiPropertyOptional({ example: 'H0GJ82AK091', description: 'Apple Hardware Serial Number' })
  @IsOptional()
  @IsString()
  serialNumber?: string;

  @ApiPropertyOptional({ example: '358942110294812' })
  @IsOptional()
  @IsString()
  imei?: string;

  @ApiPropertyOptional({ example: 'iphone', enum: ['iphone', 'macbook', 'ipad', 'apple_watch', 'audio', 'smartphone', 'laptop', 'other'] })
  @IsOptional()
  @IsString()
  deviceType?: string;

  @ApiPropertyOptional({ example: 'iPhone 15 Pro Max' })
  @IsOptional()
  @IsString()
  modelName?: string;

  @ApiPropertyOptional({ example: 'iPhone 15 Pro Max', description: 'Storefront compatibility alias for modelName' })
  @IsOptional()
  @IsString()
  deviceModel?: string;

  @ApiPropertyOptional({ example: ['screen_flicker', 'battery_drain'], description: 'List of reported hardware symptoms' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  issues?: string[];

  @ApiPropertyOptional({ example: 'Screen flickers when brightness is above 80%, battery drains fast after iOS 18 update' })
  @IsOptional()
  @IsString()
  issueDescription?: string;

  @ApiPropertyOptional({ example: 'Screen Replacement | Mode: Pickup & Drop | Slot: Morning (10am - 1pm)', description: 'Storefront compatibility alias for issueDescription' })
  @IsOptional()
  @IsString()
  problemDescription?: string;

  @ApiPropertyOptional({ example: 'walkin', enum: ['walkin', 'pickup', 'express'] })
  @IsOptional()
  @IsString()
  serviceMode?: string;

  @ApiPropertyOptional({ example: '14:00 – 16:00' })
  @IsOptional()
  @IsString()
  preferredSlot?: string;

  @ApiProperty({ example: 'Rahim Chowdhury' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ example: '+880 1819 554433' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiPropertyOptional({ example: 'rahim@example.com' })
  @IsOptional()
  @ValidateIf((o) => Boolean(o.customerEmail && o.customerEmail.trim().length > 0))
  @IsEmail()
  customerEmail?: string;

  @ApiPropertyOptional({ example: 'Banani Block C, Road 11' })
  @IsOptional()
  @IsString()
  customerAddress?: string;

  @ApiPropertyOptional({ example: 'Banani Block C, Road 11', description: 'Compatibility alias for customerAddress' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Banani Block C, Road 11', description: 'Compatibility alias for pickup address' })
  @IsOptional()
  @IsString()
  pickupAddress?: string;

  @ApiPropertyOptional({ example: 2500, description: 'Initial estimated diagnostic/service cost in BDT' })
  @IsOptional()
  @IsNumber()
  estimatedCost?: number;

  @ApiPropertyOptional({ example: 2500, description: 'Storefront compatibility alias for estimatedCost' })
  @IsOptional()
  @IsNumber()
  estimatedCostBDT?: number;
}

export class UpdateTicketStageDto {
  @ApiPropertyOptional({
    example: 'diagnosis',
    enum: ['received', 'diagnosis', 'waiting_for_parts', 'repair_in_progress', 'ready', 'handed_over', 'cancelled'],
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'Tanvir Hasan (Lead Lab Technician)' })
  @IsOptional()
  @IsString()
  assignedTechnician?: string;

  @ApiPropertyOptional({ example: 'BENCH-02' })
  @IsOptional()
  @IsString()
  benchNumber?: string;

  @ApiPropertyOptional({ example: 'OLED ribbon cable reseated, TrueTone restored' })
  @IsOptional()
  @IsString()
  technicianNotes?: string;

  @ApiPropertyOptional({ example: 'House 12, Road 4, Banani, Dhaka' })
  @IsOptional()
  @IsString()
  customerAddress?: string;

  @ApiPropertyOptional({ example: 2500, description: 'Labor charges in BDT' })
  @IsOptional()
  @IsNumber()
  laborChargeBDT?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  isPaid?: boolean;
}

export class AddPartToTicketDto {
  @ApiProperty({ example: 'part_disp_14pro', description: 'Spare Part Catalog ID' })
  @IsString()
  @IsNotEmpty()
  sparePartId: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({ example: 'Tanvir Hasan' })
  @IsOptional()
  @IsString()
  installedByTechnician?: string;
}
