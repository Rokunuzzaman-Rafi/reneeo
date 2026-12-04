import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { RmaService } from './rma.service';
import { CreateRmaDto, InspectRmaDto, CreateSupplierRmaDto } from './dto/rma.dto';

@ApiTags('Returns, Customer RMA & Supplier Reverse Logistics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'lab_tech')
@Controller('rma')
export class RmaController {
  constructor(private readonly rmaService: RmaService) {}

  @Get()
  @ApiOperation({ summary: 'Get summary overview of RMA requests and supplier reverse logistics batches' })
  async getRmaOverview() {
    const [requests, supplierBatches] = await Promise.all([
      this.rmaService.getRmaRequests(),
      this.rmaService.getSupplierRmaBatches(),
    ]);
    return { requests, supplierBatches };
  }

  @Get('requests')
  @ApiOperation({ summary: 'Get all customer RMA and return requests' })
  @ApiQuery({ name: 'status', required: false })
  getRmaRequests(@Query('status') status?: string) {
    return this.rmaService.getRmaRequests(status);
  }

  @Post('requests')
  @ApiOperation({ summary: 'Submit a new customer return / RMA request' })
  createRma(@Body() dto: CreateRmaDto) {
    return this.rmaService.createRma(dto);
  }

  @Patch('requests/:id/status')
  @ApiOperation({ summary: 'Update customer RMA status' })
  updateRmaStatus(
    @Param('id') id: string,
    @Body() dto: { status: string; notes?: string },
  ) {
    return this.rmaService.updateRmaStatus(id, dto.status, dto.notes);
  }

  @Patch('requests/:id/inspect')
  @ApiOperation({
    summary: 'Lab inspection of returned device with automated refund GL auto-posting or replacement',
  })
  inspectRma(@Param('id') id: string, @Body() dto: InspectRmaDto) {
    return this.rmaService.inspectRma(id, dto);
  }

  @Get('supplier-batches')
  @ApiOperation({ summary: 'Get all reverse logistics batches dispatched back to Dubai/HK suppliers' })
  getSupplierRmaBatches() {
    return this.rmaService.getSupplierRmaBatches();
  }

  @Post('supplier-batches')
  @ApiOperation({ summary: 'Create a supplier defective return batch with credit note debit claim' })
  createSupplierRmaBatch(@Body() dto: CreateSupplierRmaDto) {
    return this.rmaService.createSupplierRmaBatch(dto);
  }

  @Patch('supplier-batches/:id')
  @ApiOperation({ summary: 'Update supplier reverse logistics batch status & dispatch details' })
  updateSupplierBatch(
    @Param('id') id: string,
    @Body() dto: { status?: string; awbNumber?: string; creditNoteReference?: string; shippingAgentId?: string },
  ) {
    return this.rmaService.updateSupplierRmaBatch(id, dto);
  }
}
