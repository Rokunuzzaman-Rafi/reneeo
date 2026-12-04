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
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { HRService } from './hr.service';
import { CreateEmployeeDto, UpdateEmployeeDto } from './dto/create-employee.dto';
import { RecordAttendanceDto, CreateLeaveRequestDto, UpdateLeaveStatusDto, RunPayrollDto } from './dto/record-attendance.dto';

@ApiTags('HR, Payroll & Staff Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('hr')
export class HRController {
  constructor(private readonly hrService: HRService) {}

  /* ------------------------------------------------------------ SUMMARY & KPIS */
  @Get('summary')
  @ApiOperation({ summary: 'Get HR dashboard summary (headcount, attendance today, monthly payroll liability)' })
  getHRSummary() {
    return this.hrService.getHRSummary();
  }

  /* ------------------------------------------------------------ EMPLOYEES */
  @Get('employees')
  @ApiOperation({ summary: 'List employees with department and status filters' })
  @ApiQuery({ name: 'department', required: false, enum: ['sales', 'care_lab', 'accounts', 'warehouse', 'management'] })
  @ApiQuery({ name: 'status', required: false, enum: ['active', 'on_leave', 'resigned', 'terminated'] })
  findAllEmployees(
    @Query('department') department?: string,
    @Query('status') status?: string,
  ) {
    return this.hrService.findAllEmployees(department, status);
  }

  @Post('employees')
  @ApiOperation({ summary: 'Onboard and register new staff employee' })
  @ApiResponse({ status: 201, description: 'Employee registered' })
  createEmployee(@Body() dto: CreateEmployeeDto) {
    return this.hrService.createEmployee(dto);
  }

  @Get('employees/:id')
  @ApiOperation({ summary: 'Get employee full profile, attendance history, past payslips, and performance reviews' })
  findEmployeeById(@Param('id') id: string) {
    return this.hrService.findEmployeeById(id);
  }

  @Patch('employees/:id')
  @ApiOperation({ summary: 'Update employee designation, salary, allowances, bank details, or status' })
  updateEmployee(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.hrService.updateEmployee(id, dto);
  }

  @Delete('employees/:id')
  @ApiOperation({ summary: 'Remove staff employee record from HR directory' })
  @ApiResponse({ status: 200, description: 'Employee deleted' })
  deleteEmployee(@Param('id') id: string) {
    return this.hrService.deleteEmployee(id);
  }

  /* ------------------------------------------------------------ ATTENDANCE */
  @Post('attendance')
  @ApiOperation({ summary: 'Record biometric or manual staff attendance check-in' })
  @ApiResponse({ status: 201, description: 'Attendance logged' })
  recordAttendance(@Body() dto: RecordAttendanceDto) {
    return this.hrService.recordAttendance(dto);
  }

  @Get('attendance')
  @ApiOperation({ summary: 'Get staff attendance log with optional employee filter' })
  @ApiQuery({ name: 'employeeId', required: false })
  getAttendanceHistory(@Query('employeeId') employeeId?: string) {
    return this.hrService.getAttendanceHistory(employeeId);
  }

  /* ------------------------------------------------------------ LEAVES */
  @Get('leaves')
  @ApiOperation({ summary: 'List staff leave requests with optional status filter' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'approved', 'rejected'] })
  findAllLeaves(@Query('status') status?: string) {
    return this.hrService.findAllLeaves(status);
  }

  @Post('leaves')
  @ApiOperation({ summary: 'Submit staff leave request (casual, sick, annual)' })
  createLeaveRequest(@Body() dto: CreateLeaveRequestDto) {
    return this.hrService.createLeaveRequest(dto);
  }

  @Patch('leaves/:id/status')
  @ApiOperation({ summary: 'Approve or reject employee leave request' })
  updateLeaveStatus(@Param('id') id: string, @Body() dto: UpdateLeaveStatusDto) {
    return this.hrService.updateLeaveStatus(id, dto);
  }

  /* ------------------------------------------------------------ PAYROLL & COMMISSIONS */
  @Post('payroll/run')
  @ApiOperation({ summary: 'Process monthly payroll run with automated sales commission calculation & direct Double-Entry GL posting' })
  @ApiResponse({ status: 201, description: 'Payroll processed and journal entry posted' })
  runMonthlyPayroll(@Body() dto: RunPayrollDto) {
    return this.hrService.runMonthlyPayroll(dto);
  }

  @Get('payslips')
  @ApiOperation({ summary: 'List generated payslips with month and employee filter' })
  @ApiQuery({ name: 'month', required: false, description: 'YYYY-MM format' })
  @ApiQuery({ name: 'employeeId', required: false })
  findAllPayslips(
    @Query('month') month?: string,
    @Query('employeeId') employeeId?: string,
  ) {
    return this.hrService.findAllPayslips(month, employeeId);
  }

  /* ------------------------------------------------------------ PERFORMANCE & PROMOTIONS */
  @Get('performance/recommendations')
  @ApiOperation({ summary: 'Get AI/Rule-based staff promotion and salary increment recommendations based on performance benchmarks' })
  getPromotionRecommendations() {
    return this.hrService.getPromotionRecommendations();
  }
}
