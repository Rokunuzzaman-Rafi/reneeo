import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { GrowthService } from './growth.service';
import {
  EarnPointsDto,
  RedeemPointsDto,
  ApplyReferralDto,
  EstimateDepreciationDto,
  AskAiSalesDto,
  EnrollLoyaltyMemberDto,
  AdjustPointsDto,
  RedeemVoucherDto,
  UpdateLoyaltySettingsDto,
  UpdateAiSalesSettingsDto,
  UpdateConversationFeedbackDto,
} from './dto/growth-requests.dto';

@ApiTags('Loyalty, Depreciation & AI Sales Assistant')
@Controller('growth')
export class GrowthController {
  constructor(private readonly growthService: GrowthService) {}

  /* ------------------------------------------------------------ LOYALTY & REFERRALS */
  @Get('loyalty/members')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all customer loyalty accounts with VIP tier, points balance, and referrals' })
  getAllMembers() {
    return this.growthService.getAllMembers();
  }

  @Post('loyalty/enroll')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enroll customer into Loyalty & Referral rewards program' })
  enrollMember(@Body() dto: EnrollLoyaltyMemberDto) {
    return this.growthService.enrollMember(dto);
  }

  @Post('loyalty/adjust-points')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Manually credit or debit customer loyalty points with audit note' })
  adjustPoints(@Body() dto: AdjustPointsDto) {
    return this.growthService.adjustPoints(dto);
  }

  @Get('loyalty/transactions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get full ledger of loyalty transactions and points history' })
  getAllTransactions(@Query('accountId') accountId?: string) {
    return this.growthService.getAllTransactions(accountId);
  }

  @Get('loyalty/referrals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all referral network conversions and bonuses' })
  getAllReferrals() {
    return this.growthService.getAllReferrals();
  }

  @Post('loyalty/redeem-voucher')
  @ApiOperation({ summary: 'Redeem customer loyalty points for an instant store credit discount voucher' })
  redeemVoucher(@Body() dto: RedeemVoucherDto) {
    return this.growthService.redeemVoucher(dto);
  }

  @Get('loyalty/settings')
  @ApiOperation({ summary: 'Get loyalty program configuration (rates, thresholds, bonuses)' })
  getLoyaltySettings() {
    return this.growthService.getLoyaltySettings();
  }

  @Put('loyalty/settings')
  @ApiOperation({ summary: 'Update loyalty program configuration' })
  updateLoyaltySettings(@Body() dto: UpdateLoyaltySettingsDto) {
    return this.growthService.updateLoyaltySettings(dto);
  }

  @Get('loyalty/:userId')
  @ApiOperation({ summary: 'Get Customer Loyalty profile, tier benefits, points balance, and referral link' })
  getLoyaltyAccount(@Param('userId') userId: string) {
    return this.growthService.getLoyaltyAccount(userId);
  }

  @Post('loyalty/earn')
  @ApiOperation({ summary: 'Credit loyalty points for a completed device purchase with automatic tier upgrade' })
  @ApiResponse({ status: 201, description: 'Points credited and tier updated' })
  earnPointsForOrder(@Body() dto: EarnPointsDto) {
    return this.growthService.earnPointsForOrder(dto);
  }

  @Post('loyalty/redeem')
  @ApiOperation({ summary: 'Redeem points for instant checkout cash discount (1 Point = ৳1.00 BDT)' })
  redeemPoints(@Body() dto: RedeemPointsDto) {
    return this.growthService.redeemPoints(dto);
  }

  @Post('loyalty/referral')
  @ApiOperation({ summary: 'Apply friend referral code to award bonus points to both referrer and referee' })
  applyReferralCode(@Body() dto: ApplyReferralDto) {
    return this.growthService.applyReferralCode(dto);
  }

  /* ------------------------------------------------------------ DEPRECIATION PREDICTOR */
  @Get('depreciation/models')
  @ApiOperation({ summary: 'List all Apple hardware models with active depreciation and resale curves' })
  getDepreciationCatalog() {
    return this.growthService.getDepreciationCatalog();
  }

  @Post('depreciation/estimate')
  @ApiOperation({ summary: 'Predict current and future (6mo, 12mo, 24mo) resale value based on model, grade, and battery health' })
  predictDeviceDepreciation(@Body() dto: EstimateDepreciationDto) {
    return this.growthService.predictDeviceDepreciation(dto);
  }

  /* ------------------------------------------------------------ AI SALES ASSISTANT (Section 11) */
  @Get('ai-sales/conversations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get logged AI customer sales consultations & objection analytics' })
  getAllAiConversations() {
    return this.growthService.getAllAiConversations();
  }

  @Get('ai-sales/settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get AI sales assistant persona, guardrails, and objection playbooks' })
  getAiSalesSettings() {
    return this.growthService.getAiSalesSettings();
  }

  @Put('ai-sales/settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update AI sales assistant persona, guardrails, and objection playbooks' })
  updateAiSalesSettings(@Body() dto: UpdateAiSalesSettingsDto) {
    return this.growthService.updateAiSalesSettings(dto);
  }

  @Patch('ai-sales/conversations/:id/feedback')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record feedback or conversion outcome on an AI conversation' })
  updateAiConversationFeedback(@Param('id') id: string, @Body() dto: UpdateConversationFeedbackDto) {
    return this.growthService.updateAiConversationFeedback(id, dto);
  }

  @Post('ai-sales/chat')
  @ApiOperation({ summary: 'Interactive AI Sales Assistant: Get personalized Apple device recommendations, trade-in advice & bundles' })
  @ApiResponse({ status: 200, description: 'Contextual AI sales guidance returned' })
  chatWithAiSalesAssistant(@Body() dto: AskAiSalesDto) {
    return this.growthService.chatWithAiSalesAssistant(dto);
  }
}
