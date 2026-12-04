import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  chartOfAccounts,
  bankAccounts,
  journalEntries,
  ledgerLines,
  taxSettings,
} from '../database/schema';
import { eq, desc, and, gte, lte, ne, inArray, sql } from 'drizzle-orm';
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
import { RedisService } from '../redis/redis.service';

@Injectable()
export class AccountingService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly redis: RedisService,
  ) {}

  /* ------------------------------------------------------------ FINANCIAL SUMMARY & KPIS */
  async getFinancialSummary() {
    const cached = await this.redis.get<any>('accounting:summary');
    if (cached) return cached;

    // 1. Bank and Cash balances
    const banks = await this.db.select().from(bankAccounts).where(eq(bankAccounts.isActive, true));
    const totalLiquidCash = banks.reduce((sum, b) => sum + b.currentBalanceBDT, 0);
    const bankOnlyTotalBDT = banks
      .filter((b) => b.accountType === 'bank_account')
      .reduce((sum, b) => sum + b.currentBalanceBDT, 0);
    const mfsTotalBDT = banks
      .filter((b) => b.accountType === 'bkash_merchant' || b.accountType === 'nagad_merchant')
      .reduce((sum, b) => sum + b.currentBalanceBDT, 0);
    const cashDrawerTotalBDT = banks
      .filter((b) => b.accountType === 'cash_drawer')
      .reduce((sum, b) => sum + b.currentBalanceBDT, 0);

    // 2. Fetch all GL accounts balances
    const allAccounts = await this.db.select().from(chartOfAccounts).where(eq(chartOfAccounts.isActive, true));
    const accountMap = new Map<string, number>();
    allAccounts.forEach((acc) => accountMap.set(acc.id, acc.currentBalanceBDT));

    const inventoryAsset = (accountMap.get('acc_1200') || 0) + (accountMap.get('acc_1210') || 0);
    const accountsReceivable = accountMap.get('acc_1300') || 0;
    const accountsPayable = (accountMap.get('acc_2010') || 0) + (accountMap.get('acc_2020') || 0);
    const vatPayable = accountMap.get('acc_2040') || 0;

    // Revenue accounts (category = 'revenue')
    const totalRevenue = allAccounts
      .filter((a) => a.category === 'revenue')
      .reduce((sum, a) => sum + a.currentBalanceBDT, 0);

    // COGS vs Operating Expenses
    const totalCogs = allAccounts
      .filter((a) => a.category === 'expense' && a.code.startsWith('5'))
      .reduce((sum, a) => sum + a.currentBalanceBDT, 0);

    const totalOperatingExpenses = allAccounts
      .filter((a) => a.category === 'expense' && !a.code.startsWith('5'))
      .reduce((sum, a) => sum + a.currentBalanceBDT, 0);

    const totalExpenses = totalCogs + totalOperatingExpenses;
    const grossProfit = totalRevenue - totalCogs;
    const netProfit = totalRevenue - totalExpenses;

    // Total Assets
    const totalAssets = allAccounts
      .filter((a) => a.category === 'asset')
      .reduce((sum, a) => sum + a.currentBalanceBDT, 0);

    // Total Liabilities
    const totalLiabilities = allAccounts
      .filter((a) => a.category === 'liability')
      .reduce((sum, a) => sum + a.currentBalanceBDT, 0);

    const [{ cnt: journalEntriesCount }] = await this.db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(journalEntries)
      .where(ne(journalEntries.status, 'void'));

    const summary = {
      cashAndBank: {
        totalBDT: totalLiquidCash,
        bankOnlyTotalBDT,
        mfsTotalBDT,
        cashDrawerTotalBDT,
        accounts: banks.map((b) => ({
          id: b.id,
          accountName: b.accountName,
          accountNumber: b.accountNumber,
          bankName: b.bankName,
          accountType: b.accountType,
          glAccountId: b.glAccountId,
          balanceBDT: b.currentBalanceBDT,
          lastReconciledAt: b.lastReconciledAt,
          reconciledBalanceBDT: b.reconciledBalanceBDT,
        })),
      },
      workingCapital: {
        inventoryAssetBDT: inventoryAsset,
        accountsReceivableBDT: accountsReceivable,
        accountsPayableBDT: accountsPayable,
        vatPayableBDT: vatPayable,
      },
      performanceMTD: {
        revenueBDT: totalRevenue,
        cogsBDT: totalCogs,
        grossProfitBDT: grossProfit,
        grossMarginPercentage: totalRevenue > 0 ? Number(((grossProfit / totalRevenue) * 100).toFixed(1)) : 0,
        operatingExpensesBDT: totalOperatingExpenses,
        expensesBDT: totalExpenses,
        netProfitBDT: netProfit,
        netMarginPercentage: totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(1)) : 0,
      },
      balanceSheetHighlights: {
        totalAssetsBDT: totalAssets,
        totalLiabilitiesBDT: totalLiabilities,
        netWorthEquityBDT: totalAssets - totalLiabilities,
      },
      counts: {
        journalEntriesCount: Number(journalEntriesCount || 0),
        accountsCount: allAccounts.length,
        bankAccountsCount: banks.length,
      },
    };

    await this.redis.set('accounting:summary', summary, 60);
    return summary;
  }

  /* ------------------------------------------------------------ CHART OF ACCOUNTS */
  async getChartOfAccounts(category?: string, includeInactive = false) {
    const conditions: any[] = [];
    if (category) conditions.push(eq(chartOfAccounts.category, category.toLowerCase()));
    if (!includeInactive) conditions.push(eq(chartOfAccounts.isActive, true));

    return this.db
      .select()
      .from(chartOfAccounts)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(chartOfAccounts.code);
  }

  async createAccount(dto: CreateAccountDto) {
    const [existing] = await this.db.select().from(chartOfAccounts).where(eq(chartOfAccounts.code, dto.code)).limit(1);
    if (existing) {
      throw new BadRequestException(`Account with code '${dto.code}' already exists`);
    }

    const id = `acc_${dto.code}`;
    const [account] = await this.db
      .insert(chartOfAccounts)
      .values({
        id,
        code: dto.code,
        name: dto.name,
        category: dto.category.toLowerCase(),
        subCategory: dto.subCategory,
        normalBalance: dto.normalBalance.toLowerCase(),
        currentBalanceBDT: dto.currentBalanceBDT || 0,
        description: dto.description || null,
        isActive: true,
      })
      .returning();

    await this.redis.del('accounting:summary');
    return account;
  }

  async updateAccount(id: string, dto: UpdateAccountDto) {
    const [existing] = await this.db.select().from(chartOfAccounts).where(eq(chartOfAccounts.id, id)).limit(1);
    if (!existing) throw new NotFoundException(`GL Account '${id}' not found`);

    const [updated] = await this.db
      .update(chartOfAccounts)
      .set({
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.subCategory !== undefined ? { subCategory: dto.subCategory } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(chartOfAccounts.id, id))
      .returning();

    await this.redis.del('accounting:summary');
    return updated;
  }

  /* ------------------------------------------------------------ BANK ACCOUNTS, TRANSFERS & RECONCILIATION */
  async getBankAccounts() {
    return this.db.select().from(bankAccounts).where(eq(bankAccounts.isActive, true)).orderBy(bankAccounts.accountName);
  }

  async createBankAccount(dto: CreateBankAccountDto) {
    const bank = await this.db.transaction(async (tx) => {
      let linkedGlId = dto.glAccountId || null;

      if (linkedGlId) {
        const [glAcc] = await tx.select().from(chartOfAccounts).where(eq(chartOfAccounts.id, linkedGlId)).limit(1);
        if (!glAcc) {
          throw new BadRequestException(`Linked GL account '${linkedGlId}' does not exist`);
        }
      } else {
        // Auto-create a matching Current Asset GL account for this bank/MFS/vault wallet
        const allAssetAccs = await tx
          .select({ code: chartOfAccounts.code })
          .from(chartOfAccounts)
          .where(eq(chartOfAccounts.category, 'asset'));
        const existingCodes = new Set(allAssetAccs.map((a) => a.code));
        let nextCodeNum = 1050;
        while (existingCodes.has(String(nextCodeNum))) {
          nextCodeNum += 10;
        }
        const glCode = String(nextCodeNum);
        linkedGlId = `acc_${glCode}`;
        await tx.insert(chartOfAccounts).values({
          id: linkedGlId,
          code: glCode,
          name: `${dto.accountName} (GL Asset)`,
          category: 'asset',
          subCategory: 'current_asset',
          normalBalance: 'debit',
          currentBalanceBDT: dto.currentBalanceBDT || 0,
          description: `Auto-linked GL wallet for ${dto.bankName} (${dto.accountNumber})`,
          isActive: true,
        });
      }

      const id = `bank_${Date.now()}`;
      const [inserted] = await tx
        .insert(bankAccounts)
        .values({
          id,
          accountName: dto.accountName,
          accountNumber: dto.accountNumber,
          bankName: dto.bankName,
          branch: dto.branch || null,
          accountType: dto.accountType,
          glAccountId: linkedGlId,
          currentBalanceBDT: dto.currentBalanceBDT || 0,
          routingNumber: dto.routingNumber || null,
          lastReconciledAt: new Date(),
          reconciledBalanceBDT: dto.currentBalanceBDT || 0,
          isActive: true,
        })
        .returning();
      return inserted;
    });

    await this.redis.del('accounting:summary');
    return bank;
  }

  async createBankTransfer(dto: CreateBankTransferDto) {
    if (dto.fromBankAccountId === dto.toBankAccountId) {
      throw new BadRequestException('Source and destination accounts cannot be identical');
    }

    const [fromBank] = await this.db
      .select()
      .from(bankAccounts)
      .where(eq(bankAccounts.id, dto.fromBankAccountId))
      .limit(1);
    const [toBank] = await this.db
      .select()
      .from(bankAccounts)
      .where(eq(bankAccounts.id, dto.toBankAccountId))
      .limit(1);

    if (!fromBank) throw new NotFoundException(`Source bank account '${dto.fromBankAccountId}' not found`);
    if (!toBank) throw new NotFoundException(`Destination bank account '${dto.toBankAccountId}' not found`);

    if (!fromBank.glAccountId || !toBank.glAccountId) {
      throw new BadRequestException('Both accounts must have linked General Ledger Asset accounts before transferring');
    }

    if (fromBank.currentBalanceBDT < dto.amountBDT) {
      throw new BadRequestException(
        `Insufficient funds in '${fromBank.accountName}' (Available: ৳${fromBank.currentBalanceBDT.toLocaleString()}, Requested: ৳${dto.amountBDT.toLocaleString()})`,
      );
    }

    const narration =
      dto.narration?.trim() ||
      `Fund transfer from ${fromBank.accountName} to ${toBank.accountName}`;

    return this.createJournalEntry({
      referenceType: 'bank_transfer',
      referenceId: dto.referenceId || `TRF-${Date.now()}`,
      narration,
      postedBy: dto.postedBy || 'Finance Controller',
      lines: [
        {
          accountId: toBank.glAccountId,
          debitBDT: dto.amountBDT,
          creditBDT: 0,
          description: `Transfer received into ${toBank.accountName}`,
        },
        {
          accountId: fromBank.glAccountId,
          debitBDT: 0,
          creditBDT: dto.amountBDT,
          description: `Transfer sent from ${fromBank.accountName}`,
        },
      ],
    });
  }

  async reconcileBankAccount(id: string, dto: ReconcileBankAccountDto) {
    const [bank] = await this.db.select().from(bankAccounts).where(eq(bankAccounts.id, id)).limit(1);
    if (!bank) throw new NotFoundException(`Bank account '${id}' not found`);

    const diff = dto.statementBalanceBDT - bank.currentBalanceBDT;
    let adjustmentEntry: any = null;

    if (diff !== 0) {
      if (!dto.postAdjustmentEntry) {
        throw new BadRequestException(
          `Book balance (৳${bank.currentBalanceBDT.toLocaleString()}) differs from bank statement balance (৳${dto.statementBalanceBDT.toLocaleString()}) by ৳${Math.abs(diff).toLocaleString()}. Enable reconciliation adjustment or post missing journal entries first.`,
        );
      }

      if (!bank.glAccountId) {
        throw new BadRequestException('Cannot post GL adjustment because this bank account has no linked GL account');
      }

      const offsetAccountId = dto.adjustmentAccountId || 'acc_6040';
      const [offsetAcc] = await this.db
        .select()
        .from(chartOfAccounts)
        .where(eq(chartOfAccounts.id, offsetAccountId))
        .limit(1);
      if (!offsetAcc) {
        throw new NotFoundException(`Adjustment GL account '${offsetAccountId}' not found`);
      }

      const absDiff = Math.abs(diff);
      const isIncrease = diff > 0;
      adjustmentEntry = await this.createJournalEntry({
        referenceType: 'manual',
        referenceId: `RECON-${bank.id}`,
        narration: `Bank Reconciliation Adjustment (${bank.accountName})${dto.notes ? `: ${dto.notes}` : ''}`,
        postedBy: 'Bank Reconciliation Desk',
        lines: isIncrease
          ? [
              { accountId: bank.glAccountId, debitBDT: absDiff, creditBDT: 0, description: 'Statement upward reconciliation' },
              { accountId: offsetAccountId, debitBDT: 0, creditBDT: absDiff, description: dto.notes || 'Reconciliation offset' },
            ]
          : [
              { accountId: offsetAccountId, debitBDT: absDiff, creditBDT: 0, description: dto.notes || 'Bank fee / reconciliation charge' },
              { accountId: bank.glAccountId, debitBDT: 0, creditBDT: absDiff, description: 'Statement downward reconciliation' },
            ],
      });
    }

    const [updated] = await this.db
      .update(bankAccounts)
      .set({
        lastReconciledAt: new Date(),
        reconciledBalanceBDT: dto.statementBalanceBDT,
        updatedAt: new Date(),
      })
      .where(eq(bankAccounts.id, id))
      .returning();

    await this.redis.del('accounting:summary');
    return {
      bankAccount: updated,
      adjustmentEntry,
      reconciledAt: updated.lastReconciledAt,
    };
  }

  /* ------------------------------------------------------------ DOUBLE-ENTRY JOURNAL ENTRIES */
  async createJournalEntry(dto: CreateJournalEntryDto) {
    if (!dto.lines || dto.lines.length < 2) {
      throw new BadRequestException('A double-entry journal entry requires at least 2 ledger lines (1 Debit, 1 Credit)');
    }

    const totalDebit = dto.lines.reduce((sum, line) => sum + (line.debitBDT || 0), 0);
    const totalCredit = dto.lines.reduce((sum, line) => sum + (line.creditBDT || 0), 0);

    if (totalDebit !== totalCredit) {
      throw new BadRequestException(
        `Double-entry is unbalanced! Total Debits (৳${totalDebit.toLocaleString()}) must equal Total Credits (৳${totalCredit.toLocaleString()}). Difference: ৳${Math.abs(totalDebit - totalCredit).toLocaleString()}`,
      );
    }

    if (totalDebit <= 0) {
      throw new BadRequestException('Total debit/credit value must be greater than zero');
    }

    for (const line of dto.lines) {
      const debit = line.debitBDT || 0;
      const credit = line.creditBDT || 0;
      if (debit < 0 || credit < 0) {
        throw new BadRequestException('Debit and credit amounts must be non-negative');
      }
      if (debit === 0 && credit === 0) {
        throw new BadRequestException(`Ledger line for account '${line.accountId}' cannot have both debit and credit equal to 0`);
      }
    }

    const entryId = `je_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const entryNumber = `JE-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}-${String(Date.now()).slice(-3)}`;

    await this.db.transaction(async (tx) => {
      // Validate all referenced GL accounts exist up front
      const accountIds = Array.from(new Set(dto.lines.map((l) => l.accountId)));
      const foundAccounts = await tx
        .select()
        .from(chartOfAccounts)
        .where(inArray(chartOfAccounts.id, accountIds));
      if (foundAccounts.length !== accountIds.length) {
        const foundSet = new Set(foundAccounts.map((a) => a.id));
        const missing = accountIds.find((id) => !foundSet.has(id));
        throw new NotFoundException(`Chart of Accounts ID '${missing}' not found`);
      }

      // Insert master Journal Entry
      await tx.insert(journalEntries).values({
        id: entryId,
        entryNumber,
        entryDate: new Date(),
        referenceType: dto.referenceType,
        referenceId: dto.referenceId || null,
        narration: dto.narration,
        totalDebitBDT: totalDebit,
        totalCreditBDT: totalCredit,
        status: 'posted',
        postedBy: dto.postedBy || 'system',
      });

      // Insert Ledger Lines & update Chart of Accounts & linked Bank balances atomically
      for (let i = 0; i < dto.lines.length; i++) {
        const line = dto.lines[i];
        const debit = line.debitBDT || 0;
        const credit = line.creditBDT || 0;

        await tx.insert(ledgerLines).values({
          id: `ll_${Date.now()}_${i + 1}_${Math.random().toString(36).slice(2, 5)}`,
          journalEntryId: entryId,
          accountId: line.accountId,
          debitBDT: debit,
          creditBDT: credit,
          description: line.description || dto.narration,
        });

        const [acc] = await tx
          .select()
          .from(chartOfAccounts)
          .where(eq(chartOfAccounts.id, line.accountId))
          .limit(1);

        if (acc) {
          const delta = acc.normalBalance === 'debit' ? debit - credit : credit - debit;
          await tx
            .update(chartOfAccounts)
            .set({ currentBalanceBDT: acc.currentBalanceBDT + delta, updatedAt: new Date() })
            .where(eq(chartOfAccounts.id, acc.id));

          const [linkedBank] = await tx
            .select()
            .from(bankAccounts)
            .where(eq(bankAccounts.glAccountId, acc.id))
            .limit(1);

          if (linkedBank) {
            await tx
              .update(bankAccounts)
              .set({ currentBalanceBDT: linkedBank.currentBalanceBDT + delta, updatedAt: new Date() })
              .where(eq(bankAccounts.id, linkedBank.id));
          }
        }
      }
    });

    await this.redis.del('accounting:summary');
    return this.findJournalEntryById(entryId);
  }

  async reverseJournalEntry(id: string, postedBy = 'Finance Controller') {
    const existing = await this.findJournalEntryById(id);
    if (existing.status === 'void') {
      throw new BadRequestException(`Journal entry '${existing.entryNumber}' has already been reversed/voided`);
    }

    const reversalLines = existing.lines.map((row: any) => ({
      accountId: row.line.accountId,
      debitBDT: row.line.creditBDT || 0,
      creditBDT: row.line.debitBDT || 0,
      description: `Reversal of ${existing.entryNumber}: ${row.line.description || existing.narration}`,
    }));

    const reversalEntry = await this.createJournalEntry({
      referenceType: existing.referenceType,
      referenceId: `REV-${existing.entryNumber}`,
      narration: `REVERSAL of ${existing.entryNumber} — ${existing.narration}`,
      postedBy,
      lines: reversalLines,
    });

    await this.db
      .update(journalEntries)
      .set({ status: 'void', updatedAt: new Date() })
      .where(eq(journalEntries.id, id));

    await this.redis.del('accounting:summary');
    return {
      voidedEntryId: id,
      reversalEntry,
    };
  }

  async findAllJournalEntries(query: {
    referenceType?: string;
    fromDate?: string;
    toDate?: string;
    limit?: number;
    offset?: number;
  }) {
    const conditions: any[] = [];
    if (query.referenceType && query.referenceType !== 'all') {
      conditions.push(eq(journalEntries.referenceType, query.referenceType));
    }
    if (query.fromDate) {
      conditions.push(gte(journalEntries.entryDate, new Date(query.fromDate)));
    }
    if (query.toDate) {
      const end = new Date(query.toDate);
      end.setHours(23, 59, 59, 999);
      conditions.push(lte(journalEntries.entryDate, end));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const entries = await this.db
      .select()
      .from(journalEntries)
      .where(whereClause)
      .orderBy(desc(journalEntries.entryDate))
      .limit(query.limit || 100)
      .offset(query.offset || 0);

    return Promise.all(
      entries.map(async (e) => {
        const lines = await this.db
          .select({
            line: ledgerLines,
            accountName: chartOfAccounts.name,
            accountCode: chartOfAccounts.code,
            accountCategory: chartOfAccounts.category,
          })
          .from(ledgerLines)
          .leftJoin(chartOfAccounts, eq(ledgerLines.accountId, chartOfAccounts.id))
          .where(eq(ledgerLines.journalEntryId, e.id));

        return {
          ...e,
          lines,
        };
      }),
    );
  }

  async findJournalEntryById(id: string) {
    const [entry] = await this.db.select().from(journalEntries).where(eq(journalEntries.id, id)).limit(1);
    if (!entry) throw new NotFoundException(`Journal entry '${id}' not found`);

    const lines = await this.db
      .select({
        line: ledgerLines,
        accountName: chartOfAccounts.name,
        accountCode: chartOfAccounts.code,
        accountCategory: chartOfAccounts.category,
      })
      .from(ledgerLines)
      .leftJoin(chartOfAccounts, eq(ledgerLines.accountId, chartOfAccounts.id))
      .where(eq(ledgerLines.journalEntryId, id));

    return {
      ...entry,
      lines,
    };
  }

  /* ------------------------------------------------------------ 1-CLICK FINANCIAL REPORTS */

  // 1. Profit & Loss Statement (P&L) with optional period filter
  async getProfitAndLossReport(query?: { fromDate?: string; toDate?: string; periodLabel?: string }) {
    const allAccounts = await this.db
      .select()
      .from(chartOfAccounts)
      .where(eq(chartOfAccounts.isActive, true))
      .orderBy(chartOfAccounts.code);

    const balanceMap = new Map<string, number>();

    if (query?.fromDate || query?.toDate) {
      const dateConds: any[] = [ne(journalEntries.status, 'void')];
      if (query.fromDate) dateConds.push(gte(journalEntries.entryDate, new Date(query.fromDate)));
      if (query.toDate) {
        const end = new Date(query.toDate);
        end.setHours(23, 59, 59, 999);
        dateConds.push(lte(journalEntries.entryDate, end));
      }

      const periodLines = await this.db
        .select({
          accountId: ledgerLines.accountId,
          debitBDT: ledgerLines.debitBDT,
          creditBDT: ledgerLines.creditBDT,
          normalBalance: chartOfAccounts.normalBalance,
        })
        .from(ledgerLines)
        .innerJoin(journalEntries, eq(ledgerLines.journalEntryId, journalEntries.id))
        .innerJoin(chartOfAccounts, eq(ledgerLines.accountId, chartOfAccounts.id))
        .where(and(...dateConds));

      for (const row of periodLines) {
        const delta = row.normalBalance === 'debit' ? row.debitBDT - row.creditBDT : row.creditBDT - row.debitBDT;
        balanceMap.set(row.accountId, (balanceMap.get(row.accountId) || 0) + delta);
      }
    } else {
      for (const acc of allAccounts) {
        balanceMap.set(acc.id, acc.currentBalanceBDT);
      }
    }

    const revenueAccounts = allAccounts
      .filter((a) => a.category === 'revenue')
      .map((a) => ({ id: a.id, code: a.code, name: a.name, amountBDT: balanceMap.get(a.id) || 0 }));
    const totalRevenueBDT = revenueAccounts.reduce((sum, a) => sum + a.amountBDT, 0);

    const cogsAccounts = allAccounts
      .filter((a) => a.category === 'expense' && a.code.startsWith('5'))
      .map((a) => ({ id: a.id, code: a.code, name: a.name, amountBDT: balanceMap.get(a.id) || 0 }));
    const totalCogsBDT = cogsAccounts.reduce((sum, a) => sum + a.amountBDT, 0);

    const grossProfitBDT = totalRevenueBDT - totalCogsBDT;
    const grossMarginPercent =
      totalRevenueBDT > 0 ? Number(((grossProfitBDT / totalRevenueBDT) * 100).toFixed(1)) : 0;

    const operatingExpenses = allAccounts
      .filter((a) => a.category === 'expense' && !a.code.startsWith('5'))
      .map((a) => ({ id: a.id, code: a.code, name: a.name, amountBDT: balanceMap.get(a.id) || 0 }));
    const totalOperatingExpensesBDT = operatingExpenses.reduce((sum, a) => sum + a.amountBDT, 0);

    const operatingIncomeBDT = grossProfitBDT - totalOperatingExpensesBDT;
    const netProfitBDT = operatingIncomeBDT;
    const netMarginPercent =
      totalRevenueBDT > 0 ? Number(((netProfitBDT / totalRevenueBDT) * 100).toFixed(1)) : 0;

    return {
      reportName: 'Statement of Profit and Loss (Income Statement)',
      currency: 'BDT',
      generatedAt: new Date(),
      period: query?.periodLabel || (query?.fromDate || query?.toDate ? `${query.fromDate || 'Start'} to ${query.toDate || 'Now'}` : 'Cumulative Live General Ledger (FY 2026)'),
      revenue: {
        items: revenueAccounts,
        totalRevenueBDT,
      },
      costOfGoodsSold: {
        items: cogsAccounts,
        totalCogsBDT,
      },
      grossProfit: {
        grossProfitBDT,
        grossMarginPercent,
      },
      operatingExpenses: {
        items: operatingExpenses,
        totalOperatingExpensesBDT,
      },
      netProfit: {
        operatingIncomeBDT,
        netProfitBDT,
        netMarginPercent,
      },
    };
  }

  // 2. Balance Sheet
  async getBalanceSheetReport() {
    const allAccounts = await this.db.select().from(chartOfAccounts).where(eq(chartOfAccounts.isActive, true));

    // Assets
    const currentAssets = allAccounts
      .filter((a) => a.category === 'asset' && a.subCategory === 'current_asset')
      .map((a) => ({ code: a.code, name: a.name, amountBDT: a.currentBalanceBDT }));
    const totalCurrentAssets = currentAssets.reduce((sum, a) => sum + a.amountBDT, 0);

    const fixedAssets = allAccounts
      .filter((a) => a.category === 'asset' && a.subCategory === 'fixed_asset')
      .map((a) => ({ code: a.code, name: a.name, amountBDT: a.currentBalanceBDT }));
    const totalFixedAssets = fixedAssets.reduce((sum, a) => sum + a.amountBDT, 0);

    const totalAssets = totalCurrentAssets + totalFixedAssets;

    // Liabilities
    const currentLiabilities = allAccounts
      .filter((a) => a.category === 'liability' && a.subCategory === 'current_liability')
      .map((a) => ({ code: a.code, name: a.name, amountBDT: a.currentBalanceBDT }));
    const totalCurrentLiabilities = currentLiabilities.reduce((sum, a) => sum + a.amountBDT, 0);

    const totalLiabilities = totalCurrentLiabilities;

    // Equity
    const pnl = await this.getProfitAndLossReport();
    const currentPeriodNetProfitBDT = pnl.netProfit.netProfitBDT;

    const equityAccounts = allAccounts
      .filter((a) => a.category === 'equity')
      .map((a) => ({ code: a.code, name: a.name, amountBDT: a.currentBalanceBDT }));
    const baseEquity = equityAccounts.reduce((sum, a) => sum + a.amountBDT, 0);
    const totalEquity = baseEquity + currentPeriodNetProfitBDT;

    const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;
    const isBalanced = Math.abs(totalAssets - totalLiabilitiesAndEquity) === 0;

    return {
      reportName: 'Statement of Financial Position (Balance Sheet)',
      currency: 'BDT',
      asOfDate: new Date(),
      assets: {
        currentAssets: {
          items: currentAssets,
          totalBDT: totalCurrentAssets,
        },
        fixedAssets: {
          items: fixedAssets,
          totalBDT: totalFixedAssets,
        },
        totalAssetsBDT: totalAssets,
      },
      liabilities: {
        currentLiabilities: {
          items: currentLiabilities,
          totalBDT: totalCurrentLiabilities,
        },
        totalLiabilitiesBDT: totalLiabilities,
      },
      equity: {
        items: equityAccounts,
        currentPeriodNetProfitBDT,
        totalEquityBDT: totalEquity,
      },
      auditVerification: {
        totalAssetsBDT: totalAssets,
        totalLiabilitiesAndEquityBDT: totalLiabilitiesAndEquity,
        differenceBDT: totalAssets - totalLiabilitiesAndEquity,
        isBalanced,
      },
    };
  }

  // 3. Trial Balance
  async getTrialBalanceReport() {
    const allAccounts = await this.db.select().from(chartOfAccounts).where(eq(chartOfAccounts.isActive, true)).orderBy(chartOfAccounts.code);

    let totalDebitBDT = 0;
    let totalCreditBDT = 0;

    const rows = allAccounts.map((acc) => {
      const isDebit = acc.normalBalance === 'debit';
      const debitBDT = isDebit ? acc.currentBalanceBDT : 0;
      const creditBDT = !isDebit ? acc.currentBalanceBDT : 0;

      totalDebitBDT += debitBDT;
      totalCreditBDT += creditBDT;

      return {
        code: acc.code,
        name: acc.name,
        category: acc.category,
        debitBDT,
        creditBDT,
      };
    });

    return {
      reportName: 'General Ledger Trial Balance',
      asOfDate: new Date(),
      currency: 'BDT',
      rows,
      totals: {
        totalDebitBDT,
        totalCreditBDT,
        differenceBDT: Math.abs(totalDebitBDT - totalCreditBDT),
        isBalanced: totalDebitBDT === totalCreditBDT,
      },
    };
  }

  // 4. Cash Flow Statement (Direct & Indirect reconciliation from live General Ledger)
  async getCashFlowStatement() {
    const banks = await this.db.select().from(bankAccounts).where(eq(bankAccounts.isActive, true));
    const endingCash = banks.reduce((sum, b) => sum + b.currentBalanceBDT, 0);

    const allAccounts = await this.db.select().from(chartOfAccounts).where(eq(chartOfAccounts.isActive, true));
    const accountMap = new Map<string, number>();
    allAccounts.forEach((a) => accountMap.set(a.id, a.currentBalanceBDT));

    const pnl = await this.getProfitAndLossReport();
    const netProfit = pnl.netProfit.netProfitBDT;

    // Non-cash / Working Capital movements from live GL balances
    const receivables = accountMap.get('acc_1300') || 0;
    const inventoryAndPrepaid =
      (accountMap.get('acc_1200') || 0) + (accountMap.get('acc_1210') || 0) + (accountMap.get('acc_1400') || 0);
    const totalPayablesAndReserves = allAccounts
      .filter((a) => a.category === 'liability')
      .reduce((sum, a) => sum + a.currentBalanceBDT, 0);

    // Increase in Receivables/Inventory consumes cash; increase in Payables retains cash
    const workingCapitalAdjustments = totalPayablesAndReserves - receivables - inventoryAndPrepaid;
    const cashFromOperations = netProfit + workingCapitalAdjustments;

    // Investing Cash Flow: Fixed Asset acquisitions (e.g. Diagnostic Equipment acc_1500+)
    const fixedAssetsTotal = allAccounts
      .filter((a) => a.category === 'asset' && a.subCategory === 'fixed_asset')
      .reduce((sum, a) => sum + a.currentBalanceBDT, 0);
    const cashFromInvesting = -fixedAssetsTotal;

    // Financing Cash Flow: Paid-in Capital + Retained Equity (excl. current net profit)
    const equityCapital = allAccounts
      .filter((a) => a.category === 'equity')
      .reduce((sum, a) => sum + a.currentBalanceBDT, 0);
    const cashFromFinancing = equityCapital;

    const netChangeInCash = cashFromOperations + cashFromInvesting + cashFromFinancing;
    const beginningCash = endingCash - netChangeInCash;

    return {
      reportName: 'Statement of Cash Flows',
      currency: 'BDT',
      generatedAt: new Date(),
      operatingActivities: {
        netProfitBDT: netProfit,
        depreciationAddBackBDT: 0,
        workingCapitalChangeBDT: workingCapitalAdjustments,
        receivablesImpactBDT: -receivables,
        inventoryImpactBDT: -inventoryAndPrepaid,
        payablesImpactBDT: totalPayablesAndReserves,
        netCashFromOperationsBDT: cashFromOperations,
      },
      investingActivities: {
        capitalExpendituresBDT: cashFromInvesting,
        netCashFromInvestingBDT: cashFromInvesting,
      },
      financingActivities: {
        equityContributionsBDT: cashFromFinancing,
        netCashFromFinancingBDT: cashFromFinancing,
      },
      cashSummary: {
        beginningCashAndBankBDT: beginningCash,
        netChangeInCashBDT: netChangeInCash,
        endingCashAndBankBDT: endingCash,
      },
    };
  }

  // 5. Bangladesh VAT & Tax Report
  async getTaxVatReport() {
    const [vatAccount] = await this.db.select().from(chartOfAccounts).where(eq(chartOfAccounts.id, 'acc_2040')).limit(1);
    const taxes = await this.db.select().from(taxSettings).orderBy(taxSettings.taxName);
    const activeTaxes = taxes.filter((t) => t.isActive);

    const vatRule = activeTaxes.find((t) => t.taxType === 'vat');
    const vatRatePercent = vatRule ? Number(vatRule.ratePercent) : 5.0;

    const pnl = await this.getProfitAndLossReport();
    const taxableSales = pnl.revenue.totalRevenueBDT;
    const outputVatCalculated = Math.round(taxableSales * (vatRatePercent / 100));

    const taxableImports = pnl.costOfGoodsSold.totalCogsBDT;
    const aitRule = activeTaxes.find((t) => t.taxType === 'ait' && t.isRecoverable);
    const aitRatePercent = aitRule ? Number(aitRule.ratePercent) : 3.0;
    const inputVatRebate = Math.round(taxableImports * (aitRatePercent / 100));

    return {
      reportName: 'Bangladesh NBR VAT & Tax Compliance Summary',
      currency: 'BDT',
      asOfDate: new Date(),
      applicableTaxRules: taxes,
      vatSummary: {
        taxableSuppliesBDT: taxableSales,
        standardVatRate: `${vatRatePercent.toFixed(2)}%`,
        outputVatPayableBDT: outputVatCalculated,
        allowableInputTaxRebateBDT: inputVatRebate,
        netVatPayableToNBR_BDT: vatAccount ? vatAccount.currentBalanceBDT : Math.max(0, outputVatCalculated - inputVatRebate),
      },
      complianceNotes: [
        'Electronic VAT Challan Mushak-6.3 issued for all retail and wholesale supplies.',
        'Withholding Tax (AIT) deposited via Bangladesh Bank Treasury Challan.',
        'VAT liability recorded in General Ledger Account 2040 (Bangladesh VAT Payable).',
      ],
    };
  }

  /* ------------------------------------------------------------ TAX & VAT SETTINGS CRUD */
  async getTaxSettings() {
    return this.db.select().from(taxSettings).orderBy(taxSettings.taxName);
  }

  async createTaxSetting(dto: CreateTaxSettingDto) {
    const id = `tax_${Date.now()}`;
    const [created] = await this.db
      .insert(taxSettings)
      .values({
        id,
        taxName: dto.taxName,
        ratePercent: String(dto.ratePercent),
        taxType: dto.taxType,
        isRecoverable: Boolean(dto.isRecoverable),
        appliesTo: dto.appliesTo || 'all',
        isActive: true,
      })
      .returning();
    await this.redis.del('accounting:summary');
    return created;
  }

  async updateTaxSetting(id: string, dto: UpdateTaxSettingDto) {
    const [existing] = await this.db.select().from(taxSettings).where(eq(taxSettings.id, id)).limit(1);
    if (!existing) throw new NotFoundException(`Tax setting '${id}' not found`);

    const [updated] = await this.db
      .update(taxSettings)
      .set({
        ...(dto.taxName !== undefined ? { taxName: dto.taxName } : {}),
        ...(dto.ratePercent !== undefined ? { ratePercent: String(dto.ratePercent) } : {}),
        ...(dto.isRecoverable !== undefined ? { isRecoverable: dto.isRecoverable } : {}),
        ...(dto.appliesTo !== undefined ? { appliesTo: dto.appliesTo } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      })
      .where(eq(taxSettings.id, id))
      .returning();
    await this.redis.del('accounting:summary');
    return updated;
  }
}
