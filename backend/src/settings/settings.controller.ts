import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Storefront CMS & Global Site Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all public storefront settings (announcement, delivery, hero, contact)' })
  getAllSettings() {
    return this.settingsService.getAllSettings();
  }

  @Get(':key')
  @ApiOperation({ summary: 'Get a specific site setting by key' })
  getSetting(@Param('key') key: string) {
    return this.settingsService.getSetting(key);
  }

  @Put(':key')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a specific site setting (Admin only)' })
  updateSetting(@Param('key') key: string, @Body() body: Record<string, any>) {
    return this.settingsService.updateSetting(key, body);
  }

  /* Trade-in / Sell Models */
  @Get('trade-in/models')
  @ApiOperation({ summary: 'Get active trade-in / sell buyback device models and variant pricing' })
  getTradeInModels() {
    return this.settingsService.getTradeInModels();
  }

  @Post('trade-in/models')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add or update a trade-in / sell device model (Admin only)' })
  upsertTradeInModel(@Body() body: any) {
    return this.settingsService.upsertTradeInModel(body);
  }

  @Delete('trade-in/models/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Deactivate / delete a trade-in device model (Admin only)' })
  deleteTradeInModel(@Param('id') id: string) {
    return this.settingsService.deleteTradeInModel(id);
  }

  /* Servicing Catalog */
  @Get('servicing/catalog')
  @ApiOperation({ summary: 'Get active Care Lab diagnostic & repair services catalog' })
  getServicingCatalog() {
    return this.settingsService.getServicingCatalog();
  }

  @Post('servicing/catalog')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add or update a servicing repair item (Admin only)' })
  upsertServicingItem(@Body() body: any) {
    return this.settingsService.upsertServicingItem(body);
  }

  @Delete('servicing/catalog/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Deactivate / delete a servicing repair item (Admin only)' })
  deleteServicingItem(@Param('id') id: string) {
    return this.settingsService.deleteServicingItem(id);
  }
}

