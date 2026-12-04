import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  posSessions,
  posSales,
  tradeInAppraisals,
  tradeInModels,
  productPriceHistory,
  deviceUnits,
  products,
  warrantyRecords,
  stockLocations,
} from '../database/schema';
import { eq, desc, and, or, sql } from 'drizzle-orm';
import { AccountingService } from '../accounting/accounting.service';
import { GrowthService } from '../growth/growth.service';
import { RedisService } from '../redis/redis.service';
import { OpenPosSessionDto, ClosePosSessionDto, CreatePosSaleDto } from './dto/pos.dto';
import { CreateTradeInAppraisalDto, UpdatePriceDto } from './dto/trade-in.dto';

@Injectable()
export class RetailService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly accountingService: AccountingService,
    private readonly growthService: GrowthService,
    private readonly redis: RedisService,
  ) {}

  /* =========================================================================
     1. POS SESSIONS (Cash Drawer Management & Reconciliation)
     ========================================================================= */

  async getSessions(status?: string) {
    if (status) {
      return this.db
        .select()
        .from(posSessions)
        .where(eq(posSessions.status, status))
        .orderBy(desc(posSessions.openedAt));
    }
    return this.db.select().from(posSessions).orderBy(desc(posSessions.openedAt));
  }

  async getSessionById(id: string) {
    const [session] = await this.db.select().from(posSessions).where(eq(posSessions.id, id)).limit(1);
    if (!session) {
      throw new NotFoundException(`POS Session with ID '${id}' not found`);
    }

    const sales = await this.db
      .select()
      .from(posSales)
      .where(eq(posSales.sessionId, id))
      .orderBy(desc(posSales.createdAt));

    return {
      ...session,
      sales,
    };
  }

  async openSession(dto: OpenPosSessionDto) {
    // Check if location exists
    const [location] = await this.db
      .select()
      .from(stockLocations)
      .where(eq(stockLocations.id, dto.locationId))
      .limit(1);

    if (!location) {
      throw new NotFoundException(`Stock location '${dto.locationId}' not found`);
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(100 + Math.random() * 900);
    const sessionNumber = `POS-${dto.locationId.replace('loc_', '').toUpperCase()}-${dateStr}-${rand}`;
    const id = `pos_sess_${Date.now()}`;

    const [created] = await this.db
      .insert(posSessions)
      .values({
        id,
        sessionNumber,
        locationId: dto.locationId,
        cashierId: dto.cashierId,
        cashierName: dto.cashierName,
        openingCashBDT: dto.openingCashBDT,
        closingCashBDT: null,
        totalSalesBDT: 0,
        totalTransactions: 0,
        status: 'open',
        openedAt: new Date(),
      })
      .returning();

    return created;
  }

  async closeSession(id: string, dto: ClosePosSessionDto) {
    const [session] = await this.db.select().from(posSessions).where(eq(posSessions.id, id)).limit(1);
    if (!session) {
      throw new NotFoundException(`POS Session '${id}' not found`);
    }

    if (session.status === 'closed') {
      throw new BadRequestException(`POS Session '${session.sessionNumber}' is already closed`);
    }

    const expectedCashInDrawer = session.openingCashBDT + session.totalSalesBDT;
    const varianceBDT = dto.closingCashBDT - expectedCashInDrawer;

    const [updated] = await this.db
      .update(posSessions)
      .set({
        closingCashBDT: dto.closingCashBDT,
        status: 'closed',
        closedAt: new Date(),
      })
      .where(eq(posSessions.id, id))
      .returning();

    return {
      session: updated,
      reconciliation: {
        openingCashBDT: session.openingCashBDT,
        totalSalesBDT: session.totalSalesBDT,
        expectedCashBDT: expectedCashInDrawer,
        actualCountedCashBDT: dto.closingCashBDT,
        varianceBDT,
        status: varianceBDT === 0 ? 'balanced' : varianceBDT > 0 ? 'surplus' : 'shortage',
      },
    };
  }

  /* =========================================================================
     2. RETAIL POS CHECKOUT & INSTANT SALE (Section 6)
     ========================================================================= */

  async getSales(limit = 100) {
    const list = await this.db
      .select()
      .from(posSales)
      .orderBy(desc(posSales.createdAt))
      .limit(limit);

    return list.map((s) => ({
      ...s,
      invoiceNo: s.invoiceNumber,
      soldAt: s.createdAt ? new Date(s.createdAt).toISOString().slice(0, 16).replace('T', ' ') : '2026-10-28 13:27',
      salePrice: s.subtotalBDT,
      discountApplied: s.discountBDT,
      finalPaid: s.totalBDT,
      paymentMode: s.paymentMethod === 'card' ? 'Card' : s.paymentMethod === 'cash' ? 'Cash' : s.paymentMethod === 'bkash' ? 'bKash' : s.paymentMethod === 'nagad' ? 'Nagad' : 'Card',
      warrantyMonths: 12,
      cashierName: 'Showroom Cashier',
      hubLocation: 'Reneoo Central Hub (Dhanmondi)',
      imei: s.serialNumber,
    }));
  }

  async checkout(dto: CreatePosSaleDto) {
    // 1. Verify active POS session or auto-fallback to open register session
    let session = dto.sessionId
      ? (await this.db.select().from(posSessions).where(eq(posSessions.id, dto.sessionId)).limit(1))[0]
      : null;

    if (!session || session.status !== 'open') {
      const [anyOpen] = await this.db
        .select()
        .from(posSessions)
        .where(eq(posSessions.status, 'open'))
        .orderBy(desc(posSessions.openedAt))
        .limit(1);

      if (anyOpen) {
        session = anyOpen;
      } else {
        session = await this.openSession({
          locationId: dto.locationId || 'loc_hub_dhanmondi',
          cashierId: dto.cashierId || 'usr_admin_1',
          cashierName: 'Showroom Cashier',
          openingCashBDT: 15000,
        });
      }
    }

    // 2. Scan hardware Serial / IMEI / ID
    const searchVal = (dto.barcodeOrSerial || '').trim();
    const [unit] = await this.db
      .select()
      .from(deviceUnits)
      .where(
        or(
          eq(deviceUnits.serialNumber, searchVal),
          eq(deviceUnits.imei1, searchVal),
          eq(deviceUnits.id, searchVal),
          sql`LOWER(${deviceUnits.serialNumber}) = LOWER(${searchVal})`,
          sql`LOWER(${deviceUnits.imei1}) = LOWER(${searchVal})`,
        ),
      )
      .limit(1);

    if (!unit) {
      throw new NotFoundException(`Device with serial/barcode '${dto.barcodeOrSerial}' not found in inventory`);
    }

    if (unit.status !== 'in_stock') {
      throw new BadRequestException(`Device ${unit.serialNumber} is currently '${unit.status}' (not in stock for retail sale)`);
    }

    // 3. Calculate pricing & discounts
    const subtotal = unit.retailPrice > 0 ? unit.retailPrice : 110000;
    const discount = dto.discountBDT || 0;

    let pointsRedeemedBDT = 0;
    if (dto.loyaltyPointsToRedeem && dto.loyaltyPointsToRedeem > 0 && dto.customerId) {
      try {
        const redemption = await this.growthService.redeemPoints({
          userId: dto.customerId,
          pointsToRedeem: dto.loyaltyPointsToRedeem,
        });
        pointsRedeemedBDT = redemption.discountAmountBDT;
      } catch (err) {
        throw new BadRequestException(`Loyalty point redemption failed: ${err.message}`);
      }
    }

    const taxableAmount = Math.max(0, subtotal - discount - pointsRedeemedBDT);
    const vat = dto.vatBDT !== undefined ? dto.vatBDT : Math.round(taxableAmount * 0.05); // 5% VAT Bangladesh NBR
    const totalBDT = taxableAmount + vat;

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `INV-${dateStr}-POS-${rand}`;
    const saleId = `pos_sale_${Date.now()}`;

    // 4. Mark unit as SOLD in Device Units
    await this.db
      .update(deviceUnits)
      .set({
        status: 'sold',
        soldAt: new Date(),
        soldToCustomerId: dto.customerId || null,
      })
      .where(eq(deviceUnits.id, unit.id));

    // 5. Auto-activate 12-month Warranty Record
    let warrantyId = `warr_${Date.now()}`;
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);

    const [existingWarr] = await this.db
      .select()
      .from(warrantyRecords)
      .where(eq(warrantyRecords.serialNumber, unit.serialNumber))
      .limit(1);

    if (existingWarr) {
      warrantyId = existingWarr.id;
      await this.db
        .update(warrantyRecords)
        .set({
          deviceUnitId: unit.id,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          customerId: dto.customerId || null,
          startDate: new Date(),
          expiryDate,
          status: 'active',
          updatedAt: new Date(),
        })
        .where(eq(warrantyRecords.id, existingWarr.id));
    } else {
      await this.db
        .insert(warrantyRecords)
        .values({
          id: warrantyId,
          deviceUnitId: unit.id,
          serialNumber: unit.serialNumber,
          productId: unit.productId,
          modelName: unit.modelName,
          orderId: null,
          customerId: dto.customerId || null,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          warrantyMonths: 12,
          startDate: new Date(),
          expiryDate,
          status: 'active',
          claimsCount: 0,
          totalClaimsValueBDT: 0,
        });
    }

    // 6. Double-Entry GL Journal Entry to Accounting
    const debitAccount = dto.paymentMethod === 'cash' ? 'acc_1010' : 'acc_1020'; // Cash Drawer vs Commercial Bank
    const revenueAmount = taxableAmount;
    const vatAmount = vat;

    let journalEntryId: string | null = null;
    try {
      const je = await this.accountingService.createJournalEntry({
        referenceType: 'sale_retail',
        referenceId: invoiceNumber,
        narration: `Retail POS Sale ${invoiceNumber} - ${unit.modelName} (SN: ${unit.serialNumber}) via ${dto.paymentMethod.toUpperCase()}`,
        postedBy: 'pos_cashier',
        lines: [
          {
            accountId: debitAccount,
            debitBDT: totalBDT,
            creditBDT: 0,
            description: `Payment received via ${dto.paymentMethod}`,
          },
          {
            accountId: 'acc_4010', // Retail Sales Revenue
            debitBDT: 0,
            creditBDT: revenueAmount,
            description: `Retail Revenue for ${unit.modelName}`,
          },
          ...(vatAmount > 0
            ? [
                {
                  accountId: 'acc_2040', // VAT Output Tax Payable
                  debitBDT: 0,
                  creditBDT: vatAmount,
                  description: `5% Bangladesh NBR Output VAT`,
                },
              ]
            : []),
        ],
      });
      journalEntryId = je.id;
    } catch (err) {
      console.warn('Accounting auto-posting warning (non-blocking):', err.message);
    }

    // 7. Award Loyalty Points if customer ID provided
    let pointsAwarded = 0;
    if (dto.customerId) {
      try {
        const earnResult = await this.growthService.earnPointsForOrder({
          userId: dto.customerId,
          orderTotalBDT: totalBDT,
          orderId: invoiceNumber,
        });
        pointsAwarded = Math.floor(totalBDT / 100);
      } catch (err) {
        console.warn('Loyalty points earning warning (non-blocking):', err.message);
      }
    }

    // 8. Create POS Sale Record
    const [sale] = await this.db
      .insert(posSales)
      .values({
        id: saleId,
        invoiceNumber,
        sessionId: dto.sessionId,
        locationId: dto.locationId,
        cashierId: dto.cashierId,
        customerId: dto.customerId || null,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        modelName: unit.modelName,
        serialNumber: unit.serialNumber,
        deviceUnitId: unit.id,
        subtotalBDT: subtotal,
        discountBDT: discount + pointsRedeemedBDT,
        loyaltyPointsRedeemed: dto.loyaltyPointsToRedeem || 0,
        vatBDT: vat,
        totalBDT,
        paymentMethod: dto.paymentMethod,
        paymentReference: dto.paymentReference || null,
        warrantyRecordId: warrantyId,
        journalEntryId,
        createdAt: new Date(),
      })
      .returning();

    // 9. Update Session Totals
    await this.db
      .update(posSessions)
      .set({
        totalSalesBDT: session.totalSalesBDT + totalBDT,
        totalTransactions: session.totalTransactions + 1,
      })
      .where(eq(posSessions.id, dto.sessionId));

    return {
      sale,
      device: {
        id: unit.id,
        modelName: unit.modelName,
        serialNumber: unit.serialNumber,
        grade: unit.grade,
        batteryHealth: unit.batteryHealth,
      },
      warranty: {
        id: warrantyId,
        warrantyMonths: 12,
        expiryDate,
      },
      accounting: {
        journalEntryId,
        debitAccount,
        totalBDT,
      },
      loyalty: {
        pointsRedeemed: dto.loyaltyPointsToRedeem || 0,
        pointsAwarded,
      },
    };
  }

  /* =========================================================================
     3. 6-POINT HARDWARE TRADE-IN INSPECTION CHECKLIST (Section 6.2)
     ========================================================================= */

  async appraiseTradeIn(dto: CreateTradeInAppraisalDto) {
    // 1. Determine baseline benchmark valuation from live trade_in_models catalog first, then fallback
    let baseMSRP = 45000;
    const model = dto.modelName.toLowerCase().trim();
    const catalogRows = await this.db.select().from(tradeInModels);
    const catalogMatch = catalogRows.find(
      (m) => m.isActive !== false && (m.name.toLowerCase() === model || model.includes(m.name.toLowerCase()) || m.name.toLowerCase().includes(model)),
    );
    if (catalogMatch) {
      const variants = Array.isArray(catalogMatch.variants) ? (catalogMatch.variants as Array<{ label?: string; add?: number }>) : [];
      const storageNorm = (dto.storage || '').toLowerCase().replace(/\s+/g, '');
      const variantMatch = variants.find(
        (v) => (v.label || '').toLowerCase().replace(/\s+/g, '') === storageNorm,
      );
      baseMSRP = Number(catalogMatch.basePrice || 45000) + Number(variantMatch?.add || 0);
    } else if (model.includes('15 pro max')) baseMSRP = 135000;
    else if (model.includes('15 pro')) baseMSRP = 112000;
    else if (model.includes('15')) baseMSRP = 85000;
    else if (model.includes('14 pro max')) baseMSRP = 98000;
    else if (model.includes('14 pro')) baseMSRP = 82000;
    else if (model.includes('14')) baseMSRP = 65000;
    else if (model.includes('13 pro max')) baseMSRP = 75000;
    else if (model.includes('13')) baseMSRP = 50000;
    else if (model.includes('macbook pro')) baseMSRP = 140000;
    else if (model.includes('macbook air')) baseMSRP = 95000;
    else if (model.includes('ipad pro')) baseMSRP = 80000;
    else if (model.includes('watch')) baseMSRP = 32000;

    // 2. Multipliers from the 6-point checklist
    let screenMult = 1.0;
    if (dto.screenCondition === 'minor_scratches') screenMult = 0.92;
    else if (dto.screenCondition === 'deep_scratches') screenMult = 0.78;
    else if (dto.screenCondition === 'cracked') screenMult = 0.45;

    let batteryMult = 1.0;
    if (dto.batteryHealthPercent >= 90) batteryMult = 1.0;
    else if (dto.batteryHealthPercent >= 85) batteryMult = 0.94;
    else if (dto.batteryHealthPercent >= 80) batteryMult = 0.88;
    else batteryMult = 0.75;

    let bodyMult = 1.0;
    if (dto.bodyCondition === 'light_wear') bodyMult = 0.94;
    else if (dto.bodyCondition === 'dents_scuffs') bodyMult = 0.80;
    else if (dto.bodyCondition === 'bent') bodyMult = 0.40;

    // iCloud unlocked check
    const icloudMult = dto.icloudUnlocked ? 1.0 : 0.0;

    let partsMult = 1.0;
    if (dto.genuinePartsStatus === 'battery_replaced') partsMult = 0.92;
    else if (dto.genuinePartsStatus === 'screen_replaced') partsMult = 0.85;
    else if (dto.genuinePartsStatus === 'unknown') partsMult = 0.78;

    let accessoriesMult = 0.95;
    if (dto.boxAndAccessories === 'full_box_and_cable') accessoriesMult = 1.05;
    else if (dto.boxAndAccessories === 'cable_only') accessoriesMult = 1.0;

    const systemSuggestedValueBDT = Math.round(
      baseMSRP * screenMult * batteryMult * bodyMult * icloudMult * partsMult * accessoriesMult,
    );

    const finalValuationBDT =
      dto.staffAdjustedValueBDT !== undefined && dto.staffAdjustedValueBDT > 0
        ? dto.staffAdjustedValueBDT
        : systemSuggestedValueBDT;

    const randNum = Math.floor(1000 + Math.random() * 9000);
    const appraisalNumber = `TRD-2026-${randNum}`;
    const id = `trd_appraisal_${Date.now()}`;
    const voucherCode =
      dto.payoutMode === 'store_credit_voucher' || !dto.payoutMode
        ? `VOUCH-TRD-${Math.floor(100000 + Math.random() * 900000)}`
        : null;

    const [created] = await this.db
      .insert(tradeInAppraisals)
      .values({
        id,
        appraisalNumber,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        deviceCategory: dto.deviceCategory,
        modelName: dto.modelName,
        serialNumberOrImei: dto.serialNumberOrImei || null,
        storage: dto.storage,
        screenCondition: dto.screenCondition,
        batteryHealthPercent: dto.batteryHealthPercent,
        bodyCondition: dto.bodyCondition,
        icloudUnlocked: dto.icloudUnlocked,
        genuinePartsStatus: dto.genuinePartsStatus,
        boxAndAccessories: dto.boxAndAccessories,
        systemSuggestedValueBDT,
        staffAdjustedValueBDT: finalValuationBDT,
        status: dto.icloudUnlocked ? 'accepted' : 'rejected',
        payoutMode: dto.payoutMode || 'store_credit_voucher',
        voucherCode,
        inspectedBy: dto.inspectedBy,
        createdAt: new Date(),
      })
      .returning();

    return {
      appraisal: created,
      checklistAnalysis: {
        baseMSRP,
        multipliers: {
          screenCondition: screenMult,
          batteryHealth: batteryMult,
          bodyCondition: bodyMult,
          icloudUnlocked: icloudMult,
          genuineParts: partsMult,
          boxAccessories: accessoriesMult,
        },
        calculatedSuggestedBDT: systemSuggestedValueBDT,
        finalAcceptedBDT: finalValuationBDT,
        voucherGenerated: voucherCode,
      },
    };
  }

  async getTradeInAppraisals() {
    return this.db.select().from(tradeInAppraisals).orderBy(desc(tradeInAppraisals.createdAt));
  }

  async updateTradeInAppraisal(
    id: string,
    payload: { status?: string; staffAdjustedValueBDT?: number; payoutMode?: string },
  ) {
    const [existing] = await this.db
      .select()
      .from(tradeInAppraisals)
      .where(eq(tradeInAppraisals.id, id))
      .limit(1);
    if (!existing) {
      throw new NotFoundException(`Trade-in appraisal '${id}' not found`);
    }
    const [updated] = await this.db
      .update(tradeInAppraisals)
      .set({
        ...(payload.status !== undefined ? { status: payload.status } : {}),
        ...(payload.staffAdjustedValueBDT !== undefined
          ? { staffAdjustedValueBDT: Number(payload.staffAdjustedValueBDT) }
          : {}),
        ...(payload.payoutMode !== undefined ? { payoutMode: payload.payoutMode } : {}),
      })
      .where(eq(tradeInAppraisals.id, id))
      .returning();
    return updated;
  }

  async deleteTradeInAppraisal(id: string) {
    const [existing] = await this.db
      .select()
      .from(tradeInAppraisals)
      .where(eq(tradeInAppraisals.id, id))
      .limit(1);
    if (!existing) {
      throw new NotFoundException(`Trade-in appraisal '${id}' not found`);
    }
    await this.db.delete(tradeInAppraisals).where(eq(tradeInAppraisals.id, id));
    return { deleted: true, id };
  }

  /* =========================================================================
     4. PRODUCT PRICE HISTORY TRACKING & DYNAMIC ADJUSTMENTS (Section 6.4)
     ========================================================================= */

  async updatePrice(dto: UpdatePriceDto) {
    const [product] = await this.db.select().from(products).where(eq(products.id, dto.productId)).limit(1);
    if (!product) {
      throw new NotFoundException(`Product with ID '${dto.productId}' not found`);
    }

    const oldPriceBDT = product.price;
    const newPriceBDT = dto.newPriceBDT;
    const changePercentage = parseFloat((((newPriceBDT - oldPriceBDT) / oldPriceBDT) * 100).toFixed(2));
    const changeType = newPriceBDT < oldPriceBDT ? 'drop' : 'increase';

    // 1. Update product price in catalog
    const [updatedProduct] = await this.db
      .update(products)
      .set({
        price: newPriceBDT,
        updatedAt: new Date(),
      })
      .where(eq(products.id, dto.productId))
      .returning();

    // 2. Record historical audit trail
    const id = `pph_${Date.now()}`;
    const [historyEntry] = await this.db
      .insert(productPriceHistory)
      .values({
        id,
        productId: dto.productId,
        modelName: product.name,
        oldPriceBDT,
        newPriceBDT,
        changePercentage: changePercentage.toString(),
        changeType,
        reason: dto.reason,
        changedBy: dto.changedBy || 'Operations Manager',
        createdAt: new Date(),
      })
      .returning();

    return {
      historyEntry,
      product: updatedProduct,
      summary: {
        modelName: product.name,
        oldPriceBDT,
        newPriceBDT,
        changePercentage: `${changePercentage}%`,
        direction: changeType,
      },
    };
  }

  async getPriceHistory(productId?: string) {
    if (productId) {
      return this.db
        .select()
        .from(productPriceHistory)
        .where(eq(productPriceHistory.productId, productId))
        .orderBy(desc(productPriceHistory.createdAt));
    }
    return this.db.select().from(productPriceHistory).orderBy(desc(productPriceHistory.createdAt));
  }
}
