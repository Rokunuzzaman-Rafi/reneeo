import { Injectable, NotFoundException, Inject, Logger } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { products, deviceUnits } from '../database/schema';
import { eq, ilike, and, desc, asc, SQL } from 'drizzle-orm';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @Inject(DRIZZLE) private db: DrizzleDB,
    private readonly redis: RedisService,
  ) {}

  async findAll(query: ProductQueryDto) {
    const cacheKey = `products:all:${query.category || 'all'}:${query.brand || 'all'}:${query.search || 'none'}:${query.sort || 'default'}`;
    const cached = await this.redis.get<any[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const conditions: SQL[] = [];

    if (query.category && query.category !== 'All') {
      conditions.push(eq(products.category, query.category));
    }

    if (query.brand && query.brand !== 'All') {
      conditions.push(eq(products.brand, query.brand));
    }

    if (query.search) {
      conditions.push(ilike(products.name, `%${query.search}%`));
    }

    let queryBuilder = this.db.select().from(products);

    if (conditions.length > 0) {
      queryBuilder = queryBuilder.where(and(...conditions)) as any;
    }

    let results: any[];
    if (query.sort === 'price_asc') {
      results = await (queryBuilder as any).orderBy(asc(products.price));
    } else if (query.sort === 'price_desc') {
      results = await (queryBuilder as any).orderBy(desc(products.price));
    } else if (query.sort === 'rating') {
      results = await (queryBuilder as any).orderBy(desc(products.rating));
    } else {
      results = await (queryBuilder as any).orderBy(desc(products.createdAt));
    }

    // Cache catalog queries for 5 minutes
    await this.redis.set(cacheKey, results, 300);
    return results;
  }

  async findOne(id: string) {
    const cacheKey = `products:id:${id}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return cached;
    }

    const [product] = await this.db.select().from(products).where(eq(products.id, id)).limit(1);
    if (!product) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    await this.redis.set(cacheKey, product, 600);
    return product;
  }

  async create(dto: CreateProductDto) {
    const rand = Math.floor(10000 + Math.random() * 90000);
    const codeBrand = (dto.brand || 'RN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'RN';
    const codeName = (dto.name || 'DEV').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'DEV';
    const autoSN = `RN-${codeBrand}-${codeName}-${rand}`;
    const sn = dto.serialNumber && dto.serialNumber.trim() ? dto.serialNumber.trim() : autoSN;

    const payload: any = {
      ...dto,
      id: dto.id && dto.id.trim() ? dto.id.trim() : `prod_${Date.now()}`,
      serialNumber: sn,
      rating: dto.rating !== undefined ? String(dto.rating) : '4.8',
      features: Array.isArray(dto.features) && dto.features.length > 0
        ? dto.features
        : ['40-Point Diagnostic Certified', 'OEM Genuine Parts', '12-Month Replacement Warranty'],
      colors: Array.isArray(dto.colors) && dto.colors.length > 0 ? dto.colors : ['black', 'silver'],
      grades: Array.isArray(dto.grades) && dto.grades.length > 0 ? dto.grades : ['like-new', 'excellent', 'good'],
      storages: Array.isArray(dto.storages) && dto.storages.length > 0
        ? dto.storages
        : [{ label: 'Standard', add: 0, storage: '256 GB', ram: '8 GB' }],
      isPublished: dto.isPublished !== false,
      stock: Number(dto.stock) || 0,
      price: Number(dto.price) || 0,
      retail: Number(dto.retail) || 0,
      year: Number(dto.year) || 2024,
      warranty: Number(dto.warranty) || 12,
      batteryHealth: Number(dto.batteryHealth) || 95,
      co2Saved: Number(dto.co2Saved) || 68,
      reviewsCount: Number(dto.reviewsCount) || 1,
      gradeTiers: Array.isArray(dto.gradeTiers) ? dto.gradeTiers : undefined,
      customColors: Array.isArray(dto.customColors) ? dto.customColors : undefined,
    };
    const [created] = await this.db.insert(products).values(payload).returning();

    // Automatically register an in-stock device unit with this SN for POS machine scanning
    try {
      const imeiRand = Math.floor(1000000000000 + Math.random() * 9000000000000);
      const storageStr = (created.storages && created.storages[0] && (created.storages[0] as any).storage) || '128 GB';
      const colorStr = (created.colors && created.colors[0]) || 'Black';
      await this.db
        .insert(deviceUnits)
        .values({
          id: `dev_${created.id}_${Math.floor(1000 + Math.random() * 9000)}`,
          serialNumber: sn,
          imei1: `35${imeiRand}`,
          imei2: `35${imeiRand + 1}`,
          productId: created.id,
          modelName: created.name,
          storage: storageStr,
          color: colorStr,
          grade: 'excellent',
          batteryHealth: created.batteryHealth || 95,
          batteryCycles: 80,
          purchaseCost: Math.round((created.price || 50000) * 0.75),
          freightCost: 2000,
          customsCost: 3500,
          landedCost: Math.round((created.price || 50000) * 0.8),
          retailPrice: created.price || 60000,
          currentLocationId: 'loc_sh_banani',
          status: 'in_stock',
          warrantyMonths: created.warranty || 12,
          sourceType: 'supplier_import',
          supplierName: 'Reneoo Certified Lab',
          batchNumber: `BATCH-${codeBrand}-${rand}`,
          qcPassed: true,
          qcNotes: 'Auto-certified hardware batch unit ready for POS barcode checkout',
        })
        .onConflictDoNothing();
    } catch (err: any) {
      this.logger.warn(`Failed to auto-create device unit for POS: ${err.message}`);
    }

    await this.redis.delByPattern('products:*');
    return created;
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findOne(id);
    const [updated] = await this.db
      .update(products)
      .set({ ...dto, updatedAt: new Date() } as any)
      .where(eq(products.id, id))
      .returning();
    await this.redis.delByPattern('products:*');
    return updated;
  }

  async updateStock(id: string, delta: number) {
    const current: any = await this.findOne(id);
    const newStock = Math.max(0, (current.stock || 0) + delta);
    const [updated] = await this.db
      .update(products)
      .set({ stock: newStock, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    await this.redis.delByPattern('products:*');
    return updated;
  }


  async remove(id: string) {
    await this.findOne(id);
    await this.db.delete(products).where(eq(products.id, id));
    await this.redis.delByPattern('products:*');
    return { success: true, message: `Product ${id} deleted` };
  }
}

