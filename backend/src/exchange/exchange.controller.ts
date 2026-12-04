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
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ExchangeService } from './exchange.service';
import { CreateExchangeDto } from './dto/create-exchange.dto';
import { UpdateExchangeDto } from './dto/update-exchange.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Exchange & Sell')
@Controller('exchange')
export class ExchangeController {
  constructor(private readonly exchangeService: ExchangeService) {}

  @Post()
  @ApiOperation({ summary: 'Submit device for sell or trade-in exchange valuation' })
  @ApiResponse({ status: 201, description: 'Exchange ticket created' })
  create(@Body() dto: CreateExchangeDto) {
    return this.exchangeService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech', 'support')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all trade-in requests (Admin/Staff only)' })
  findAll(@Query('status') status?: string) {
    return this.exchangeService.findAll(status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Track trade-in status by ID' })
  findOne(@Param('id') id: string) {
    return this.exchangeService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'lab_tech')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update trade-in verification, payout amount and status (Admin only)' })
  update(@Param('id') id: string, @Body() dto: UpdateExchangeDto) {
    return this.exchangeService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete exchange request (Admin only)' })
  remove(@Param('id') id: string) {
    return this.exchangeService.remove(id);
  }
}
