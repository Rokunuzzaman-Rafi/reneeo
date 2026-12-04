import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { MarketingService } from './marketing.service';
import { CreateVoucherDto, ValidateVoucherDto } from './dto/marketing.dto';

@ApiTags('Marketing CRM, Supplier Scorecards & AI Demand Forecasting')
@Controller('marketing')
export class MarketingController {
  constructor(private readonly marketingService: MarketingService) {}

  @Get('suppliers/scorecards')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get supplier evaluation scorecards based on fulfillment, quality & timeliness' })
  getSupplierScorecards() {
    return this.marketingService.getSupplierScorecards();
  }

  @Get('demand-forecasting')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get AI inventory demand forecasting for next 30/60/90 days by model' })
  @ApiQuery({ name: 'days', required: false, type: Number })
  getDemandForecast(@Query('days') days?: number) {
    return this.marketingService.getDemandForecast(days ? Number(days) : 30);
  }

  @Post('vouchers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new promotional discount voucher or gift card' })
  createVoucher(@Body() dto: CreateVoucherDto) {
    return this.marketingService.createVoucher(dto);
  }

  @Post('vouchers/validate')
  @ApiOperation({ summary: 'Validate a discount promo code during checkout and compute savings' })
  validateVoucher(@Body() dto: ValidateVoucherDto) {
    return this.marketingService.validateVoucher(dto);
  }

  @Get('vouchers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all active discount vouchers and gift cards' })
  getVouchers() {
    return this.marketingService.getVouchers();
  }
}
