import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString } from 'class-validator';

export class UpdateExchangeDto {
  @ApiPropertyOptional({
    example: 'Approved',
    enum: ['Submitted', 'Device Received', 'Lab Inspected', 'Approved', 'Payout Complete', 'Rejected'],
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 47500 })
  @IsOptional()
  @IsInt()
  finalPayoutAmount?: number;

  @ApiPropertyOptional({ example: 'TRX-BKASH-771928' })
  @IsOptional()
  @IsString()
  payoutAccount?: string;
}
