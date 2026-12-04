import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class RecordAttendanceDto {
  @ApiProperty({ example: 'emp_tanvir_01', description: 'Employee ID' })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({
    example: 'present',
    enum: ['present', 'late', 'absent', 'half_day', 'on_leave'],
  })
  @IsString()
  @IsNotEmpty()
  status: string;

  @ApiPropertyOptional({ example: 1.5, description: 'Overtime hours' })
  @IsOptional()
  @IsNumber()
  overtimeHours?: number;

  @ApiPropertyOptional({ example: 'Bench overhaul completed after hours' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateLeaveRequestDto {
  @ApiProperty({ example: 'emp_kabir_01' })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({
    example: 'casual',
    enum: ['casual', 'sick', 'annual', 'unpaid'],
  })
  @IsString()
  @IsNotEmpty()
  leaveType: string;

  @ApiProperty({ example: '2026-11-05T00:00:00Z' })
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({ example: '2026-11-07T00:00:00Z' })
  @IsDateString()
  @IsNotEmpty()
  endDate: string;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  totalDays: number;

  @ApiProperty({ example: 'Attending family medical appointment' })
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class UpdateLeaveStatusDto {
  @ApiProperty({ example: 'approved', enum: ['approved', 'rejected'] })
  @IsString()
  @IsNotEmpty()
  status: string;

  @ApiProperty({ example: 'emp_fahim_01', description: 'Manager employee ID' })
  @IsString()
  @IsNotEmpty()
  approvedBy: string;
}

export class RunPayrollDto {
  @ApiProperty({ example: '2026-10', description: 'Payroll month in YYYY-MM format' })
  @IsString()
  @IsNotEmpty()
  month: string;

  @ApiPropertyOptional({ example: true, description: 'Automatically post balanced Double-Entry Journal Entry to Accounting' })
  @IsOptional()
  autoPostToAccounting?: boolean;

  @ApiPropertyOptional({ example: 'acc_1020', description: 'Payout Bank GL Account (Eastern Bank Ltd)' })
  @IsOptional()
  @IsString()
  payoutAccountId?: string;
}
