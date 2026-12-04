import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

@Processor('order-queue')
export class OrderProcessor extends WorkerHost {
  private readonly logger = new Logger(OrderProcessor.name);

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`[OrderProcessor] Processing job #${job.id} of type '${job.name}'`);

    switch (job.name) {
      case 'order.created':
        return this.handleOrderCreated(job.data);
      case 'order.status_changed':
        return this.handleOrderStatusChanged(job.data);
      default:
        this.logger.warn(`Unknown job name in order-queue: ${job.name}`);
        return { success: true };
    }
  }

  private async handleOrderCreated(data: any) {
    this.logger.log(
      `📦 [OrderProcessor] New order #${data.orderId} processed: customer ${data.customerName} (${data.customerPhone}), Total: ৳${data.total}. Generating digital invoice & courier allocation.`,
    );
    // Simulate invoice PDF rendering, SMS notification trigger, and inventory ledger lock
    return {
      orderId: data.orderId,
      invoiceGenerated: true,
      smsDispatched: true,
      processedAt: new Date().toISOString(),
    };
  }

  private async handleOrderStatusChanged(data: any) {
    this.logger.log(
      `🚚 [OrderProcessor] Order #${data.orderId} status transitioned to '${data.status}'. Sending live SMS notification to ${data.customerPhone || 'customer'}.`,
    );
    return {
      orderId: data.orderId,
      status: data.status,
      notificationSent: true,
      updatedAt: new Date().toISOString(),
    };
  }
}
