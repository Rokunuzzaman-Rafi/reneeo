import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { rmaRequests, supplierRmaShipments, deviceUnits, orders, suppliers } from '../database/schema';
import { eq, desc, and } from 'drizzle-orm';
import { AccountingService } from '../accounting/accounting.service';
import { RedisService } from '../redis/redis.service';
import { CreateRmaDto, InspectRmaDto, CreateSupplierRmaDto } from './dto/rma.dto';

@Injectable()
export class RmaService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly accountingService: AccountingService,
    private readonly redis: RedisService,
  ) {}

  /* =========================================================================
     1. CUSTOMER RETURN & RMA REQUESTS (Section 14)
     ========================================================================= */

  async createRma(dto: CreateRmaDto) {
    // 1. Locate device unit if present in system
    const [unit] = await this.db
      .select()
      .from(deviceUnits)
      .where(eq(deviceUnits.serialNumber, dto.serialNumber))
      .limit(1);

    const randNum = Math.floor(1000 + Math.random() * 9000);
    const rmaNumber = `RMA-2026-${randNum}`;
    const id = `rma_${Date.now()}`;

    const [created] = await this.db
      .insert(rmaRequests)
      .values({
        id,
        rmaNumber,
        orderId: dto.orderId || null,
        deviceUnitId: unit ? unit.id : null,
        serialNumber: dto.serialNumber,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        reason: dto.reason,
        conditionInspected: null,
        status: 'received_in_lab',
        actionType: 'refund',
        refundAmountBDT: 0,
        replacementDeviceUnitId: null,
        notes: dto.notes || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return created;
  }

  async inspectRma(id: string, dto: InspectRmaDto) {
    const [rma] = await this.db.select().from(rmaRequests).where(eq(rmaRequests.id, id)).limit(1);
    if (!rma) {
      throw new NotFoundException(`RMA request '${id}' not found`);
    }

    let journalEntryId: string | null = null;
    let finalStatus = 'approved';

    // 1. Handle Refund Workflow
    if (dto.actionType === 'refund' && dto.refundAmountBDT && dto.refundAmountBDT > 0) {
      finalStatus = 'refunded';
      try {
        const je = await this.accountingService.createJournalEntry({
          referenceType: 'sale_retail',
          referenceId: rma.rmaNumber,
          narration: `RMA Customer Refund for ${rma.serialNumber} (${dto.conditionInspected})`,
          postedBy: 'rma_lab_technician',
          lines: [
            {
              accountId: 'acc_4010', // Debit Sales Revenue to reverse sale
              debitBDT: dto.refundAmountBDT,
              creditBDT: 0,
              description: `Sales revenue reversal for RMA ${rma.rmaNumber}`,
            },
            {
              accountId: 'acc_1020', // Credit Commercial Bank Account
              debitBDT: 0,
              creditBDT: dto.refundAmountBDT,
              description: `Refund payout to customer ${rma.customerName}`,
            },
          ],
        });
        journalEntryId = je.id;
      } catch (err) {
        console.warn('RMA Accounting auto-posting warning:', err.message);
      }
    }

    // 2. Handle Replacement Workflow
    if (dto.actionType === 'replacement') {
      finalStatus = 'replaced';
      if (dto.replacementDeviceUnitId) {
        await this.db
          .update(deviceUnits)
          .set({ status: 'sold', soldAt: new Date() })
          .where(eq(deviceUnits.id, dto.replacementDeviceUnitId));
      }
    }

    // 3. Update original device unit status to returned / in_service
    if (rma.deviceUnitId) {
      await this.db
        .update(deviceUnits)
        .set({ status: dto.conditionInspected === 'resellable' ? 'in_stock' : 'returned' })
        .where(eq(deviceUnits.id, rma.deviceUnitId));
    }

    const [updated] = await this.db
      .update(rmaRequests)
      .set({
        conditionInspected: dto.conditionInspected,
        actionType: dto.actionType,
        status: finalStatus,
        refundAmountBDT: dto.refundAmountBDT || 0,
        replacementDeviceUnitId: dto.replacementDeviceUnitId || null,
        journalEntryId,
        notes: dto.notes || rma.notes,
        updatedAt: new Date(),
      })
      .where(eq(rmaRequests.id, id))
      .returning();

    return {
      rma: updated,
      resolution: {
        action: dto.actionType,
        status: finalStatus,
        refundIssuedBDT: dto.refundAmountBDT || 0,
        journalEntryId,
      },
    };
  }

  async getRmaRequests(status?: string) {
    if (status) {
      return this.db
        .select()
        .from(rmaRequests)
        .where(eq(rmaRequests.status, status))
        .orderBy(desc(rmaRequests.createdAt));
    }
    return this.db.select().from(rmaRequests).orderBy(desc(rmaRequests.createdAt));
  }

  /* =========================================================================
     2. SUPPLIER RMA REVERSE LOGISTICS BATCHES (Section 14)
     ========================================================================= */

  async createSupplierRmaBatch(dto: CreateSupplierRmaDto) {
    const [supplier] = await this.db.select().from(suppliers).where(eq(suppliers.id, dto.supplierId)).limit(1);
    if (!supplier) {
      throw new NotFoundException(`Supplier '${dto.supplierId}' not found`);
    }

    const randNum = Math.floor(100 + Math.random() * 900);
    const batchNumber = `SUP-RMA-2026-${randNum}`;
    const id = `sup_rma_${Date.now()}`;

    const [created] = await this.db
      .insert(supplierRmaShipments)
      .values({
        id,
        batchNumber,
        supplierId: dto.supplierId,
        status: 'preparing',
        totalUnits: dto.totalUnits,
        totalClaimValueBDT: dto.totalClaimValueBDT,
        creditNoteReference: dto.creditNoteReference || null,
        shippingAgentId: dto.shippingAgentId || null,
        awbNumber: dto.awbNumber || null,
        dispatchedAt: null,
        resolvedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return {
      batch: created,
      supplier: {
        id: supplier.id,
        name: supplier.name,
        country: supplier.country,
      },
    };
  }

  async getSupplierRmaBatches() {
    const batches = await this.db.select().from(supplierRmaShipments).orderBy(desc(supplierRmaShipments.createdAt));

    return Promise.all(
      batches.map(async (b) => {
        const [supp] = await this.db.select().from(suppliers).where(eq(suppliers.id, b.supplierId)).limit(1);
        return {
          ...b,
          supplierName: supp?.name || 'Unknown Supplier',
        };
      }),
    );
  }

  async updateSupplierRmaBatch(
    id: string,
    dto: {
      status?: string;
      awbNumber?: string;
      creditNoteReference?: string;
      shippingAgentId?: string;
    },
  ) {
    const [batch] = await this.db
      .select()
      .from(supplierRmaShipments)
      .where(eq(supplierRmaShipments.id, id))
      .limit(1);

    if (!batch) {
      throw new NotFoundException(`Supplier RMA batch '${id}' not found`);
    }

    const updatePayload: Record<string, any> = { updatedAt: new Date() };
    if (dto.status) {
      updatePayload.status = dto.status;
      if (dto.status === 'dispatched' && !batch.dispatchedAt) {
        updatePayload.dispatchedAt = new Date();
      }
      if (dto.status === 'resolved' && !batch.resolvedAt) {
        updatePayload.resolvedAt = new Date();
      }
    }
    if (dto.awbNumber !== undefined) updatePayload.awbNumber = dto.awbNumber;
    if (dto.creditNoteReference !== undefined) updatePayload.creditNoteReference = dto.creditNoteReference;
    if (dto.shippingAgentId !== undefined) updatePayload.shippingAgentId = dto.shippingAgentId;

    const [updated] = await this.db
      .update(supplierRmaShipments)
      .set(updatePayload)
      .where(eq(supplierRmaShipments.id, id))
      .returning();

    const [supp] = await this.db
      .select()
      .from(suppliers)
      .where(eq(suppliers.id, updated.supplierId))
      .limit(1);

    return {
      ...updated,
      supplierName: supp?.name || 'Unknown Supplier',
    };
  }

  async updateRmaStatus(id: string, status: string, notes?: string) {
    const [rma] = await this.db.select().from(rmaRequests).where(eq(rmaRequests.id, id)).limit(1);
    if (!rma) {
      throw new NotFoundException(`RMA request '${id}' not found`);
    }

    const [updated] = await this.db
      .update(rmaRequests)
      .set({
        status,
        ...(notes ? { notes } : {}),
        updatedAt: new Date(),
      })
      .where(eq(rmaRequests.id, id))
      .returning();

    return updated;
  }
}
