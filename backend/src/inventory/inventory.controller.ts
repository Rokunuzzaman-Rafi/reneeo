import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { CreateDeviceUnitDto } from './dto/create-device-unit.dto';
import { BulkIntakeDeviceDto } from './dto/bulk-intake-device.dto';
import { CreateLocationDto } from './dto/create-location.dto';
import { CreateTransferDto, ReceiveTransferDto } from './dto/create-transfer.dto';
import { PerformStockAuditDto } from './dto/stock-audit.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Inventory & Serial/IMEI Tracking')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'lab_tech')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Executive Inventory KPI metrics, total asset valuation & location stock counts' })
  getSummary() {
    return this.inventoryService.getInventorySummary();
  }

  @Get('devices')
  @ApiOperation({ summary: 'List Serial/IMEI tracked hardware devices with search, location & grade filters' })
  @ApiQuery({ name: 'status', required: false, example: 'in_stock' })
  @ApiQuery({ name: 'locationId', required: false, example: 'loc_sh_dhanmondi' })
  @ApiQuery({ name: 'productId', required: false, example: 'ip15pm' })
  @ApiQuery({ name: 'grade', required: false, example: 'excellent' })
  @ApiQuery({ name: 'search', required: false, example: 'H0GJ82AK091' })
  @ApiQuery({ name: 'limit', required: false, example: 50 })
  @ApiQuery({ name: 'offset', required: false, example: 0 })
  findAllDevices(
    @Query('status') status?: string,
    @Query('locationId') locationId?: string,
    @Query('productId') productId?: string,
    @Query('grade') grade?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.inventoryService.findAllDevices({
      status,
      locationId,
      productId,
      grade,
      search,
      limit: limit ? Number(limit) : 50,
      offset: offset ? Number(offset) : 0,
    });
  }

  @Get('scan/:barcode')
  @ApiOperation({ summary: 'High-speed Barcode/QR/IMEI scanner lookup (used by handheld laser scanners & POS)' })
  scanLookup(@Param('barcode') barcode: string) {
    return this.inventoryService.scanLookup(barcode);
  }

  @Get('devices/:id')
  @ApiOperation({ summary: 'Get Device 360 profile, landed costs, and complete audit history timeline' })
  findDeviceById(@Param('id') id: string) {
    return this.inventoryService.findDeviceById(id);
  }

  @Post('devices/intake')
  @ApiOperation({ summary: 'Register single device unit with Serial/IMEI & landed cost calculation' })
  createDevice(@Body() dto: CreateDeviceUnitDto) {
    return this.inventoryService.createDevice(dto);
  }

  @Post('devices/bulk-intake')
  @ApiOperation({ summary: 'Bulk intake scanned devices into warehouse/showroom from shipment' })
  bulkIntake(@Body() dto: BulkIntakeDeviceDto) {
    return this.inventoryService.bulkIntake(dto);
  }

  @Patch('devices/:id/status')
  @ApiOperation({ summary: 'Update device status (e.g. transfer to care lab, mark in-service)' })
  updateDeviceStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('notes') notes?: string,
    @Body('performedBy') performedBy?: string,
  ) {
    return this.inventoryService.updateDeviceStatus(id, status, notes, performedBy);
  }

  /* ------------------------------------------------------------ LOCATIONS */
  @Get('locations')
  @ApiOperation({ summary: 'List all multi-location warehouses, showrooms, and service centers' })
  findAllLocations() {
    return this.inventoryService.findAllLocations();
  }

  @Post('locations')
  @ApiOperation({ summary: 'Create new showroom or warehouse facility' })
  createLocation(@Body() dto: CreateLocationDto) {
    return this.inventoryService.createLocation(dto);
  }

  @Get('locations/:id/stock')
  @ApiOperation({ summary: 'Get detailed stock breakdown by model, storage & grade for a specific location' })
  getLocationStock(@Param('id') id: string) {
    return this.inventoryService.getLocationStockBreakdown(id);
  }

  /* ------------------------------------------------------------ TRANSFERS */
  @Get('transfers')
  @ApiOperation({ summary: 'List all inter-branch stock transfers and their delivery statuses' })
  findAllTransfers() {
    return this.inventoryService.findAllTransfers();
  }

  @Post('transfers')
  @ApiOperation({ summary: 'Initiate stock transfer from warehouse to showroom (sets items in_transit)' })
  createTransfer(@Body() dto: CreateTransferDto) {
    return this.inventoryService.createTransfer(dto);
  }

  @Patch('transfers/:id/receive')
  @ApiOperation({ summary: 'Verify and receive stock transfer at destination branch via barcode scan' })
  receiveTransfer(@Param('id') id: string, @Body() dto: ReceiveTransferDto) {
    return this.inventoryService.receiveTransfer(id, dto);
  }

  /* ------------------------------------------------------------ AUDITS */
  @Post('audits')
  @ApiOperation({ summary: 'Submit physical stock audit count and reconcile discrepancies automatically' })
  performStockAudit(@Body() dto: PerformStockAuditDto) {
    return this.inventoryService.performStockAudit(dto);
  }
}
