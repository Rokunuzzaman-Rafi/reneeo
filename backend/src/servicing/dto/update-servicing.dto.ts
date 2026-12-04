import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString } from 'class-validator';

export class UpdateServicingDto {
  @ApiPropertyOptional({
    example: 'In-Repair',
    enum: ['Pending', 'Diagnosing', 'In-Repair', 'Ready', 'Delivered', 'Cancelled'],
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'Tanvir Hasan' })
  @IsOptional()
  @IsString()
  assignedTechnician?: string;

  @ApiPropertyOptional({ example: 11200 })
  @IsOptional()
  @IsInt()
  estimatedCost?: number;

  @ApiPropertyOptional({ example: 'Genuine OLED screen replaced, running 40-point diagnostics' })
  @IsOptional()
  @IsString()
  notes?: string;
}
