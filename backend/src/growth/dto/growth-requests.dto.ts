import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

export class EarnPointsDto {
  @ApiProperty({ example: 'usr_demo_1' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 'ORD-99120' })
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @ApiProperty({ example: 125000, description: 'Order total in BDT' })
  @IsInt()
  @Min(1)
  orderTotalBDT: number;
}

export class RedeemPointsDto {
  @ApiProperty({ example: 'usr_demo_1' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 500, description: 'Points to redeem for checkout discount' })
  @IsInt()
  @Min(50)
  pointsToRedeem: number;
}

export class ApplyReferralDto {
  @ApiProperty({ example: 'usr_new_buyer' })
  @IsString()
  @IsNotEmpty()
  newUserId: string;

  @ApiProperty({ example: 'REN-DEMO-GOLD' })
  @IsString()
  @IsNotEmpty()
  referralCode: string;
}

export class EstimateDepreciationDto {
  @ApiProperty({ example: 'iPhone 15 Pro Max' })
  @IsString()
  @IsNotEmpty()
  modelName: string;

  @ApiPropertyOptional({ example: 'excellent', enum: ['like_new', 'excellent', 'good', 'fair'] })
  @IsOptional()
  @IsString()
  conditionGrade?: string;

  @ApiPropertyOptional({ example: 98, description: 'Current battery health percentage (0 - 100)' })
  @IsOptional()
  @IsInt()
  @Min(50)
  @Max(100)
  batteryHealthPercent?: number;
}

export class AskAiSalesDto {
  @ApiProperty({
    example: 'I am a photographer looking for an iPhone with great battery life, my budget is around 130k BDT. What do you recommend?',
  })
  @IsString()
  @IsNotEmpty()
  query: string;

  @ApiPropertyOptional({ example: 'sess_client_9941' })
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiPropertyOptional({ example: 'usr_demo_1' })
  @IsOptional()
  @IsString()
  userId?: string;
}

export class EnrollLoyaltyMemberDto {
  @ApiProperty({ example: 'Arif Hossain' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '+880 1711 556677' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ example: 'arif.hossain@example.com' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ example: 'silver', enum: ['silver', 'gold', 'platinum'] })
  @IsOptional()
  @IsString()
  tier?: string;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  initialPoints?: number;

  @ApiPropertyOptional({ example: 'REN-DEMO-GOLD' })
  @IsOptional()
  @IsString()
  referredByCode?: string;
}

export class AdjustPointsDto {
  @ApiProperty({ example: 'loy_1793170440414' })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({ example: 250, description: 'Points delta (positive to credit, negative to debit)' })
  @IsInt()
  points: number;

  @ApiProperty({ example: 'VIP Promotion bonus points', description: 'Reason for adjustment' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ example: 'adjustment', enum: ['adjustment', 'promo_gift', 'compensation', 'redemption'] })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ example: 'manual_admin' })
  @IsOptional()
  @IsString()
  referenceId?: string;
}

export class RedeemVoucherDto {
  @ApiProperty({ example: 'loy_1793170440414' })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({ example: 500, description: 'Points to convert to cash discount voucher (1 Pt = ৳1)' })
  @IsInt()
  @Min(50)
  points: number;
}

export class UpdateLoyaltySettingsDto {
  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  pointsPerBDT?: number;

  @ApiPropertyOptional({ example: 1.0 })
  @IsOptional()
  pointsValueBDT?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  welcomeBonusPoints?: number;

  @ApiPropertyOptional({ example: 250 })
  @IsOptional()
  @IsInt()
  @Min(0)
  referralBonusPoints?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  refereeBonusPoints?: number;

  @ApiPropertyOptional()
  @IsOptional()
  tierThresholds?: {
    silver: number;
    gold: number;
    platinum: number;
  };

  @ApiPropertyOptional()
  @IsOptional()
  tierMultipliers?: {
    silver: number;
    gold: number;
    platinum: number;
  };
}

export class UpdateAiSalesSettingsDto {
  @ApiPropertyOptional({ example: 'Certified Apple Specialist' })
  @IsOptional()
  @IsString()
  persona?: string;

  @ApiPropertyOptional({ example: 'professional_friendly' })
  @IsOptional()
  @IsString()
  tone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  guardrails?: {
    enforceLiveStock?: boolean;
    alwaysMentionWarranty?: boolean;
    recommendAccessories?: boolean;
    suggestTradeIn?: boolean;
    maxDiscountPercent?: number;
  };

  @ApiPropertyOptional()
  @IsOptional()
  objectionPlaybooks?: {
    batteryHealth?: string;
    pricing?: string;
    warranty?: string;
    delivery?: string;
  };
}

export class UpdateConversationFeedbackDto {
  @ApiPropertyOptional({ example: 'helpful', enum: ['helpful', 'not_helpful'] })
  @IsOptional()
  @IsString()
  feedback?: string;

  @ApiPropertyOptional({ example: 'Added to Cart' })
  @IsOptional()
  @IsString()
  conversionResult?: string;
}
