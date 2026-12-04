import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { WholesaleService } from './wholesale.service';
import { CreateWholesaleLeadDto, LogLeadActivityDto } from './dto/create-wholesale-lead.dto';
import { CreateWholesaleBuyerDto } from './dto/create-wholesale-buyer.dto';
import { CreateWholesaleQuotationDto, ConvertQuoteToOrderDto } from './dto/create-quotation.dto';
import { RecordWholesalePaymentDto } from './dto/record-wholesale-payment.dto';

@ApiTags('Wholesale & B2B CRM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('wholesale')
export class WholesaleController {
  constructor(private readonly wholesaleService: WholesaleService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Wholesale CRM Pipeline KPIs: Leads by stage, active quotes value, win conversion rate, B2B receivables' })
  getSummary() {
    return this.wholesaleService.getWholesaleSummary();
  }

  /* ------------------------------------------------------------ LEADS */
  @Get('leads')
  @ApiOperation({ summary: 'List B2B wholesale leads with status and keyword filter' })
  @ApiQuery({ name: 'status', required: false, example: 'new' })
  @ApiQuery({ name: 'search', required: false, example: 'Shwapno' })
  findAllLeads(@Query('status') status?: string, @Query('search') search?: string) {
    return this.wholesaleService.findAllLeads(status, search);
  }

  @Get('leads/:id')
  @ApiOperation({ summary: 'Get lead 360 profile, CRM follow-up activity log & linked quotations' })
  findLeadById(@Param('id') id: string) {
    return this.wholesaleService.findLeadById(id);
  }

  @Post('leads')
  @ApiOperation({ summary: 'Submit inbound wholesale inquiry (Website B2B form or phone lead)' })
  createLead(@Body() dto: CreateWholesaleLeadDto) {
    return this.wholesaleService.createLead(dto);
  }

  @Patch('leads/:id/status')
  @ApiOperation({ summary: 'Advance lead status in sales pipeline (new -> in_discussion -> quotation_sent -> order_confirmed)' })
  updateLeadStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('assignedTo') assignedTo?: string,
    @Body('notes') notes?: string,
  ) {
    return this.wholesaleService.updateLeadStatus(id, status, assignedTo, notes);
  }

  @Post('leads/:id/activities')
  @ApiOperation({ summary: 'Log sales CRM outreach activity (call, meeting, whatsapp, email)' })
  logLeadActivity(@Param('id') id: string, @Body() dto: LogLeadActivityDto) {
    return this.wholesaleService.logLeadActivity(id, dto);
  }

  /* ------------------------------------------------------------ BUYERS */
  @Get('buyers')
  @ApiOperation({ summary: 'List corporate B2B clients, credit limits & accounts receivable balances' })
  findAllBuyers() {
    return this.wholesaleService.findAllBuyers();
  }

  @Get('buyers/:id')
  @ApiOperation({ summary: 'Get corporate buyer profile with full order and payment ledger' })
  findBuyerById(@Param('id') id: string) {
    return this.wholesaleService.findBuyerById(id);
  }

  @Post('buyers')
  @ApiOperation({ summary: 'Register corporate B2B client' })
  createBuyer(@Body() dto: CreateWholesaleBuyerDto) {
    return this.wholesaleService.createBuyer(dto);
  }

  /* ------------------------------------------------------------ PRICE TIERS */
  @Get('price-tiers')
  @ApiOperation({ summary: 'List volume-discounted wholesale price tiers by product' })
  @ApiQuery({ name: 'productId', required: false, example: 'ip15pm' })
  findAllPriceTiers(@Query('productId') productId?: string) {
    return this.wholesaleService.findAllPriceTiers(productId);
  }

  /* ------------------------------------------------------------ QUOTATIONS */
  @Get('quotations')
  @ApiOperation({ summary: 'List B2B quotations and validity terms' })
  @ApiQuery({ name: 'status', required: false, example: 'sent' })
  findAllQuotations(@Query('status') status?: string) {
    return this.wholesaleService.findAllQuotations(status);
  }

  @Get('quotations/:id')
  @ApiOperation({ summary: 'Get quotation details, line items & terms' })
  findQuotationById(@Param('id') id: string) {
    return this.wholesaleService.findQuotationById(id);
  }

  @Post('quotations')
  @ApiOperation({ summary: 'Generate formal wholesale proposal/quotation with tiered discounts' })
  createQuotation(@Body() dto: CreateWholesaleQuotationDto) {
    return this.wholesaleService.createQuotation(dto);
  }

  @Post('quotations/:id/convert-to-order')
  @ApiOperation({ summary: 'Sign-off accepted quotation: Automatically converts into confirmed Wholesale Order' })
  convertQuotationToOrder(@Param('id') id: string, @Body() dto: ConvertQuoteToOrderDto) {
    return this.wholesaleService.convertQuotationToOrder(id, dto);
  }

  /* ------------------------------------------------------------ ORDERS */
  @Get('orders')
  @ApiOperation({ summary: 'List wholesale orders & fulfillment stages' })
  @ApiQuery({ name: 'status', required: false, example: 'confirmed' })
  findAllOrders(@Query('status') status?: string) {
    return this.wholesaleService.findAllOrders(status);
  }

  @Get('orders/:id')
  @ApiOperation({ summary: 'Get wholesale order details, assigned serial/IMEIs & payments' })
  findOrderById(@Param('id') id: string) {
    return this.wholesaleService.findOrderById(id);
  }

  @Patch('orders/:id/status')
  @ApiOperation({ summary: 'Update wholesale order stage (confirmed, picking_units, ready_for_dispatch, dispatched, delivered)' })
  updateOrderStatus(@Param('id') id: string, @Body('status') status: string, @Body('notes') notes?: string) {
    return this.wholesaleService.updateOrderStatus(id, status, notes);
  }

  /* ------------------------------------------------------------ PAYMENTS */
  @Post('payments')
  @ApiOperation({ summary: 'Record corporate BEFTN, check, or bank wire payment against wholesale order' })
  recordPayment(@Body() dto: RecordWholesalePaymentDto) {
    return this.wholesaleService.recordPayment(dto);
  }
}
