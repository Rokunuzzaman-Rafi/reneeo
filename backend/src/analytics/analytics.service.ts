import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  orders,
  products,
  deviceUnits,
  serviceTickets,
  wholesaleOrders,
  wholesaleBuyers,
  posSales,
  posSessions,
  chartOfAccounts,
  bankAccounts,
  employees,
  performanceReviews,
  loyaltyAccounts,
} from '../database/schema';
import { eq, sql, desc, and, ne } from 'drizzle-orm';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class AnalyticsService {
  constructor(
    @Inject(DRIZZLE) private db: DrizzleDB,
    private readonly redis: RedisService,
  ) {}

  /* =========================================================================
     1. 360° EXECUTIVE BI & CROSS-MODULE DASHBOARD (Section 12)
     ========================================================================= */

  async getExecutiveDashboard() {
    const cacheKey = 'analytics:executive_overview';
    const cached = await this.redis.get(cacheKey);
    if (cached) return cached;

    // 1. Sales & Revenue Aggregations
    const allOnlineOrders = await this.db.select().from(orders);
    const onlineRevenue = allOnlineOrders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.total || 0), 0);

    const allPosSales = await this.db.select().from(posSales);
    const posRevenue = allPosSales.reduce((sum, s) => sum + s.totalBDT, 0);

    const allWholesaleOrders = await this.db.select().from(wholesaleOrders);
    const wholesaleRevenue = allWholesaleOrders
      .filter((w) => w.status !== 'cancelled')
      .reduce((sum, w) => sum + w.totalBDT, 0);

    const grandTotalRevenueBDT = onlineRevenue + posRevenue + wholesaleRevenue;

    // 2. Inventory Asset Valuation
    const allUnits = await this.db.select().from(deviceUnits);
    const inStockUnits = allUnits.filter((u) => u.status === 'in_stock');
    const totalAssetCostBDT = inStockUnits.reduce((sum, u) => sum + (u.landedCost || u.purchaseCost || 0), 0);
    const potentialRetailValueBDT = inStockUnits.reduce((sum, u) => sum + (u.retailPrice || 0), 0);
    const projectedGrossProfitBDT = Math.max(0, potentialRetailValueBDT - totalAssetCostBDT);
    const overallGrossMarginPercent =
      potentialRetailValueBDT > 0 ? Math.round((projectedGrossProfitBDT / potentialRetailValueBDT) * 100) : 0;

    // 3. Liquid Cash & Working Capital
    const allBanks = await this.db.select().from(bankAccounts).where(eq(bankAccounts.isActive, true));
    const totalLiquidCashBDT = allBanks.reduce((sum, b) => sum + b.currentBalanceBDT, 0);

    // 4. Care Lab & Servicing Metrics
    const allTickets = await this.db.select().from(serviceTickets);
    const activeTickets = allTickets.filter((t) => !['handed_over', 'cancelled'].includes(t.status));
    const completedTickets = allTickets.filter((t) => t.status === 'handed_over');

    // 5. Wholesale Pipeline
    const wholesaleDueBDT = allWholesaleOrders.reduce((sum, w) => sum + w.dueAmountBDT, 0);

    // 6. POS Sessions
    const openSessions = await this.db.select().from(posSessions).where(eq(posSessions.status, 'open'));

    // 7. Loyalty Program Circulation
    const allLoyalty = await this.db.select().from(loyaltyAccounts);
    const totalPointsInCirculation = allLoyalty.reduce((sum, l) => sum + l.pointsBalance, 0);

    const overview = {
      revenueKPIs: {
        grandTotalRevenueBDT,
        breakdown: {
          posRetailBDT: posRevenue,
          eCommerceOnlineBDT: onlineRevenue,
          b2bWholesaleBDT: wholesaleRevenue,
        },
        transactionsCount: allPosSales.length + allOnlineOrders.length + allWholesaleOrders.length,
      },
      inventoryKPIs: {
        totalHardwareUnits: allUnits.length,
        inStockUnitsCount: inStockUnits.length,
        totalAssetCostBDT,
        potentialRetailValueBDT,
        projectedGrossProfitBDT,
        grossMarginPercentage: overallGrossMarginPercent,
      },
      treasuryKPIs: {
        liquidCashAndBankBDT: totalLiquidCashBDT,
        wholesaleReceivablesDueBDT: wholesaleDueBDT,
        activePosDrawerSessions: openSessions.length,
      },
      servicingKPIs: {
        totalTicketsLogged: allTickets.length,
        activeBenchRepairs: activeTickets.length,
        completedTurnaroundCount: completedTickets.length,
      },
      loyaltyKPIs: {
        activeMembers: allLoyalty.length,
        pointsInCirculation: totalPointsInCirculation,
        pointsMonetaryValueBDT: totalPointsInCirculation,
      },
    };

    await this.redis.set(cacheKey, overview, 60);
    return overview;
  }

  /* =========================================================================
     2. STOCK AGING REPORT (Section 12 - Hardware Liquidity & Depreciation Alerts)
     ========================================================================= */

  async getStockAgingReport() {
    const inStockUnits = await this.db
      .select()
      .from(deviceUnits)
      .where(eq(deviceUnits.status, 'in_stock'))
      .orderBy(deviceUnits.createdAt);

    const now = Date.now();
    const brackets = {
      fresh_0_to_30_days: [] as any[],
      normal_31_to_60_days: [] as any[],
      slow_moving_61_to_90_days: [] as any[],
      stagnant_over_90_days: [] as any[],
    };

    for (const unit of inStockUnits) {
      const createdTime = new Date(unit.createdAt).getTime();
      const ageDays = Math.max(0, Math.floor((now - createdTime) / (1000 * 60 * 60 * 24)));

      const item = {
        id: unit.id,
        serialNumber: unit.serialNumber,
        modelName: unit.modelName,
        storage: unit.storage,
        grade: unit.grade,
        landedCost: unit.landedCost || unit.purchaseCost,
        retailPrice: unit.retailPrice,
        locationId: unit.currentLocationId,
        ageInDays: ageDays,
      };

      if (ageDays <= 30) {
        brackets.fresh_0_to_30_days.push(item);
      } else if (ageDays <= 60) {
        brackets.normal_31_to_60_days.push(item);
      } else if (ageDays <= 90) {
        brackets.slow_moving_61_to_90_days.push(item);
      } else {
        brackets.stagnant_over_90_days.push(item);
      }
    }

    return {
      summary: {
        totalInStockUnits: inStockUnits.length,
        freshCount: brackets.fresh_0_to_30_days.length,
        normalCount: brackets.normal_31_to_60_days.length,
        slowMovingCount: brackets.slow_moving_61_to_90_days.length,
        stagnantCount: brackets.stagnant_over_90_days.length,
        stagnantAssetRiskBDT: brackets.stagnant_over_90_days.reduce((sum, i) => sum + (i.landedCost || 0), 0),
      },
      brackets,
    };
  }

  /* =========================================================================
     3. TOP SELLING MODELS & CATEGORY DEMAND
     ========================================================================= */

  async getTopSellingModels() {
    const allSales = await this.db.select().from(posSales);

    const modelStats: Record<string, { unitsSold: number; totalRevenueBDT: number }> = {};

    for (const sale of allSales) {
      if (!modelStats[sale.modelName]) {
        modelStats[sale.modelName] = { unitsSold: 0, totalRevenueBDT: 0 };
      }
      modelStats[sale.modelName].unitsSold += 1;
      modelStats[sale.modelName].totalRevenueBDT += sale.totalBDT;
    }

    const ranked = Object.entries(modelStats)
      .map(([modelName, stats]) => ({
        modelName,
        unitsSold: stats.unitsSold,
        totalRevenueBDT: stats.totalRevenueBDT,
        averageSellingPriceBDT: Math.round(stats.totalRevenueBDT / stats.unitsSold),
      }))
      .sort((a, b) => b.unitsSold - a.unitsSold);

    return {
      totalModelsSold: ranked.length,
      topPerformers: ranked.slice(0, 10),
    };
  }

  /* =========================================================================
     4. TECHNICIAN & CARE BENCH PERFORMANCE (Section 12)
     ========================================================================= */

  async getTechnicianPerformance() {
    const reviews = await this.db.select().from(performanceReviews);
    const staff = await this.db.select().from(employees).where(eq(employees.department, 'care_lab'));

    return {
      totalTechnicians: staff.length,
      technicianRoster: staff.map((s) => ({
        id: s.id,
        name: s.name,
        designation: s.designation,
        salesTargetUnits: s.salesTargetUnits,
      })),
      performanceMetrics: reviews.map((r) => ({
        employeeId: r.employeeId,
        reviewPeriod: r.reviewPeriod,
        serviceTicketsClosed: r.serviceTicketsClosed,
        avgResolutionHours: r.avgTicketResolutionHours,
        customerRating: r.customerRating,
        performanceScore: r.performanceScore,
        promotionRecommendation: r.promotionRecommendation,
      })),
    };
  }

  /* =========================================================================
     5. WHOLESALE B2B RECEIVABLES & EXPOSURE REPORT (Section 12)
     ========================================================================= */

  async getWholesaleReceivablesReport() {
    const buyers = await this.db.select().from(wholesaleBuyers);

    const buyerExposure = buyers.map((b) => ({
      id: b.id,
      companyName: b.companyName,
      contactPerson: b.contactPerson,
      phone: b.phone,
      creditLimitBDT: b.creditLimitBDT,
      totalPurchasedBDT: b.totalPurchasedBDT,
      totalPaidBDT: b.totalPaidBDT,
      totalDueBDT: b.totalDueBDT,
      creditLimitUtilization:
        b.creditLimitBDT > 0 ? `${Math.round((b.totalDueBDT / b.creditLimitBDT) * 100)}%` : '0%',
      riskStatus: b.totalDueBDT > b.creditLimitBDT ? 'limit_exceeded' : b.totalDueBDT > 0 ? 'active_due' : 'settled',
    }));

    const totalPortfolioDueBDT = buyers.reduce((sum, b) => sum + b.totalDueBDT, 0);
    const totalCreditFacilityBDT = buyers.reduce((sum, b) => sum + b.creditLimitBDT, 0);

    return {
      portfolioSummary: {
        totalCorporateBuyers: buyers.length,
        totalCreditFacilityBDT,
        totalOutstandingDueBDT: totalPortfolioDueBDT,
        overallExposurePercentage:
          totalCreditFacilityBDT > 0 ? `${Math.round((totalPortfolioDueBDT / totalCreditFacilityBDT) * 100)}%` : '0%',
      },
      buyers: buyerExposure,
    };
  }

  /* =========================================================================
     6. LEGACY OVERVIEW (Backward Compatibility)
     ========================================================================= */

  async getDashboardOverview() {
    return this.getExecutiveDashboard();
  }
}
