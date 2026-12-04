import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AccountingService } from './accounting.service';
import { CreateJournalEntryDto } from './dto/create-journal-entry.dto';
import {
  CreateAccountDto,
  CreateBankAccountDto,
  UpdateAccountDto,
  CreateBankTransferDto,
  ReconcileBankAccountDto,
  CreateTaxSettingDto,
  UpdateTaxSettingDto,
} from './dto/create-account.dto';

@ApiTags('Double-Entry Accounting & Financial Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('accounting')
export class AccountingController {
  constructor(private readonly accountingService: AccountingService) {}

  /* ------------------------------------------------------------ SUMMARY & KPIS */
  @Get('summary')
  @ApiOperation({ summary: 'Get Executive Financial KPI summary (Liquid Cash, Working Capital, P&L, Balance Sheet)' })
  getFinancialSummary() {
    return this.accountingService.getFinancialSummary();
  }

  /* ------------------------------------------------------------ CHART OF ACCOUNTS */
  @Get('accounts')
  @ApiOperation({ summary: 'List Chart of Accounts with category filter' })
  @ApiQuery({ name: 'category', required: false, enum: ['asset', 'liability', 'equity', 'revenue', 'expense'] })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  getChartOfAccounts(
    @Query('category') category?: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.accountingService.getChartOfAccounts(category, includeInactive === 'true');
  }

  @Post('accounts')
  @ApiOperation({ summary: 'Create a new General Ledger account in the Chart of Accounts' })
  @ApiResponse({ status: 201, description: 'GL Account created' })
  createAccount(@Body() dto: CreateAccountDto) {
    return this.accountingService.createAccount(dto);
  }

  @Patch('accounts/:id')
  @ApiOperation({ summary: 'Update General Ledger account metadata or active status' })
  updateAccount(@Param('id') id: string, @Body() dto: UpdateAccountDto) {
    return this.accountingService.updateAccount(id, dto);
  }

  /* ------------------------------------------------------------ BANK ACCOUNTS, TRANSFERS & RECONCILIATION */
  @Get('bank-accounts')
  @ApiOperation({ summary: 'List all corporate bank accounts, MFS wallets (bKash/Nagad), and cash registers' })
  getBankAccounts() {
    return this.accountingService.getBankAccounts();
  }

  @Post('bank-accounts')
  @ApiOperation({ summary: 'Register a new corporate bank account or merchant wallet' })
  createBankAccount(@Body() dto: CreateBankAccountDto) {
    return this.accountingService.createBankAccount(dto);
  }

  @Post('bank-transfers')
  @ApiOperation({ summary: 'Execute balanced inter-account fund transfer across Bank, MFS & Cash Vaults' })
  createBankTransfer(@Body() dto: CreateBankTransferDto) {
    return this.accountingService.createBankTransfer(dto);
  }

  @Patch('bank-accounts/:id/reconcile')
  @ApiOperation({ summary: 'Reconcile bank/MFS wallet against external statement balance' })
  reconcileBankAccount(@Param('id') id: string, @Body() dto: ReconcileBankAccountDto) {
    return this.accountingService.reconcileBankAccount(id, dto);
  }

  /* ------------------------------------------------------------ JOURNAL ENTRIES */
  @Get('journal-entries')
  @ApiOperation({ summary: 'List double-entry journal entries with reference filter, date range and pagination' })
  @ApiQuery({ name: 'referenceType', required: false, description: 'sale_retail, sale_wholesale, procurement, payroll, service, manual, bank_transfer' })
  @ApiQuery({ name: 'fromDate', required: false })
  @ApiQuery({ name: 'toDate', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  findAllJournalEntries(
    @Query('referenceType') referenceType?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.accountingService.findAllJournalEntries({
      referenceType,
      fromDate,
      toDate,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Post('journal-entries')
  @ApiOperation({ summary: 'Post balanced double-entry transaction to General Ledger with automatic balance sync' })
  @ApiResponse({ status: 201, description: 'Journal entry posted and GL updated' })
  createJournalEntry(@Body() dto: CreateJournalEntryDto) {
    return this.accountingService.createJournalEntry(dto);
  }

  @Post('journal-entries/:id/reverse')
  @ApiOperation({ summary: 'Reverse and void a posted double-entry journal entry with an offsetting reversal entry' })
  reverseJournalEntry(@Param('id') id: string, @Body('postedBy') postedBy?: string) {
    return this.accountingService.reverseJournalEntry(id, postedBy);
  }

  @Get('journal-entries/:id')
  @ApiOperation({ summary: 'Get full journal entry details with all debited and credited ledger lines' })
  findJournalEntryById(@Param('id') id: string) {
    return this.accountingService.findJournalEntryById(id);
  }

  /* ------------------------------------------------------------ 1-CLICK FINANCIAL REPORTS */
  @Get('reports/profit-loss')
  @ApiOperation({ summary: '1-Click Profit & Loss Statement (Revenues, COGS, Gross Margin, OpEx, Net Profit)' })
  @ApiQuery({ name: 'fromDate', required: false })
  @ApiQuery({ name: 'toDate', required: false })
  @ApiQuery({ name: 'periodLabel', required: false })
  getProfitAndLossReport(
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('periodLabel') periodLabel?: string,
  ) {
    return this.accountingService.getProfitAndLossReport({ fromDate, toDate, periodLabel });
  }

  @Get('reports/balance-sheet')
  @ApiOperation({ summary: '1-Click Balance Sheet (Current/Fixed Assets, Liabilities, Owner Equity & Verification)' })
  getBalanceSheetReport() {
    return this.accountingService.getBalanceSheetReport();
  }

  @Get('reports/trial-balance')
  @ApiOperation({ summary: '1-Click General Ledger Trial Balance (Debit = Credit verification across all accounts)' })
  getTrialBalanceReport() {
    return this.accountingService.getTrialBalanceReport();
  }

  @Get('reports/cash-flow')
  @ApiOperation({ summary: '1-Click Statement of Cash Flows (Operating, Investing, Financing activities)' })
  getCashFlowStatement() {
    return this.accountingService.getCashFlowStatement();
  }

  @Get('reports/tax-vat')
  @ApiOperation({ summary: '1-Click Bangladesh NBR VAT & Tax Compliance Summary (Mushak-6.3 & AIT)' })
  getTaxVatReport() {
    return this.accountingService.getTaxVatReport();
  }

  /* ------------------------------------------------------------ TAX & VAT RULES */
  @Get('tax-settings')
  @ApiOperation({ summary: 'List Tax & VAT rules' })
  getTaxSettings() {
    return this.accountingService.getTaxSettings();
  }

  @Post('tax-settings')
  @ApiOperation({ summary: 'Create a new Tax or VAT rule' })
  createTaxSetting(@Body() dto: CreateTaxSettingDto) {
    return this.accountingService.createTaxSetting(dto);
  }

  @Patch('tax-settings/:id')
  @ApiOperation({ summary: 'Update a Tax or VAT rule' })
  updateTaxSetting(@Param('id') id: string, @Body() dto: UpdateTaxSettingDto) {
    return this.accountingService.updateTaxSetting(id, dto);
  }
}
