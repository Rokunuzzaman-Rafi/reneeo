import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

export class LedgerLineItemDto {
  @ApiProperty({ example: 'acc_1020', description: 'Chart of Account ID' })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiPropertyOptional({ example: 50000, description: 'Debit amount in BDT' })
  @IsOptional()
  @IsInt()
  @Min(0)
  debitBDT?: number;

  @ApiPropertyOptional({ example: 0, description: 'Credit amount in BDT' })
  @IsOptional()
  @IsInt()
  @Min(0)
  creditBDT?: number;

  @ApiPropertyOptional({ example: 'Wire deposit from Wholesale Customer' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateJournalEntryDto {
  @ApiProperty({
    example: 'manual',
    enum: ['sale_retail', 'sale_wholesale', 'procurement', 'payroll', 'service', 'manual', 'bank_transfer'],
  })
  @IsString()
  @IsNotEmpty()
  referenceType: string;

  @ApiPropertyOptional({ example: 'TXN-984210', description: 'Associated Transaction or Invoice ID' })
  @IsOptional()
  @IsString()
  referenceId?: string;

  @ApiProperty({ example: 'Transfer funds from Showroom Cash Drawer to Eastern Bank Ltd Current Account' })
  @IsString()
  @IsNotEmpty()
  narration: string;

  @ApiPropertyOptional({ example: 'system' })
  @IsOptional()
  @IsString()
  postedBy?: string;

  @ApiProperty({ type: [LedgerLineItemDto], description: 'Double-entry balanced ledger line items' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LedgerLineItemDto)
  lines: LedgerLineItemDto[];
}
