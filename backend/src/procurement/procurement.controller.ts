import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ProcurementService } from './procurement.service';
import { CreateSupplierDto, CreateShippingAgentDto } from './dto/create-supplier.dto';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { CreateShipmentDto, VerifyGoodsReceiptDto } from './dto/create-shipment.dto';
import { RecordProcurementPaymentDto } from './dto/record-procurement-payment.dto';

@ApiTags('Procurement & Supply Chain')
@Controller('procurement')
export class ProcurementController {
  constructor(private readonly procurementService: ProcurementService) {}

  @Get('summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Procurement Dashboard KPIs: Units in transit, supplier & agent payables/dues, fulfillment rate' })
  getSummary() {
    return this.procurementService.getProcurementSummary();
  }

  /* ------------------------------------------------------------ SUPPLIERS */
  @Get('suppliers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all registered global suppliers and their outstanding dues' })
  findAllSuppliers() {
    return this.procurementService.findAllSuppliers();
  }

  @Get('suppliers/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Supplier 360 profile with purchase orders & fulfillment history' })
  findSupplierById(@Param('id') id: string) {
    return this.procurementService.findSupplierById(id);
  }

  @Post('suppliers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register a new supplier (e.g. Dubai, Hong Kong, USA)' })
  createSupplier(@Body() dto: CreateSupplierDto) {
    return this.procurementService.createSupplier(dto);
  }

  @Delete('suppliers/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete or remove a global supplier' })
  deleteSupplier(@Param('id') id: string) {
    return this.procurementService.deleteSupplier(id);
  }

  /* ------------------------------------------------------------ SHIPPING AGENTS */
  @Get('shipping-agents')
  @ApiOperation({ summary: 'List all freight forwarders & C&F customs clearing agents' })
  findAllShippingAgents() {
    return this.procurementService.findAllShippingAgents();
  }

  @Post('shipping-agents')
  @ApiOperation({ summary: 'Register a new C&F shipping/clearing agent' })
  createShippingAgent(@Body() dto: CreateShippingAgentDto) {
    return this.procurementService.createShippingAgent(dto);
  }

  @Delete('shipping-agents/:id')
  @ApiOperation({ summary: 'Delete or remove a shipping forwarder/agent' })
  deleteShippingAgent(@Param('id') id: string) {
    return this.procurementService.deleteShippingAgent(id);
  }

  /* ------------------------------------------------------------ PURCHASE ORDERS */
  @Get('purchase-orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List purchase orders with fulfillment tracking and currency conversion' })
  @ApiQuery({ name: 'status', required: false, example: 'placed' })
  findAllPurchaseOrders(@Query('status') status?: string) {
    return this.procurementService.findAllPurchaseOrders(status);
  }

  @Get('purchase-orders/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get purchase order details, shipments, line items & payment history' })
  findPurchaseOrderById(@Param('id') id: string) {
    return this.procurementService.findPurchaseOrderById(id);
  }

  @Post('purchase-orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create new purchase order with bulk items and exchange rate conversion' })
  createPurchaseOrder(@Body() dto: CreatePurchaseOrderDto) {
    return this.procurementService.createPurchaseOrder(dto);
  }

  @Patch('purchase-orders/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update purchase order status (placed, supplier_preparing, completed, cancelled)' })
  updatePOStatus(@Param('id') id: string, @Body('status') status: string, @Body('notes') notes?: string) {
    return this.procurementService.updatePOStatus(id, status, notes);
  }

  /* ------------------------------------------------------------ SHIPMENTS */
  @Get('shipments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all in-transit and cleared shipments' })
  @ApiQuery({ name: 'status', required: false, example: 'in_transit' })
  findAllShipments(@Query('status') status?: string) {
    return this.procurementService.findAllShipments(status);
  }

  @Post('shipments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create partial shipment consignment with allocated freight & customs charges' })
  createShipment(@Body() dto: CreateShipmentDto) {
    return this.procurementService.createShipment(dto);
  }

  @Patch('shipments/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update shipment status (in_transit, customs_hold, customs_cleared, arrived_warehouse)' })
  updateShipmentStatus(@Param('id') id: string, @Body('status') status: string, @Body('notes') notes?: string) {
    return this.procurementService.updateShipmentStatus(id, status, notes);
  }

  @Post('shipments/:id/verify-receipt')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Warehouse Goods Receipt: Scans incoming serials/IMEIs, provisions units to inventory with landed cost, detects discrepancies',
  })
  verifyGoodsReceipt(@Param('id') id: string, @Body() dto: VerifyGoodsReceiptDto) {
    return this.procurementService.verifyGoodsReceipt(id, dto);
  }

  /* ------------------------------------------------------------ DISCREPANCIES */
  @Get('discrepancies')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List receiving discrepancy reports (missing units, damaged boxes, mismatched IMEIs)' })
  @ApiQuery({ name: 'status', required: false, example: 'pending_review' })
  findAllDiscrepancies(@Query('status') status?: string) {
    return this.procurementService.findAllDiscrepancies(status);
  }

  @Patch('discrepancies/:id/resolve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Resolve discrepancy report with supplier credit note or replacement' })
  resolveDiscrepancy(
    @Param('id') id: string,
    @Body('resolutionNotes') resolutionNotes: string,
    @Body('status') status?: string,
  ) {
    return this.procurementService.resolveDiscrepancy(id, resolutionNotes, status);
  }

  /* ------------------------------------------------------------ PAYMENTS */
  @Post('payments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record installment or wire payment to supplier or shipping agent' })
  recordPayment(@Body() dto: RecordProcurementPaymentDto) {
    return this.procurementService.recordPayment(dto);
  }

  /* ------------------------------------------------------------ DEDICATED PORTAL ROUTES */
  @Get('portal/supplier/:id')
  @ApiOperation({ summary: 'Dedicated Supplier Dashboard: Own POs, consignment dispatch and dues' })
  getSupplierPortal(@Param('id') id: string) {
    return this.procurementService.getSupplierPortalData(id);
  }

  @Post('portal/supplier/dispatch')
  @ApiOperation({ summary: 'Supplier Uploads/Dispatches Product Consignment Batch' })
  supplierDispatch(@Body() dto: any) {
    return this.procurementService.supplierDispatchConsignment(dto);
  }

  @Get('portal/agent/:id')
  @ApiOperation({ summary: 'Dedicated C&F Agent Dashboard: Assigned consignments, customs clearing' })
  getAgentPortal(@Param('id') id: string) {
    return this.procurementService.getAgentPortalData(id);
  }

  @Patch('portal/agent/mark-received/:id')
  @ApiOperation({ summary: 'Agent confirms physical receipt of cargo at port station' })
  agentMarkReceived(@Param('id') id: string, @Body('notes') notes?: string) {
    return this.procurementService.agentMarkReceived(id, notes);
  }

  @Post('portal/agent/customs-batch')
  @ApiOperation({ summary: 'Agent updates customs clearance (e.g. 30 of 50 products on going to warehouse)' })
  agentUpdateCustomsBatch(@Body() dto: any) {
    return this.procurementService.agentUpdateCustomsBatch(dto);
  }
}
