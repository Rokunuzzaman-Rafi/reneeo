import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

@Processor('servicing-queue')
export class ServicingProcessor extends WorkerHost {
  private readonly logger = new Logger(ServicingProcessor.name);

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`[ServicingProcessor] Processing job #${job.id} of type '${job.name}'`);

    switch (job.name) {
      case 'servicing.intake':
        return this.handleServicingIntake(job.data);
      case 'servicing.status_changed':
        return this.handleServicingStatus(job.data);
      default:
        return { success: true };
    }
  }

  private async handleServicingIntake(data: any) {
    this.logger.log(
      `🔧 [ServicingProcessor] Diagnostic intake #${data.ticketId} for ${data.deviceModel}. Assigning to Reneoo Care Lab queue. Customer: ${data.customerName}.`,
    );
    return {
      ticketId: data.ticketId,
      assignedBench: 'Bench 03 - Diagnostic',
      intakeVerified: true,
      timestamp: new Date().toISOString(),
    };
  }

  private async handleServicingStatus(data: any) {
    this.logger.log(
      `🛠️ [ServicingProcessor] Repair #${data.ticketId} updated to ${data.status}. Dispatching update.`,
    );
    return {
      ticketId: data.ticketId,
      status: data.status,
      timestamp: new Date().toISOString(),
    };
  }
}
