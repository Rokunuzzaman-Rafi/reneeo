import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { exchangeRequests } from '../database/schema';
import { eq, desc } from 'drizzle-orm';
import { CreateExchangeDto } from './dto/create-exchange.dto';
import { UpdateExchangeDto } from './dto/update-exchange.dto';
import { QueueProducerService } from '../queues/queue-producer.service';

@Injectable()
export class ExchangeService {
  constructor(
    @Inject(DRIZZLE) private db: DrizzleDB,
    private readonly queueProducer: QueueProducerService,
  ) {}

  async findAll(status?: string) {
    if (status) {
      return this.db
        .select()
        .from(exchangeRequests)
        .where(eq(exchangeRequests.status, status))
        .orderBy(desc(exchangeRequests.createdAt));
    }
    return this.db.select().from(exchangeRequests).orderBy(desc(exchangeRequests.createdAt));
  }

  async findOne(id: string) {
    const [request] = await this.db
      .select()
      .from(exchangeRequests)
      .where(eq(exchangeRequests.id, id))
      .limit(1);

    if (!request) {
      throw new NotFoundException(`Trade-in request with ID '${id}' not found`);
    }
    return request;
  }

  async create(dto: CreateExchangeDto) {
    const id = `EX-${Math.floor(1000 + Math.random() * 9000)}`;
    const [created] = await this.db
      .insert(exchangeRequests)
      .values({
        id,
        mode: dto.mode,
        deviceCategory: dto.deviceCategory,
        deviceBrand: dto.deviceBrand,
        deviceModel: dto.deviceModel,
        answers: dto.answers,
        targetProductId: dto.targetProductId || null,
        estimatedValue: dto.estimatedValue,
        payoutMethod: dto.payoutMethod,
        payoutAccount: dto.payoutAccount || null,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        pickupAddress: dto.pickupAddress || null,
        status: 'Submitted',
      })
      .returning();

    // Enqueue valuation appraisal to BullMQ
    await this.queueProducer.addExchangeValuationJob({
      exchangeId: id,
      deviceModel: dto.deviceModel,
      estimatedValue: dto.estimatedValue,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      payoutMethod: dto.payoutMethod,
    });

    return created;
  }

  async update(id: string, dto: UpdateExchangeDto) {
    await this.findOne(id);
    const [updated] = await this.db
      .update(exchangeRequests)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(exchangeRequests.id, id))
      .returning();

    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db.delete(exchangeRequests).where(eq(exchangeRequests.id, id));
    return { deleted: true, id };
  }
}

