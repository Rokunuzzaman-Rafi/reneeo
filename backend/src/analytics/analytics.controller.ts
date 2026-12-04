import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AnalyticsService } from './analytics.service';

@ApiTags('Executive BI & Business Intelligence Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get 360° executive cross-module KPI metrics and financial summaries' })
  getOverview() {
    return this.analyticsService.getExecutiveDashboard();
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get 360° executive cross-module KPI metrics (alias)' })
  getDashboard() {
    return this.analyticsService.getExecutiveDashboard();
  }

  @Get('stock-aging')
  @ApiOperation({ summary: 'Get hardware stock aging and inventory depreciation risk report' })
  getStockAging() {
    return this.analyticsService.getStockAgingReport();
  }

  @Get('top-selling')
  @ApiOperation({ summary: 'Get top-performing device models by sales volume and revenue' })
  getTopSelling() {
    return this.analyticsService.getTopSellingModels();
  }

  @Get('technician-performance')
  @ApiOperation({ summary: 'Get Care Lab technician diagnostic turnaround and repair score report' })
  getTechnicianPerformance() {
    return this.analyticsService.getTechnicianPerformance();
  }

  @Get('wholesale-receivables')
  @ApiOperation({ summary: 'Get B2B corporate wholesale credit exposure and due aging report' })
  getWholesaleReceivables() {
    return this.analyticsService.getWholesaleReceivablesReport();
  }
}
