import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CodSettlementDto {
  @ApiProperty({ example: 125000, description: 'Cash on Delivery amount collected by courier in BDT' })
  @IsInt()
  @Min(0)
  collectedAmountBDT: number;

  @ApiPropertyOptional({ example: 350, description: 'Courier service & COD collection fee in BDT', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  courierFeeBDT?: number;

  @ApiPropertyOptional({ example: 'acc_1020', description: 'GL bank account receiving net remittance' })
  @IsOptional()
  @IsString()
  bankAccountId?: string;

  @ApiPropertyOptional({ example: 'REMIT-PATHAO-OCT28-09' })
  @IsOptional()
  @IsString()
  bankReference?: string;

  @ApiPropertyOptional({ example: 'Weekly remittance from Steadfast Courier Central Hub' })
  @IsOptional()
  @IsString()
  notes?: string;
}
