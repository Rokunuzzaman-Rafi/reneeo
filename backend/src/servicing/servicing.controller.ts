import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ServicingService } from './servicing.service';
import { CreateServiceTicketDto, UpdateTicketStageDto, AddPartToTicketDto } from './dto/create-service-ticket.dto';
import { CreateSparePartDto, FileWarrantyClaimDto } from './dto/create-spare-part.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Servicing & Longevity Lab')
@Controller('servicing')
export class ServicingController {
  constructor(private readonly servicingService: ServicingService) {}

  /* ------------------------------------------------------------ SUMMARY & KPIS */
  @Get('summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Reneoo Care Center KPI summary, active tickets, and warranty metrics' })
  getCareCenterSummary() {
    return this.servicingService.getCareCenterSummary();
  }

  /* ------------------------------------------------------------ TICKETS */
  @Get('tickets')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List repair tickets with status, technician, and search filters' })
  @ApiQuery({ name: 'status', required: false, description: 'received, diagnosis, waiting_for_parts, repair_in_progress, ready, handed_over' })
  @ApiQuery({ name: 'technician', required: false })
  @ApiQuery({ name: 'warrantyStatus', required: false, description: 'under_warranty, out_of_warranty, expired' })
  @ApiQuery({ name: 'search', required: false, description: 'Search ticket #, serial, IMEI, customer' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  findAllTickets(
    @Query('status') status?: string,
    @Query('technician') technician?: string,
    @Query('warrantyStatus') warrantyStatus?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.servicingService.findAllTickets({
      status,
      technician,
      warrantyStatus,
      search,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Post('tickets')
  @ApiOperation({ summary: 'Intake device for repair ticket with automatic serial warranty validation & abuse check' })
  @ApiResponse({ status: 201, description: 'Service ticket created with hardware link' })
  createTicket(@Body() dto: CreateServiceTicketDto) {
    return this.servicingService.createTicket(dto);
  }

  @Get('tickets/:id')
  @ApiOperation({ summary: 'Get full service ticket details including parts used, warranty history, and claims' })
  findTicketById(@Param('id') id: string) {
    return this.servicingService.findTicketById(id);
  }

  @Patch('tickets/:id/stage')
  @ApiOperation({ summary: 'Advance service ticket through 6-stage lifecycle, assign tech, update labor charge' })
  updateTicketStage(@Param('id') id: string, @Body() dto: UpdateTicketStageDto) {
    return this.servicingService.updateTicketStage(id, dto);
  }

  @Post('tickets/:id/parts')
  @ApiOperation({ summary: 'Install spare part on service ticket (auto-decrements spare part stock and updates invoice)' })
  addPartToTicket(@Param('id') id: string, @Body() dto: AddPartToTicketDto) {
    return this.servicingService.addPartToTicket(id, dto);
  }

  /* ------------------------------------------------------------ SPARE PARTS */
  @Get('spare-parts')
  @ApiOperation({ summary: 'List spare parts inventory catalog with category and low-stock filters' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'lowStockOnly', required: false, type: Boolean })
  findAllSpareParts(
    @Query('category') category?: string,
    @Query('lowStockOnly') lowStockOnly?: string,
  ) {
    return this.servicingService.findAllSpareParts(category, lowStockOnly === 'true');
  }

  @Post('spare-parts')
  @ApiOperation({ summary: 'Register a new OEM / certified spare part SKU' })
  createSparePart(@Body() dto: CreateSparePartDto) {
    return this.servicingService.createSparePart(dto);
  }

  @Patch('spare-parts/:id')
  @ApiOperation({ summary: 'Update spare part details, pricing, or stock quantities' })
  updateSparePart(@Param('id') id: string, @Body() dto: any) {
    return this.servicingService.updateSparePart(id, dto);
  }

  @Delete('spare-parts/:id')
  @ApiOperation({ summary: 'Delete a spare part SKU from catalog' })
  deleteSparePart(@Param('id') id: string) {
    return this.servicingService.deleteSparePart(id);
  }

  /* ------------------------------------------------------------ WARRANTY & CLAIMS */
  @Get('warranty/records')
  @ApiOperation({ summary: 'List all registered hardware warranties with status & abuse risk' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  findAllWarrantyRecords(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.servicingService.findAllWarrantyRecords({
      status,
      search,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Post('warranty/records')
  @ApiOperation({ summary: 'Issue or register a new warranty certificate' })
  createWarrantyRecord(@Body() dto: any) {
    return this.servicingService.createWarrantyRecord(dto);
  }

  @Patch('warranty/records/:id')
  @ApiOperation({ summary: 'Update or extend a warranty certificate' })
  updateWarrantyRecord(@Param('id') id: string, @Body() dto: any) {
    return this.servicingService.updateWarrantyRecord(id, dto);
  }

  @Get('warranty/claims')
  @ApiOperation({ summary: 'List all filed warranty claims with customer and abuse risk details' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  findAllWarrantyClaims(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.servicingService.findAllWarrantyClaims({
      status,
      search,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Patch('warranty/claims/:id')
  @ApiOperation({ summary: 'Update resolution status of a warranty claim' })
  updateWarrantyClaim(@Param('id') id: string, @Body() dto: any) {
    return this.servicingService.updateWarrantyClaim(id, dto);
  }

  @Get('warranty/check/:serialNumber')
  @ApiOperation({ summary: 'Check warranty coverage, remaining validity days, and abuse flag for a hardware serial' })
  checkWarrantyStatus(@Param('serialNumber') serialNumber: string) {
    return this.servicingService.checkWarrantyStatus(serialNumber);
  }

  @Post('warranty/claims')
  @ApiOperation({ summary: 'File and approve a warranty claim against registered hardware' })
  fileWarrantyClaim(@Body() dto: FileWarrantyClaimDto) {
    return this.servicingService.fileWarrantyClaim(dto);
  }

  /* ------------------------------------------------------------ LONGEVITY ANALYTICS (Section 7.3) */
  @Get('analytics/longevity')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get longevity lab analytics: hardware failure component breakdown & model defect rates' })
  getLongevityAnalytics() {
    return this.servicingService.getLongevityAnalytics();
  }

  /* ------------------------------------------------------------ COMPATIBILITY ALIASES */
  @Post()
  @ApiOperation({ summary: 'Submit a repair / servicing request (Compatibility alias)' })
  createAlias(@Body() dto: CreateServiceTicketDto) {
    return this.servicingService.createTicket(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get repair requests list (Compatibility alias)' })
  findAllAlias(@Query('status') status?: string) {
    return this.servicingService.findAllTickets({ status });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Track repair request status by ID (Compatibility alias)' })
  findOneAlias(@Param('id') id: string) {
    return this.servicingService.findTicketById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update repair status (Compatibility alias)' })
  updateAlias(@Param('id') id: string, @Body() dto: UpdateTicketStageDto) {
    return this.servicingService.updateTicketStage(id, dto);
  }
}
