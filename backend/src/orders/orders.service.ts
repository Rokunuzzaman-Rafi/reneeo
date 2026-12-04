import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { orders, orderItems, products, deviceUnits, siteSettings } from '../database/schema';
import { eq, desc, or, and } from 'drizzle-orm';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { DispatchOrderDto } from './dto/dispatch-order.dto';
import { CodSettlementDto } from './dto/cod-settlement.dto';
import { QueueProducerService } from '../queues/queue-producer.service';
import { RedisService } from '../redis/redis.service';
import { AccountingService } from '../accounting/accounting.service';
import { CourierGatewaysService } from './courier-gateways.service';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(DRIZZLE) private db: DrizzleDB,
    private readonly queueProducer: QueueProducerService,
    private readonly redis: RedisService,
    private readonly accountingService: AccountingService,
    private readonly courierGateways: CourierGatewaysService,
  ) {}

  private async getOrderItemsWithProduct(orderId: string) {
    const rawItems = await this.db
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        productId: orderItems.productId,
        name: orderItems.name,
        kind: orderItems.kind,
        tone: orderItems.tone,
        grade: orderItems.grade,
        variant: orderItems.variant,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        retailPrice: orderItems.retailPrice,
        warrantyMonths: orderItems.warrantyMonths,
        co2Saved: orderItems.co2Saved,
        image: products.featuredImage,
      })
      .from(orderItems)
      .leftJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, orderId));

    return rawItems;
  }

  async findAll(status?: string) {
    const list = status
      ? await this.db.select().from(orders).where(eq(orders.status, status)).orderBy(desc(orders.createdAt))
      : await this.db.select().from(orders).orderBy(desc(orders.createdAt));

    const ordersWithItems = await Promise.all(
      list.map(async (o) => {
        const items = await this.getOrderItemsWithProduct(o.id);
        return { ...o, items };
      }),
    );

    return ordersWithItems;
  }

  async findOne(id: string) {
    const [order] = await this.db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    const items = await this.getOrderItemsWithProduct(order.id);
    return { ...order, items };
  }

  async findByUser(userId: string) {
    const list = await this.db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    const ordersWithItems = await Promise.all(
      list.map(async (o) => {
        const items = await this.getOrderItemsWithProduct(o.id);
        return { ...o, items };
      }),
    );

    return ordersWithItems;
  }

  async create(dto: CreateOrderDto) {
    const orderId = `ORD-${Date.now().toString().slice(-6)}`;

    let calculatedSubtotal = 0;
    if (dto.items && dto.items.length > 0) {
      for (const item of dto.items) {
        calculatedSubtotal += item.unitPrice * (item.quantity || 1);
      }
    } else {
      calculatedSubtotal = dto.subtotal || 0;
    }

    const deliveryFee = dto.deliveryFee ?? 0;
    const calculatedTotal = calculatedSubtotal + deliveryFee;

    const initialStatus = dto.isPreorder ? 'Pre-order' : 'Processing';
    const initialPaymentStatus = (dto as any).paymentStatus || (dto.paymentMethod === 'Cash on delivery' ? 'Pending' : 'Paid');

    const [newOrder] = await this.db
      .insert(orders)
      .values({
        id: orderId,
        userId: dto.userId || null,
        customerName: dto.customerName,
        customerEmail: dto.customerEmail,
        customerPhone: dto.customerPhone,
        status: initialStatus,
        subtotal: calculatedSubtotal,
        deliveryFee,
        total: calculatedTotal,
        paymentMethod: dto.paymentMethod,
        paymentStatus: initialPaymentStatus,
        transactionId: dto.transactionId,
        shippingAddress: dto.shippingAddress,
        note: dto.note,
        isPreorder: dto.isPreorder ?? false,
        depositAmount: dto.depositAmount,
        expectedDate: dto.expectedDate,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    if (dto.items && dto.items.length > 0) {
      for (const item of dto.items) {
        await this.db.insert(orderItems).values({
          id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          orderId,
          productId: item.productId,
          name: item.name,
          kind: item.kind,
          tone: item.tone,
          grade: item.grade,
          variant: item.variant,
          quantity: item.quantity || 1,
          unitPrice: item.unitPrice,
          retailPrice: item.retailPrice,
          warrantyMonths: item.warrantyMonths || 12,
          co2Saved: typeof item.co2Saved === 'number' ? item.co2Saved : 54,
        });
      }
    }

    // Invalidate analytics cache
    await this.redis.del('analytics:summary');

    // Dispatch background job to BullMQ queue
    await this.queueProducer.addOrderCreatedJob({
      orderId,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      total: calculatedTotal,
      status: dto.isPreorder ? 'Pre-order' : 'Processing',
      itemsCount: dto.items?.length || 0,
    });

    return this.findOne(orderId);
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const existing = await this.findOne(id);
    const updateData: any = {
      status: dto.status,
      updatedAt: new Date(),
    };
    if (dto.paymentStatus) updateData.paymentStatus = dto.paymentStatus;
    if (dto.transactionId) updateData.transactionId = dto.transactionId;
    if (dto.note) updateData.note = dto.note;

    await this.db.update(orders).set(updateData).where(eq(orders.id, id));

    // Invalidate analytics cache
    await this.redis.del('analytics:summary');

    // Dispatch background status notification job to BullMQ
    await this.queueProducer.addOrderStatusJob(id, dto.status, existing.customerPhone);

    return this.findOne(id);
  }

  /* =========================================================================
     COURIER LOGISTICS DISPATCH, SETTINGS, WAYBILL & COD SETTLEMENT
     ========================================================================= */

  private getTrackingUrl(courier: string, trackingNumber: string): string {
    const c = (courier || '').toLowerCase();
    if (c.includes('steadfast')) {
      return `https://steadfast.com.bd/t/${trackingNumber}`;
    }
    if (c.includes('pathao')) {
      return `https://merchant.pathao.com/tracking?consignment_id=${trackingNumber}`;
    }
    if (c.includes('redx')) {
      return `https://redx.com.bd/track?trackingId=${trackingNumber}`;
    }
    if (c.includes('paperfly')) {
      return `https://paperfly.com.bd/tracking?id=${trackingNumber}`;
    }
    return `https://track.${c.replace(/[^a-z0-9]/g, '')}.com.bd/track/${trackingNumber}`;
  }

  async getCourierSettings() {
    const [row] = await this.db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'courier_settings'))
      .limit(1);

    if (row && row.value) {
      return row.value;
    }

    const defaultSettings = {
      defaultProvider: 'Steadfast',
      pickupHub: 'Reneoo Central Hub (Dhanmondi)',
      pickupAddress: 'House 18, Road 27, Dhanmondi, Dhaka 1209',
      pickupPhone: '+880 1711 002233',
      autoDispatchOnPack: false,
      steadfast: {
        apiKey: 'st_live_k94j2026x',
        secretKey: 'st_sec_88492019',
        liveMode: true,
        autoCreateConsignment: true,
      },
      pathao: {
        clientId: 'pth_app_77491',
        clientSecret: 'pth_sec_991823',
        storeId: 'store_dhaka_01',
        liveMode: false,
      },
      redx: {
        apiToken: 'rdx_tok_4481920',
        pickupStore: 'Dhanmondi Central Hub',
        liveMode: false,
      },
      paperfly: {
        username: 'reneoo_bd',
        password: '•••',
        liveMode: false,
      },
      inHouse: {
        riderFleetCount: 4,
        sameDayCutoff: '16:00',
      },
    };

    return defaultSettings;
  }

  async updateCourierSettings(settingsData: any) {
    const [saved] = await this.db
      .insert(siteSettings)
      .values({
        key: 'courier_settings',
        value: settingsData,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: settingsData,
          updatedAt: new Date(),
        },
      })
      .returning();

    return saved.value;
  }

  async testCourierConnection(provider: string, credentials: any) {
    return this.courierGateways.testConnection(provider, credentials);
  }

  async dispatchOrder(id: string, dto: DispatchOrderDto) {
    const order = await this.findOne(id);
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    let assignedUnitId: string | null = null;
    let unitDetails: any = null;

    if (dto.barcodeOrSerial) {
      const [unit] = await this.db
        .select()
        .from(deviceUnits)
        .where(
          or(
            eq(deviceUnits.serialNumber, dto.barcodeOrSerial),
            eq(deviceUnits.imei1, dto.barcodeOrSerial),
            eq(deviceUnits.id, dto.barcodeOrSerial),
          ),
        )
        .limit(1);

      if (unit) {
        assignedUnitId = unit.id;
        unitDetails = unit;
        await this.db
          .update(deviceUnits)
          .set({
            status: 'in_transit',
            soldOrderId: order.id,
            soldAt: new Date(),
          })
          .where(eq(deviceUnits.id, unit.id));
      }
    }

    // Calculate COD amount
    let targetCodBDT = 0;
    if (dto.codAmount !== undefined) {
      targetCodBDT = dto.codAmount;
    } else if (order.paymentStatus === 'Paid') {
      targetCodBDT = 0;
    } else if (order.isPreorder && order.depositAmount) {
      targetCodBDT = Math.max(0, order.total - order.depositAmount);
    } else {
      targetCodBDT = order.total;
    }

    const settings = await this.getCourierSettings();
    const cLower = (dto.courierName || '').toLowerCase();

    // Delegate to courier gateway
    let dispatchRes;
    if (cLower.includes('pathao')) {
      dispatchRes = await this.courierGateways.dispatchPathao(order, targetCodBDT, settings, dto);
    } else if (cLower.includes('redx')) {
      dispatchRes = await this.courierGateways.dispatchRedX(order, targetCodBDT, settings, dto);
    } else if (cLower.includes('paperfly')) {
      dispatchRes = await this.courierGateways.dispatchPaperfly(order, targetCodBDT, settings, dto);
    } else if (cLower.includes('in-house')) {
      dispatchRes = await this.courierGateways.dispatchInHouse(order, targetCodBDT, settings, dto);
    } else {
      dispatchRes = await this.courierGateways.dispatchSteadfast(order, targetCodBDT, settings, dto);
    }

    const trackingNumber = dispatchRes.trackingNumber;

    const [updated] = await this.db
      .update(orders)
      .set({
        status: 'Shipped',
        courierName: dispatchRes.courierName,
        trackingNumber,
        courierStatus: 'in_transit_for_delivery',
        codCollectedBDT: targetCodBDT,
        assignedDeviceUnitId: assignedUnitId || order.assignedDeviceUnitId,
        note: dto.courierNotes ? (order.note ? `${order.note} | ${dto.courierNotes}` : dto.courierNotes) : order.note,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    // Invalidate analytics cache
    await this.redis.del('analytics:summary');

    // Notify BullMQ
    await this.queueProducer.addOrderStatusJob(id, 'Shipped', order.customerPhone);

    return {
      order: updated,
      consignment: {
        ...dispatchRes,
        assignedDevice: unitDetails ? { serial: unitDetails.serialNumber, model: unitDetails.modelName } : null,
      },
    };
  }

  async getWaybill(id: string) {
    const order = await this.findOne(id);
    if (!order) {
      throw new NotFoundException(`Order #${id} not found`);
    }

    const settings = await this.getCourierSettings();

    const isPaid = order.paymentStatus === 'Paid';
    const codDue = isPaid ? 0 : (order.codCollectedBDT || order.total);
    const courierName = order.courierName || settings.defaultProvider || 'Steadfast';

    // Courier-specific metadata for waybill styling
    const cLower = courierName.toLowerCase();
    const isPathao = cLower.includes('pathao');
    const isRedX = cLower.includes('redx');
    const isPaperfly = cLower.includes('paperfly');
    const isInHouse = cLower.includes('in-house');

    const handoverOtp = String(Math.floor(1000 + ((order.total + 3388) % 9000)));

    return {
      waybillNumber: order.trackingNumber || `WB-${order.id}`,
      barcode: order.trackingNumber || `RENEOO-${order.id}`,
      orderId: order.id,
      courierName,
      courierTrackingUrl: this.getTrackingUrl(courierName, order.trackingNumber || order.id),
      dispatchedAt: order.updatedAt,
      courierDetails: {
        providerType: isInHouse ? 'in_house' : isPathao ? 'pathao' : isRedX ? 'redx' : isPaperfly ? 'paperfly' : 'steadfast',
        hubCode: isPathao ? `PTH-STORE-${settings.pathao?.storeId || '01'}` : isRedX ? 'RDX-DHK-NORTH' : isPaperfly ? 'PPF-DHK-CENTRAL' : isInHouse ? 'VIP-DHANMONDI' : 'ST-HUB-DHAKA',
        deliveryType: isPathao ? 'Pathao 48h Express' : isRedX ? 'RedX Doorstep' : isPaperfly ? 'Paperfly Go Union' : isInHouse ? 'VIP 2-Hour White Glove' : 'Steadfast Standard Doorstep',
        handoverOtp: isInHouse ? handoverOtp : undefined,
        assignedRider: isInHouse ? 'Md. Rafiqul Islam (VIP Rider Fleet #04 - 01711-998811)' : undefined,
      },
      merchant: {
        name: 'Reneoo Certified Hardware Lab',
        hub: settings.pickupHub || 'Reneoo Central Hub (Dhanmondi)',
        address: settings.pickupAddress || 'House 18, Road 27, Dhanmondi, Dhaka 1209',
        phone: settings.pickupPhone || '+880 1711 002233',
        hotline: '16200',
        supportEmail: 'care@reneoo.com',
      },
      recipient: {
        name: order.customerName,
        phone: order.customerPhone,
        email: order.customerEmail || order.shippingAddress?.email,
        address: `${order.shippingAddress?.line1 || ''}, ${order.shippingAddress?.area || ''}, ${order.shippingAddress?.city || 'Dhaka'}`,
        city: order.shippingAddress?.city || 'Dhaka',
        area: order.shippingAddress?.area || 'Gulshan 2',
      },
      parcel: {
        items: order.items || [],
        itemCount: order.items?.reduce((sum: number, it: any) => sum + (it.quantity || 1), 0) || 1,
        weightKg: '0.45',
        type: 'Fragile Electronics / Certified Mobile Phone',
        handlingInstructions: 'FRAGILE - DO NOT DROP - VERIFY TAMPER SEAL UPON RECEIPT',
      },
      payment: {
        method: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderTotal: order.total,
        codAmountToCollect: codDue,
        isPrepaid: isPaid,
      },
      notes: order.note || 'Urgent Courier Dispatch - Priority Verified Delivery',
    };
  }

  async trackCourier(id: string) {
    const order = await this.findOne(id);
    if (!order) {
      throw new NotFoundException(`Order #${id} not found`);
    }

    const trackingNumber = order.trackingNumber || `TRK-${order.id}`;
    const courier = order.courierName || 'Steadfast';
    const cLower = courier.toLowerCase();

    const orderTime = new Date(order.createdAt).getTime();
    const updateTime = new Date(order.updatedAt).getTime();

    const isDelivered = order.status === 'Delivered';
    const isShipped = order.status === 'Shipped' || isDelivered;

    let step2Title = `Consignment Created (${courier})`;
    let step2Desc = `Waybill generated with tracking number ${trackingNumber}. Packed in tamper-proof bubble polybag.`;
    let step3Title = `Picked Up by ${courier} Rider`;
    let step3Desc = `${courier} logistics agent collected the parcel for hub sorting.`;
    let step4Title = `Sorting Hub In-Transit`;
    let step4Desc = `Parcel sorted at central hub and routed to delivery branch.`;
    let step5Title = isDelivered ? 'Delivered & Handed to Customer' : 'Out for Delivery / Doorstep Dispatch';
    let step5Desc = isDelivered
      ? `Successfully delivered. COD collection status: ${order.codSettled ? 'Settled' : 'Pending Remittance'}.`
      : 'Courier delivery executive is out for delivery. Recipient will receive OTP/call.';

    if (cLower.includes('pathao')) {
      step2Title = 'Consignment Registered on Pathao Hermes';
      step2Desc = `Order booked under merchant store ID. Tracking code: ${trackingNumber}.`;
      step3Title = 'Collected by Pathao Hero Rider';
      step3Desc = 'Pathao collection rider scanned barcode and checked polybag tamper seal.';
      step4Title = 'Pathao Central Sorting Facility (Dhanmondi)';
      step4Desc = 'Processed through high-speed sorting belt and dispatched to local delivery hub.';
      step5Title = isDelivered ? 'Delivered by Pathao Hero' : 'Out for Delivery (Pathao Live GPS Active)';
      step5Desc = isDelivered ? 'Handed to recipient. Cash remittance queued.' : 'Pathao hero rider is on the way to destination.';
    } else if (cLower.includes('redx')) {
      step2Title = 'Parcel Booked on RedX OpenAPI';
      step2Desc = `Barcode generated with RedX consignment ID ${trackingNumber}.`;
      step3Title = 'Picked Up by RedX Logistics Associate';
      step3Desc = 'RedX pickup van collected package from Reneoo Dhanmondi Central Hub.';
      step4Title = 'RedX Dhaka North Sorting Hub';
      step4Desc = 'Parcel sorted into last-mile route bin.';
      step5Title = isDelivered ? 'Delivered by RedX' : 'Out for Doorstep Handover (RedX Rider)';
    } else if (cLower.includes('paperfly')) {
      step2Title = 'Paperfly Go Order Placement Confirmed';
      step2Desc = `Package reference logged for nationwide/union delivery: ${trackingNumber}.`;
      step3Title = 'Handed to Paperfly Smart Wing';
      step3Desc = 'Paperfly linehaul team accepted package with fragile tag.';
      step4Title = 'Paperfly Central Hub (Tongi)';
      step4Desc = 'Sorted for regional doorstep branch dispatch.';
      step5Title = isDelivered ? 'Delivered to Customer Doorstep' : 'Paperfly Doorstep Handover in Progress';
    } else if (cLower.includes('in-house')) {
      step2Title = 'VIP Dispatch Manifest Issued';
      step2Desc = `Assigned to Reneoo VIP Fleet. Secure Handover OTP: ${String(Math.floor(1000 + ((order.total + 3388) % 9000)))}.`;
      step3Title = 'Handed to Dedicated Technician (Bike Fleet #04)';
      step3Desc = 'Md. Rafiqul Islam (VIP Courier Fleet) inspected seal and departed.';
      step4Title = 'In-Transit to Customer Location';
      step4Desc = 'Direct VIP express route without third-party sorting hub delays.';
      step5Title = isDelivered ? 'White-Glove VIP Handover Complete' : 'Rider Arriving at Destination (OTP Required)';
      step5Desc = isDelivered
        ? 'Customer inspected boot-up and verified delivery via secure OTP.'
        : 'VIP rider is contacting customer for doorstep handover.';
    }

    const events = [
      {
        step: 1,
        title: 'Order Confirmed & QC Inspected',
        location: 'Reneoo Central Hub (Dhanmondi)',
        timestamp: new Date(orderTime).toISOString(),
        completed: true,
        description: 'Certified hardware inspection passed and serial-locked to order.',
      },
      {
        step: 2,
        title: step2Title,
        location: 'Dhaka Logistics Hub',
        timestamp: new Date(orderTime + 3600000).toISOString(),
        completed: isShipped,
        description: step2Desc,
      },
      {
        step: 3,
        title: step3Title,
        location: 'Reneoo Fulfillment Bay',
        timestamp: new Date(orderTime + 7200000).toISOString(),
        completed: isShipped,
        description: step3Desc,
      },
      {
        step: 4,
        title: step4Title,
        location: `${order.shippingAddress?.city || 'Dhaka'} Central Sorting Hub`,
        timestamp: new Date(updateTime).toISOString(),
        completed: isShipped,
        description: step4Desc,
      },
      {
        step: 5,
        title: step5Title,
        location: `${order.shippingAddress?.area || 'Destination'}, ${order.shippingAddress?.city || 'Dhaka'}`,
        timestamp: isDelivered ? new Date(updateTime + 3600000).toISOString() : null,
        completed: isDelivered,
        description: step5Desc,
      },
    ];

    return {
      orderId: order.id,
      courier,
      trackingNumber,
      trackingUrl: this.getTrackingUrl(courier, trackingNumber),
      status: order.courierStatus || (isDelivered ? 'delivered' : isShipped ? 'in_transit' : 'pending_pickup'),
      codAmount: order.paymentStatus === 'Paid' ? 0 : (order.codCollectedBDT || order.total),
      recipient: {
        name: order.customerName,
        phone: order.customerPhone,
        city: order.shippingAddress?.city || 'Dhaka',
      },
      events,
    };
  }

  async settleCod(id: string, dto: CodSettlementDto) {
    const order = await this.findOne(id);

    const netReceivedBDT = dto.collectedAmountBDT - (dto.courierFeeBDT || 0);

    // 1. Update order payment status and COD settlement
    const [updated] = await this.db
      .update(orders)
      .set({
        paymentStatus: 'Paid',
        status: 'Delivered',
        courierStatus: 'delivered_and_collected',
        codCollectedBDT: dto.collectedAmountBDT,
        codSettled: true,
        codSettledAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    // 2. Post balanced GL double-entry journal entry to Accounting
    const bankAccount = dto.bankAccountId || 'acc_1020';
    let journalEntryId: string | null = null;
    try {
      const je = await this.accountingService.createJournalEntry({
        referenceType: 'sale_retail',
        referenceId: order.id,
        narration: `Courier COD Remittance for Order ${order.id} via ${order.courierName || 'Courier'} (Collected: ৳${dto.collectedAmountBDT}, Courier Fee: ৳${dto.courierFeeBDT || 0})`,
        postedBy: 'courier_settlement_service',
        lines: [
          {
            accountId: bankAccount,
            debitBDT: netReceivedBDT,
            creditBDT: 0,
            description: `Net COD funds deposited into bank`,
          },
          ...(dto.courierFeeBDT && dto.courierFeeBDT > 0
            ? [
                {
                  accountId: 'acc_5030', // Selling & Distribution Courier Charges
                  debitBDT: dto.courierFeeBDT,
                  creditBDT: 0,
                  description: `${order.courierName} COD collection fee`,
                },
              ]
            : []),
          {
            accountId: 'acc_4010', // Retail Sales Revenue
            debitBDT: 0,
            creditBDT: dto.collectedAmountBDT,
            description: `Sales revenue settlement for ${order.id}`,
          },
        ],
      });
      journalEntryId = je.id;
    } catch (err) {
      console.warn('Accounting auto-posting warning (non-blocking):', err.message);
    }

    return {
      order: updated,
      settlement: {
        collectedAmountBDT: dto.collectedAmountBDT,
        courierFeeBDT: dto.courierFeeBDT || 0,
        netBankDepositBDT: netReceivedBDT,
        bankAccount,
        journalEntryId,
      },
    };
  }

  async getCodSummary() {
    const allCodOrders = await this.db
      .select()
      .from(orders)
      .where(eq(orders.paymentMethod, 'Cash on delivery'));

    const byCourier: Record<string, { pendingCount: number; pendingBDT: number; settledCount: number; settledBDT: number }> = {};
    let totalPendingBDT = 0;
    let totalSettledBDT = 0;

    for (const ord of allCodOrders) {
      const cName = ord.courierName || 'Unassigned';
      if (!byCourier[cName]) {
        byCourier[cName] = { pendingCount: 0, pendingBDT: 0, settledCount: 0, settledBDT: 0 };
      }

      if (ord.codSettled) {
        byCourier[cName].settledCount++;
        byCourier[cName].settledBDT += ord.codCollectedBDT || ord.total;
        totalSettledBDT += ord.codCollectedBDT || ord.total;
      } else {
        byCourier[cName].pendingCount++;
        byCourier[cName].pendingBDT += ord.total;
        totalPendingBDT += ord.total;
      }
    }

    return {
      totalCodOrders: allCodOrders.length,
      totalPendingReceivablesBDT: totalPendingBDT,
      totalSettledBDT: totalSettledBDT,
      byCourierPartner: byCourier,
    };
  }

  async getCourierReport(query: {
    period?: string;
    date?: string;
    month?: string;
    startDate?: string;
    endDate?: string;
    courier?: string;
  }) {
    const allOrdersList = await this.db.select().from(orders).orderBy(desc(orders.createdAt));

    // Determine Date Window
    const period = query.period || 'all';
    let filterStart: Date | null = null;
    let filterEnd: Date | null = null;

    if (period === 'daily') {
      const targetDateStr = query.date || new Date().toISOString().slice(0, 10);
      filterStart = new Date(`${targetDateStr}T00:00:00.000Z`);
      filterEnd = new Date(`${targetDateStr}T23:59:59.999Z`);
    } else if (period === 'monthly') {
      const targetMonthStr = query.month || new Date().toISOString().slice(0, 7); // '2026-11'
      const [year, m] = targetMonthStr.split('-').map(Number);
      filterStart = new Date(Date.UTC(year, m - 1, 1, 0, 0, 0, 0));
      // End of month (day 0 of next month is last day of month)
      filterEnd = new Date(Date.UTC(year, m, 0, 23, 59, 59, 999));
    } else if (period === 'custom') {
      if (query.startDate) {
        filterStart = new Date(`${query.startDate}T00:00:00.000Z`);
      }
      if (query.endDate) {
        filterEnd = new Date(`${query.endDate}T23:59:59.999Z`);
      }
    }

    // Filter by Date Range
    let matchedOrders = allOrdersList.filter((ord) => {
      const orderDate = new Date(ord.createdAt);
      if (filterStart && orderDate < filterStart) return false;
      if (filterEnd && orderDate > filterEnd) return false;
      return true;
    });

    // Filter by Courier if specified
    const courierFilter =
      query.courier && query.courier.toLowerCase() !== 'all'
        ? query.courier.toLowerCase().trim()
        : null;

    if (courierFilter) {
      matchedOrders = matchedOrders.filter((ord) => {
        const cName = (ord.courierName || 'Unassigned').toLowerCase();
        return cName.includes(courierFilter);
      });
    }

    // Grouping & Aggregations
    const byCourier: Record<
      string,
      {
        courierName: string;
        totalOrders: number;
        deliveredCount: number;
        inTransitCount: number;
        pendingPickupCount: number;
        returnedCount: number;
        totalValueBDT: number;
        codValueBDT: number;
        codCollectedBDT: number;
        codSettledBDT: number;
        codPendingBDT: number;
        estimatedShippingFeeBDT: number;
        successRate: number;
        returnRate: number;
      }
    > = {};

    let totalOrders = matchedOrders.length;
    let dispatchedOrders = 0;
    let deliveredOrders = 0;
    let inTransitOrders = 0;
    let returnedOrders = 0;
    let pendingPickupOrders = 0;
    let totalOrderValueBDT = 0;
    let totalCodValueBDT = 0;
    let totalCodCollectedBDT = 0;
    let totalCodSettledBDT = 0;
    let totalCodPendingBDT = 0;
    let totalEstimatedShippingFeesBDT = 0;

    const dailyTimelineMap: Record<
      string,
      {
        date: string;
        totalOrders: number;
        deliveredCount: number;
        inTransitCount: number;
        returnedCount: number;
        totalValueBDT: number;
        codCollectedBDT: number;
        couriers: Record<string, number>;
      }
    > = {};

    for (const ord of matchedOrders) {
      const cName = ord.courierName || 'Unassigned';
      const isDelivered =
        ord.status === 'Delivered' ||
        ord.courierStatus === 'delivered' ||
        ord.courierStatus === 'delivered_and_collected';
      const isShipped =
        ord.status === 'Shipped' ||
        (ord.courierStatus && ord.courierStatus.includes('in_transit'));
      const isReturned =
        ord.status === 'Cancelled' ||
        ord.courierStatus === 'returned' ||
        ord.courierStatus === 'cancelled';
      const isDispatched =
        !!ord.courierName || ord.status === 'Shipped' || ord.status === 'Delivered';

      // Standard BD courier fee estimation
      const estimatedFee =
        ord.deliveryFee && ord.deliveryFee > 0
          ? ord.deliveryFee
          : cName.toLowerCase().includes('in-house')
            ? 60
            : cName.toLowerCase().includes('paperfly')
              ? 110
              : cName.toLowerCase().includes('pathao')
                ? 100
                : cName.toLowerCase().includes('redx')
                  ? 95
                  : 80;

      const isCod = ord.paymentMethod === 'Cash on delivery';
      const codAmt = isCod ? ord.total : 0;
      const codCollected = isCod
        ? ord.codCollectedBDT ||
          (isDelivered || ord.paymentStatus === 'Paid' ? ord.total : 0)
        : 0;
      const codSettled = isCod && (ord.codSettled || isDelivered);
      const codSettledAmt = codSettled ? codCollected : 0;
      const codPendingAmt = isCod && !codSettled ? codAmt - codCollected : 0;

      if (!byCourier[cName]) {
        byCourier[cName] = {
          courierName: cName,
          totalOrders: 0,
          deliveredCount: 0,
          inTransitCount: 0,
          pendingPickupCount: 0,
          returnedCount: 0,
          totalValueBDT: 0,
          codValueBDT: 0,
          codCollectedBDT: 0,
          codSettledBDT: 0,
          codPendingBDT: 0,
          estimatedShippingFeeBDT: 0,
          successRate: 0,
          returnRate: 0,
        };
      }

      const cData = byCourier[cName];
      cData.totalOrders++;
      cData.totalValueBDT += ord.total;
      cData.codValueBDT += codAmt;
      cData.codCollectedBDT += codCollected;
      cData.codSettledBDT += codSettledAmt;
      cData.codPendingBDT += codPendingAmt;
      cData.estimatedShippingFeeBDT += estimatedFee;

      if (isDelivered) {
        cData.deliveredCount++;
        deliveredOrders++;
      } else if (isShipped) {
        cData.inTransitCount++;
        inTransitOrders++;
      } else if (isReturned) {
        cData.returnedCount++;
        returnedOrders++;
      } else {
        cData.pendingPickupCount++;
        pendingPickupOrders++;
      }

      if (isDispatched) dispatchedOrders++;
      totalOrderValueBDT += ord.total;
      totalCodValueBDT += codAmt;
      totalCodCollectedBDT += codCollected;
      totalCodSettledBDT += codSettledAmt;
      totalCodPendingBDT += codPendingAmt;
      totalEstimatedShippingFeesBDT += estimatedFee;

      // Daily timeline binning
      const dKey = new Date(ord.createdAt).toISOString().slice(0, 10);
      if (!dailyTimelineMap[dKey]) {
        dailyTimelineMap[dKey] = {
          date: dKey,
          totalOrders: 0,
          deliveredCount: 0,
          inTransitCount: 0,
          returnedCount: 0,
          totalValueBDT: 0,
          codCollectedBDT: 0,
          couriers: {},
        };
      }
      const dayBin = dailyTimelineMap[dKey];
      dayBin.totalOrders++;
      dayBin.totalValueBDT += ord.total;
      dayBin.codCollectedBDT += codCollected;
      if (isDelivered) dayBin.deliveredCount++;
      if (isShipped) dayBin.inTransitCount++;
      if (isReturned) dayBin.returnedCount++;
      dayBin.couriers[cName] = (dayBin.couriers[cName] || 0) + 1;
    }

    // Compute percentages for each courier
    Object.values(byCourier).forEach((c) => {
      const finished = c.deliveredCount + c.returnedCount;
      c.successRate =
        finished > 0
          ? Math.round((c.deliveredCount / finished) * 100 * 10) / 10
          : c.totalOrders > 0
            ? Math.round((c.deliveredCount / c.totalOrders) * 100 * 10) / 10
            : 0;
      c.returnRate =
        c.totalOrders > 0
          ? Math.round((c.returnedCount / c.totalOrders) * 100 * 10) / 10
          : 0;
    });

    const overallFinished = deliveredOrders + returnedOrders;
    const overallSuccessRate =
      overallFinished > 0
        ? Math.round((deliveredOrders / overallFinished) * 100 * 10) / 10
        : totalOrders > 0
          ? Math.round((deliveredOrders / totalOrders) * 100 * 10) / 10
          : 0;
    const overallReturnRate =
      totalOrders > 0
        ? Math.round((returnedOrders / totalOrders) * 100 * 10) / 10
        : 0;

    const timeline = Object.values(dailyTimelineMap).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    return {
      filters: {
        period,
        date: query.date || null,
        month: query.month || null,
        startDate: query.startDate || null,
        endDate: query.endDate || null,
        courier: query.courier || 'all',
        appliedStart: filterStart ? filterStart.toISOString() : null,
        appliedEnd: filterEnd ? filterEnd.toISOString() : null,
      },
      summary: {
        totalOrders,
        dispatchedOrders,
        deliveredOrders,
        inTransitOrders,
        pendingPickupOrders,
        returnedOrders,
        overallSuccessRate,
        overallReturnRate,
        totalOrderValueBDT,
        totalCodValueBDT,
        totalCodCollectedBDT,
        totalCodSettledBDT,
        totalCodPendingBDT,
        totalEstimatedShippingFeesBDT,
        netCashRealizedBDT: totalCodSettledBDT - totalEstimatedShippingFeesBDT,
      },
      byCourierPartner: Object.values(byCourier),
      dailyTimeline: timeline,
      orders: matchedOrders.map((o) => ({
        id: o.id,
        createdAt: o.createdAt,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        city: o.shippingAddress?.city || 'Dhaka',
        area: o.shippingAddress?.area || 'Metro',
        status: o.status,
        courierName: o.courierName || 'Unassigned',
        trackingNumber: o.trackingNumber,
        courierStatus: o.courierStatus,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        total: o.total,
        deliveryFee: o.deliveryFee,
        codCollectedBDT: o.codCollectedBDT,
        codSettled: o.codSettled,
      })),
    };
  }
}
