import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { paymentTransactions, orders } from '../database/schema';
import { eq, desc } from 'drizzle-orm';
import { AccountingService } from '../accounting/accounting.service';
import { RedisService } from '../redis/redis.service';
import { InitiatePaymentDto, PaymentWebhookDto, CalculateEmiDto } from './dto/payment.dto';

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly accountingService: AccountingService,
    private readonly redis: RedisService,
  ) {}

  /* =========================================================================
     1. PAYMENT INITIATION (bKash / Nagad / SSLCommerz / 0% Card EMI)
     ========================================================================= */

  async initiatePayment(dto: InitiatePaymentDto) {
    const [order] = await this.db.select().from(orders).where(eq(orders.id, dto.orderId)).limit(1);
    if (!order) {
      throw new NotFoundException(`Order with ID '${dto.orderId}' not found`);
    }

    const randId = Math.floor(1000 + Math.random() * 9000);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const transactionNumber = `TXN-${dto.gateway.toUpperCase()}-${dateStr}-${randId}`;
    const id = `pay_tx_${Date.now()}`;
    const gatewayPaymentId = `GW-${dto.gateway.toUpperCase()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    // Simulated sandbox gateway URL for customer redirection
    const redirectUrl = `https://sandbox.payment.${dto.gateway}.com.bd/checkout?paymentID=${gatewayPaymentId}&amount=${dto.amountBDT}&order=${dto.orderId}`;

    const [created] = await this.db
      .insert(paymentTransactions)
      .values({
        id,
        transactionNumber,
        gateway: dto.gateway,
        orderId: dto.orderId,
        amountBDT: dto.amountBDT,
        status: 'initiated',
        gatewayPaymentId,
        gatewayTrxId: null,
        customerPhone: dto.customerPhone || order.customerPhone,
        emiTenureMonths: dto.emiTenureMonths || 0,
        journalEntryId: null,
        callbackData: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return {
      payment: created,
      gateway: dto.gateway,
      redirectUrl,
      gatewayPaymentId,
      expiresInSeconds: 900,
    };
  }

  /* =========================================================================
     2. IPN WEBHOOK CALLBACK & AUTOMATIC GL ACCOUNTING
     ========================================================================= */

  async handleWebhook(dto: PaymentWebhookDto) {
    // Find transaction by gatewayPaymentId or orderId
    const [tx] = await this.db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.gatewayPaymentId, dto.gatewayPaymentId))
      .limit(1);

    if (!tx) {
      throw new NotFoundException(`Payment transaction with Gateway ID '${dto.gatewayPaymentId}' not found`);
    }

    const isSuccess = dto.status === 'Completed';
    const finalStatus = isSuccess ? 'completed' : 'failed';
    const trxId = dto.gatewayTrxId || `TRX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    let journalEntryId: string | null = null;

    if (isSuccess) {
      // 1. Mark Order as Paid
      if (tx.orderId) {
        await this.db
          .update(orders)
          .set({
            paymentStatus: 'Paid',
            transactionId: trxId,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, tx.orderId));
      }

      // 2. Determine Receiving General Ledger Account
      let debitAccount = 'acc_1020'; // Commercial Bank
      if (dto.gateway === 'bkash') debitAccount = 'acc_1030'; // bKash Merchant Gateway Wallet
      else if (dto.gateway === 'nagad') debitAccount = 'acc_1040'; // Nagad Merchant Wallet

      // 3. Auto-post balanced double-entry GL journal entry to Accounting
      try {
        const je = await this.accountingService.createJournalEntry({
          referenceType: 'sale_retail',
          referenceId: trxId,
          narration: `MFS Payment Gateway Settled: ${dto.gateway.toUpperCase()} TrxID: ${trxId} for Order ${tx.orderId}`,
          postedBy: `${dto.gateway}_gateway_ipn`,
          lines: [
            {
              accountId: debitAccount,
              debitBDT: tx.amountBDT,
              creditBDT: 0,
              description: `MFS funds received via ${dto.gateway.toUpperCase()}`,
            },
            {
              accountId: 'acc_4010', // Retail Sales Revenue
              debitBDT: 0,
              creditBDT: tx.amountBDT,
              description: `Sales revenue settlement for Order ${tx.orderId}`,
            },
          ],
        });
        journalEntryId = je.id;
      } catch (err) {
        console.warn('Payment IPN GL posting warning:', err.message);
      }
    }

    // Update Transaction Record
    const [updated] = await this.db
      .update(paymentTransactions)
      .set({
        status: finalStatus,
        gatewayTrxId: isSuccess ? trxId : null,
        journalEntryId,
        callbackData: dto.rawPayload || { receivedAt: new Date().toISOString() },
        updatedAt: new Date(),
      })
      .where(eq(paymentTransactions.id, tx.id))
      .returning();

    return {
      success: isSuccess,
      transaction: updated,
      orderId: tx.orderId,
      reconciliation: {
        status: finalStatus,
        journalEntryId,
        trxId,
      },
    };
  }

  /* =========================================================================
     3. 0% EMI INSTALLMENT CALCULATOR (Section 14)
     ========================================================================= */

  calculateEmi(dto: CalculateEmiDto) {
    const partnerBanks = [
      { bankName: 'Eastern Bank Ltd (EBL)', cardTypes: ['Visa', 'Mastercard'] },
      { bankName: 'The City Bank Ltd', cardTypes: ['AMEX', 'Visa'] },
      { bankName: 'Standard Chartered Bank (SCB)', cardTypes: ['Visa', 'Mastercard'] },
      { bankName: 'BRAC Bank Ltd', cardTypes: ['Visa', 'Mastercard'] },
    ];

    const tenures = [3, 6, 9, 12];
    const plans = tenures.map((months) => {
      const monthlyInstallment = Math.round(dto.amountBDT / months);
      return {
        tenureMonths: months,
        monthlyInstallmentBDT: monthlyInstallment,
        totalPayableBDT: dto.amountBDT,
        interestRatePercent: 0,
        processingFeeBDT: 0,
        eligibleBanks: partnerBanks.map((b) => b.bankName),
      };
    });

    return {
      productAmountBDT: dto.amountBDT,
      tenurePlans: plans,
      selectedPlan: dto.tenureMonths
        ? plans.find((p) => p.tenureMonths === dto.tenureMonths)
        : plans.find((p) => p.tenureMonths === 6),
      partnerBanks,
    };
  }

  async getTransactions(gateway?: string) {
    if (gateway) {
      return this.db
        .select()
        .from(paymentTransactions)
        .where(eq(paymentTransactions.gateway, gateway))
        .orderBy(desc(paymentTransactions.createdAt));
    }
    return this.db.select().from(paymentTransactions).orderBy(desc(paymentTransactions.createdAt));
  }
}
