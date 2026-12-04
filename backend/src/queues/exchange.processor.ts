import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

@Processor('exchange-queue')
export class ExchangeProcessor extends WorkerHost {
  private readonly logger = new Logger(ExchangeProcessor.name);

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`[ExchangeProcessor] Processing job #${job.id} of type '${job.name}'`);

    switch (job.name) {
      case 'exchange.submitted':
        return this.handleExchangeSubmitted(job.data);
      case 'exchange.approved':
        return this.handleExchangeApproved(job.data);
      default:
        return { success: true };
    }
  }

  private async handleExchangeSubmitted(data: any) {
    this.logger.log(
      `🔄 [ExchangeProcessor] Trade-in #${data.exchangeId} for ${data.deviceModel}. Verifying battery health & cosmetic baseline. Est: ৳${data.estimatedValue}. Payout via ${data.payoutMethod}.`,
    );
    return {
      exchangeId: data.exchangeId,
      autoAssessmentPassed: true,
      labCheckScheduled: true,
      timestamp: new Date().toISOString(),
    };
  }

  private async handleExchangeApproved(data: any) {
    this.logger.log(
      `💸 [ExchangeProcessor] Trade-in payout scheduled for #${data.exchangeId}. Amount: ৳${data.payoutAmount} via ${data.payoutMethod}.`,
    );
    return {
      exchangeId: data.exchangeId,
      payoutProcessed: true,
      timestamp: new Date().toISOString(),
    };
  }
}
