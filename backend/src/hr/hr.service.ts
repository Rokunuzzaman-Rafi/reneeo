import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import {
  employees,
  attendance,
  leaveRequests,
  payslips,
  performanceReviews,
} from '../database/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
import { CreateEmployeeDto, UpdateEmployeeDto } from './dto/create-employee.dto';
import { RecordAttendanceDto, CreateLeaveRequestDto, UpdateLeaveStatusDto, RunPayrollDto } from './dto/record-attendance.dto';
import { AccountingService } from '../accounting/accounting.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class HRService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly accountingService: AccountingService,
    private readonly redis: RedisService,
  ) {}

  /* ------------------------------------------------------------ DASHBOARD SUMMARY */
  async getHRSummary() {
    const cached = await this.redis.get<any>('hr:summary');
    if (cached) return cached;

    const allStaff = await this.db.select().from(employees);
    const activeStaff = allStaff.filter((e) => e.status === 'active');

    // Department breakdown
    const deptMap = new Map<string, number>();
    allStaff.forEach((e) => deptMap.set(e.department, (deptMap.get(e.department) || 0) + 1));
    const departmentBreakdown = Array.from(deptMap.entries()).map(([dept, count]) => ({
      department: dept,
      count,
    }));

    // Today's attendance
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayAttendance = await this.db
      .select()
      .from(attendance)
      .where(sql`date >= ${today.toISOString()}`);

    const presentCount = todayAttendance.filter((a) => a.status === 'present' || a.status === 'late').length;

    // Monthly payroll commitment
    const totalBasicSalary = activeStaff.reduce((sum, e) => sum + e.basicSalaryBDT, 0);
    const totalAllowances = activeStaff.reduce(
      (sum, e) => sum + e.housingAllowanceBDT + e.transportAllowanceBDT,
      0,
    );
    const monthlyCommittedPayrollBDT = totalBasicSalary + totalAllowances;

    // Pending leaves
    const pendingLeaves = await this.db
      .select()
      .from(leaveRequests)
      .where(eq(leaveRequests.status, 'pending'));

    const summary = {
      staff: {
        totalEmployees: allStaff.length,
        activeEmployees: activeStaff.length,
        departmentBreakdown,
      },
      attendanceToday: {
        totalLogged: todayAttendance.length,
        present: presentCount,
        absent: Math.max(0, activeStaff.length - presentCount),
      },
      payroll: {
        monthlyCommittedPayrollBDT,
        totalBasicSalaryBDT: totalBasicSalary,
        totalAllowancesBDT: totalAllowances,
      },
      pendingLeaveRequestsCount: pendingLeaves.length,
    };

    await this.redis.set('hr:summary', summary, 60);
    return summary;
  }

  /* ------------------------------------------------------------ EMPLOYEES */
  async findAllEmployees(department?: string, status?: string) {
    const conditions: any[] = [];
    if (department) conditions.push(eq(employees.department, department));
    if (status) conditions.push(eq(employees.status, status));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    return this.db.select().from(employees).where(whereClause).orderBy(employees.employeeCode);
  }

  async findEmployeeById(id: string) {
    const [emp] = await this.db.select().from(employees).where(eq(employees.id, id)).limit(1);
    if (!emp) throw new NotFoundException(`Employee '${id}' not found`);

    const recentAttendance = await this.db
      .select()
      .from(attendance)
      .where(eq(attendance.employeeId, id))
      .orderBy(desc(attendance.date))
      .limit(10);

    const leaves = await this.db
      .select()
      .from(leaveRequests)
      .where(eq(leaveRequests.employeeId, id))
      .orderBy(desc(leaveRequests.createdAt));

    const reviews = await this.db
      .select()
      .from(performanceReviews)
      .where(eq(performanceReviews.employeeId, id))
      .orderBy(desc(performanceReviews.createdAt));

    const pastPayslips = await this.db
      .select()
      .from(payslips)
      .where(eq(payslips.employeeId, id))
      .orderBy(desc(payslips.salaryMonth));

    return {
      ...emp,
      recentAttendance,
      leaves,
      reviews,
      pastPayslips,
    };
  }

  async createEmployee(dto: CreateEmployeeDto) {
    const [existingCode] = await this.db
      .select()
      .from(employees)
      .where(eq(employees.employeeCode, dto.employeeCode))
      .limit(1);
    if (existingCode) {
      throw new BadRequestException(`Employee code '${dto.employeeCode}' already exists`);
    }

    const [existingEmail] = await this.db
      .select()
      .from(employees)
      .where(eq(employees.email, dto.email))
      .limit(1);
    if (existingEmail) {
      throw new BadRequestException(`Employee email '${dto.email}' already exists`);
    }

    const id = `emp_${Date.now()}`;
    const [emp] = await this.db
      .insert(employees)
      .values({
        id,
        employeeCode: dto.employeeCode,
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        department: dto.department,
        designation: dto.designation,
        joiningDate: new Date(dto.joiningDate),
        basicSalaryBDT: dto.basicSalaryBDT,
        housingAllowanceBDT: dto.housingAllowanceBDT || 0,
        transportAllowanceBDT: dto.transportAllowanceBDT || 0,
        salesTargetUnits: dto.salesTargetUnits || 0,
        commissionRatePerUnitBDT: dto.commissionRatePerUnitBDT || 0,
        bankAccountNumber: dto.bankAccountNumber || null,
        bankName: dto.bankName || null,
        photoUrl: dto.photoUrl?.trim() || null,
        status: 'active',
      })
      .returning();

    await this.redis.del('hr:summary');
    return emp;
  }

  async updateEmployee(id: string, dto: UpdateEmployeeDto) {
    const [existing] = await this.db.select().from(employees).where(eq(employees.id, id)).limit(1);
    if (!existing) throw new NotFoundException(`Employee '${id}' not found`);

    const updateData: any = { updatedAt: new Date() };
    if (dto.designation !== undefined) updateData.designation = dto.designation;
    if (dto.department !== undefined) updateData.department = dto.department;
    if (dto.phone !== undefined) updateData.phone = dto.phone;
    if (dto.basicSalaryBDT !== undefined) updateData.basicSalaryBDT = dto.basicSalaryBDT;
    if (dto.housingAllowanceBDT !== undefined) updateData.housingAllowanceBDT = dto.housingAllowanceBDT;
    if (dto.transportAllowanceBDT !== undefined) updateData.transportAllowanceBDT = dto.transportAllowanceBDT;
    if (dto.salesTargetUnits !== undefined) updateData.salesTargetUnits = dto.salesTargetUnits;
    if (dto.commissionRatePerUnitBDT !== undefined) updateData.commissionRatePerUnitBDT = dto.commissionRatePerUnitBDT;
    if (dto.bankAccountNumber !== undefined) updateData.bankAccountNumber = dto.bankAccountNumber;
    if (dto.bankName !== undefined) updateData.bankName = dto.bankName;
    if (dto.photoUrl !== undefined) updateData.photoUrl = dto.photoUrl.trim() || null;
    if (dto.status !== undefined) updateData.status = dto.status;

    const [updated] = await this.db
      .update(employees)
      .set(updateData)
      .where(eq(employees.id, id))
      .returning();

    await this.redis.del('hr:summary');
    return updated;
  }

  async deleteEmployee(id: string) {
    const [existing] = await this.db.select().from(employees).where(eq(employees.id, id)).limit(1);
    if (!existing) throw new NotFoundException(`Employee '${id}' not found`);

    await this.db.delete(employees).where(eq(employees.id, id));
    await this.redis.del('hr:summary');

    return {
      deleted: true,
      id: existing.id,
      employeeCode: existing.employeeCode,
      name: existing.name,
    };
  }

  /* ------------------------------------------------------------ ATTENDANCE */
  async recordAttendance(dto: RecordAttendanceDto) {
    const [emp] = await this.db.select().from(employees).where(eq(employees.id, dto.employeeId)).limit(1);
    if (!emp) throw new NotFoundException(`Employee '${dto.employeeId}' not found`);

    const id = `att_${Date.now()}`;
    const [att] = await this.db
      .insert(attendance)
      .values({
        id,
        employeeId: dto.employeeId,
        date: new Date(),
        checkIn: new Date(),
        status: dto.status,
        overtimeHours: (dto.overtimeHours || 0).toString(),
        notes: dto.notes || null,
      })
      .returning();

    await this.redis.del('hr:summary');
    return att;
  }

  async getAttendanceHistory(employeeId?: string) {
    if (employeeId) {
      return this.db
        .select()
        .from(attendance)
        .where(eq(attendance.employeeId, employeeId))
        .orderBy(desc(attendance.date))
        .limit(30);
    }

    return this.db
      .select({
        attendance,
        employeeName: employees.name,
        employeeCode: employees.employeeCode,
        department: employees.department,
      })
      .from(attendance)
      .leftJoin(employees, eq(attendance.employeeId, employees.id))
      .orderBy(desc(attendance.date))
      .limit(50);
  }

  /* ------------------------------------------------------------ LEAVES */
  async findAllLeaves(status?: string) {
    const query = this.db
      .select({
        leave: leaveRequests,
        employeeName: employees.name,
        employeeCode: employees.employeeCode,
        department: employees.department,
      })
      .from(leaveRequests)
      .leftJoin(employees, eq(leaveRequests.employeeId, employees.id));

    if (status) {
      return query.where(eq(leaveRequests.status, status)).orderBy(desc(leaveRequests.createdAt));
    }
    return query.orderBy(desc(leaveRequests.createdAt));
  }

  async createLeaveRequest(dto: CreateLeaveRequestDto) {
    const id = `leave_${Date.now()}`;
    const [leave] = await this.db
      .insert(leaveRequests)
      .values({
        id,
        employeeId: dto.employeeId,
        leaveType: dto.leaveType,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        totalDays: dto.totalDays,
        reason: dto.reason,
        status: 'pending',
      })
      .returning();

    await this.redis.del('hr:summary');
    return leave;
  }

  async updateLeaveStatus(id: string, dto: UpdateLeaveStatusDto) {
    const [leave] = await this.db.select().from(leaveRequests).where(eq(leaveRequests.id, id)).limit(1);
    if (!leave) throw new NotFoundException(`Leave request '${id}' not found`);

    const [updated] = await this.db
      .update(leaveRequests)
      .set({
        status: dto.status,
        approvedBy: dto.approvedBy,
      })
      .where(eq(leaveRequests.id, id))
      .returning();

    await this.redis.del('hr:summary');
    return updated;
  }

  /* ------------------------------------------------------------ PAYROLL & ACCOUNTING LINKAGE */
  async runMonthlyPayroll(dto: RunPayrollDto) {
    const activeStaff = await this.db.select().from(employees).where(eq(employees.status, 'active'));
    if (activeStaff.length === 0) {
      throw new BadRequestException('No active employees found to generate payroll');
    }

    const generatedPayslips: any[] = [];
    let totalSalariesBDT = 0;
    let totalCommissionsBDT = 0;

    for (const emp of activeStaff) {
      const payslipNumber = `PAY-${dto.month}-${emp.employeeCode}`;

      // Check if already generated
      const [existing] = await this.db
        .select()
        .from(payslips)
        .where(and(eq(payslips.employeeId, emp.id), eq(payslips.salaryMonth, dto.month)))
        .limit(1);

      if (existing) {
        generatedPayslips.push(existing);
        totalSalariesBDT += existing.basicSalaryBDT + existing.allowancesBDT;
        totalCommissionsBDT += existing.salesCommissionBDT;
        continue;
      }

      // Calculate performance incentives / commission
      const commission = emp.salesTargetUnits > 0 ? emp.salesTargetUnits * emp.commissionRatePerUnitBDT : 0;
      const allowances = emp.housingAllowanceBDT + emp.transportAllowanceBDT;
      const netPayable = emp.basicSalaryBDT + allowances + commission;

      totalSalariesBDT += emp.basicSalaryBDT + allowances;
      totalCommissionsBDT += commission;

      const [slip] = await this.db
        .insert(payslips)
        .values({
          id: `pay_${emp.id}_${dto.month}`,
          payslipNumber,
          employeeId: emp.id,
          salaryMonth: dto.month,
          basicSalaryBDT: emp.basicSalaryBDT,
          allowancesBDT: allowances,
          salesCommissionBDT: commission,
          bonusBDT: 0,
          deductionsBDT: 0,
          netPayableBDT: netPayable,
          paymentStatus: 'paid',
          paidAt: new Date(),
          paymentMethod: 'bank_transfer',
        })
        .returning();

      generatedPayslips.push(slip);
    }

    const grandTotalPayrollBDT = totalSalariesBDT + totalCommissionsBDT;
    let accountingJournalEntry: any = null;

    // Automatic Double-Entry GL Journal Entry Posting
    if (dto.autoPostToAccounting !== false) {
      const payoutAccount = dto.payoutAccountId || 'acc_1020'; // Eastern Bank Ltd
      accountingJournalEntry = await this.accountingService.createJournalEntry({
        referenceType: 'payroll',
        referenceId: `payroll_${dto.month}`,
        narration: `Monthly Staff Salary & Sales Commission Disbursement for ${dto.month}`,
        postedBy: 'HR & Payroll System',
        lines: [
          {
            accountId: 'acc_6010', // Staff Salaries & Wages
            debitBDT: totalSalariesBDT,
            creditBDT: 0,
            description: `Basic salaries and housing/transport allowances for ${dto.month}`,
          },
          {
            accountId: 'acc_6020', // Sales Commissions & Tech Incentives
            debitBDT: totalCommissionsBDT,
            creditBDT: 0,
            description: `Performance commissions & tech benchmark incentives for ${dto.month}`,
          },
          {
            accountId: payoutAccount, // Eastern Bank Ltd corporate account
            debitBDT: 0,
            creditBDT: grandTotalPayrollBDT,
            description: `Corporate payroll wire transfer disbursement via Eastern Bank Ltd`,
          },
        ],
      });

      // Update payslips with journal entry linkage
      for (const p of generatedPayslips) {
        await this.db
          .update(payslips)
          .set({ journalEntryId: accountingJournalEntry?.id || null })
          .where(eq(payslips.id, p.id));
      }
    }

    await this.redis.del('hr:summary');
    return {
      salaryMonth: dto.month,
      employeesProcessed: generatedPayslips.length,
      totalSalariesBDT,
      totalCommissionsBDT,
      grandTotalPayrollBDT,
      accountingJournalEntry: accountingJournalEntry || { notice: 'Accounting auto-post skipped' },
      payslips: generatedPayslips,
    };
  }

  async findAllPayslips(month?: string, employeeId?: string) {
    const conditions: any[] = [];
    if (month) conditions.push(eq(payslips.salaryMonth, month));
    if (employeeId) conditions.push(eq(payslips.employeeId, employeeId));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    return this.db
      .select({
        payslip: payslips,
        employeeName: employees.name,
        employeeCode: employees.employeeCode,
        department: employees.department,
        designation: employees.designation,
      })
      .from(payslips)
      .leftJoin(employees, eq(payslips.employeeId, employees.id))
      .where(whereClause)
      .orderBy(desc(payslips.salaryMonth));
  }

  /* ------------------------------------------------------------ PROMOTION & PERFORMANCE RECOMMENDATIONS */
  async getPromotionRecommendations() {
    const reviews = await this.db
      .select({
        review: performanceReviews,
        employee: employees,
      })
      .from(performanceReviews)
      .leftJoin(employees, eq(performanceReviews.employeeId, employees.id))
      .orderBy(desc(performanceReviews.performanceScore));

    const promotions = reviews.filter((r) => r.review.promotionRecommendation === 'eligible_promotion');
    const increments = reviews.filter((r) => r.review.promotionRecommendation === 'eligible_increment');

    return {
      evaluationCount: reviews.length,
      promotionCandidates: promotions.map((p) => ({
        employeeCode: p.employee?.employeeCode,
        name: p.employee?.name,
        currentDesignation: p.employee?.designation,
        department: p.employee?.department,
        performanceScore: p.review.performanceScore,
        recommendation: p.review.promotionRecommendation,
        justification: p.review.reviewerNotes,
      })),
      salaryIncrementCandidates: increments.map((i) => ({
        employeeCode: i.employee?.employeeCode,
        name: i.employee?.name,
        currentDesignation: i.employee?.designation,
        department: i.employee?.department,
        performanceScore: i.review.performanceScore,
        recommendation: i.review.promotionRecommendation,
        justification: i.review.reviewerNotes,
      })),
      allReviews: reviews,
    };
  }
}
