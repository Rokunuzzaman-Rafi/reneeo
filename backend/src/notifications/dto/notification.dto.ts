import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendNotificationDto {
  @ApiProperty({ example: '01712345678', description: 'Customer phone number or email address' })
  @IsString()
  @IsNotEmpty()
  recipient: string;

  @ApiProperty({ example: 'sms', enum: ['sms', 'whatsapp', 'email'] })
  @IsEnum(['sms', 'whatsapp', 'email'])
  channel: string;

  @ApiProperty({
    example: 'order_confirmed',
    enum: [
      'order_confirmed',
      'courier_dispatched',
      'warranty_issued',
      'service_ready',
      'payment_reminder',
      'payslip_ready',
    ],
  })
  @IsString()
  @IsNotEmpty()
  templateCode: string;

  @ApiProperty({ example: 'Reneoo Certified Device Order Confirmed' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Your order #RN-1002 has been confirmed. Total: ৳112,000. Expected delivery in 48 hours.' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ example: 'order' })
  @IsOptional()
  @IsString()
  referenceType?: string;

  @ApiPropertyOptional({ example: 'RN-1002' })
  @IsOptional()
  @IsString()
  referenceId?: string;
}
