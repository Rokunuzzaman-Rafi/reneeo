import { Injectable, Inject, Logger } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { notifications } from '../database/schema';
import { eq, desc, and } from 'drizzle-orm';
import { SendNotificationDto } from './dto/notification.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async sendNotification(dto: SendNotificationDto) {
    const id = `notif_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

    const [created] = await this.db
      .insert(notifications)
      .values({
        id,
        recipient: dto.recipient,
        channel: dto.channel,
        templateCode: dto.templateCode,
        title: dto.title,
        content: dto.content,
        status: 'delivered', // simulated carrier delivery
        referenceType: dto.referenceType || null,
        referenceId: dto.referenceId || null,
        sentAt: new Date(),
      })
      .returning();

    this.logger.log(`📢 [${dto.channel.toUpperCase()}] Sent '${dto.templateCode}' to ${dto.recipient}: "${dto.title}"`);

    return {
      notification: created,
      deliveryStatus: 'delivered',
      channel: dto.channel,
    };
  }

  async getHistory(channel?: string, recipient?: string) {
    const conditions: any[] = [];
    if (channel) conditions.push(eq(notifications.channel, channel));
    if (recipient) conditions.push(eq(notifications.recipient, recipient));

    if (conditions.length > 0) {
      return this.db
        .select()
        .from(notifications)
        .where(and(...conditions))
        .orderBy(desc(notifications.sentAt))
        .limit(50);
    }

    return this.db.select().from(notifications).orderBy(desc(notifications.sentAt)).limit(50);
  }

  getTemplates() {
    return [
      {
        code: 'order_confirmed',
        channel: 'sms',
        sample: 'Your order #RN-1002 has been confirmed. Total: ৳112,000. Reneoo Care warranty is active.',
      },
      {
        code: 'courier_dispatched',
        channel: 'whatsapp',
        sample: 'Your package is out for delivery with Pathao Express! Live Tracking: https://track.pathao.com/PTH-98210',
      },
      {
        code: 'warranty_issued',
        channel: 'email',
        sample: '12-Month Reneoo Certified Apple Warranty Certificate issued for Serial: FK9X72LM441.',
      },
      {
        code: 'service_ready',
        channel: 'sms',
        sample: 'Your diagnostic repair ticket #SRV-1029 is READY! You can collect it from Dhanmondi Hub.',
      },
      {
        code: 'payment_reminder',
        channel: 'whatsapp',
        sample: 'Friendly reminder: Corporate Wholesale invoice #WO-2026-0041 has due balance ৳500,000.',
      },
      {
        code: 'payslip_ready',
        channel: 'email',
        sample: 'Your monthly payslip for October 2026 has been generated. Net disbursed: ৳101,000.',
      },
    ];
  }
}
