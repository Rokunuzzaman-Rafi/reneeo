import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

export class RequestedModelDto {
  @ApiProperty({ example: 'iPhone 15 Pro' })
  @IsString()
  @IsNotEmpty()
  modelName: string;

  @ApiProperty({ example: 15 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ example: '128 GB' })
  @IsOptional()
  @IsString()
  storage?: string;

  @ApiPropertyOptional({ example: 102000 })
  @IsOptional()
  @IsInt()
  targetPrice?: number;
}

export class CreateWholesaleLeadDto {
  @ApiProperty({ example: 'Shwapno Superstores (ACI Logistics)' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiProperty({ example: 'Fahad Mahmud (Retail Asset Lead)' })
  @IsString()
  @IsNotEmpty()
  contactPerson: string;

  @ApiProperty({ example: '+880 1733 445566' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: 'fahad.mahmud@shwapno.net' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ type: [RequestedModelDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RequestedModelDto)
  requestedModels: RequestedModelDto[];

  @ApiPropertyOptional({ example: 2135000, description: 'Estimated total budget in BDT' })
  @IsOptional()
  @IsInt()
  estimatedBudgetBDT?: number;

  @ApiPropertyOptional({ example: 'Need 20 certified devices for executive field supervisors' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 'website_form', enum: ['website_form', 'phone_inquiry', 'showroom_visit', 'referral'] })
  @IsOptional()
  @IsString()
  source?: string;
}

export class LogLeadActivityDto {
  @ApiProperty({ example: 'call', enum: ['call', 'meeting', 'whatsapp', 'email', 'note', 'status_change'] })
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiProperty({ example: 'Kabir Chowdhury' })
  @IsString()
  @IsNotEmpty()
  performedBy: string;

  @ApiProperty({ example: 'Discussed volume discount and 12-month motherboard guarantee' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ example: 'Send formal quotation with tier 2 discount' })
  @IsOptional()
  @IsString()
  nextAction?: string;
}
