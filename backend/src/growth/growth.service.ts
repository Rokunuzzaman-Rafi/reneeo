import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  loyaltyAccounts,
  loyaltyTransactions,
  deviceDepreciationCurves,
  aiSalesConversations,
  products,
  users,
  discountVouchers,
  siteSettings,
} from '../database/schema';
import { eq, desc, and, or, ilike, sql } from 'drizzle-orm';
import {
  EarnPointsDto,
  RedeemPointsDto,
  ApplyReferralDto,
  EstimateDepreciationDto,
  AskAiSalesDto,
  EnrollLoyaltyMemberDto,
  AdjustPointsDto,
  RedeemVoucherDto,
  UpdateLoyaltySettingsDto,
  UpdateAiSalesSettingsDto,
  UpdateConversationFeedbackDto,
} from './dto/growth-requests.dto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class GrowthService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly redis: RedisService,
  ) {}

  /* ------------------------------------------------------------ LOYALTY & REFERRALS */
  async getAllMembers() {
    const rows = await this.db
      .select({
        id: loyaltyAccounts.id,
        userId: loyaltyAccounts.userId,
        customerName: users.name,
        email: users.email,
        phone: users.phone,
        tier: loyaltyAccounts.tier,
        pointsBalance: loyaltyAccounts.pointsBalance,
        lifetimePointsEarned: loyaltyAccounts.lifetimePointsEarned,
        lifetimePointsRedeemed: loyaltyAccounts.lifetimePointsRedeemed,
        lifetimeSpentBDT: loyaltyAccounts.lifetimeSpentBDT,
        referralCode: loyaltyAccounts.referralCode,
        referredByCode: loyaltyAccounts.referredByCode,
        referralsCount: loyaltyAccounts.referralsCount,
        createdAt: loyaltyAccounts.createdAt,
        updatedAt: loyaltyAccounts.updatedAt,
      })
      .from(loyaltyAccounts)
      .leftJoin(users, eq(loyaltyAccounts.userId, users.id))
      .orderBy(desc(loyaltyAccounts.lifetimeSpentBDT), desc(loyaltyAccounts.pointsBalance));

    const members = rows.map((r) => {
      const rawTier = (r.tier || 'silver').toLowerCase();
      const titleTier = rawTier.charAt(0).toUpperCase() + rawTier.slice(1);
      return {
        id: r.id,
        userId: r.userId,
        customerName: r.customerName || 'Loyalty Member',
        email: r.email || '',
        phone: r.phone || '',
        tier: (titleTier as 'Silver' | 'Gold' | 'Platinum') || 'Silver',
        totalPointsEarned: r.lifetimePointsEarned,
        availablePoints: r.pointsBalance,
        lifetimePurchasesBDT: r.lifetimeSpentBDT,
        referralCode: r.referralCode,
        referredByCode: r.referredByCode,
        successfulReferralsCount: r.referralsCount,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      };
    });

    const circulatingPoints = members.reduce((sum, m) => sum + m.availablePoints, 0);
    const totalLifetimePurchasesBDT = members.reduce((sum, m) => sum + m.lifetimePurchasesBDT, 0);
    const totalReferrals = members.reduce((sum, m) => sum + m.successfulReferralsCount, 0);

    return {
      totalMembers: members.length,
      circulatingPoints,
      circulatingValueBDT: circulatingPoints,
      totalLifetimePurchasesBDT,
      totalReferrals,
      members,
    };
  }

  async enrollMember(dto: EnrollLoyaltyMemberDto) {
    let [user] = await this.db
      .select()
      .from(users)
      .where(or(eq(users.phone, dto.phone.trim()), dto.email ? eq(users.email, dto.email.trim()) : sql`false`))
      .limit(1);

    if (!user) {
      const newUserId = `usr_loy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const email = dto.email?.trim() || `${dto.phone.replace(/[^0-9]/g, '')}@customer.reneoo.com`;
      [user] = await this.db
        .insert(users)
        .values({
          id: newUserId,
          name: dto.name.trim(),
          phone: dto.phone.trim(),
          email,
          passwordHash: 'loyalty_provisioned',
          role: 'customer',
        })
        .returning();
    }

    const [existing] = await this.db
      .select()
      .from(loyaltyAccounts)
      .where(eq(loyaltyAccounts.userId, user.id))
      .limit(1);

    if (existing) {
      throw new BadRequestException(
        `Customer '${dto.name}' already has an active loyalty account (${existing.referralCode})`,
      );
    }

    const cleanName = dto.name.replace(/[^a-zA-Z]/g, '').toUpperCase().substring(0, 4) || 'VIP';
    const randSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const referralCode = `REN-${cleanName}-${randSuffix}`;

    const initialTier = (dto.tier || 'silver').toLowerCase();
    const starterPoints = dto.initialPoints !== undefined ? dto.initialPoints : 100;
    const accountId = `loy_${Date.now()}`;

    const [account] = await this.db
      .insert(loyaltyAccounts)
      .values({
        id: accountId,
        userId: user.id,
        tier: initialTier,
        pointsBalance: starterPoints,
        lifetimePointsEarned: starterPoints,
        lifetimePointsRedeemed: 0,
        lifetimeSpentBDT: 0,
        referralCode,
        referredByCode: dto.referredByCode?.trim().toUpperCase() || null,
        referralsCount: 0,
      })
      .returning();

    if (starterPoints > 0) {
      await this.db.insert(loyaltyTransactions).values({
        id: `tx_${Date.now()}`,
        loyaltyAccountId: accountId,
        type: 'adjustment',
        points: starterPoints,
        referenceType: 'welcome_gift',
        description: `Welcome bonus starter reward (${starterPoints} points)`,
      });
    }

    if (dto.referredByCode) {
      const [referrer] = await this.db
        .select()
        .from(loyaltyAccounts)
        .where(eq(loyaltyAccounts.referralCode, dto.referredByCode.trim().toUpperCase()))
        .limit(1);

      if (referrer) {
        const referralBonus = 250;
        await this.db
          .update(loyaltyAccounts)
          .set({
            pointsBalance: referrer.pointsBalance + referralBonus,
            lifetimePointsEarned: referrer.lifetimePointsEarned + referralBonus,
            referralsCount: referrer.referralsCount + 1,
            updatedAt: new Date(),
          })
          .where(eq(loyaltyAccounts.id, referrer.id));

        await this.db.insert(loyaltyTransactions).values({
          id: `tx_ref_${Date.now()}`,
          loyaltyAccountId: referrer.id,
          type: 'referral_bonus',
          points: referralBonus,
          referenceType: 'referral',
          referenceId: account.id,
          description: `Earned +250 points for successfully referring ${dto.name}`,
        });
      }
    }

    return {
      success: true,
      member: {
        id: account.id,
        userId: user.id,
        customerName: user.name,
        email: user.email,
        phone: user.phone,
        tier: (account.tier.charAt(0).toUpperCase() + account.tier.slice(1)) as 'Silver' | 'Gold' | 'Platinum',
        totalPointsEarned: account.lifetimePointsEarned,
        availablePoints: account.pointsBalance,
        lifetimePurchasesBDT: account.lifetimeSpentBDT,
        referralCode: account.referralCode,
        referredByCode: account.referredByCode,
        successfulReferralsCount: account.referralsCount,
      },
    };
  }

  async adjustPoints(dto: AdjustPointsDto, actor?: any) {
    let [account] = await this.db
      .select()
      .from(loyaltyAccounts)
      .where(or(eq(loyaltyAccounts.id, dto.accountId), eq(loyaltyAccounts.userId, dto.accountId)))
      .limit(1);

    if (!account) {
      throw new NotFoundException(`Loyalty account '${dto.accountId}' not found`);
    }

    const pointsDelta = dto.points;
    if (pointsDelta === 0) {
      throw new BadRequestException('Points adjustment cannot be zero');
    }

    const newBalance = account.pointsBalance + pointsDelta;
    if (newBalance < 0) {
      throw new BadRequestException(
        `Insufficient points balance. Current: ${account.pointsBalance}, Adjustment: ${pointsDelta}`,
      );
    }

    const newEarned =
      pointsDelta > 0 ? account.lifetimePointsEarned + pointsDelta : account.lifetimePointsEarned;
    const newRedeemed =
      pointsDelta < 0
        ? account.lifetimePointsRedeemed + Math.abs(pointsDelta)
        : account.lifetimePointsRedeemed;

    await this.db
      .update(loyaltyAccounts)
      .set({
        pointsBalance: newBalance,
        lifetimePointsEarned: newEarned,
        lifetimePointsRedeemed: newRedeemed,
        updatedAt: new Date(),
      })
      .where(eq(loyaltyAccounts.id, account.id));

    const txId = `tx_adj_${Date.now()}`;
    await this.db.insert(loyaltyTransactions).values({
      id: txId,
      loyaltyAccountId: account.id,
      type: dto.type || (pointsDelta > 0 ? 'adjustment' : 'redemption'),
      points: pointsDelta,
      referenceType: 'manual',
      referenceId: dto.referenceId || actor?.userId || 'admin',
      description: dto.reason,
    });

    return {
      success: true,
      accountId: account.id,
      pointsAdjusted: pointsDelta,
      newBalance,
      transactionId: txId,
    };
  }

  async getAllTransactions(accountId?: string, limit = 100) {
    const query = this.db
      .select({
        id: loyaltyTransactions.id,
        loyaltyAccountId: loyaltyTransactions.loyaltyAccountId,
        type: loyaltyTransactions.type,
        points: loyaltyTransactions.points,
        referenceType: loyaltyTransactions.referenceType,
        referenceId: loyaltyTransactions.referenceId,
        description: loyaltyTransactions.description,
        createdAt: loyaltyTransactions.createdAt,
        customerName: users.name,
        customerEmail: users.email,
        customerPhone: users.phone,
        tier: loyaltyAccounts.tier,
      })
      .from(loyaltyTransactions)
      .innerJoin(loyaltyAccounts, eq(loyaltyTransactions.loyaltyAccountId, loyaltyAccounts.id))
      .leftJoin(users, eq(loyaltyAccounts.userId, users.id));

    if (accountId) {
      return query
        .where(eq(loyaltyTransactions.loyaltyAccountId, accountId))
        .orderBy(desc(loyaltyTransactions.createdAt))
        .limit(limit);
    }
    return query.orderBy(desc(loyaltyTransactions.createdAt)).limit(limit);
  }

  async getAllReferrals() {
    const referredMembers = await this.db
      .select({
        refereeAccountId: loyaltyAccounts.id,
        refereeUserId: loyaltyAccounts.userId,
        refereeName: users.name,
        refereeEmail: users.email,
        refereePhone: users.phone,
        refereeTier: loyaltyAccounts.tier,
        refereeSpendBDT: loyaltyAccounts.lifetimeSpentBDT,
        referralCodeUsed: loyaltyAccounts.referredByCode,
        joinedAt: loyaltyAccounts.createdAt,
      })
      .from(loyaltyAccounts)
      .leftJoin(users, eq(loyaltyAccounts.userId, users.id))
      .where(sql`${loyaltyAccounts.referredByCode} IS NOT NULL`)
      .orderBy(desc(loyaltyAccounts.createdAt));

    const codes = Array.from(
      new Set(referredMembers.map((r) => r.referralCodeUsed).filter(Boolean)),
    ) as string[];

    let referrers: any[] = [];
    if (codes.length > 0) {
      referrers = await this.db
        .select({
          accountId: loyaltyAccounts.id,
          referralCode: loyaltyAccounts.referralCode,
          referrerName: users.name,
          referrerEmail: users.email,
          referralsCount: loyaltyAccounts.referralsCount,
        })
        .from(loyaltyAccounts)
        .leftJoin(users, eq(loyaltyAccounts.userId, users.id))
        .where(sql`${loyaltyAccounts.referralCode} IN ${codes}`);
    }

    const referrerMap = new Map(referrers.map((r) => [r.referralCode, r]));

    const referrals = referredMembers.map((item) => {
      const ref = referrerMap.get(item.referralCodeUsed);
      return {
        id: item.refereeAccountId,
        refereeName: item.refereeName || 'Customer',
        refereeEmail: item.refereeEmail || '',
        refereePhone: item.refereePhone || '',
        refereeTier: item.refereeTier,
        refereeSpendBDT: item.refereeSpendBDT,
        referralCode: item.referralCodeUsed,
        referrerName: ref?.referrerName || 'Affiliate / Referrer',
        referrerEmail: ref?.referrerEmail || '',
        status: 'Converted',
        bonusAwardedBDT: 250,
        createdAt: item.joinedAt,
      };
    });

    return {
      totalReferrals: referrals.length,
      totalRevenueGeneratedBDT: referrals.reduce((sum, r) => sum + r.refereeSpendBDT, 0),
      referrals,
    };
  }

  async redeemVoucher(dto: RedeemVoucherDto) {
    let [account] = await this.db
      .select()
      .from(loyaltyAccounts)
      .where(or(eq(loyaltyAccounts.id, dto.accountId), eq(loyaltyAccounts.userId, dto.accountId)))
      .limit(1);

    if (!account) {
      throw new NotFoundException(`Loyalty account '${dto.accountId}' not found`);
    }

    if (account.pointsBalance < dto.points) {
      throw new BadRequestException(
        `Insufficient points balance. Available: ${account.pointsBalance}, Requested: ${dto.points}`,
      );
    }

    const randSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    const voucherCode = `VCH-${randSuffix}`;
    const voucherId = `vch_loy_${Date.now()}`;
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

    await this.db.insert(discountVouchers).values({
      id: voucherId,
      code: voucherCode,
      type: 'gift_card',
      value: dto.points,
      minPurchaseBDT: 0,
      maxDiscountBDT: dto.points,
      isActive: true,
      usageLimit: 1,
      timesUsed: 0,
      assignedUserId: account.userId,
      expiresAt,
    });

    const newBalance = account.pointsBalance - dto.points;
    await this.db
      .update(loyaltyAccounts)
      .set({
        pointsBalance: newBalance,
        lifetimePointsRedeemed: account.lifetimePointsRedeemed + dto.points,
        updatedAt: new Date(),
      })
      .where(eq(loyaltyAccounts.id, account.id));

    await this.db.insert(loyaltyTransactions).values({
      id: `tx_vch_${Date.now()}`,
      loyaltyAccountId: account.id,
      type: 'redemption',
      points: -dto.points,
      referenceType: 'voucher',
      referenceId: voucherCode,
      description: `Redeemed ${dto.points} points for ৳${dto.points} gift voucher (${voucherCode})`,
    });

    return {
      success: true,
      voucherCode,
      voucherId,
      discountValueBDT: dto.points,
      remainingPointsBalance: newBalance,
      expiresAt,
    };
  }

  async getLoyaltySettings() {
    const [row] = await this.db.select().from(siteSettings).where(eq(siteSettings.key, 'loyalty')).limit(1);
    const defaults = {
      pointsPerBDT: 100,
      pointsValueBDT: 1.0,
      welcomeBonusPoints: 100,
      referralBonusPoints: 250,
      refereeBonusPoints: 100,
      tierThresholds: {
        silver: 0,
        gold: 100000,
        platinum: 250000,
      },
      tierMultipliers: {
        silver: 1.0,
        gold: 1.5,
        platinum: 2.0,
      },
    };
    return row?.value ? { ...defaults, ...row.value } : defaults;
  }

  async updateLoyaltySettings(dto: UpdateLoyaltySettingsDto) {
    const current = await this.getLoyaltySettings();
    const updated = {
      ...current,
      ...dto,
      tierThresholds: { ...current.tierThresholds, ...(dto.tierThresholds || {}) },
      tierMultipliers: { ...current.tierMultipliers, ...(dto.tierMultipliers || {}) },
    };

    await this.db
      .insert(siteSettings)
      .values({
        key: 'loyalty',
        value: updated,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: updated,
          updatedAt: new Date(),
        },
      });

    return updated;
  }
  async getLoyaltyAccount(userId: string) {
    let [account] = await this.db.select().from(loyaltyAccounts).where(eq(loyaltyAccounts.userId, userId)).limit(1);

    if (!account) {
      // Auto-provision loyalty account
      const id = `loy_${Date.now()}`;
      const referralCode = `REN-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

      [account] = await this.db
        .insert(loyaltyAccounts)
        .values({
          id,
          userId,
          tier: 'silver',
          pointsBalance: 100, // 100 welcome bonus points
          lifetimePointsEarned: 100,
          lifetimePointsRedeemed: 0,
          lifetimeSpentBDT: 0,
          referralCode,
          referralsCount: 0,
        })
        .returning();

      await this.db.insert(loyaltyTransactions).values({
        id: `tx_${Date.now()}`,
        loyaltyAccountId: id,
        type: 'adjustment',
        points: 100,
        referenceType: 'welcome_gift',
        description: 'Welcome to Reneoo Rewards (100 Starter Points)',
      });
    }

    const transactions = await this.db
      .select()
      .from(loyaltyTransactions)
      .where(eq(loyaltyTransactions.loyaltyAccountId, account.id))
      .orderBy(desc(loyaltyTransactions.createdAt))
      .limit(10);

    const multiplier = account.tier === 'platinum' ? 2.0 : account.tier === 'gold' ? 1.5 : 1.0;
    const nextTier = account.tier === 'silver' ? 'gold' : account.tier === 'gold' ? 'platinum' : null;
    const nextTierSpendRequired =
      account.tier === 'silver'
        ? Math.max(0, 100000 - account.lifetimeSpentBDT)
        : account.tier === 'gold'
          ? Math.max(0, 250000 - account.lifetimeSpentBDT)
          : 0;

    return {
      ...account,
      tierBenefits: {
        pointsMultiplier: `${multiplier}x Points on all purchases`,
        redeemRateBDT: '1 Point = ৳1.00 Discount on checkout',
        perks:
          account.tier === 'platinum'
            ? 'Free annual tempered glass replacement, VIP care lab priority, Dedicated tech advisor'
            : account.tier === 'gold'
              ? 'Priority care center turnaround, 1.5x points earning rate'
              : 'Standard warranty and points accumulation',
      },
      nextTierProgress: {
        nextTier,
        spendRequiredBDT: nextTierSpendRequired,
      },
      recentTransactions: transactions,
    };
  }

  async earnPointsForOrder(dto: EarnPointsDto) {
    const account = await this.getLoyaltyAccount(dto.userId);

    const multiplier = account.tier === 'platinum' ? 2.0 : account.tier === 'gold' ? 1.5 : 1.0;
    const basePoints = Math.floor(dto.orderTotalBDT / 100); // 1 point per 100 BDT
    const earnedPoints = Math.round(basePoints * multiplier);

    const newLifetimeSpent = account.lifetimeSpentBDT + dto.orderTotalBDT;
    let newTier = account.tier;

    if (newLifetimeSpent >= 250000) {
      newTier = 'platinum';
    } else if (newLifetimeSpent >= 100000) {
      newTier = 'gold';
    }

    const newBalance = account.pointsBalance + earnedPoints;
    const newEarned = account.lifetimePointsEarned + earnedPoints;

    await this.db
      .update(loyaltyAccounts)
      .set({
        pointsBalance: newBalance,
        lifetimePointsEarned: newEarned,
        lifetimeSpentBDT: newLifetimeSpent,
        tier: newTier,
        updatedAt: new Date(),
      })
      .where(eq(loyaltyAccounts.id, account.id));

    await this.db.insert(loyaltyTransactions).values({
      id: `tx_${Date.now()}`,
      loyaltyAccountId: account.id,
      type: 'purchase_earn',
      points: earnedPoints,
      referenceType: 'order',
      referenceId: dto.orderId,
      description: `Earned from purchase of ৳${dto.orderTotalBDT.toLocaleString()} (${account.tier.toUpperCase()} ${multiplier}x Multiplier)`,
    });

    return this.getLoyaltyAccount(dto.userId);
  }

  async redeemPoints(dto: RedeemPointsDto) {
    const account = await this.getLoyaltyAccount(dto.userId);

    if (account.pointsBalance < dto.pointsToRedeem) {
      throw new BadRequestException(
        `Insufficient points balance. Available: ${account.pointsBalance}, Requested: ${dto.pointsToRedeem}`,
      );
    }

    const discountBDT = dto.pointsToRedeem; // 1 point = 1 BDT
    const newBalance = account.pointsBalance - dto.pointsToRedeem;
    const newRedeemed = account.lifetimePointsRedeemed + dto.pointsToRedeem;

    await this.db
      .update(loyaltyAccounts)
      .set({
        pointsBalance: newBalance,
        lifetimePointsRedeemed: newRedeemed,
        updatedAt: new Date(),
      })
      .where(eq(loyaltyAccounts.id, account.id));

    await this.db.insert(loyaltyTransactions).values({
      id: `tx_${Date.now()}`,
      loyaltyAccountId: account.id,
      type: 'redemption',
      points: -dto.pointsToRedeem,
      referenceType: 'checkout_discount',
      description: `Redeemed ${dto.pointsToRedeem} points for ৳${discountBDT.toLocaleString()} instant discount`,
    });

    return {
      userId: dto.userId,
      pointsRedeemed: dto.pointsToRedeem,
      discountAmountBDT: discountBDT,
      remainingPointsBalance: newBalance,
    };
  }

  async applyReferralCode(dto: ApplyReferralDto) {
    const [referrer] = await this.db
      .select()
      .from(loyaltyAccounts)
      .where(eq(loyaltyAccounts.referralCode, dto.referralCode.trim().toUpperCase()))
      .limit(1);

    if (!referrer) {
      throw new NotFoundException(`Invalid referral code '${dto.referralCode}'`);
    }

    if (referrer.userId === dto.newUserId) {
      throw new BadRequestException('You cannot use your own referral code');
    }

    // Ensure referee user exists in users table to satisfy foreign key
    const [refereeUser] = await this.db.select().from(users).where(eq(users.id, dto.newUserId)).limit(1);
    if (!refereeUser) {
      await this.db.insert(users).values({
        id: dto.newUserId,
        email: `${dto.newUserId}@customer.reneoo.com`,
        passwordHash: '$2a$10$reneooCustomerDefaultPassHash2026',
        name: 'Verified Customer',
        phone: '+880 1700 000000',
        role: 'customer',
      });
    }

    const refereeAccount = await this.getLoyaltyAccount(dto.newUserId);
    if (refereeAccount.referredByCode) {
      throw new BadRequestException('Referral code has already been applied for this user');
    }

    // 1. Credit 500 bonus points to referrer
    await this.db
      .update(loyaltyAccounts)
      .set({
        pointsBalance: referrer.pointsBalance + 500,
        lifetimePointsEarned: referrer.lifetimePointsEarned + 500,
        referralsCount: referrer.referralsCount + 1,
        updatedAt: new Date(),
      })
      .where(eq(loyaltyAccounts.id, referrer.id));

    await this.db.insert(loyaltyTransactions).values({
      id: `tx_${Date.now()}_ref`,
      loyaltyAccountId: referrer.id,
      type: 'referral_bonus',
      points: 500,
      referenceType: 'referral',
      referenceId: dto.newUserId,
      description: 'Referral reward: Invited friend joined Reneoo',
    });

    // 2. Credit 250 bonus points to referee (new user)
    await this.db
      .update(loyaltyAccounts)
      .set({
        pointsBalance: refereeAccount.pointsBalance + 250,
        lifetimePointsEarned: refereeAccount.lifetimePointsEarned + 250,
        referredByCode: dto.referralCode,
        updatedAt: new Date(),
      })
      .where(eq(loyaltyAccounts.id, refereeAccount.id));

    await this.db.insert(loyaltyTransactions).values({
      id: `tx_${Date.now()}_referee`,
      loyaltyAccountId: refereeAccount.id,
      type: 'referral_bonus',
      points: 250,
      referenceType: 'referral_welcome',
      description: `Welcome bonus via referral code ${dto.referralCode}`,
    });

    return {
      success: true,
      referredBy: referrer.referralCode,
      bonusAwardedToReferee: 250,
      bonusAwardedToReferrer: 500,
    };
  }

  /* ------------------------------------------------------------ DEPRECIATION PREDICTOR */
  async getDepreciationCatalog() {
    return this.db.select().from(deviceDepreciationCurves).orderBy(deviceDepreciationCurves.modelName);
  }

  async predictDeviceDepreciation(dto: EstimateDepreciationDto) {
    const cleanModel = dto.modelName.trim();
    const [curve] = await this.db
      .select()
      .from(deviceDepreciationCurves)
      .where(ilike(deviceDepreciationCurves.modelName, `%${cleanModel}%`))
      .limit(1);

    if (!curve) {
      throw new NotFoundException(`No depreciation curve found for hardware model '${dto.modelName}'`);
    }

    // Condition grade multiplier
    let gradeMultiplier = 1.0;
    const grade = (dto.conditionGrade || 'excellent').toLowerCase();
    if (grade === 'like_new') gradeMultiplier = 1.05;
    else if (grade === 'good') gradeMultiplier = 0.90;
    else if (grade === 'fair') gradeMultiplier = 0.78;

    // Battery health multiplier
    let batteryMultiplier = 1.0;
    const bh = dto.batteryHealthPercent ?? 100;
    if (bh >= 95) batteryMultiplier = 1.0;
    else if (bh >= 85) batteryMultiplier = 0.95;
    else batteryMultiplier = 0.88;

    const totalMultiplier = gradeMultiplier * batteryMultiplier;

    const currentEstimatedResaleBDT = Math.round(curve.currentMarketValueBDT * totalMultiplier);
    const sixMonthsEstimateBDT = Math.round(curve.sixMonthValueBDT * totalMultiplier);
    const twelveMonthsEstimateBDT = Math.round(curve.twelveMonthValueBDT * totalMultiplier);
    const twentyFourMonthsEstimateBDT = Math.round(curve.twentyFourMonthValueBDT * totalMultiplier);

    const projectedDrop12MoBDT = currentEstimatedResaleBDT - twelveMonthsEstimateBDT;
    const monthlyHoldingCostBDT = Math.round(projectedDrop12MoBDT / 12);

    return {
      modelName: curve.modelName,
      originalMSRP_BDT: curve.originalMSRP_BDT,
      assessedCondition: {
        grade,
        batteryHealthPercent: bh,
        adjustmentMultiplier: totalMultiplier.toFixed(2),
      },
      currentResaleValueBDT: currentEstimatedResaleBDT,
      depreciationProjections: {
        sixMonthsBDT: sixMonthsEstimateBDT,
        twelveMonthsBDT: twelveMonthsEstimateBDT,
        twentyFourMonthsBDT: twentyFourMonthsEstimateBDT,
      },
      resaleAnalytics: {
        annualDepreciationRate: `${Math.round(Number(curve.annualDepreciationRate) * 100)}% per year`,
        monthlyDepreciationCostBDT: monthlyHoldingCostBDT,
        resaleDemandLiquidity: curve.resaleDemandScore,
        advisorNote:
          curve.resaleDemandScore === 'very_high'
            ? 'Top tier Apple liquidity in Bangladesh market. Retains highest residual value when traded in.'
            : 'Moderate resale velocity. Ideal time to trade-in is within the next 6 months.',
      },
    };
  }

  /* ------------------------------------------------------------ AI SALES ASSISTANT (Section 11) */
  async getAiSalesSettings() {
    const row = await this.db.query.siteSettings.findFirst({
      where: eq(siteSettings.key, 'ai_sales'),
    });
    if (row && row.value) {
      return row.value;
    }
    return {
      persona: 'Certified Apple Specialist',
      tone: 'professional_friendly',
      guardrails: {
        enforceLiveStock: true,
        alwaysMentionWarranty: true,
        recommendAccessories: true,
        suggestTradeIn: true,
        maxDiscountPercent: 5,
      },
      objectionPlaybooks: {
        batteryHealth: 'All Reneoo certified hardware undergo 40-point diagnostics with >=95% battery health certification and cycle count verification.',
        pricing: 'Reneoo offers tier-1 refurbished hardware at up to 40% below brand-new retail with 12-month instant replacement guarantee.',
        warranty: 'Backed by Reneoo 12-Month Hardware Guarantee covering motherboard, display, and components with free lab servicing.',
        delivery: 'Nationwide express delivery with door-to-door insured transit and inspect-before-pay capability.',
      },
    };
  }

  async updateAiSalesSettings(dto: UpdateAiSalesSettingsDto) {
    const current: any = await this.getAiSalesSettings();
    const merged = {
      ...current,
      ...dto,
      guardrails: { ...(current.guardrails || {}), ...(dto.guardrails || {}) },
      objectionPlaybooks: { ...(current.objectionPlaybooks || {}), ...(dto.objectionPlaybooks || {}) },
    };

    await this.db
      .insert(siteSettings)
      .values({
        key: 'ai_sales',
        value: merged,
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: merged,
          updatedAt: new Date(),
        },
      });

    return { success: true, settings: merged };
  }

  async getAllAiConversations() {
    const rows = await this.db
      .select({
        id: aiSalesConversations.id,
        sessionId: aiSalesConversations.sessionId,
        userId: aiSalesConversations.userId,
        customerQuery: aiSalesConversations.customerQuery,
        recommendedProductId: aiSalesConversations.recommendedProductId,
        recommendedModel: aiSalesConversations.recommendedModel,
        aiResponse: aiSalesConversations.aiResponse,
        feedback: aiSalesConversations.feedback,
        createdAt: aiSalesConversations.createdAt,
        userName: users.name,
        userEmail: users.email,
      })
      .from(aiSalesConversations)
      .leftJoin(users, eq(aiSalesConversations.userId, users.id))
      .orderBy(desc(aiSalesConversations.createdAt))
      .limit(100);

    return rows.map((r) => {
      let parsedResponse: any = null;
      try {
        parsedResponse = JSON.parse(r.aiResponse);
      } catch {
        parsedResponse = { message: r.aiResponse };
      }

      const q = r.customerQuery.toLowerCase();
      let objectionCategory: 'Price' | 'Battery Health Trust' | 'Warranty Legitimacy' | 'Delivery Speed' | 'General Tech' = 'General Tech';
      if (q.includes('battery') || q.includes('health') || q.includes('cycle')) {
        objectionCategory = 'Battery Health Trust';
      } else if (q.includes('price') || q.includes('cost') || q.includes('cheap') || q.includes('discount') || q.includes('budget') || q.includes('emi') || q.includes('expensive')) {
        objectionCategory = 'Price';
      } else if (q.includes('warranty') || q.includes('guarantee') || q.includes('original') || q.includes('fake') || q.includes('genuine')) {
        objectionCategory = 'Warranty Legitimacy';
      } else if (q.includes('delivery') || q.includes('courier') || q.includes('shipping') || q.includes('receive')) {
        objectionCategory = 'Delivery Speed';
      }

      let conversionResult: 'Added to Cart' | 'Pre-ordered' | 'Still Browsing' | 'Dropped Off' = 'Still Browsing';
      if (r.feedback === 'helpful' || r.feedback === 'cart' || r.feedback === 'Added to Cart') {
        conversionResult = 'Added to Cart';
      } else if (r.feedback === 'preorder' || r.feedback === 'Pre-ordered') {
        conversionResult = 'Pre-ordered';
      } else if (r.feedback === 'not_helpful' || r.feedback === 'drop' || r.feedback === 'Dropped Off') {
        conversionResult = 'Dropped Off';
      }

      const summary = parsedResponse?.recommendation?.rationale || parsedResponse?.message || (typeof r.aiResponse === 'string' ? r.aiResponse.slice(0, 140) : 'Recommended certified Apple device matching customer preferences.');

      return {
        id: r.id,
        sessionId: r.sessionId,
        customerDevice: r.userName ? `${r.userName} (${r.userEmail || 'Member'})` : 'Storefront Web Visitor',
        browsedProduct: r.recommendedModel ? `${r.recommendedModel}${parsedResponse?.recommendation?.priceBDT ? ` (৳${Number(parsedResponse.recommendation.priceBDT).toLocaleString()})` : ''}` : 'General Consultation',
        questionAsked: r.customerQuery,
        objectionCategory,
        aiResponseSummary: summary,
        conversionResult,
        timestamp: new Date(r.createdAt).toISOString().replace('T', ' ').slice(0, 16),
        parsedResponse,
        recommendedProductId: r.recommendedProductId,
        feedback: r.feedback,
      };
    });
  }

  async updateAiConversationFeedback(id: string, dto: UpdateConversationFeedbackDto) {
    const existing = await this.db.query.aiSalesConversations.findFirst({
      where: eq(aiSalesConversations.id, id),
    });
    if (!existing) {
      throw new NotFoundException(`Conversation with id ${id} not found`);
    }

    const valToSet = dto.feedback || dto.conversionResult || 'helpful';
    await this.db
      .update(aiSalesConversations)
      .set({ feedback: valToSet })
      .where(eq(aiSalesConversations.id, id));

    return { success: true, id, feedback: valToSet };
  }

  async chatWithAiSalesAssistant(dto: AskAiSalesDto) {
    const query = dto.query.toLowerCase();
    const sessionId = dto.sessionId || `sess_${Date.now()}`;

    // 1. Fetch AI sales settings & guardrails
    const settings: any = await this.getAiSalesSettings();
    const guardrails = settings?.guardrails || {
      enforceLiveStock: true,
      alwaysMentionWarranty: true,
      recommendAccessories: true,
      suggestTradeIn: true,
      maxDiscountPercent: 5,
    };
    const playbooks = settings?.objectionPlaybooks || {};

    // 2. Query available products & depreciation curves
    const availableProducts = await this.db.select().from(products);
    const curves = await this.db.select().from(deviceDepreciationCurves);

    // 3. Intent & Budget Extraction
    let isPhotographer = query.includes('photo') || query.includes('camera') || query.includes('video') || query.includes('lens') || query.includes('shot');
    let needsHighBattery = query.includes('battery') || query.includes('charging') || query.includes('long life') || query.includes('backup');
    let isBudgetFocused = query.includes('budget') || query.includes('cheap') || query.includes('afford') || query.includes('price') || query.includes('lowest');
    let isMacbookIntent = query.includes('macbook') || query.includes('laptop') || query.includes('programming') || query.includes('coding') || query.includes('developer');
    let isTabletIntent = query.includes('ipad') || query.includes('tablet') || query.includes('pencil') || query.includes('drawing');
    let isWatchIntent = query.includes('watch') || query.includes('fitness') || query.includes('ultra');
    let isAudioIntent = query.includes('airpods') || query.includes('audio') || query.includes('sound') || query.includes('earbuds');

    const budgetMatch = query.match(/(\d+)\s*(k|thousand|000)/);
    let extractedBudgetBDT = 0;
    if (budgetMatch) {
      const num = parseInt(budgetMatch[1], 10);
      extractedBudgetBDT = budgetMatch[2] === 'k' || budgetMatch[2] === 'thousand' ? num * 1000 : num;
    }

    // 4. Match against live products table
    let matchedProduct: any = null;

    if (isMacbookIntent) {
      matchedProduct = availableProducts.find((p) => p.category?.toLowerCase() === 'laptops' || p.name?.toLowerCase().includes('macbook'));
    } else if (isTabletIntent) {
      matchedProduct = availableProducts.find((p) => p.category?.toLowerCase() === 'tablets' || p.name?.toLowerCase().includes('ipad'));
    } else if (isWatchIntent) {
      matchedProduct = availableProducts.find((p) => p.category?.toLowerCase() === 'watches' || p.name?.toLowerCase().includes('watch'));
    } else if (isAudioIntent) {
      matchedProduct = availableProducts.find((p) => p.category?.toLowerCase() === 'audio' || p.name?.toLowerCase().includes('airpods'));
    }

    // If specific model numbers mentioned: 15 pro max, 15 pro, 14 pro, 13, etc.
    if (!matchedProduct) {
      if (query.includes('15 pro max') || query.includes('15promax')) {
        matchedProduct = availableProducts.find((p) => p.name.toLowerCase().includes('15 pro max'));
      } else if (query.includes('15 pro') || query.includes('15pro')) {
        matchedProduct = availableProducts.find((p) => p.name.toLowerCase().includes('15 pro') && !p.name.toLowerCase().includes('max'));
      } else if (query.includes('14 pro') || query.includes('14pro')) {
        matchedProduct = availableProducts.find((p) => p.name.toLowerCase().includes('14 pro'));
      } else if (query.includes('13 pro') || query.includes('13pro')) {
        matchedProduct = availableProducts.find((p) => p.name.toLowerCase().includes('13 pro'));
      } else if (query.includes('13')) {
        matchedProduct = availableProducts.find((p) => p.name.toLowerCase().includes('iphone 13'));
      } else if (query.includes('15')) {
        matchedProduct = availableProducts.find((p) => p.name.toLowerCase().includes('iphone 15'));
      }
    }

    // If budget specified and still no match, find closest device within budget
    if (!matchedProduct && extractedBudgetBDT > 0) {
      const budgetMatches = availableProducts.filter((p) => p.price <= extractedBudgetBDT * 1.1);
      if (budgetMatches.length > 0) {
        budgetMatches.sort((a, b) => b.price - a.price);
        matchedProduct = budgetMatches[0];
      }
    }

    // Fallback to top flagship device if still unassigned
    if (!matchedProduct) {
      matchedProduct = availableProducts.find((p) => p.name.toLowerCase().includes('15 pro')) || availableProducts[0];
    }

    const recommendedModel = matchedProduct ? matchedProduct.name : 'iPhone 15 Pro Max';
    const recommendedPriceBDT = matchedProduct ? matchedProduct.price : 125000;
    const productId = matchedProduct ? matchedProduct.id : 'ip15pm';
    const batteryHealth = matchedProduct?.batteryHealth || 96;

    let rationale = '';
    if (isMacbookIntent) {
      rationale = `The ${recommendedModel} delivers phenomenal thermal efficiency, up to 22 hours of battery life, and liquid retina ProMotion display with zero thermal throttling.`;
    } else if (isPhotographer) {
      rationale = `The ${recommendedModel} features Apple's advanced multi-lens camera array with 48MP ProRAW imaging, dedicated cinematic mode, and superior low-light Photonic Engine.`;
    } else if (isBudgetFocused) {
      rationale = `The certified ${recommendedModel} offers peak Apple performance, ProMotion fluid display, and certified >=${batteryHealth}% battery at exceptional value under ৳${(recommendedPriceBDT + 5000).toLocaleString()}.`;
    } else {
      rationale = `The certified ${recommendedModel} features aerospace-grade materials, lightning-fast Apple Silicon, and all-day endurance certified by our 40-point hardware lab protocol.`;
    }

    // Match depreciation curve
    const matchedCurve = curves.find((c) => c.modelName.toLowerCase().includes(recommendedModel.toLowerCase()));
    const resaleValue12Mo = matchedCurve ? matchedCurve.twelveMonthValueBDT : Math.round(recommendedPriceBDT * 0.82);
    const pointsEarned = Math.round(recommendedPriceBDT / 100);

    // Build Highlights
    const keyHighlights: string[] = [];
    if (isPhotographer) {
      keyHighlights.push('48MP Quad-Pixel sensor with zero shutter lag');
      keyHighlights.push('ProRes 4K Log recording to external storage');
      keyHighlights.push('Photonic Engine for exceptional low-light detail');
    } else if (needsHighBattery) {
      keyHighlights.push(`All-day battery performance with certified >=${batteryHealth}% battery health`);
      keyHighlights.push('Fast-charge capability up to 50% in 30 minutes');
    } else {
      keyHighlights.push('Apple Silicon console-class processing performance');
      keyHighlights.push('100% genuine OEM Apple parts tested on 40 points');
    }

    if (guardrails.alwaysMentionWarranty) {
      keyHighlights.push('Reneoo 12-Month Hardware Guarantee with free lab servicing');
    }

    // Build Bundles
    const bundledOffer: any = {};
    if (guardrails.recommendAccessories) {
      bundledOffer.recommendedAccessories = [
        'Original Apple 20W USB-C Power Adapter (৳2,500)',
        'OEM Clear MagSafe Shockproof Case (৳1,800)',
      ];
    }
    if (guardrails.suggestTradeIn) {
      bundledOffer.tradeInOption = 'Have an older device? Get an instant appraisal at our Dhanmondi Hub or online for up to ৳70,000 credit.';
    }

    // Check objection playbooks if objection keywords present
    let objectionResponse = '';
    if (query.includes('battery') || query.includes('cycle')) {
      objectionResponse = playbooks.batteryHealth || 'All units pass 40-point diagnostics with certified >=95% battery health and full diagnostic cycle report.';
    } else if (query.includes('expensive') || query.includes('high price') || query.includes('discount')) {
      objectionResponse = playbooks.pricing || 'Our certified refurbished hardware is priced up to 40% below brand-new retail with full replacement warranty.';
    } else if (query.includes('fake') || query.includes('warranty') || query.includes('trust')) {
      objectionResponse = playbooks.warranty || 'Backed by Reneoo 12-Month Hardware Guarantee covering motherboard, display, and components.';
    }

    const structuredAiResponse = {
      greeting: "Hello from Reneoo! I'm your certified Apple Specialist.",
      recommendation: {
        modelName: recommendedModel,
        productId,
        certifiedGrade: 'Excellent (Like New)',
        priceBDT: recommendedPriceBDT,
        batteryHealth: `${batteryHealth}% Certified`,
        rationale,
      },
      keyHighlights,
      bundledOffer,
      financialInsights: {
        loyaltyPointsYouWillEarn: `${pointsEarned.toLocaleString()} Reneoo Points (worth ৳${pointsEarned.toLocaleString()} off your next purchase)`,
        projectedResaleValueIn12Months: `৳${resaleValue12Mo.toLocaleString()} (High liquidity resale guarantee)`,
      },
      objectionResponse: objectionResponse || undefined,
      closingMessage:
        'Would you like to reserve this certified unit for door delivery, or explore trade-in appraisal credit for your current device?',
    };

    // Construct human-readable markdown reply
    const textLines = [
      `👋 **Hello! I'm Reneo, your certified Apple Specialist.**`,
      ``,
      `Based on what you're looking for, I strongly recommend the **${recommendedModel}** (৳${recommendedPriceBDT.toLocaleString()}).`,
      ``,
      `💡 **Why this is the perfect pick:**`,
      `${rationale}`,
      ``,
      `✨ **Key Specs & Lab Verification:**`,
      ...keyHighlights.map((h) => `• ${h}`),
    ];

    if (objectionResponse) {
      textLines.push(``, `🛡️ **Quality Assurance:**`, `${objectionResponse}`);
    }

    if (guardrails.suggestTradeIn && bundledOffer.tradeInOption) {
      textLines.push(``, `🔄 **Trade-In Available:**`, `${bundledOffer.tradeInOption}`);
    }

    textLines.push(
      ``,
      `🎁 **Loyalty Reward:** You'll earn **${pointsEarned.toLocaleString()} Reneoo Points** on this order!`,
      ``,
      `Ready to proceed? You can order online with nationwide free delivery or visit our Dhanmondi showroom today!`,
    );

    const replyMarkdown = textLines.join('\n');
    const aiResponseText = JSON.stringify({ ...structuredAiResponse, replyMarkdown });

    // Save interaction
    await this.db.insert(aiSalesConversations).values({
      id: `ai_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sessionId,
      userId: dto.userId || null,
      customerQuery: dto.query,
      recommendedProductId: productId,
      recommendedModel,
      aiResponse: aiResponseText,
    });

    return {
      sessionId,
      query: dto.query,
      response: structuredAiResponse,
      replyMarkdown,
      recommendedProduct: matchedProduct
        ? {
            id: matchedProduct.id,
            name: matchedProduct.name,
            price: matchedProduct.price,
            batteryHealth: matchedProduct.batteryHealth,
            featuredImage: matchedProduct.featuredImage,
          }
        : null,
    };
  }
}
