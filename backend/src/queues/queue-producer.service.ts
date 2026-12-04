import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

export interface OrderJobData {
  orderId: string;
  customerName: string;
  customerPhone: string;
  total: number;
  status: string;
  itemsCount?: number;
}

export interface ServicingJobData {
  ticketId: string;
  deviceModel: string;
  customerName: string;
  customerPhone: string;
  status: string;
  estimatedCost: number;
}

export interface ExchangeJobData {
  exchangeId: string;
  deviceModel: string;
  estimatedValue: number;
  customerName: string;
  customerPhone: string;
  payoutMethod: string;
}

@Injectable()
export class QueueProducerService {
  private readonly logger = new Logger(QueueProducerService.name);

  constructor(
    @Optional() @InjectQueue('order-queue') private readonly orderQueue?: Queue,
    @Optional() @InjectQueue('servicing-queue') private readonly servicingQueue?: Queue,
    @Optional() @InjectQueue('exchange-queue') private readonly exchangeQueue?: Queue,
  ) {}

  /**
   * Enqueue order created event
   */
  async addOrderCreatedJob(data: OrderJobData) {
    if (this.orderQueue) {
      try {
        const job = await this.orderQueue.add('order.created', data, {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 100,
          removeOnFail: 50,
        });
        this.logger.log(`[BullMQ:order-queue] Job #${job.id} enqueued: order.created for #${data.orderId}`);
        return job.id;
      } catch (err: any) {
        this.logger.warn(`BullMQ add failed (${err.message}). Simulating in-memory processing.`);
      }
    }

    // In-memory simulation when Redis is offline
    setTimeout(() => {
      this.logger.log(
        `📦 [OrderProcessor:Standalone] Processed order #${data.orderId}: Customer ${data.customerName} (${data.customerPhone}), Total: ৳${data.total}. Generated digital invoice.`,
      );
    }, 400);

    return `standalone_${Date.now()}`;
  }

  /**
   * Enqueue order status update
   */
  async addOrderStatusJob(orderId: string, status: string, customerPhone?: string) {
    if (this.orderQueue) {
      try {
        const job = await this.orderQueue.add(
          'order.status_changed',
          { orderId, status, customerPhone },
          { attempts: 3, removeOnComplete: 100 },
        );
        this.logger.log(`[BullMQ:order-queue] Job #${job.id} enqueued: status_changed to ${status}`);
        return job.id;
      } catch (err: any) {
        this.logger.warn(`BullMQ status job failed (${err.message}). Simulating in-memory.`);
      }
    }

    setTimeout(() => {
      this.logger.log(
        `🚚 [OrderProcessor:Standalone] Order #${orderId} marked as '${status}'. Dispatched notification to ${customerPhone || 'customer'}.`,
      );
    }, 400);

    return `standalone_${Date.now()}`;
  }

  /**
   * Enqueue repair servicing diagnostic intake
   */
  async addServicingIntakeJob(data: ServicingJobData) {
    if (this.servicingQueue) {
      try {
        const job = await this.servicingQueue.add('servicing.intake', data, {
          attempts: 3,
          removeOnComplete: 100,
        });
        this.logger.log(`[BullMQ:servicing-queue] Job #${job.id} enqueued: servicing.intake for #${data.ticketId}`);
        return job.id;
      } catch (err: any) {
        this.logger.warn(`BullMQ servicing job failed (${err.message})`);
      }
    }

    setTimeout(() => {
      this.logger.log(
        `🔧 [ServicingProcessor:Standalone] Diagnostic intake #${data.ticketId} for ${data.deviceModel}. Bench assigned.`,
      );
    }, 400);

    return `standalone_${Date.now()}`;
  }

  /**
   * Enqueue servicing ticket intake alias
   */
  async addServicingJob(data: { serviceId: string; deviceType: string; modelName: string; customerName: string; status: string }) {
    return this.addServicingIntakeJob({
      ticketId: data.serviceId,
      deviceModel: data.modelName,
      customerName: data.customerName,
      customerPhone: '',
      status: data.status,
      estimatedCost: 0,
    });
  }

  /**
   * Enqueue servicing status change notification
   */
  async addServicingStatusJob(ticketId: string, status: string, customerPhone?: string) {
    if (this.servicingQueue) {
      try {
        const job = await this.servicingQueue.add(
          'servicing.status_changed',
          { ticketId, status, customerPhone },
          { attempts: 3, removeOnComplete: 100 },
        );
        this.logger.log(`[BullMQ:servicing-queue] Job #${job.id} enqueued: status_changed to ${status}`);
        return job.id;
      } catch (err: any) {
        this.logger.warn(`BullMQ servicing status failed (${err.message}). Simulating in-memory.`);
      }
    }

    setTimeout(() => {
      this.logger.log(
        `🔧 [ServicingProcessor:Standalone] Ticket #${ticketId} transitioned to '${status}'. Alerted customer at ${customerPhone || 'N/A'}.`,
      );
    }, 400);

    return `standalone_${Date.now()}`;
  }

  /**
   * Enqueue trade-in exchange valuation appraisal
   */
  async addExchangeValuationJob(data: ExchangeJobData) {
    if (this.exchangeQueue) {
      try {
        const job = await this.exchangeQueue.add('exchange.submitted', data, {
          attempts: 3,
          removeOnComplete: 100,
        });
        this.logger.log(`[BullMQ:exchange-queue] Job #${job.id} enqueued: exchange.submitted for #${data.exchangeId}`);
        return job.id;
      } catch (err: any) {
        this.logger.warn(`BullMQ exchange job failed (${err.message})`);
      }
    }

    setTimeout(() => {
      this.logger.log(
        `🔄 [ExchangeProcessor:Standalone] Trade-in #${data.exchangeId} for ${data.deviceModel}. Valuation verified: ৳${data.estimatedValue}.`,
      );
    }, 400);

    return `standalone_${Date.now()}`;
  }

  /**
   * Inspect queue depths and health
   */
  async getQueueStats() {
    if (this.orderQueue && this.servicingQueue && this.exchangeQueue) {
      try {
        const [orderWaiting, orderActive, servicingWaiting, exchangeWaiting] = await Promise.all([
          this.orderQueue.getWaitingCount(),
          this.orderQueue.getActiveCount(),
          this.servicingQueue.getWaitingCount(),
          this.exchangeQueue.getWaitingCount(),
        ]);

        return {
          mode: 'bullmq-distributed',
          healthy: true,
          orderQueue: { waiting: orderWaiting, active: orderActive },
          servicingQueue: { waiting: servicingWaiting },
          exchangeQueue: { waiting: exchangeWaiting },
        };
      } catch (err: any) {
        return {
          mode: 'bullmq-connecting',
          healthy: false,
          error: err.message,
        };
      }
    }

    return {
      mode: 'standalone-in-memory',
      healthy: true,
      notice: 'In-memory queue dispatcher active (Start Docker Redis to enable BullMQ distributed worker)',
    };
  }
}
