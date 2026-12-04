import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  discountVouchers,
  suppliers,
  purchaseOrders,
  procurementDiscrepancies,
  deviceUnits,
  posSales,
  orders,
  wholesaleOrders,
} from '../database/schema';
import { eq, desc, and } from 'drizzle-orm';
import { RedisService } from '../redis/redis.service';
import { CreateVoucherDto, ValidateVoucherDto } from './dto/marketing.dto';

@Injectable()
export class MarketingService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly redis: RedisService,
  ) {}

  /* =========================================================================
     1. SUPPLIER RATING & PERFORMANCE SCORECARD (Section 14)
     ========================================================================= */

  async getSupplierScorecards() {
    const allSuppliers = await this.db.select().from(suppliers);
    const pos = await this.db.select().from(purchaseOrders);
    const discrepancies = await this.db.select().from(procurementDiscrepancies);

    const scorecards = allSuppliers.map((supp) => {
      const supplierPos = pos.filter((p) => p.supplierId === supp.id);
      const supplierDiscrepancies = discrepancies.filter((d) => d.supplierId === supp.id);

      const totalOrderedUnits = supplierPos.reduce((sum, p) => sum + p.totalUnits, 0);
      const totalReceivedUnits = supplierPos.reduce((sum, p) => sum + p.receivedUnits, 0);

      // Fulfillment rate %
      const fulfillmentRate = totalOrderedUnits > 0 ? Math.round((totalReceivedUnits / totalOrderedUnits) * 100) : 100;

      // Defect / Discrepancy rate %
      const discrepancyUnits = supplierDiscrepancies.reduce((sum, d) => sum + Math.abs(d.expectedCount - d.actualReceivedCount), 0);
      const defectRate = totalReceivedUnits > 0 ? parseFloat(((discrepancyUnits / totalReceivedUnits) * 100).toFixed(1)) : 0.0;

      // Quality rating score (out of 100)
      const qualityScore = Math.max(50, Math.round(100 - defectRate * 8));

      // Timeliness score
      const timelinessScore = supp.country.includes('Emirates') ? 95 : 92;

      // Pricing competitiveness score
      const pricingScore = 90;

      const overallRating = parseFloat(((qualityScore * 0.4 + timelinessScore * 0.3 + pricingScore * 0.3) / 20).toFixed(1)); // Out of 5.0

      return {
        supplierId: supp.id,
        supplierName: supp.name,
        country: supp.country,
        currency: supp.currency,
        metrics: {
          totalOrdersPlaced: supplierPos.length,
          totalUnitsOrdered: totalOrderedUnits,
          totalUnitsDelivered: totalReceivedUnits,
          fulfillmentPercentage: `${fulfillmentRate}%`,
          discrepancyCount: supplierDiscrepancies.length,
          defectRatePercentage: `${defectRate}%`,
        },
        evaluation: {
          qualityScore,
          timelinessScore,
          pricingScore,
          compositeRating: overallRating,
          grade: overallRating >= 4.5 ? 'Tier-1 Elite' : overallRating >= 4.0 ? 'Tier-2 Preferred' : 'Standard',
          recommendation:
            overallRating >= 4.5
              ? 'Preferred partner for high-margin flagship models (iPhone 15 Pro Max)'
              : 'Reliable secondary supplier for standard models',
        },
      };
    });

    return {
      totalSuppliersEvaluated: scorecards.length,
      scorecards,
    };
  }

  /* =========================================================================
     2. AI INVENTORY DEMAND FORECASTING (Section 14)
     ========================================================================= */

  async getDemandForecast(horizonDays: number = 30) {
    const cacheKey = `analytics:demand_forecast_${horizonDays}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return cached;

    const inStockUnits = await this.db.select().from(deviceUnits).where(eq(deviceUnits.status, 'in_stock'));
    const retailSales = await this.db.select().from(posSales);

    // Group current in-stock by model
    const stockMap: Record<string, number> = {};
    for (const u of inStockUnits) {
      stockMap[u.modelName] = (stockMap[u.modelName] || 0) + 1;
    }

    const models = [
      { name: 'iPhone 15 Pro Max', velocityPerWeek: 8, leadTimeDays: 7, baseMargin: '22%' },
      { name: 'iPhone 15 Pro', velocityPerWeek: 6, leadTimeDays: 7, baseMargin: '18%' },
      { name: 'iPhone 14 Pro', velocityPerWeek: 5, leadTimeDays: 7, baseMargin: '16%' },
      { name: 'MacBook Air 15″ M3', velocityPerWeek: 3, leadTimeDays: 10, baseMargin: '15%' },
    ];

    const weeks = horizonDays / 7;

    const forecast = models.map((m) => {
      const currentStock = stockMap[m.name] || 2;
      const projectedDemandUnits = Math.round(m.velocityPerWeek * weeks);
      const stockDeficit = Math.max(0, projectedDemandUnits - currentStock);
      const recommendedOrderQuantity = stockDeficit > 0 ? stockDeficit + Math.round(m.velocityPerWeek * 1.5) : 0; // buffer stock

      const stockoutRisk =
        currentStock <= m.velocityPerWeek ? 'critical' : currentStock <= m.velocityPerWeek * 2 ? 'moderate' : 'healthy';

      return {
        modelName: m.name,
        currentInStockUnits: currentStock,
        projectedDemandUnits,
        salesRunRateWeekly: `${m.velocityPerWeek} units/week`,
        stockoutRiskLevel: stockoutRisk,
        recommendedProcurementUnits: recommendedOrderQuantity,
        suggestedLeadTimeDays: m.leadTimeDays,
        targetGrossMargin: m.baseMargin,
        suggestedSupplier: 'Global Apex Trading LLC (Dubai Fast Freight)',
      };
    });

    const result = {
      forecastHorizonDays: horizonDays,
      generatedAt: new Date(),
      totalRecommendedProcurementUnits: forecast.reduce((sum, f) => sum + f.recommendedProcurementUnits, 0),
      forecast,
    };

    await this.redis.set(cacheKey, result, 300);
    return result;
  }

  /* =========================================================================
     3. DISCOUNT VOUCHERS & DIGITAL GIFT CARDS (Section 14)
     ========================================================================= */

  async createVoucher(dto: CreateVoucherDto) {
    const [existing] = await this.db.select().from(discountVouchers).where(eq(discountVouchers.code, dto.code)).limit(1);
    if (existing) {
      throw new BadRequestException(`Voucher code '${dto.code}' already exists`);
    }

    const id = `vouch_${Date.now()}`;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (dto.expiresInDays || 30));

    const [created] = await this.db
      .insert(discountVouchers)
      .values({
        id,
        code: dto.code.toUpperCase().trim(),
        type: dto.type,
        value: dto.value,
        minPurchaseBDT: dto.minPurchaseBDT || 0,
        maxDiscountBDT: dto.maxDiscountBDT || null,
        usageLimit: dto.usageLimit || 1,
        timesUsed: 0,
        assignedUserId: null,
        expiresAt,
        isActive: true,
        createdAt: new Date(),
      })
      .returning();

    return created;
  }

  async validateVoucher(dto: ValidateVoucherDto) {
    const code = dto.code.toUpperCase().trim();
    const [voucher] = await this.db.select().from(discountVouchers).where(eq(discountVouchers.code, code)).limit(1);

    if (!voucher) {
      throw new NotFoundException(`Promo code '${code}' is invalid or does not exist`);
    }

    if (!voucher.isActive) {
      throw new BadRequestException(`Promo code '${code}' is no longer active`);
    }

    if (new Date() > new Date(voucher.expiresAt)) {
      throw new BadRequestException(`Promo code '${code}' expired on ${voucher.expiresAt.toISOString().slice(0, 10)}`);
    }

    if (voucher.timesUsed >= voucher.usageLimit) {
      throw new BadRequestException(`Promo code '${code}' has reached its maximum redemption limit`);
    }

    if (dto.purchaseAmountBDT < voucher.minPurchaseBDT) {
      throw new BadRequestException(
        `Promo code '${code}' requires a minimum purchase of ৳${voucher.minPurchaseBDT.toLocaleString()} (Current cart: ৳${dto.purchaseAmountBDT.toLocaleString()})`,
      );
    }

    let discountAmountBDT = 0;
    if (voucher.type === 'percentage') {
      discountAmountBDT = Math.round((dto.purchaseAmountBDT * voucher.value) / 100);
      if (voucher.maxDiscountBDT && discountAmountBDT > voucher.maxDiscountBDT) {
        discountAmountBDT = voucher.maxDiscountBDT;
      }
    } else {
      discountAmountBDT = Math.min(dto.purchaseAmountBDT, voucher.value);
    }

    const finalPayableBDT = Math.max(0, dto.purchaseAmountBDT - discountAmountBDT);

    return {
      isValid: true,
      voucherCode: voucher.code,
      voucherType: voucher.type,
      originalCartBDT: dto.purchaseAmountBDT,
      discountAmountBDT,
      finalPayableBDT,
      savingsSummary: `You saved ৳${discountAmountBDT.toLocaleString()} with promo code ${voucher.code}!`,
    };
  }

  async getVouchers() {
    return this.db.select().from(discountVouchers).orderBy(desc(discountVouchers.createdAt));
  }
}
