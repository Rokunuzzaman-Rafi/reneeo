import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateOrderStatusDto {
  @ApiProperty({
    example: 'Shipped',
    enum: ['Pre-order', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'],
  })
  @IsString()
  @IsNotEmpty()
  @IsIn(['Pre-order', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'])
  status: string;

  @ApiPropertyOptional({ example: 'Paid', enum: ['Pending', 'Paid', 'Refunded'] })
  @IsOptional()
  @IsString()
  paymentStatus?: string;

  @ApiPropertyOptional({ example: 'TXN-9021-UPDATED' })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiPropertyOptional({ example: 'Courier handed over to Pathao Express: Tracking #PTH-89210' })
  @IsOptional()
  @IsString()
  note?: string;
}
