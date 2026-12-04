import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { NotificationsService } from './notifications.service';
import { SendNotificationDto } from './dto/notification.dto';

@ApiTags('Multi-Channel Automated Notifications (SMS, WhatsApp, Email)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('send')
  @ApiOperation({ summary: 'Dispatch an automated notification via SMS, WhatsApp, or Email' })
  sendNotification(@Body() dto: SendNotificationDto) {
    return this.notificationsService.sendNotification(dto);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get notification delivery dispatch audit history' })
  @ApiQuery({ name: 'channel', required: false, enum: ['sms', 'whatsapp', 'email'] })
  @ApiQuery({ name: 'recipient', required: false })
  getHistory(@Query('channel') channel?: string, @Query('recipient') recipient?: string) {
    return this.notificationsService.getHistory(channel, recipient);
  }

  @Get('templates')
  @ApiOperation({ summary: 'Get automated message templates catalogue' })
  getTemplates() {
    return this.notificationsService.getTemplates();
  }
}
