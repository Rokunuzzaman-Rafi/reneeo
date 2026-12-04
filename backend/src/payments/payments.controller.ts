import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { InitiatePaymentDto, PaymentWebhookDto, CalculateEmiDto } from './dto/payment.dto';

@ApiTags('Payment Gateways, MFS IPN & 0% EMI Engine')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('initiate')
  @ApiOperation({ summary: 'Initiate digital payment via bKash, Nagad, SSLCommerz or Card EMI' })
  initiatePayment(@Body() dto: InitiatePaymentDto) {
    return this.paymentsService.initiatePayment(dto);
  }

  @Post('webhook')
  @ApiOperation({
    summary: 'Receive IPN callback from payment gateway, mark order Paid, and auto-post double-entry GL journal entry',
  })
  handleWebhook(@Body() dto: PaymentWebhookDto) {
    return this.paymentsService.handleWebhook(dto);
  }

  @Post('emi/calculate')
  @ApiOperation({ summary: 'Calculate 0% EMI monthly installment breakdown across partner banks' })
  calculateEmi(@Body() dto: CalculateEmiDto) {
    return this.paymentsService.calculateEmi(dto);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Get all payment gateway transaction records' })
  @ApiQuery({ name: 'gateway', required: false, enum: ['bkash', 'nagad', 'sslcommerz', 'card_emi'] })
  getTransactions(@Query('gateway') gateway?: string) {
    return this.paymentsService.getTransactions(gateway);
  }
}
