import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { RetailService } from './retail.service';
import { OpenPosSessionDto, ClosePosSessionDto, CreatePosSaleDto } from './dto/pos.dto';
import { CreateTradeInAppraisalDto, UpdatePriceDto } from './dto/trade-in.dto';

@ApiTags('Retail POS, Trade-In & Price History')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'lab_tech')
@Controller('retail')
export class RetailController {
  constructor(private readonly retailService: RetailService) {}

  /* =========================================================================
     1. POS SESSIONS
     ========================================================================= */

  @Get('pos/sessions')
  @ApiOperation({ summary: 'Get all POS cash register sessions (filterable by status)' })
  @ApiQuery({ name: 'status', required: false, enum: ['open', 'closed'] })
  async getSessions(@Query('status') status?: string) {
    return this.retailService.getSessions(status);
  }

  @Get('pos/sessions/:id')
  @ApiOperation({ summary: 'Get detailed POS session with transaction sales list' })
  async getSessionById(@Param('id') id: string) {
    return this.retailService.getSessionById(id);
  }

  @Post('pos/sessions/open')
  @ApiOperation({ summary: 'Open a new POS cash drawer session' })
  async openSession(@Body() dto: OpenPosSessionDto) {
    return this.retailService.openSession(dto);
  }

  @Post('pos/sessions/:id/close')
  @ApiOperation({ summary: 'Close a POS session with physical cash reconciliation' })
  async closeSession(@Param('id') id: string, @Body() dto: ClosePosSessionDto) {
    return this.retailService.closeSession(id, dto);
  }

  /* =========================================================================
     2. RETAIL POS CHECKOUT & SALES HISTORY
     ========================================================================= */

  @Get('sales')
  @ApiOperation({ summary: 'Get all completed retail POS sales invoices' })
  async getSales(@Query('limit') limit?: number) {
    return this.retailService.getSales(limit ? Number(limit) : 100);
  }

  @Get('pos/sales')
  @ApiOperation({ summary: 'Get all completed retail POS sales invoices' })
  async getPosSales(@Query('limit') limit?: number) {
    return this.retailService.getSales(limit ? Number(limit) : 100);
  }

  @Post('pos/checkout')
  @ApiOperation({
    summary: 'Process fast retail POS checkout (scans Serial/IMEI, activates warranty, auto-posts double-entry GL journal entry, awards loyalty points)',
  })
  async checkout(@Body() dto: CreatePosSaleDto) {
    return this.retailService.checkout(dto);
  }

  /* =========================================================================
     3. 6-POINT HARDWARE TRADE-IN INSPECTION CHECKLIST
     ========================================================================= */

  @Post('trade-in/appraise')
  @ApiOperation({
    summary: 'Perform 6-point trade-in hardware inspection checklist, generate valuation & issue store credit voucher',
  })
  async appraiseTradeIn(@Body() dto: CreateTradeInAppraisalDto) {
    return this.retailService.appraiseTradeIn(dto);
  }

  @Get('trade-in/appraisals')
  @ApiOperation({ summary: 'List all trade-in hardware appraisals and vouchers' })
  async getTradeInAppraisals() {
    return this.retailService.getTradeInAppraisals();
  }

  @Patch('trade-in/appraisals/:id')
  @ApiOperation({ summary: 'Update trade-in appraisal status, final payout, or payout mode' })
  async updateTradeInAppraisal(
    @Param('id') id: string,
    @Body() body: { status?: string; staffAdjustedValueBDT?: number; payoutMode?: string },
  ) {
    return this.retailService.updateTradeInAppraisal(id, body);
  }

  @Delete('trade-in/appraisals/:id')
  @ApiOperation({ summary: 'Delete a trade-in appraisal record' })
  async deleteTradeInAppraisal(@Param('id') id: string) {
    return this.retailService.deleteTradeInAppraisal(id);
  }

  /* =========================================================================
     4. PRODUCT PRICE HISTORY TRACKING
     ========================================================================= */

  @Post('price-history/update')
  @ApiOperation({
    summary: 'Adjust product price dynamically with audit logging and change percentage tracking',
  })
  async updatePrice(@Body() dto: UpdatePriceDto) {
    return this.retailService.updatePrice(dto);
  }

  @Get('price-history')
  @ApiOperation({ summary: 'Get product price adjustment history logs' })
  @ApiQuery({ name: 'productId', required: false })
  async getPriceHistory(@Query('productId') productId?: string) {
    return this.retailService.getPriceHistory(productId);
  }

  @Get('price-history/:productId')
  @ApiOperation({ summary: 'Get price history logs for a specific product' })
  async getPriceHistoryByProduct(@Param('productId') productId: string) {
    return this.retailService.getPriceHistory(productId);
  }
}
