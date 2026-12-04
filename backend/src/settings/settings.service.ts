import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import * as schema from '../database/schema';

@Injectable()
export class SettingsService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  // 1. Site Settings (Announcement, Delivery, Hero, Contact)
  async getAllSettings(): Promise<Record<string, any>> {
    const rows = await this.db.select().from(schema.siteSettings);
    const result: Record<string, any> = {};
    for (const r of rows) {
      result[r.key] = r.value;
    }
    return result;
  }

  async getSetting(key: string) {
    const [row] = await this.db
      .select()
      .from(schema.siteSettings)
      .where(eq(schema.siteSettings.key, key));
    return row ? row.value : null;
  }

  async updateSetting(key: string, value: Record<string, any>) {
    await this.db
      .insert(schema.siteSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: schema.siteSettings.key,
        set: { value, updatedAt: new Date() },
      });
    return { key, value, success: true };
  }

  // 2. Trade-in / Sell Models
  async getTradeInModels() {
    return this.db
      .select()
      .from(schema.tradeInModels)
      .where(eq(schema.tradeInModels.isActive, true));
  }

  async upsertTradeInModel(data: any) {
    const id = data.id || `m-${data.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    const [saved] = await this.db
      .insert(schema.tradeInModels)
      .values({
        id,
        name: data.name,
        brand: data.brand || 'Apple',
        category: data.category || 'Phones',
        kind: data.kind || 'phone',
        basePrice: Number(data.basePrice ?? data.base ?? 20000),
        variants: data.variants || [{ label: 'Standard', add: 0 }],
        isActive: data.isActive !== undefined ? data.isActive : true,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.tradeInModels.id,
        set: {
          name: data.name,
          brand: data.brand,
          category: data.category,
          kind: data.kind,
          basePrice: Number(data.basePrice ?? data.base),
          variants: data.variants,
          isActive: data.isActive !== undefined ? data.isActive : true,
          updatedAt: new Date(),
        },
      })
      .returning();
    return saved;
  }

  async deleteTradeInModel(id: string) {
    await this.db
      .update(schema.tradeInModels)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(schema.tradeInModels.id, id));
    return { id, deleted: true };
  }

  // 3. Servicing Catalog
  async getServicingCatalog() {
    return this.db
      .select()
      .from(schema.servicingCatalog)
      .where(eq(schema.servicingCatalog.isActive, true));
  }

  async upsertServicingItem(data: any) {
    const id = data.id || data.label.toLowerCase().replace(/[^a-z0-9]/g, '');
    const [saved] = await this.db
      .insert(schema.servicingCatalog)
      .values({
        id,
        label: data.label,
        icon: data.icon || 'phone',
        basePrice: Number(data.basePrice ?? data.base ?? 1000),
        turnaroundHours: String(data.turnaroundHours ?? data.hours ?? 1),
        targetTypes: data.targetTypes ?? data.for ?? ['all'],
        isActive: data.isActive !== undefined ? data.isActive : true,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.servicingCatalog.id,
        set: {
          label: data.label,
          icon: data.icon,
          basePrice: Number(data.basePrice ?? data.base),
          turnaroundHours: String(data.turnaroundHours ?? data.hours ?? 1),
          targetTypes: data.targetTypes ?? data.for ?? ['all'],
          isActive: data.isActive !== undefined ? data.isActive : true,
          updatedAt: new Date(),
        },
      })
      .returning();
    return saved;
  }

  async deleteServicingItem(id: string) {
    await this.db
      .update(schema.servicingCatalog)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(schema.servicingCatalog.id, id));
    return { id, deleted: true };
  }
}

