import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  deviceUnits,
  stockLocations,
  stockTransfers,
  stockTransferItems,
  stockAudits,
  deviceHistoryLog,
  products,
} from '../database/schema';
import { eq, or, ilike, and, desc, sql, inArray } from 'drizzle-orm';
import { CreateDeviceUnitDto } from './dto/create-device-unit.dto';
import { BulkIntakeDeviceDto } from './dto/bulk-intake-device.dto';
import { CreateLocationDto } from './dto/create-location.dto';
import { CreateTransferDto, ReceiveTransferDto } from './dto/create-transfer.dto';
import { PerformStockAuditDto } from './dto/stock-audit.dto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class InventoryService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly redis: RedisService,
  ) {}

  /* ------------------------------------------------------------ DEVICES */
  async findAllDevices(query: {
    status?: string;
    locationId?: string;
    productId?: string;
    grade?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const conditions: any[] = [];

    if (query.status) {
      conditions.push(eq(deviceUnits.status, query.status));
    }
    if (query.locationId) {
      conditions.push(eq(deviceUnits.currentLocationId, query.locationId));
    }
    if (query.productId) {
      conditions.push(eq(deviceUnits.productId, query.productId));
    }
    if (query.grade) {
      conditions.push(eq(deviceUnits.grade, query.grade));
    }
    if (query.search) {
      const term = `%${query.search.trim()}%`;
      conditions.push(
        or(
          ilike(deviceUnits.serialNumber, term),
          ilike(deviceUnits.imei1, term),
          ilike(deviceUnits.imei2, term),
          ilike(deviceUnits.modelName, term),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const list = await this.db
      .select({
        device: deviceUnits,
        location: {
          id: stockLocations.id,
          name: stockLocations.name,
          code: stockLocations.code,
          type: stockLocations.type,
        },
      })
      .from(deviceUnits)
      .leftJoin(stockLocations, eq(deviceUnits.currentLocationId, stockLocations.id))
      .where(whereClause)
      .orderBy(desc(deviceUnits.createdAt))
      .limit(query.limit || 100)
      .offset(query.offset || 0);

    return list.map((item) => ({
      ...item.device,
      location: item.location,
      grossMargin: item.device.retailPrice - item.device.landedCost,
      marginPercentage: item.device.retailPrice > 0
        ? Math.round(((item.device.retailPrice - item.device.landedCost) / item.device.retailPrice) * 100)
        : 0,
    }));
  }

  async findDeviceById(id: string) {
    const [result] = await this.db
      .select({
        device: deviceUnits,
        location: stockLocations,
      })
      .from(deviceUnits)
      .leftJoin(stockLocations, eq(deviceUnits.currentLocationId, stockLocations.id))
      .where(eq(deviceUnits.id, id))
      .limit(1);

    if (!result) {
      throw new NotFoundException(`Device with ID '${id}' not found`);
    }

    // Fetch device history timeline
    const history = await this.db
      .select()
      .from(deviceHistoryLog)
      .where(eq(deviceHistoryLog.deviceUnitId, id))
      .orderBy(desc(deviceHistoryLog.createdAt));

    return {
      ...result.device,
      location: result.location,
      grossMargin: result.device.retailPrice - result.device.landedCost,
      timeline: history,
    };
  }

  /* ------------------------------------------------------------ HIGH SPEED SCANNER LOOKUP */
  async scanLookup(barcode: string) {
    const cleanBarcode = barcode.trim();

    const [device] = await this.db
      .select({
        device: deviceUnits,
        location: stockLocations,
      })
      .from(deviceUnits)
      .leftJoin(stockLocations, eq(deviceUnits.currentLocationId, stockLocations.id))
      .where(
        or(
          eq(deviceUnits.serialNumber, cleanBarcode),
          eq(deviceUnits.imei1, cleanBarcode),
          eq(deviceUnits.imei2, cleanBarcode),
        ),
      )
      .limit(1);

    if (!device) {
      throw new NotFoundException(`No device found with scanned barcode/IMEI: '${cleanBarcode}'`);
    }

    return {
      match: true,
      scannedBarcode: cleanBarcode,
      device: {
        ...device.device,
        location: device.location,
        grossMargin: device.device.retailPrice - device.device.landedCost,
      },
    };
  }

  /* ------------------------------------------------------------ INTAKE & BULK INTAKE */
  async createDevice(dto: CreateDeviceUnitDto, user: string = 'System Admin') {
    const freight = dto.freightCost || 0;
    const customs = dto.customsCost || 0;
    const landedCost = dto.purchaseCost + freight + customs;
    const id = `dev_RN_${Math.floor(100000 + Math.random() * 900000)}`;

    const [newDevice] = await this.db
      .insert(deviceUnits)
      .values({
        id,
        serialNumber: dto.serialNumber.trim(),
        imei1: dto.imei1.trim(),
        imei2: dto.imei2?.trim() || null,
        productId: dto.productId,
        modelName: dto.modelName,
        storage: dto.storage,
        color: dto.color,
        grade: dto.grade || 'excellent',
        batteryHealth: dto.batteryHealth ?? 95,
        batteryCycles: dto.batteryCycles ?? 100,
        purchaseCost: dto.purchaseCost,
        freightCost: freight,
        customsCost: customs,
        landedCost,
        retailPrice: dto.retailPrice,
        currentLocationId: dto.currentLocationId,
        status: 'in_stock',
        warrantyMonths: 12,
        sourceType: dto.sourceType || 'supplier_import',
        supplierName: dto.supplierName || null,
        batchNumber: dto.batchNumber || null,
        qcPassed: dto.qcPassed ?? true,
        qcNotes: dto.qcNotes || null,
      })
      .returning();

    // Log intake to audit history
    await this.db.insert(deviceHistoryLog).values({
      id: `log_intake_${id}`,
      deviceUnitId: id,
      eventType: 'intake',
      toLocationId: dto.currentLocationId,
      performedBy: user,
      description: `Hardware serial ${dto.serialNumber} received at location. Landed cost calculated: ৳${landedCost}`,
      metadata: {
        purchaseCost: dto.purchaseCost,
        freightCost: freight,
        customsCost: customs,
        landedCost,
        grade: dto.grade || 'excellent',
      },
    });

    await this.redis.delByPattern('inventory:*');
    return this.findDeviceById(id);
  }

  async bulkIntake(dto: BulkIntakeDeviceDto, user: string = 'Warehouse Lead') {
    const results: any[] = [];
    const freight = dto.freightCostPerUnit || 0;
    const customs = dto.customsCostPerUnit || 0;

    for (const d of dto.devices) {
      const created = await this.createDevice(
        {
          ...d,
          currentLocationId: dto.currentLocationId,
          supplierName: d.supplierName || dto.supplierName,
          batchNumber: d.batchNumber || dto.batchNumber,
          freightCost: d.freightCost ?? freight,
          customsCost: d.customsCost ?? customs,
        },
        user,
      );
      results.push(created);
    }

    return {
      success: true,
      count: results.length,
      devices: results,
    };
  }

  async updateDeviceStatus(
    id: string,
    status: string,
    notes?: string,
    performedBy: string = 'Staff',
  ) {
    const existing = await this.findDeviceById(id);

    await this.db
      .update(deviceUnits)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(deviceUnits.id, id));

    await this.db.insert(deviceHistoryLog).values({
      id: `log_status_${id}_${Date.now()}`,
      deviceUnitId: id,
      eventType: 'status_change',
      performedBy,
      description: `Status changed from ${existing.status} to ${status}. ${notes || ''}`,
      metadata: { fromStatus: existing.status, toStatus: status, notes },
    });

    await this.redis.delByPattern('inventory:*');
    return this.findDeviceById(id);
  }

  /* ------------------------------------------------------------ LOCATIONS */
  async findAllLocations() {
    const locs = await this.db.select().from(stockLocations).orderBy(stockLocations.name);

    // Compute live device count per location
    const counts = await this.db
      .select({
        locationId: deviceUnits.currentLocationId,
        count: sql<number>`count(*)::int`,
        assetValue: sql<number>`coalesce(sum(${deviceUnits.landedCost}), 0)::int`,
      })
      .from(deviceUnits)
      .where(eq(deviceUnits.status, 'in_stock'))
      .groupBy(deviceUnits.currentLocationId);

    const countMap = new Map(counts.map((c) => [c.locationId, c]));

    return locs.map((loc) => {
      const stats = countMap.get(loc.id) || { count: 0, assetValue: 0 };
      return {
        ...loc,
        inStockUnits: stats.count,
        totalAssetValueBDT: stats.assetValue,
      };
    });
  }

  async createLocation(dto: CreateLocationDto) {
    const id = `loc_${dto.code.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

    const [location] = await this.db
      .insert(stockLocations)
      .values({
        id,
        name: dto.name,
        code: dto.code.toUpperCase(),
        type: dto.type,
        address: dto.address || null,
        contactPhone: dto.contactPhone || null,
        managerName: dto.managerName || null,
      })
      .returning();

    return location;
  }

  async getLocationStockBreakdown(locationId: string) {
    const [loc] = await this.db.select().from(stockLocations).where(eq(stockLocations.id, locationId)).limit(1);
    if (!loc) {
      throw new NotFoundException(`Location with ID '${locationId}' not found`);
    }

    const items = await this.db
      .select({
        productId: deviceUnits.productId,
        modelName: deviceUnits.modelName,
        storage: deviceUnits.storage,
        grade: deviceUnits.grade,
        status: deviceUnits.status,
        count: sql<number>`count(*)::int`,
        totalLandedCost: sql<number>`sum(${deviceUnits.landedCost})::int`,
        totalRetailValue: sql<number>`sum(${deviceUnits.retailPrice})::int`,
      })
      .from(deviceUnits)
      .where(eq(deviceUnits.currentLocationId, locationId))
      .groupBy(deviceUnits.productId, deviceUnits.modelName, deviceUnits.storage, deviceUnits.grade, deviceUnits.status);

    return {
      location: loc,
      stockBreakdown: items,
    };
  }

  /* ------------------------------------------------------------ STOCK TRANSFERS */
  async findAllTransfers() {
    const list = await this.db
      .select()
      .from(stockTransfers)
      .orderBy(desc(stockTransfers.createdAt));

    return Promise.all(
      list.map(async (trf) => {
        const [fromLoc] = await this.db.select().from(stockLocations).where(eq(stockLocations.id, trf.fromLocationId));
        const [toLoc] = await this.db.select().from(stockLocations).where(eq(stockLocations.id, trf.toLocationId));
        const items = await this.db
          .select({
            item: stockTransferItems,
            device: deviceUnits,
          })
          .from(stockTransferItems)
          .leftJoin(deviceUnits, eq(stockTransferItems.deviceUnitId, deviceUnits.id))
          .where(eq(stockTransferItems.transferId, trf.id));

        return {
          ...trf,
          fromLocation: fromLoc,
          toLocation: toLoc,
          itemsCount: items.length,
          items,
        };
      }),
    );
  }

  async createTransfer(dto: CreateTransferDto) {
    if (dto.fromLocationId === dto.toLocationId) {
      throw new BadRequestException('Origin and destination locations must be different');
    }

    // Verify all devices are valid and currently in the origin location
    const devices = await this.db
      .select()
      .from(deviceUnits)
      .where(and(inArray(deviceUnits.id, dto.deviceUnitIds), eq(deviceUnits.currentLocationId, dto.fromLocationId)));

    if (devices.length !== dto.deviceUnitIds.length) {
      throw new BadRequestException('One or more selected devices are not available at origin location');
    }

    const transferId = `trf_${Date.now()}`;
    const transferNumber = `TRF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const [transfer] = await this.db
      .insert(stockTransfers)
      .values({
        id: transferId,
        transferNumber,
        fromLocationId: dto.fromLocationId,
        toLocationId: dto.toLocationId,
        status: 'in_transit',
        initiatedBy: dto.initiatedBy,
        notes: dto.notes || null,
        dispatchedAt: new Date(),
      })
      .returning();

    // Insert items & set devices in_transit
    for (const dev of devices) {
      await this.db.insert(stockTransferItems).values({
        id: `trfi_${transferId}_${dev.id}`,
        transferId,
        deviceUnitId: dev.id,
        verifiedAtDestination: false,
      });

      await this.db
        .update(deviceUnits)
        .set({ status: 'in_transit', updatedAt: new Date() })
        .where(eq(deviceUnits.id, dev.id));

      await this.db.insert(deviceHistoryLog).values({
        id: `log_trf_disp_${dev.id}_${Date.now()}`,
        deviceUnitId: dev.id,
        eventType: 'transfer_dispatched',
        fromLocationId: dto.fromLocationId,
        toLocationId: dto.toLocationId,
        performedBy: dto.initiatedBy,
        description: `Dispatched under transfer ${transferNumber} from ${dto.fromLocationId} to ${dto.toLocationId}`,
      });
    }

    await this.redis.delByPattern('inventory:*');
    return transfer;
  }

  async receiveTransfer(transferId: string, dto: ReceiveTransferDto) {
    const [transfer] = await this.db
      .select()
      .from(stockTransfers)
      .where(eq(stockTransfers.id, transferId))
      .limit(1);

    if (!transfer) {
      throw new NotFoundException(`Transfer with ID '${transferId}' not found`);
    }
    if (transfer.status === 'received') {
      throw new BadRequestException('Transfer has already been received');
    }

    const items = await this.db
      .select()
      .from(stockTransferItems)
      .where(eq(stockTransferItems.transferId, transferId));

    // Update each device to the destination location and status in_stock
    for (const it of items) {
      await this.db
        .update(deviceUnits)
        .set({
          currentLocationId: transfer.toLocationId,
          status: 'in_stock',
          updatedAt: new Date(),
        })
        .where(eq(deviceUnits.id, it.deviceUnitId));

      await this.db
        .update(stockTransferItems)
        .set({ verifiedAtDestination: true })
        .where(eq(stockTransferItems.id, it.id));

      await this.db.insert(deviceHistoryLog).values({
        id: `log_trf_recv_${it.deviceUnitId}_${Date.now()}`,
        deviceUnitId: it.deviceUnitId,
        eventType: 'transfer_received',
        fromLocationId: transfer.fromLocationId,
        toLocationId: transfer.toLocationId,
        performedBy: dto.receivedBy,
        description: `Received at destination under transfer ${transfer.transferNumber}. Verified and stocked.`,
      });
    }

    const [updatedTransfer] = await this.db
      .update(stockTransfers)
      .set({
        status: 'received',
        receivedBy: dto.receivedBy,
        receivedAt: new Date(),
        notes: dto.notes ? `${transfer.notes || ''} | Received notes: ${dto.notes}` : transfer.notes,
        updatedAt: new Date(),
      })
      .where(eq(stockTransfers.id, transferId))
      .returning();

    await this.redis.delByPattern('inventory:*');
    return updatedTransfer;
  }

  /* ------------------------------------------------------------ STOCK AUDIT RECONCILIATION */
  async performStockAudit(dto: PerformStockAuditDto) {
    // 1. Fetch system units at this location
    const systemUnits = await this.db
      .select()
      .from(deviceUnits)
      .where(and(eq(deviceUnits.currentLocationId, dto.locationId), eq(deviceUnits.status, 'in_stock')));

    const systemMap = new Map<string, typeof deviceUnits.$inferSelect>();
    for (const u of systemUnits) {
      systemMap.set(u.serialNumber.toLowerCase(), u);
      systemMap.set(u.imei1, u);
      if (u.imei2) systemMap.set(u.imei2, u);
    }

    const matchedUnits = new Set<string>();
    const unexpectedScans: string[] = [];

    for (const scanned of dto.scannedSerialsOrImeis) {
      const clean = scanned.trim().toLowerCase();
      if (systemMap.has(clean)) {
        const unit = systemMap.get(clean)!;
        matchedUnits.add(unit.id);
      } else {
        unexpectedScans.push(scanned);
      }
    }

    const missingUnits = systemUnits
      .filter((u) => !matchedUnits.has(u.id))
      .map((u) => ({ id: u.id, serialNumber: u.serialNumber, imei1: u.imei1, modelName: u.modelName }));

    const discrepancyCount = missingUnits.length + unexpectedScans.length;
    const auditId = `audit_${Date.now()}`;
    const auditNumber = `AUD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const [audit] = await this.db
      .insert(stockAudits)
      .values({
        id: auditId,
        auditNumber,
        locationId: dto.locationId,
        conductedBy: dto.conductedBy,
        status: 'completed',
        systemCount: systemUnits.length,
        scannedCount: dto.scannedSerialsOrImeis.length,
        matchedCount: matchedUnits.size,
        discrepancyCount,
        discrepancyDetails: {
          missingDeviceIds: missingUnits.map((m) => m.id),
          unexpectedDeviceIds: unexpectedScans,
          notes: discrepancyCount === 0 ? '100% matched shelf count' : `Found ${discrepancyCount} discrepancy items`,
        },
        notes: dto.notes || null,
        completedAt: new Date(),
      })
      .returning();

    return {
      audit,
      reconciliation: {
        systemCount: systemUnits.length,
        scannedCount: dto.scannedSerialsOrImeis.length,
        matchedCount: matchedUnits.size,
        discrepancyCount,
        isReconciled: discrepancyCount === 0,
        missingUnits,
        unexpectedScans,
      },
    };
  }

  /* ------------------------------------------------------------ INVENTORY SUMMARY & METRICS */
  async getInventorySummary() {
    const cached = await this.redis.get<any>('inventory:summary');
    if (cached) return cached;

    const [stats] = await this.db
      .select({
        totalUnits: sql<number>`count(*)::int`,
        inStockUnits: sql<number>`count(case when ${deviceUnits.status} = 'in_stock' then 1 end)::int`,
        inTransitUnits: sql<number>`count(case when ${deviceUnits.status} = 'in_transit' then 1 end)::int`,
        inServiceUnits: sql<number>`count(case when ${deviceUnits.status} = 'in_service' then 1 end)::int`,
        soldUnits: sql<number>`count(case when ${deviceUnits.status} = 'sold' then 1 end)::int`,
        totalAssetCostBDT: sql<number>`coalesce(sum(case when ${deviceUnits.status} = 'in_stock' then ${deviceUnits.landedCost} else 0 end), 0)::int`,
        potentialRetailValueBDT: sql<number>`coalesce(sum(case when ${deviceUnits.status} = 'in_stock' then ${deviceUnits.retailPrice} else 0 end), 0)::int`,
      })
      .from(deviceUnits);

    const locations = await this.findAllLocations();

    const summary = {
      ...stats,
      projectedGrossProfitBDT: stats.potentialRetailValueBDT - stats.totalAssetCostBDT,
      locationBreakdown: locations,
    };

    await this.redis.set('inventory:summary', summary, 60);
    return summary;
  }
}
