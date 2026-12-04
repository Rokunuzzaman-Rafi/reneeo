import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateAccountDto {
  @ApiProperty({ example: '6070', description: 'Unique General Ledger Code' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'Office Stationery & Printing' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 'expense',
    enum: ['asset', 'liability', 'equity', 'revenue', 'expense'],
  })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({
    example: 'operating_expense',
    enum: ['current_asset', 'fixed_asset', 'current_liability', 'long_term_liability', 'equity', 'operating_revenue', 'operating_expense'],
  })
  @IsString()
  @IsNotEmpty()
  subCategory: string;

  @ApiProperty({ example: 'debit', enum: ['debit', 'credit'] })
  @IsString()
  @IsNotEmpty()
  normalBalance: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  currentBalanceBDT?: number;

  @ApiPropertyOptional({ example: 'Paper, toner, invoices and packaging supplies' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateBankAccountDto {
  @ApiProperty({ example: 'Eastern Bank Ltd - Banani Branch' })
  @IsString()
  @IsNotEmpty()
  accountName: string;

  @ApiProperty({ example: '1041060029999' })
  @IsString()
  @IsNotEmpty()
  accountNumber: string;

  @ApiProperty({ example: 'Eastern Bank Ltd' })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiPropertyOptional({ example: 'Banani 11 Branch, Dhaka' })
  @IsOptional()
  @IsString()
  branch?: string;

  @ApiProperty({
    example: 'bank_account',
    enum: ['bank_account', 'bkash_merchant', 'nagad_merchant', 'cash_drawer'],
  })
  @IsString()
  @IsNotEmpty()
  accountType: string;

  @ApiPropertyOptional({ example: 'acc_1020', description: 'Linked General Ledger Account' })
  @IsOptional()
  @IsString()
  glAccountId?: string;

  @ApiPropertyOptional({ example: 500000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  currentBalanceBDT?: number;

  @ApiPropertyOptional({ example: '095261358' })
  @IsOptional()
  @IsString()
  routingNumber?: string;
}

export class UpdateAccountDto {
  @ApiPropertyOptional({ example: 'Office Stationery & Printing Supplies' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'operating_expense' })
  @IsOptional()
  @IsString()
  subCategory?: string;

  @ApiPropertyOptional({ example: 'Updated account description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateBankTransferDto {
  @ApiProperty({ example: 'bank_cash_01', description: 'Source Bank/MFS/Cash Account ID' })
  @IsString()
  @IsNotEmpty()
  fromBankAccountId: string;

  @ApiProperty({ example: 'bank_ebl_01', description: 'Destination Bank/MFS/Cash Account ID' })
  @IsString()
  @IsNotEmpty()
  toBankAccountId: string;

  @ApiProperty({ example: 50000, description: 'Transfer amount in BDT' })
  @IsInt()
  @Min(1)
  amountBDT: number;

  @ApiPropertyOptional({ example: 'Cash deposit from Showroom Vault to EBL Current' })
  @IsOptional()
  @IsString()
  narration?: string;

  @ApiPropertyOptional({ example: 'TRF-2026-001' })
  @IsOptional()
  @IsString()
  referenceId?: string;

  @ApiPropertyOptional({ example: 'Finance Controller' })
  @IsOptional()
  @IsString()
  postedBy?: string;
}

export class ReconcileBankAccountDto {
  @ApiProperty({ example: 838900, description: 'Actual bank statement cleared balance in BDT' })
  @IsInt()
  @Min(0)
  statementBalanceBDT: number;

  @ApiPropertyOptional({ example: 'Confirmed against EBL monthly statement' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: false, description: 'Post balanced GL adjustment if statement differs from book balance' })
  @IsOptional()
  @IsBoolean()
  postAdjustmentEntry?: boolean;

  @ApiPropertyOptional({ example: 'acc_6040', description: 'Offsetting GL account ID (e.g. bank fees / interest) if posting adjustment' })
  @IsOptional()
  @IsString()
  adjustmentAccountId?: string;
}

export class CreateTaxSettingDto {
  @ApiProperty({ example: 'Standard NBR Electronics VAT (5%)' })
  @IsString()
  @IsNotEmpty()
  taxName: string;

  @ApiProperty({ example: 5.0 })
  @IsNumber()
  @Min(0)
  ratePercent: number;

  @ApiProperty({ example: 'vat', enum: ['vat', 'ait', 'custom_duty'] })
  @IsString()
  @IsNotEmpty()
  taxType: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isRecoverable?: boolean;

  @ApiPropertyOptional({ example: 'all', enum: ['sales', 'procurement', 'all'] })
  @IsOptional()
  @IsString()
  appliesTo?: string;
}

export class UpdateTaxSettingDto {
  @ApiPropertyOptional({ example: 'Standard NBR Electronics VAT (7.5%)' })
  @IsOptional()
  @IsString()
  taxName?: string;

  @ApiPropertyOptional({ example: 7.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  ratePercent?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isRecoverable?: boolean;

  @ApiPropertyOptional({ example: 'sales' })
  @IsOptional()
  @IsString()
  appliesTo?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
