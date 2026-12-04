import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { DispatchOrderDto } from './dto/dispatch-order.dto';
import { CodSettlementDto } from './dto/cod-settlement.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Orders, Courier Logistics & COD Settlement')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new order or pre-order' })
  @ApiResponse({ status: 201, description: 'Order created successfully' })
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get orders of currently logged in user' })
  getMyOrders(@Request() req: any) {
    return this.ordersService.findByUser(req.user.id);
  }

  @Get('logistics/cod-summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Cash on Delivery (COD) receivables summary grouped by courier partner' })
  getCodSummary() {
    return this.ordersService.getCodSummary();
  }

  @Get('logistics/courier-report')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get daily, monthly, or custom date-range courier logistics and performance report' })
  @ApiQuery({ name: 'period', required: false, enum: ['daily', 'monthly', 'custom', 'all'] })
  @ApiQuery({ name: 'date', required: false, description: 'YYYY-MM-DD for daily report' })
  @ApiQuery({ name: 'month', required: false, description: 'YYYY-MM for monthly report' })
  @ApiQuery({ name: 'startDate', required: false, description: 'YYYY-MM-DD for custom range start' })
  @ApiQuery({ name: 'endDate', required: false, description: 'YYYY-MM-DD for custom range end' })
  @ApiQuery({ name: 'courier', required: false, description: 'Specific courier partner filter' })
  getCourierReport(
    @Query('period') period?: string,
    @Query('date') date?: string,
    @Query('month') month?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('courier') courier?: string,
  ) {
    return this.ordersService.getCourierReport({ period, date, month, startDate, endDate, courier });
  }

  @Get('logistics/courier-settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get courier integration API credentials and settings (Steadfast, Pathao, RedX)' })
  getCourierSettings() {
    return this.ordersService.getCourierSettings();
  }

  @Put('logistics/courier-settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update courier integration settings, default partner, and API credentials' })
  updateCourierSettings(@Body() body: any) {
    return this.ordersService.updateCourierSettings(body);
  }

  @Post('logistics/test-connection')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Test live API connectivity for a courier provider (Steadfast, Pathao, RedX, Paperfly, In-House)' })
  testCourierConnection(@Body() body: { provider: string; credentials?: any }) {
    return this.ordersService.testCourierConnection(body.provider, body.credentials);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all orders with optional status filter' })
  @ApiQuery({ name: 'status', required: false })
  findAll(@Query('status') status?: string) {
    return this.ordersService.findAll(status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order details by order ID' })
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Get(':id/waybill')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get formatted courier shipping label and waybill metadata for 4x6" thermal printing' })
  getWaybill(@Param('id') id: string) {
    return this.ordersService.getWaybill(id);
  }

  @Get(':id/courier-track')
  @ApiOperation({ summary: 'Get live real-time courier consignment timeline and delivery status' })
  trackCourier(@Param('id') id: string) {
    return this.ordersService.trackCourier(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update order delivery and payment status' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto);
  }

  @Post(':id/dispatch')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({
    summary: '1-Click Dispatch order via courier (Steadfast, Pathao, RedX, Paperfly, In-House) with tracking number and COD balance',
  })
  dispatchOrder(@Param('id') id: string, @Body() dto: DispatchOrderDto) {
    return this.ordersService.dispatchOrder(id, dto);
  }

  @Post(':id/cod-settlement')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Settle courier COD remittance, mark order Paid, and auto-post balanced double-entry GL journal entry',
  })
  settleCod(@Param('id') id: string, @Body() dto: CodSettlementDto) {
    return this.ordersService.settleCod(id, dto);
  }
}
