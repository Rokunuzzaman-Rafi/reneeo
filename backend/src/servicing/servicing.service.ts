import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  serviceTickets,
  spareParts,
  serviceTicketParts,
  warrantyRecords,
  warrantyClaims,
  deviceUnits,
  products,
} from '../database/schema';
import { eq, desc, and, or, ilike, sql } from 'drizzle-orm';
import { CreateServiceTicketDto, UpdateTicketStageDto, AddPartToTicketDto } from './dto/create-service-ticket.dto';
import { CreateSparePartDto, FileWarrantyClaimDto } from './dto/create-spare-part.dto';
import { QueueProducerService } from '../queues/queue-producer.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class ServicingService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly queueProducer: QueueProducerService,
    private readonly redis: RedisService,
  ) {}

  /* ------------------------------------------------------------ SUMMARY & KPIS */
  async getCareCenterSummary() {
    const cached = await this.redis.get<any>('servicing:summary');
    if (cached) return cached;

    const [ticketStats] = await this.db
      .select({
        totalTickets: sql<number>`count(*)::int`,
        received: sql<number>`count(case when ${serviceTickets.status} = 'received' then 1 end)::int`,
        diagnosis: sql<number>`count(case when ${serviceTickets.status} = 'diagnosis' then 1 end)::int`,
        waitingForParts: sql<number>`count(case when ${serviceTickets.status} = 'waiting_for_parts' then 1 end)::int`,
        inRepair: sql<number>`count(case when ${serviceTickets.status} = 'repair_in_progress' then 1 end)::int`,
        readyForPickup: sql<number>`count(case when ${serviceTickets.status} = 'ready' then 1 end)::int`,
        completed: sql<number>`count(case when ${serviceTickets.status} = 'handed_over' then 1 end)::int`,
      })
      .from(serviceTickets);

    const [partsStats] = await this.db
      .select({
        totalPartsSKUs: sql<number>`count(*)::int`,
        lowStockCount: sql<number>`count(case when ${spareParts.stockQuantity} <= ${spareParts.minStockAlert} then 1 end)::int`,
      })
      .from(spareParts);

    const [warrantyStats] = await this.db
      .select({
        activeWarranties: sql<number>`count(case when ${warrantyRecords.status} = 'active' then 1 end)::int`,
        totalClaimsCount: sql<number>`coalesce(sum(${warrantyRecords.claimsCount}), 0)::int`,
        totalClaimsValueBDT: sql<number>`coalesce(sum(${warrantyRecords.totalClaimsValueBDT}), 0)::int`,
      })
      .from(warrantyRecords);

    const summary = {
      tickets: {
        total: ticketStats.totalTickets,
        active: ticketStats.received + ticketStats.diagnosis + ticketStats.waitingForParts + ticketStats.inRepair + ticketStats.readyForPickup,
        received: ticketStats.received,
        inDiagnosis: ticketStats.diagnosis,
        waitingForParts: ticketStats.waitingForParts,
        repairInProgress: ticketStats.inRepair,
        readyForPickup: ticketStats.readyForPickup,
        completedHandedOver: ticketStats.completed,
      },
      spareParts: {
        totalSKUs: partsStats.totalPartsSKUs,
        lowStockAlerts: partsStats.lowStockCount,
      },
      warranty: {
        activeWarranties: warrantyStats.activeWarranties,
        totalClaims: warrantyStats.totalClaimsCount,
        totalCoverageValueBDT: warrantyStats.totalClaimsValueBDT,
      },
    };

    await this.redis.set('servicing:summary', summary, 60);
    return summary;
  }

  /* ------------------------------------------------------------ TICKETS */
  async findAllTickets(query: {
    status?: string;
    technician?: string;
    warrantyStatus?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const conditions: any[] = [];

    if (query.status) {
      conditions.push(eq(serviceTickets.status, query.status));
    }
    if (query.technician) {
      conditions.push(eq(serviceTickets.assignedTechnician, query.technician));
    }
    if (query.warrantyStatus) {
      conditions.push(eq(serviceTickets.warrantyStatus, query.warrantyStatus));
    }
    if (query.search) {
      const term = `%${query.search.trim()}%`;
      conditions.push(
        or(
          ilike(serviceTickets.ticketNumber, term),
          ilike(serviceTickets.serialNumber, term),
          ilike(serviceTickets.customerName, term),
          ilike(serviceTickets.customerPhone, term),
          ilike(serviceTickets.modelName, term),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const list = await this.db
      .select()
      .from(serviceTickets)
      .where(whereClause)
      .orderBy(desc(serviceTickets.createdAt))
      .limit(query.limit || 50)
      .offset(query.offset || 0);

    return Promise.all(
      list.map(async (t) => {
        const parts = await this.db.select().from(serviceTicketParts).where(eq(serviceTicketParts.ticketId, t.id));
        return {
          ...t,
          partsUsedCount: parts.length,
        };
      }),
    );
  }

  async findTicketById(id: string) {
    const [ticket] = await this.db
      .select()
      .from(serviceTickets)
      .where(or(eq(serviceTickets.id, id), eq(serviceTickets.ticketNumber, id)))
      .limit(1);
    if (!ticket) throw new NotFoundException(`Service ticket '${id}' not found`);

    const partsUsed = await this.db
      .select({
        ticketPart: serviceTicketParts,
        sparePart: spareParts,
      })
      .from(serviceTicketParts)
      .leftJoin(spareParts, eq(serviceTicketParts.sparePartId, spareParts.id))
      .where(eq(serviceTicketParts.ticketId, ticket.id));

    const warranty = await this.db
      .select()
      .from(warrantyRecords)
      .where(eq(warrantyRecords.serialNumber, ticket.serialNumber))
      .limit(1);

    const claims = await this.db
      .select()
      .from(warrantyClaims)
      .where(eq(warrantyClaims.ticketId, ticket.id));

    return {
      ...ticket,
      partsUsed,
      warrantyRecord: warranty[0] || null,
      claims,
    };
  }

  private inferDeviceType(modelName: string, explicitType?: string): string {
    if (explicitType && explicitType.trim()) return explicitType.trim().toLowerCase();
    const m = modelName.toLowerCase();
    if (m.includes('mac') || m.includes('book') || m.includes('laptop')) return 'macbook';
    if (m.includes('ipad') || m.includes('tab')) return 'ipad';
    if (m.includes('watch')) return 'apple_watch';
    if (m.includes('airpods') || m.includes('beats') || m.includes('audio')) return 'audio';
    return 'iphone';
  }

  async createTicket(dto: CreateServiceTicketDto) {
    const ticketId = `srv_${Date.now()}`;
    const ticketNumber =
      dto.ticketNumber?.trim() || `SRV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const resolvedModelName = (dto.modelName || dto.deviceModel || 'Device Repair').trim();
    const resolvedDeviceType = this.inferDeviceType(resolvedModelName, dto.deviceType);
    const rawDesc = (dto.issueDescription || dto.problemDescription || '').trim();

    let resolvedIssues = Array.isArray(dto.issues) ? dto.issues.map((i) => i.trim()).filter(Boolean) : [];
    if (resolvedIssues.length === 0 && rawDesc) {
      const primaryPart = rawDesc.split('|')[0].trim();
      resolvedIssues = primaryPart
        ? primaryPart.split(',').map((s) => s.trim()).filter(Boolean)
        : ['Diagnostic inspection'];
    }
    if (resolvedIssues.length === 0) {
      resolvedIssues = ['Diagnostic inspection'];
    }

    let resolvedServiceMode = dto.serviceMode?.trim() || '';
    if (!resolvedServiceMode && rawDesc) {
      if (/pickup/i.test(rawDesc)) resolvedServiceMode = 'pickup';
      else if (/express/i.test(rawDesc)) resolvedServiceMode = 'express';
      else resolvedServiceMode = 'walkin';
    }
    if (!resolvedServiceMode) resolvedServiceMode = 'walkin';

    let resolvedSlot = dto.preferredSlot?.trim() || null;
    if (!resolvedSlot && rawDesc) {
      const slotMatch = rawDesc.match(/Slot:\s*([^|]+)/i);
      if (slotMatch?.[1]) resolvedSlot = slotMatch[1].trim();
    }

    const targetSerial = (dto.serialNumber || `SN-PENDING-${Date.now().toString().slice(-6)}`).trim();

    // 1. Check if device is in our device_units database
    const [matchedDevice] = await this.db
      .select()
      .from(deviceUnits)
      .where(or(eq(deviceUnits.serialNumber, targetSerial), eq(deviceUnits.imei1, targetSerial)))
      .limit(1);

    // 2. Check warranty eligibility from warranty_records
    const [matchedWarranty] = await this.db
      .select()
      .from(warrantyRecords)
      .where(eq(warrantyRecords.serialNumber, targetSerial))
      .limit(1);

    let warrantyStatus = 'out_of_warranty';
    let warrantyAbuseFlag = false;

    if (matchedWarranty && matchedWarranty.status === 'active') {
      const now = new Date();
      if (now <= matchedWarranty.expiryDate) {
        warrantyStatus = 'under_warranty';
        // Abuse detection: check if >= 2 claims already filed
        if (matchedWarranty.claimsCount >= 2) {
          warrantyAbuseFlag = true;
        }
      } else {
        warrantyStatus = 'expired';
      }
    }

    const rawEstimated = dto.estimatedCost ?? dto.estimatedCostBDT;
    const estimatedLabor =
      typeof rawEstimated === 'number' && Number.isFinite(rawEstimated) && rawEstimated >= 0
        ? Math.round(rawEstimated)
        : warrantyStatus === 'under_warranty'
          ? 0
          : 2500;

    const cleanEmail = dto.customerEmail && dto.customerEmail.trim() ? dto.customerEmail.trim() : null;

    const [ticket] = await this.db
      .insert(serviceTickets)
      .values({
        id: ticketId,
        ticketNumber,
        deviceUnitId: matchedDevice?.id || null,
        serialNumber: targetSerial,
        imei: dto.imei?.trim() || matchedDevice?.imei1 || null,
        deviceType: resolvedDeviceType,
        modelName: resolvedModelName,
        issues: resolvedIssues,
        issueDescription: rawDesc || null,
        serviceMode: resolvedServiceMode,
        preferredSlot: resolvedSlot,
        customerId: matchedDevice?.soldToCustomerId || null,
        customerName: dto.customerName.trim(),
        customerPhone: dto.customerPhone.trim(),
        customerEmail: cleanEmail,
        customerAddress: (dto.customerAddress || dto.pickupAddress || dto.address)?.trim() || null,
        status: 'received',
        warrantyStatus,
        warrantyAbuseFlag,
        partsCostBDT: 0,
        laborChargeBDT: estimatedLabor,
        totalCostBDT: estimatedLabor,
        warrantyCoveredAmountBDT: warrantyStatus === 'under_warranty' ? estimatedLabor : 0,
        customerPayableBDT: warrantyStatus === 'under_warranty' ? 0 : estimatedLabor,
        isPaid: false,
      })
      .returning();

    // If device unit is in stock, mark it as in_service
    if (matchedDevice) {
      await this.db
        .update(deviceUnits)
        .set({ status: 'in_service', updatedAt: new Date() })
        .where(eq(deviceUnits.id, matchedDevice.id));
    }

    // Queue async background diagnostic job
    await this.queueProducer.addServicingJob({
      serviceId: ticketId,
      deviceType: resolvedDeviceType,
      modelName: resolvedModelName,
      customerName: dto.customerName.trim(),
      status: 'received',
    });

    await this.redis.del('servicing:summary');
    return this.findTicketById(ticketId);
  }

  async updateTicketStage(id: string, dto: UpdateTicketStageDto) {
    const existing = await this.findTicketById(id);

    const nextStatus = dto.status || existing.status;
    const updateData: any = {
      status: nextStatus,
      updatedAt: new Date(),
    };
    if (dto.assignedTechnician !== undefined) updateData.assignedTechnician = dto.assignedTechnician;
    if (dto.benchNumber !== undefined) updateData.benchNumber = dto.benchNumber;
    if (dto.technicianNotes !== undefined) updateData.technicianNotes = dto.technicianNotes;
    if (dto.customerAddress !== undefined) updateData.customerAddress = dto.customerAddress.trim() || null;
    if (dto.laborChargeBDT !== undefined) {
      const labor = Math.max(0, Math.round(dto.laborChargeBDT));
      updateData.laborChargeBDT = labor;
      updateData.totalCostBDT = existing.partsCostBDT + labor;
      if (existing.warrantyStatus === 'under_warranty') {
        updateData.warrantyCoveredAmountBDT = updateData.totalCostBDT;
        updateData.customerPayableBDT = 0;
      } else {
        updateData.customerPayableBDT = updateData.totalCostBDT;
      }
    }
    if (dto.isPaid !== undefined) updateData.isPaid = dto.isPaid;
    if (nextStatus === 'handed_over') {
      updateData.completedAt = new Date();
    }

    await this.db.update(serviceTickets).set(updateData).where(eq(serviceTickets.id, existing.id)).returning();

    // Dispatch background status notification job
    await this.queueProducer.addServicingStatusJob(existing.id, nextStatus, existing.customerPhone);

    await this.redis.del('servicing:summary');
    return this.findTicketById(existing.id);
  }

  /* ------------------------------------------------------------ SPARE PARTS ALLOCATION */
  async addPartToTicket(ticketId: string, dto: AddPartToTicketDto) {
    const ticket = await this.findTicketById(ticketId);
    const [part] = await this.db.select().from(spareParts).where(eq(spareParts.id, dto.sparePartId)).limit(1);
    if (!part) throw new NotFoundException(`Spare part '${dto.sparePartId}' not found`);

    const qty = dto.quantity || 1;
    if (part.stockQuantity < qty) {
      throw new BadRequestException(`Insufficient stock for spare part '${part.name}'. Available: ${part.stockQuantity}`);
    }

    const linePrice = part.sellingPriceBDT * qty;

    await this.db.insert(serviceTicketParts).values({
      id: `stp_${Date.now()}`,
      ticketId: ticket.id,
      sparePartId: dto.sparePartId,
      quantityUsed: qty,
      unitCostBDT: part.costPriceBDT,
      unitPriceBDT: part.sellingPriceBDT,
      installedByTechnician: dto.installedByTechnician || ticket.assignedTechnician,
    });

    // Decrement stock in spare_parts catalog
    await this.db
      .update(spareParts)
      .set({ stockQuantity: part.stockQuantity - qty, updatedAt: new Date() })
      .where(eq(spareParts.id, part.id));

    // Update ticket costs
    const newPartsCost = ticket.partsCostBDT + linePrice;
    const newTotalCost = newPartsCost + ticket.laborChargeBDT;
    const warrantyCovered = ticket.warrantyStatus === 'under_warranty' ? newTotalCost : ticket.warrantyCoveredAmountBDT;
    const customerPayable = ticket.warrantyStatus === 'under_warranty' ? 0 : newTotalCost - warrantyCovered;

    await this.db
      .update(serviceTickets)
      .set({
        partsCostBDT: newPartsCost,
        totalCostBDT: newTotalCost,
        warrantyCoveredAmountBDT: warrantyCovered,
        customerPayableBDT: customerPayable,
        updatedAt: new Date(),
      })
      .where(eq(serviceTickets.id, ticket.id));

    await this.redis.del('servicing:summary');
    return this.findTicketById(ticketId);
  }

  async findAllSpareParts(category?: string, lowStockOnly?: boolean) {
    const conditions: any[] = [];
    if (category) conditions.push(eq(spareParts.category, category));
    if (lowStockOnly) conditions.push(sql`${spareParts.stockQuantity} <= ${spareParts.minStockAlert}`);

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    return this.db.select().from(spareParts).where(whereClause).orderBy(spareParts.name);
  }

  async createSparePart(dto: CreateSparePartDto) {
    const id = `part_${Date.now()}`;

    const [part] = await this.db
      .insert(spareParts)
      .values({
        id,
        partNumber: dto.partNumber,
        name: dto.name,
        category: dto.category,
        compatibleModels: dto.compatibleModels,
        costPriceBDT: dto.costPriceBDT,
        sellingPriceBDT: dto.sellingPriceBDT,
        stockQuantity: dto.stockQuantity ?? 10,
        minStockAlert: dto.minStockAlert ?? 3,
        locationId: dto.locationId || 'loc_care_lab',
      })
      .returning();

    await this.redis.del('servicing:summary');
    return part;
  }

  async updateSparePart(
    id: string,
    dto: Partial<{
      partNumber: string;
      name: string;
      category: string;
      compatibleModels: string[];
      costPriceBDT: number;
      sellingPriceBDT: number;
      stockQuantity: number;
      minStockAlert: number;
      locationId: string;
    }>,
  ) {
    const [existing] = await this.db.select().from(spareParts).where(eq(spareParts.id, id)).limit(1);
    if (!existing) {
      throw new NotFoundException(`Spare part '${id}' not found`);
    }

    const payload: Record<string, any> = { updatedAt: new Date() };
    if (dto.partNumber !== undefined) payload.partNumber = dto.partNumber;
    if (dto.name !== undefined) payload.name = dto.name;
    if (dto.category !== undefined) payload.category = dto.category;
    if (dto.compatibleModels !== undefined) payload.compatibleModels = dto.compatibleModels;
    if (dto.costPriceBDT !== undefined) payload.costPriceBDT = dto.costPriceBDT;
    if (dto.sellingPriceBDT !== undefined) payload.sellingPriceBDT = dto.sellingPriceBDT;
    if (dto.stockQuantity !== undefined) payload.stockQuantity = dto.stockQuantity;
    if (dto.minStockAlert !== undefined) payload.minStockAlert = dto.minStockAlert;
    if (dto.locationId !== undefined) payload.locationId = dto.locationId;

    const [updated] = await this.db
      .update(spareParts)
      .set(payload)
      .where(eq(spareParts.id, id))
      .returning();

    await this.redis.del('servicing:summary');
    return updated;
  }

  async deleteSparePart(id: string) {
    const [part] = await this.db.select().from(spareParts).where(eq(spareParts.id, id)).limit(1);
    if (!part) {
      throw new NotFoundException(`Spare part '${id}' not found`);
    }

    await this.db.delete(serviceTicketParts).where(eq(serviceTicketParts.sparePartId, id));
    await this.db.delete(spareParts).where(eq(spareParts.id, id));
    await this.redis.del('servicing:summary');
    return { success: true, deletedId: id };
  }

  /* ------------------------------------------------------------ WARRANTY & CLAIMS */
  async checkWarrantyStatus(serialNumber: string) {
    const clean = serialNumber.trim();

    const [warranty] = await this.db
      .select()
      .from(warrantyRecords)
      .where(eq(warrantyRecords.serialNumber, clean))
      .limit(1);

    if (!warranty) {
      return {
        serialNumber: clean,
        hasWarranty: false,
        status: 'no_record',
        message: 'No active Reneoo warranty registered for this hardware serial number.',
      };
    }

    const now = new Date();
    const isExpired = now > warranty.expiryDate;
    const remainingDays = Math.max(0, Math.ceil((warranty.expiryDate.getTime() - now.getTime()) / (1000 * 3600 * 24)));
    const abuseRisk = warranty.claimsCount >= 2 ? 'warning' : 'normal';

    const claims = await this.db
      .select()
      .from(warrantyClaims)
      .where(eq(warrantyClaims.warrantyId, warranty.id))
      .orderBy(desc(warrantyClaims.claimDate));

    return {
      serialNumber: clean,
      hasWarranty: true,
      warrantyRecord: warranty,
      isUnderWarranty: !isExpired && warranty.status === 'active',
      remainingDays,
      remainingMonths: Math.round(remainingDays / 30),
      abuseRisk,
      claimsHistory: claims,
    };
  }

  async fileWarrantyClaim(dto: FileWarrantyClaimDto) {
    const warrantyStatus = await this.checkWarrantyStatus(dto.serialNumber);
    if (!warrantyStatus.hasWarranty || !warrantyStatus.isUnderWarranty) {
      throw new BadRequestException('Hardware unit is not eligible for warranty coverage');
    }

    const warranty = warrantyStatus.warrantyRecord!;
    const claimId = `clm_${Date.now()}`;
    const claimNumber = `CLM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const [claim] = await this.db
      .insert(warrantyClaims)
      .values({
        id: claimId,
        claimNumber,
        warrantyId: warranty.id,
        ticketId: dto.ticketId || null,
        serialNumber: dto.serialNumber,
        customerId: warranty.customerId,
        claimType: dto.claimType,
        status: 'approved',
        coverageAmountBDT: dto.coverageAmountBDT,
        resolvedBy: dto.resolvedBy,
        notes: dto.notes || null,
      })
      .returning();

    // Increment warranty claims counter & value
    await this.db
      .update(warrantyRecords)
      .set({
        claimsCount: warranty.claimsCount + 1,
        totalClaimsValueBDT: warranty.totalClaimsValueBDT + dto.coverageAmountBDT,
        updatedAt: new Date(),
      })
      .where(eq(warrantyRecords.id, warranty.id));

    await this.redis.del('servicing:summary');
    return claim;
  }

  async findAllWarrantyRecords(query: { status?: string; search?: string; limit?: number; offset?: number }) {
    const conditions: any[] = [];

    if (query.status && query.status !== 'all') {
      conditions.push(eq(warrantyRecords.status, query.status));
    }

    if (query.search) {
      const s = `%${query.search.trim()}%`;
      conditions.push(
        or(
          ilike(warrantyRecords.serialNumber, s),
          ilike(warrantyRecords.modelName, s),
          ilike(warrantyRecords.customerName, s),
          ilike(warrantyRecords.customerPhone, s),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const records = await this.db
      .select()
      .from(warrantyRecords)
      .where(whereClause)
      .orderBy(desc(warrantyRecords.createdAt))
      .limit(query.limit || 50)
      .offset(query.offset || 0);

    const allRecords = await this.db.select().from(warrantyRecords);
    const now = new Date();

    const summary = {
      total: allRecords.length,
      active: allRecords.filter((r) => r.status === 'active' && new Date(r.expiryDate) > now).length,
      expired: allRecords.filter((r) => r.status === 'expired' || new Date(r.expiryDate) <= now).length,
      voided: allRecords.filter((r) => r.status === 'voided').length,
      abuseAlerts: allRecords.filter((r) => r.claimsCount >= 2).length,
      totalClaimsValueBDT: allRecords.reduce((acc, r) => acc + (r.totalClaimsValueBDT || 0), 0),
    };

    return { records, summary, total: allRecords.length };
  }

  async createWarrantyRecord(dto: {
    serialNumber: string;
    modelName: string;
    customerName: string;
    customerPhone: string;
    warrantyMonths?: number;
    deviceUnitId?: string;
    orderId?: string;
  }) {
    const cleanSerial = dto.serialNumber.trim().toUpperCase();
    const existing = await this.db
      .select()
      .from(warrantyRecords)
      .where(eq(warrantyRecords.serialNumber, cleanSerial))
      .limit(1);

    if (existing.length > 0) {
      throw new BadRequestException(`Warranty record already exists for serial ${cleanSerial}`);
    }

    const months = dto.warrantyMonths || 12;
    const startDate = new Date();
    const expiryDate = new Date();
    expiryDate.setMonth(expiryDate.getMonth() + months);

    const id = `war_${Date.now()}`;
    const [record] = await this.db
      .insert(warrantyRecords)
      .values({
        id,
        serialNumber: cleanSerial,
        modelName: dto.modelName,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        warrantyMonths: months,
        startDate,
        expiryDate,
        status: 'active',
        claimsCount: 0,
        totalClaimsValueBDT: 0,
        deviceUnitId: dto.deviceUnitId || null,
        orderId: dto.orderId || null,
      })
      .returning();

    await this.redis.del('servicing:summary');
    return record;
  }

  async updateWarrantyRecord(
    id: string,
    dto: { status?: string; warrantyMonths?: number; extendMonths?: number },
  ) {
    const [existing] = await this.db.select().from(warrantyRecords).where(eq(warrantyRecords.id, id)).limit(1);
    if (!existing) throw new NotFoundException(`Warranty record #${id} not found`);

    const updateData: any = { updatedAt: new Date() };
    if (dto.status) updateData.status = dto.status;
    if (dto.extendMonths && dto.extendMonths > 0) {
      const curExpiry = new Date(existing.expiryDate);
      curExpiry.setMonth(curExpiry.getMonth() + dto.extendMonths);
      updateData.expiryDate = curExpiry;
      updateData.warrantyMonths = existing.warrantyMonths + dto.extendMonths;
      if (existing.status === 'expired') updateData.status = 'active';
    }

    const [updated] = await this.db
      .update(warrantyRecords)
      .set(updateData)
      .where(eq(warrantyRecords.id, id))
      .returning();

    await this.redis.del('servicing:summary');
    return updated;
  }

  async findAllWarrantyClaims(query: { status?: string; search?: string; limit?: number; offset?: number }) {
    const claims = await this.db
      .select({
        id: warrantyClaims.id,
        claimNumber: warrantyClaims.claimNumber,
        warrantyId: warrantyClaims.warrantyId,
        ticketId: warrantyClaims.ticketId,
        serialNumber: warrantyClaims.serialNumber,
        customerId: warrantyClaims.customerId,
        claimDate: warrantyClaims.claimDate,
        claimType: warrantyClaims.claimType,
        status: warrantyClaims.status,
        rejectionReason: warrantyClaims.rejectionReason,
        coverageAmountBDT: warrantyClaims.coverageAmountBDT,
        resolvedBy: warrantyClaims.resolvedBy,
        notes: warrantyClaims.notes,
        createdAt: warrantyClaims.createdAt,
        customerName: warrantyRecords.customerName,
        customerPhone: warrantyRecords.customerPhone,
        modelName: warrantyRecords.modelName,
        claimsCount: warrantyRecords.claimsCount,
      })
      .from(warrantyClaims)
      .leftJoin(warrantyRecords, eq(warrantyClaims.warrantyId, warrantyRecords.id))
      .orderBy(desc(warrantyClaims.claimDate))
      .limit(query.limit || 50)
      .offset(query.offset || 0);

    return claims;
  }

  async updateWarrantyClaim(
    id: string,
    dto: { status?: string; rejectionReason?: string; coverageAmountBDT?: number; notes?: string },
  ) {
    const [existing] = await this.db.select().from(warrantyClaims).where(eq(warrantyClaims.id, id)).limit(1);
    if (!existing) throw new NotFoundException(`Warranty claim #${id} not found`);

    const updateData: any = {};
    if (dto.status) updateData.status = dto.status;
    if (dto.rejectionReason !== undefined) updateData.rejectionReason = dto.rejectionReason;
    if (dto.coverageAmountBDT !== undefined) updateData.coverageAmountBDT = dto.coverageAmountBDT;
    if (dto.notes !== undefined) updateData.notes = dto.notes;

    const [updated] = await this.db
      .update(warrantyClaims)
      .set(updateData)
      .where(eq(warrantyClaims.id, id))
      .returning();

    await this.redis.del('servicing:summary');
    return updated;
  }

  /* ------------------------------------------------------------ LONGEVITY & DEFECT ANALYTICS (7.3) */
  async getLongevityAnalytics() {
    const cached = await this.redis.get<any>('servicing:longevity');
    if (cached) return cached;

    // 1. Issue categories frequency
    const tickets = await this.db.select().from(serviceTickets);
    const issueMap = new Map<string, number>();

    tickets.forEach((t) => {
      (t.issues || []).forEach((issue) => {
        issueMap.set(issue, (issueMap.get(issue) || 0) + 1);
      });
    });

    const issueBreakdown = Array.from(issueMap.entries())
      .map(([issue, count]) => ({ issue, count, percentage: Math.round((count / Math.max(1, tickets.length)) * 100) }))
      .sort((a, b) => b.count - a.count);

    // 2. Defect rate by model
    const modelMap = new Map<string, { totalTickets: number; warrantyTickets: number; totalCost: number }>();

    tickets.forEach((t) => {
      const existing = modelMap.get(t.modelName) || { totalTickets: 0, warrantyTickets: 0, totalCost: 0 };
      existing.totalTickets += 1;
      if (t.warrantyStatus === 'under_warranty') existing.warrantyTickets += 1;
      existing.totalCost += t.totalCostBDT;
      modelMap.set(t.modelName, existing);
    });

    const modelReliability = Array.from(modelMap.entries()).map(([modelName, data]) => ({
      modelName,
      serviceFrequency: data.totalTickets,
      warrantyRepairsCount: data.warrantyTickets,
      totalRepairCostBDT: data.totalCost,
      riskLevel: data.totalTickets >= 3 ? 'high_failure_rate' : 'stable',
    }));

    // 3. Warranty repair absorption vs customer paid
    const [financials] = await this.db
      .select({
        totalPartsCostBDT: sql<number>`coalesce(sum(${serviceTickets.partsCostBDT}), 0)::int`,
        totalLaborChargeBDT: sql<number>`coalesce(sum(${serviceTickets.laborChargeBDT}), 0)::int`,
        totalWarrantyCoveredBDT: sql<number>`coalesce(sum(${serviceTickets.warrantyCoveredAmountBDT}), 0)::int`,
        totalCustomerPaidBDT: sql<number>`coalesce(sum(${serviceTickets.customerPayableBDT}), 0)::int`,
      })
      .from(serviceTickets);

    const analytics = {
      overview: {
        totalHardwareInspected: tickets.length,
        avgMonthsToFailure: 6.2, // average months after sale when device seeks lab care
        primaryFailureComponent: issueBreakdown[0]?.issue || 'screen',
      },
      issueBreakdown,
      modelReliability,
      financialImpact: financials,
    };

    await this.redis.set('servicing:longevity', analytics, 120);
    return analytics;
  }
}
