import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  wholesaleBuyers,
  wholesaleLeads,
  wholesaleLeadActivities,
  wholesalePriceTiers,
  wholesaleQuotations,
  wholesaleQuotationItems,
  wholesaleOrders,
  wholesaleOrderItems,
  wholesalePayments,
  stockLocations,
  products,
} from '../database/schema';
import { eq, desc, and, or, ilike, sql } from 'drizzle-orm';
import { CreateWholesaleLeadDto, LogLeadActivityDto } from './dto/create-wholesale-lead.dto';
import { CreateWholesaleBuyerDto } from './dto/create-wholesale-buyer.dto';
import { CreateWholesaleQuotationDto, ConvertQuoteToOrderDto } from './dto/create-quotation.dto';
import { RecordWholesalePaymentDto } from './dto/record-wholesale-payment.dto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class WholesaleService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly redis: RedisService,
  ) {}

  /* ------------------------------------------------------------ SUMMARY & CRM KPIS */
  async getWholesaleSummary() {
    const cached = await this.redis.get<any>('wholesale:summary');
    if (cached) return cached;

    const [leadStats] = await this.db
      .select({
        totalLeads: sql<number>`count(*)::int`,
        newLeads: sql<number>`count(case when ${wholesaleLeads.status} = 'new' then 1 end)::int`,
        inDiscussionLeads: sql<number>`count(case when ${wholesaleLeads.status} = 'in_discussion' then 1 end)::int`,
        quotationSentLeads: sql<number>`count(case when ${wholesaleLeads.status} = 'quotation_sent' then 1 end)::int`,
        confirmedLeads: sql<number>`count(case when ${wholesaleLeads.status} = 'order_confirmed' then 1 end)::int`,
        cancelledLeads: sql<number>`count(case when ${wholesaleLeads.status} = 'cancelled' then 1 end)::int`,
      })
      .from(wholesaleLeads);

    const [quoteStats] = await this.db
      .select({
        activeQuotesCount: sql<number>`count(case when ${wholesaleQuotations.status} in ('draft', 'sent') then 1 end)::int`,
        activeQuotesValueBDT: sql<number>`coalesce(sum(case when ${wholesaleQuotations.status} in ('draft', 'sent') then ${wholesaleQuotations.totalBDT} else 0 end), 0)::int`,
      })
      .from(wholesaleQuotations);

    const [buyerStats] = await this.db
      .select({
        totalBuyers: sql<number>`count(*)::int`,
        totalPurchasedBDT: sql<number>`coalesce(sum(${wholesaleBuyers.totalPurchasedBDT}), 0)::int`,
        totalPaidBDT: sql<number>`coalesce(sum(${wholesaleBuyers.totalPaidBDT}), 0)::int`,
        totalDueBDT: sql<number>`coalesce(sum(${wholesaleBuyers.totalDueBDT}), 0)::int`,
      })
      .from(wholesaleBuyers);

    const conversionRate = leadStats.totalLeads > 0
      ? Math.round((leadStats.confirmedLeads / leadStats.totalLeads) * 100)
      : 0;

    const summary = {
      pipeline: {
        totalLeads: leadStats.totalLeads,
        newLeads: leadStats.newLeads,
        inDiscussionLeads: leadStats.inDiscussionLeads,
        quotationSentLeads: leadStats.quotationSentLeads,
        confirmedLeads: leadStats.confirmedLeads,
        cancelledLeads: leadStats.cancelledLeads,
        conversionRatePercentage: conversionRate,
      },
      quotations: {
        activeQuotes: quoteStats.activeQuotesCount,
        pipelineValueBDT: quoteStats.activeQuotesValueBDT,
      },
      receivables: {
        totalBuyers: buyerStats.totalBuyers,
        totalPurchasedBDT: buyerStats.totalPurchasedBDT,
        totalPaidBDT: buyerStats.totalPaidBDT,
        outstandingDueBDT: buyerStats.totalDueBDT,
      },
    };

    await this.redis.set('wholesale:summary', summary, 60);
    return summary;
  }

  /* ------------------------------------------------------------ LEADS */
  async findAllLeads(status?: string, search?: string) {
    const conditions: any[] = [];

    if (status) {
      conditions.push(eq(wholesaleLeads.status, status));
    }
    if (search) {
      const term = `%${search.trim()}%`;
      conditions.push(
        or(
          ilike(wholesaleLeads.companyName, term),
          ilike(wholesaleLeads.contactPerson, term),
          ilike(wholesaleLeads.phone, term),
          ilike(wholesaleLeads.leadNumber, term),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    return this.db
      .select()
      .from(wholesaleLeads)
      .where(whereClause)
      .orderBy(desc(wholesaleLeads.createdAt));
  }

  async findLeadById(id: string) {
    const [lead] = await this.db.select().from(wholesaleLeads).where(eq(wholesaleLeads.id, id)).limit(1);
    if (!lead) throw new NotFoundException(`Lead with ID '${id}' not found`);

    const activities = await this.db
      .select()
      .from(wholesaleLeadActivities)
      .where(eq(wholesaleLeadActivities.leadId, id))
      .orderBy(desc(wholesaleLeadActivities.createdAt));

    const quotations = await this.db
      .select()
      .from(wholesaleQuotations)
      .where(eq(wholesaleQuotations.leadId, id))
      .orderBy(desc(wholesaleQuotations.createdAt));

    return {
      ...lead,
      activities,
      quotations,
    };
  }

  async createLead(dto: CreateWholesaleLeadDto) {
    const leadId = `lead_${Date.now()}`;
    const leadNumber = `LEAD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    let totalQuantity = 0;
    dto.requestedModels.forEach((m) => (totalQuantity += m.quantity));

    const [lead] = await this.db
      .insert(wholesaleLeads)
      .values({
        id: leadId,
        leadNumber,
        companyName: dto.companyName,
        contactPerson: dto.contactPerson,
        phone: dto.phone,
        email: dto.email.toLowerCase(),
        requestedModels: dto.requestedModels,
        totalQuantityRequested: totalQuantity,
        estimatedBudgetBDT: dto.estimatedBudgetBDT || 0,
        status: 'new',
        notes: dto.notes || null,
        source: dto.source || 'website_form',
      })
      .returning();

    // Log initial lead activity
    await this.db.insert(wholesaleLeadActivities).values({
      id: `act_${Date.now()}`,
      leadId,
      type: 'note',
      performedBy: 'System Inbound Webhook',
      description: `Inbound wholesale inquiry submitted via ${dto.source || 'website_form'} for ${totalQuantity} units.`,
      nextAction: 'Assign sales representative for outreach call',
    });

    await this.redis.del('wholesale:summary');
    return lead;
  }

  async updateLeadStatus(id: string, status: string, assignedTo?: string, notes?: string, performedBy: string = 'Sales Lead') {
    const [lead] = await this.db.select().from(wholesaleLeads).where(eq(wholesaleLeads.id, id)).limit(1);
    if (!lead) throw new NotFoundException(`Lead '${id}' not found`);

    const updateData: any = {
      status,
      updatedAt: new Date(),
    };
    if (assignedTo) updateData.assignedTo = assignedTo;
    if (notes) updateData.notes = notes;

    const [updated] = await this.db.update(wholesaleLeads).set(updateData).where(eq(wholesaleLeads.id, id)).returning();

    await this.db.insert(wholesaleLeadActivities).values({
      id: `act_${Date.now()}`,
      leadId: id,
      type: 'status_change',
      performedBy,
      description: `Lead status updated from ${lead.status} to ${status}. ${notes || ''}`,
    });

    await this.redis.del('wholesale:summary');
    return updated;
  }

  async logLeadActivity(leadId: string, dto: LogLeadActivityDto) {
    const [lead] = await this.db.select().from(wholesaleLeads).where(eq(wholesaleLeads.id, leadId)).limit(1);
    if (!lead) throw new NotFoundException(`Lead '${leadId}' not found`);

    const [activity] = await this.db
      .insert(wholesaleLeadActivities)
      .values({
        id: `act_${Date.now()}`,
        leadId,
        type: dto.type,
        performedBy: dto.performedBy,
        description: dto.description,
        nextAction: dto.nextAction || null,
      })
      .returning();

    return activity;
  }

  /* ------------------------------------------------------------ BUYERS */
  async findAllBuyers() {
    return this.db.select().from(wholesaleBuyers).orderBy(wholesaleBuyers.companyName);
  }

  async findBuyerById(id: string) {
    const [buyer] = await this.db.select().from(wholesaleBuyers).where(eq(wholesaleBuyers.id, id)).limit(1);
    if (!buyer) throw new NotFoundException(`Wholesale Buyer '${id}' not found`);

    const orders = await this.db
      .select()
      .from(wholesaleOrders)
      .where(eq(wholesaleOrders.buyerId, id))
      .orderBy(desc(wholesaleOrders.createdAt));

    const payments = await this.db
      .select()
      .from(wholesalePayments)
      .where(eq(wholesalePayments.buyerId, id))
      .orderBy(desc(wholesalePayments.createdAt));

    return {
      ...buyer,
      orders,
      payments,
    };
  }

  async createBuyer(dto: CreateWholesaleBuyerDto) {
    const id = `buyer_${Date.now()}`;

    const [buyer] = await this.db
      .insert(wholesaleBuyers)
      .values({
        id,
        companyName: dto.companyName,
        tradeLicenseNo: dto.tradeLicenseNo || null,
        tinNumber: dto.tinNumber || null,
        contactPerson: dto.contactPerson,
        phone: dto.phone,
        email: dto.email.toLowerCase(),
        address: dto.address || null,
        city: dto.city || 'Dhaka',
        creditLimitBDT: dto.creditLimitBDT || 500000,
      })
      .returning();

    await this.redis.del('wholesale:summary');
    return buyer;
  }

  /* ------------------------------------------------------------ PRICE TIERS */
  async findAllPriceTiers(productId?: string) {
    const query = productId
      ? this.db.select().from(wholesalePriceTiers).where(eq(wholesalePriceTiers.productId, productId)).orderBy(wholesalePriceTiers.minQuantity)
      : this.db.select().from(wholesalePriceTiers).orderBy(wholesalePriceTiers.modelName, wholesalePriceTiers.minQuantity);

    return query;
  }

  /* ------------------------------------------------------------ QUOTATIONS */
  async findAllQuotations(status?: string) {
    const query = status
      ? this.db.select().from(wholesaleQuotations).where(eq(wholesaleQuotations.status, status)).orderBy(desc(wholesaleQuotations.createdAt))
      : this.db.select().from(wholesaleQuotations).orderBy(desc(wholesaleQuotations.createdAt));

    const list = await query;

    return Promise.all(
      list.map(async (quo) => {
        const items = await this.db.select().from(wholesaleQuotationItems).where(eq(wholesaleQuotationItems.quotationId, quo.id));
        return {
          ...quo,
          itemsCount: items.length,
          items,
        };
      }),
    );
  }

  async findQuotationById(id: string) {
    const [quo] = await this.db.select().from(wholesaleQuotations).where(eq(wholesaleQuotations.id, id)).limit(1);
    if (!quo) throw new NotFoundException(`Quotation '${id}' not found`);

    const items = await this.db.select().from(wholesaleQuotationItems).where(eq(wholesaleQuotationItems.quotationId, id));

    return {
      ...quo,
      items,
    };
  }

  async createQuotation(dto: CreateWholesaleQuotationDto) {
    const quotationId = `quo_${Date.now()}`;
    const quotationNumber = `QUO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    let subtotalBDT = 0;
    const itemsToInsert = dto.items.map((it, idx) => {
      const lineTotal = it.quantity * it.unitPriceBDT;
      subtotalBDT += lineTotal;

      return {
        id: `quoi_${quotationId}_${idx + 1}`,
        quotationId,
        productId: it.productId || null,
        modelName: it.modelName,
        storage: it.storage,
        grade: it.grade || 'excellent',
        quantity: it.quantity,
        unitPriceBDT: it.unitPriceBDT,
        totalPriceBDT: lineTotal,
      };
    });

    const discount = dto.discountBDT || 0;
    const totalBDT = Math.max(0, subtotalBDT - discount);

    const [quotation] = await this.db
      .insert(wholesaleQuotations)
      .values({
        id: quotationId,
        quotationNumber,
        leadId: dto.leadId || null,
        buyerId: dto.buyerId || null,
        companyName: dto.companyName,
        contactPerson: dto.contactPerson,
        phone: dto.phone,
        email: dto.email.toLowerCase(),
        status: 'sent',
        validUntil: dto.validUntil ? new Date(dto.validUntil) : new Date(Date.now() + 14 * 24 * 3600 * 1000),
        subtotalBDT,
        discountBDT: discount,
        totalBDT,
        paymentTerms: dto.paymentTerms || '50% advance, 50% upon delivery',
        deliveryLeadTime: dto.deliveryLeadTime || '2-3 business days from Central Warehouse',
        warrantyTerms: dto.warrantyTerms || '12 months B2B hardware replacement warranty',
        notes: dto.notes || null,
        preparedBy: dto.preparedBy,
      })
      .returning();

    await this.db.insert(wholesaleQuotationItems).values(itemsToInsert);

    // If quotation is linked to a lead, update lead status to quotation_sent and log activity
    if (dto.leadId) {
      await this.db
        .update(wholesaleLeads)
        .set({ status: 'quotation_sent', updatedAt: new Date() })
        .where(eq(wholesaleLeads.id, dto.leadId));

      await this.db.insert(wholesaleLeadActivities).values({
        id: `act_${Date.now()}`,
        leadId: dto.leadId,
        type: 'email',
        performedBy: dto.preparedBy,
        description: `Formal quotation ${quotationNumber} (৳${totalBDT.toLocaleString()}) prepared and sent to ${dto.contactPerson}.`,
        nextAction: 'Follow up on proposal acceptance within 3 business days',
      });
    }

    await this.redis.del('wholesale:summary');
    return this.findQuotationById(quotationId);
  }

  /* ------------------------------------------------------------ CONVERT QUOTATION TO WHOLESALE ORDER */
  async convertQuotationToOrder(quotationId: string, dto: ConvertQuoteToOrderDto) {
    const quo = await this.findQuotationById(quotationId);

    if (quo.status === 'converted_to_order') {
      throw new BadRequestException('Quotation has already been converted to an active order');
    }

    // Ensure a Wholesale Buyer profile exists
    let buyerId = quo.buyerId;
    if (!buyerId) {
      const [existingBuyer] = await this.db.select().from(wholesaleBuyers).where(eq(wholesaleBuyers.email, quo.email)).limit(1);
      if (existingBuyer) {
        buyerId = existingBuyer.id;
      } else {
        const newBuyer = await this.createBuyer({
          companyName: quo.companyName,
          contactPerson: quo.contactPerson,
          phone: quo.phone,
          email: quo.email,
          address: dto.deliveryAddress,
        });
        buyerId = newBuyer.id;
      }
    }

    const orderId = `wo_${Date.now()}`;
    const orderNumber = `WO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    let totalUnits = 0;
    quo.items.forEach((it) => (totalUnits += it.quantity));

    const orderItemsToInsert = quo.items.map((it, idx) => ({
      id: `woi_${orderId}_${idx + 1}`,
      orderId,
      productId: it.productId,
      modelName: it.modelName,
      storage: it.storage,
      grade: it.grade,
      quantity: it.quantity,
      unitPriceBDT: it.unitPriceBDT,
      totalPriceBDT: it.totalPriceBDT,
      assignedDeviceUnitIds: [],
    }));

    const [order] = await this.db
      .insert(wholesaleOrders)
      .values({
        id: orderId,
        orderNumber,
        quotationId,
        buyerId,
        companyName: quo.companyName,
        contactPerson: quo.contactPerson,
        phone: quo.phone,
        status: 'confirmed',
        totalUnits,
        subtotalBDT: quo.subtotalBDT,
        deliveryFeeBDT: 0,
        totalBDT: quo.totalBDT,
        paidAmountBDT: 0,
        dueAmountBDT: quo.totalBDT,
        paymentStatus: 'unpaid',
        deliveryAddress: dto.deliveryAddress || 'Central Pickup / Delivery',
        assignedWarehouseId: dto.assignedWarehouseId || 'loc_hub_dhanmondi',
        notes: dto.notes || `Converted from quotation ${quo.quotationNumber}`,
      })
      .returning();

    await this.db.insert(wholesaleOrderItems).values(orderItemsToInsert);

    // Update quotation status
    await this.db
      .update(wholesaleQuotations)
      .set({ status: 'converted_to_order', updatedAt: new Date() })
      .where(eq(wholesaleQuotations.id, quotationId));

    // Update lead status if linked
    if (quo.leadId) {
      await this.db
        .update(wholesaleLeads)
        .set({ status: 'order_confirmed', buyerId, updatedAt: new Date() })
        .where(eq(wholesaleLeads.id, quo.leadId));

      await this.db.insert(wholesaleLeadActivities).values({
        id: `act_${Date.now()}`,
        leadId: quo.leadId,
        type: 'status_change',
        performedBy: 'Sales Operations',
        description: `Quotation ${quo.quotationNumber} signed off. Converted to Wholesale Order ${orderNumber} for ৳${quo.totalBDT.toLocaleString()}.`,
        nextAction: 'Initiate serial/IMEI hardware reservation at Central Warehouse',
      });
    }

    // Update buyer purchase ledger
    const [buyer] = await this.db.select().from(wholesaleBuyers).where(eq(wholesaleBuyers.id, buyerId)).limit(1);
    if (buyer) {
      await this.db
        .update(wholesaleBuyers)
        .set({
          totalOrdersCount: buyer.totalOrdersCount + 1,
          totalPurchasedBDT: buyer.totalPurchasedBDT + quo.totalBDT,
          totalDueBDT: buyer.totalDueBDT + quo.totalBDT,
          updatedAt: new Date(),
        })
        .where(eq(wholesaleBuyers.id, buyerId));
    }

    await this.redis.del('wholesale:summary');
    return this.findOrderById(orderId);
  }

  /* ------------------------------------------------------------ ORDERS */
  async findAllOrders(status?: string) {
    const query = status
      ? this.db.select().from(wholesaleOrders).where(eq(wholesaleOrders.status, status)).orderBy(desc(wholesaleOrders.createdAt))
      : this.db.select().from(wholesaleOrders).orderBy(desc(wholesaleOrders.createdAt));

    const list = await query;

    return Promise.all(
      list.map(async (ord) => {
        const items = await this.db.select().from(wholesaleOrderItems).where(eq(wholesaleOrderItems.orderId, ord.id));
        const [warehouse] = await this.db.select().from(stockLocations).where(eq(stockLocations.id, ord.assignedWarehouseId));
        return {
          ...ord,
          warehouse,
          itemsCount: items.length,
          items,
        };
      }),
    );
  }

  async findOrderById(id: string) {
    const [order] = await this.db.select().from(wholesaleOrders).where(eq(wholesaleOrders.id, id)).limit(1);
    if (!order) throw new NotFoundException(`Wholesale Order '${id}' not found`);

    const items = await this.db.select().from(wholesaleOrderItems).where(eq(wholesaleOrderItems.orderId, id));
    const [buyer] = await this.db.select().from(wholesaleBuyers).where(eq(wholesaleBuyers.id, order.buyerId));
    const [warehouse] = await this.db.select().from(stockLocations).where(eq(stockLocations.id, order.assignedWarehouseId));
    const payments = await this.db.select().from(wholesalePayments).where(eq(wholesalePayments.orderId, id));

    return {
      ...order,
      buyer,
      warehouse,
      items,
      payments,
    };
  }

  async updateOrderStatus(id: string, status: string, notes?: string) {
    const [updated] = await this.db
      .update(wholesaleOrders)
      .set({
        status,
        notes,
        updatedAt: new Date(),
      })
      .where(eq(wholesaleOrders.id, id))
      .returning();

    await this.redis.del('wholesale:summary');
    return updated;
  }

  /* ------------------------------------------------------------ PAYMENTS */
  async recordPayment(dto: RecordWholesalePaymentDto) {
    const order = await this.findOrderById(dto.orderId);
    const paymentId = `wpay_${Date.now()}`;
    const paymentNumber = `WPAY-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const [payment] = await this.db
      .insert(wholesalePayments)
      .values({
        id: paymentId,
        paymentNumber,
        buyerId: dto.buyerId,
        orderId: dto.orderId,
        amountBDT: dto.amountBDT,
        paymentMethod: dto.paymentMethod || 'bank_transfer',
        transactionReference: dto.transactionReference || null,
        receivedBy: dto.receivedBy,
        notes: dto.notes || null,
      })
      .returning();

    // Update order balances
    const newPaid = order.paidAmountBDT + dto.amountBDT;
    const newDue = Math.max(0, order.dueAmountBDT - dto.amountBDT);
    const paymentStatus = newDue === 0 ? 'paid' : 'partially_paid';

    await this.db
      .update(wholesaleOrders)
      .set({
        paidAmountBDT: newPaid,
        dueAmountBDT: newDue,
        paymentStatus,
        updatedAt: new Date(),
      })
      .where(eq(wholesaleOrders.id, dto.orderId));

    // Update buyer balance
    const [buyer] = await this.db.select().from(wholesaleBuyers).where(eq(wholesaleBuyers.id, dto.buyerId)).limit(1);
    if (buyer) {
      await this.db
        .update(wholesaleBuyers)
        .set({
          totalPaidBDT: buyer.totalPaidBDT + dto.amountBDT,
          totalDueBDT: Math.max(0, buyer.totalDueBDT - dto.amountBDT),
          updatedAt: new Date(),
        })
        .where(eq(wholesaleBuyers.id, dto.buyerId));
    }

    await this.redis.del('wholesale:summary');
    return payment;
  }
}
