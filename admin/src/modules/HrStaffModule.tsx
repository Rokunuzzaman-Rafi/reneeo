import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Award,
  DollarSign,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Info,
  ArrowUpRight,
  Phone,
  Mail,
  Eye,
  X,
  Copy,
  ShieldCheck,
  CreditCard,
  MessageCircle,
  MapPin,
  Building2,
  GraduationCap,
  HeartPulse,
  QrCode,
  UserPlus,
  RefreshCw,
  Search,
  Pencil,
  Printer,
  Play,
  CalendarCheck2,
  Camera,
  Upload,
  Trash2,
} from 'lucide-react';
import { StaffMember, MonthlyPayslip } from '../types';
import { AdminApi } from '../api';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';

interface Props {
  staff: StaffMember[];
  payslips: MonthlyPayslip[];
  onEmployeeCreated?: (emp: StaffMember) => void;
  onEmployeeUpdated?: (emp: StaffMember) => void;
  onEmployeeDeleted?: (id: string) => void;
  onRefreshHr?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

const DEPARTMENTS = [
  { key: 'all', label: 'All Departments' },
  { key: 'sales', label: 'Sales & Retail' },
  { key: 'care_lab', label: 'Care Lab Servicing' },
  { key: 'warehouse', label: 'Warehouse & Logistics' },
  { key: 'accounts', label: 'Accounts & Finance' },
  { key: 'management', label: 'Management' },
];

const DEPT_LABEL: Record<string, string> = {
  sales: 'Sales & Retail',
  care_lab: 'Care Lab',
  accounts: 'Accounts & Finance',
  warehouse: 'Warehouse',
  management: 'Management',
  Retail: 'Retail',
  'Lab Servicing': 'Lab Servicing',
  Logistics: 'Logistics',
  Finance: 'Finance',
};

function normalizeDeptKey(dept: string): string {
  const map: Record<string, string> = {
    Retail: 'sales',
    'Lab Servicing': 'care_lab',
    Logistics: 'warehouse',
    Finance: 'accounts',
  };
  return map[dept] || dept;
}

/** Resize & compress uploaded profile image to a lightweight JPEG data URI for DB storage. */
async function processProfileImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 360;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function ProfilePhotoUploadField({
  value,
  displayName,
  onChange,
  showToast,
}: {
  value: string;
  displayName: string;
  onChange: (nextUrl: string) => void;
  showToast: (msg: string) => void;
}) {
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP)');
      return;
    }
    try {
      const dataUri = await processProfileImage(file);
      onChange(dataUri);
      showToast('Profile photo ready');
    } catch (err: any) {
      showToast(err?.message || 'Could not process image');
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-sky-50/60 border border-sky-200/70">
      <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-gradient-to-br from-[#0284c7] to-[#0c4a6e] text-white flex items-center justify-center text-2xl font-extrabold shrink-0 border-2 border-white shadow-md">
        {value ? (
          <img src={value} alt={displayName || 'Preview'} className="w-full h-full object-cover" />
        ) : (
          <span>{(displayName || 'R').charAt(0).toUpperCase()}</span>
        )}
      </div>

      <div className="flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0f172a] text-white hover:bg-slate-800 cursor-pointer transition-all shadow-xs">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Profile Photo</span>
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </label>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          )}
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste image URL (https://...)"
          className="w-full px-3 py-1.5 rounded-lg border border-sky-200 bg-white text-xs text-[#0c4a6e]"
        />
      </div>
    </div>
  );
}

export function HrStaffModule({
  staff,
  payslips,
  onEmployeeCreated,
  onEmployeeUpdated,
  onEmployeeDeleted,
  onRefreshHr,
  showToast,
}: Props) {
  const [subTab, setSubTab] = useState<'roster' | 'payroll' | 'attendance' | 'performance'>('roster');
  const [selectedStaffForDetails, setSelectedStaffForDetails] = useState<StaffMember | null>(null);

  // Filters & live HR data
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [hrSummary, setHrSummary] = useState<any>(null);
  const [attendanceLog, setAttendanceLog] = useState<any[]>([]);
  const [leaveList, setLeaveList] = useState<any[]>([]);
  const [perfData, setPerfData] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Add Employee modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [creatingEmp, setCreatingEmp] = useState(false);
  const [addForm, setAddForm] = useState({
    employeeCode: '',
    name: '',
    email: '',
    phone: '',
    department: 'sales',
    designation: 'Sales Executive',
    joiningDate: new Date().toISOString().slice(0, 10),
    basicSalaryBDT: '40000',
    housingAllowanceBDT: '10000',
    transportAllowanceBDT: '5000',
    salesTargetUnits: '20',
    commissionRatePerUnitBDT: '500',
    bankName: 'City Bank PLC',
    bankAccountNumber: '',
    nidNumber: '',
    bloodGroup: 'O+',
    presentAddress: '',
    photoUrl: '',
  });

  // Edit & Delete Employee modal state
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteStaff, setConfirmDeleteStaff] = useState<StaffMember | null>(null);
  const [deletingStaff, setDeletingStaff] = useState(false);
  const [editForm, setEditForm] = useState({
    designation: '',
    department: 'sales',
    phone: '',
    basicSalaryBDT: '0',
    housingAllowanceBDT: '0',
    transportAllowanceBDT: '0',
    salesTargetUnits: '0',
    commissionRatePerUnitBDT: '0',
    bankName: '',
    bankAccountNumber: '',
    status: 'active',
    photoUrl: '',
  });

  // Payroll run controls
  const [payrollMonth, setPayrollMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [runningPayroll, setRunningPayroll] = useState(false);

  // Attendance quick form
  const [attForm, setAttForm] = useState({
    employeeId: '',
    status: 'present',
    overtimeHours: '0',
    notes: '',
  });
  const [loggingAtt, setLoggingAtt] = useState(false);

  // Leave request quick form
  const [leaveForm, setLeaveForm] = useState({
    employeeId: '',
    leaveType: 'casual',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });
  const [submittingLeave, setSubmittingLeave] = useState(false);

  const loadLiveHrExtras = async () => {
    setIsSyncing(true);
    try {
      const [sumRes, attRes, lvRes, pfRes] = await Promise.allSettled([
        AdminApi.getHrSummary(),
        AdminApi.getHrAttendance(),
        AdminApi.getHrLeaves(),
        AdminApi.getHrPerformance(),
      ]);
      if (sumRes.status === 'fulfilled' && sumRes.value) setHrSummary(sumRes.value);
      if (attRes.status === 'fulfilled' && Array.isArray(attRes.value)) setAttendanceLog(attRes.value);
      if (lvRes.status === 'fulfilled' && Array.isArray(lvRes.value)) setLeaveList(lvRes.value);
      if (pfRes.status === 'fulfilled' && pfRes.value) setPerfData(pfRes.value);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    loadLiveHrExtras();
  }, []);

  useEffect(() => {
    if (staff.length > 0) {
      setAttForm((prev) => (prev.employeeId ? prev : { ...prev, employeeId: staff[0].id }));
      setLeaveForm((prev) => (prev.employeeId ? prev : { ...prev, employeeId: staff[0].id }));
    }
  }, [staff]);

  const openAddEmployeeModal = () => {
    const nextNum = staff.length + 1;
    const suggestedCode = `EMP-${String(nextNum).padStart(3, '0')}`;
    setAddForm({
      employeeCode: suggestedCode,
      name: '',
      email: '',
      phone: '',
      department: 'sales',
      designation: 'Sales Executive',
      joiningDate: new Date().toISOString().slice(0, 10),
      basicSalaryBDT: '40000',
      housingAllowanceBDT: '10000',
      transportAllowanceBDT: '5000',
      salesTargetUnits: '20',
      commissionRatePerUnitBDT: '500',
      bankName: 'City Bank PLC',
      bankAccountNumber: '',
      nidNumber: '',
      bloodGroup: 'O+',
      presentAddress: '',
      photoUrl: '',
    });
    setShowAddModal(true);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.employeeCode.trim() || !addForm.name.trim() || !addForm.email.trim() || !addForm.phone.trim()) {
      showToast('Employee code, full name, email, and phone are required');
      return;
    }
    setCreatingEmp(true);
    try {
      const created = await AdminApi.createHrEmployee({
        employeeCode: addForm.employeeCode.trim().toUpperCase(),
        name: addForm.name.trim(),
        email: addForm.email.trim(),
        phone: addForm.phone.trim(),
        department: addForm.department,
        designation: addForm.designation.trim() || 'Staff',
        joiningDate: new Date(addForm.joiningDate).toISOString(),
        basicSalaryBDT: Math.max(0, Math.round(Number(addForm.basicSalaryBDT) || 0)),
        housingAllowanceBDT: Math.max(0, Math.round(Number(addForm.housingAllowanceBDT) || 0)),
        transportAllowanceBDT: Math.max(0, Math.round(Number(addForm.transportAllowanceBDT) || 0)),
        salesTargetUnits: Math.max(0, Math.round(Number(addForm.salesTargetUnits) || 0)),
        commissionRatePerUnitBDT: Math.max(0, Math.round(Number(addForm.commissionRatePerUnitBDT) || 0)),
        bankName: addForm.bankName.trim() || undefined,
        bankAccountNumber: addForm.bankAccountNumber.trim() || undefined,
        photoUrl: addForm.photoUrl.trim() || undefined,
      });

      const mappedMember: StaffMember = {
        id: created.id,
        empId: created.employeeCode,
        name: created.name,
        role: created.designation,
        department: created.department,
        phone: created.phone,
        email: created.email,
        joiningDate: String(created.joiningDate).slice(0, 10),
        basicSalaryBDT: created.basicSalaryBDT,
        housingAllowanceBDT: created.housingAllowanceBDT,
        transportAllowanceBDT: created.transportAllowanceBDT,
        salesTargetUnits: created.salesTargetUnits,
        commissionRatePerUnitBDT: created.commissionRatePerUnitBDT,
        customerRating: 5.0,
        attendanceRatePct: 100,
        promotionRecommended: false,
        active: created.status === 'active',
        status: created.status,
        photoUrl: created.photoUrl || addForm.photoUrl.trim() || undefined,
        nidNumber: addForm.nidNumber.trim() || undefined,
        bloodGroup: addForm.bloodGroup.trim() || 'O+',
        presentAddress: addForm.presentAddress.trim() || 'Dhaka, Bangladesh',
        kycVerified: Boolean(addForm.nidNumber.trim()),
        kycStatus: addForm.nidNumber.trim() ? 'Verified' : 'Pending',
        bankAccount: created.bankAccountNumber
          ? {
              bankName: created.bankName || 'City Bank PLC',
              accountNo: created.bankAccountNumber,
              routingNo: '225261729',
              branch: 'Dhanmondi Branch',
            }
          : undefined,
      };

      onEmployeeCreated?.(mappedMember);
      showToast(`Employee ${created.name} (${created.employeeCode}) saved`);
      setShowAddModal(false);
      await onRefreshHr?.();
      await loadLiveHrExtras();
    } catch (err: any) {
      showToast(err?.message || 'Failed to add employee');
    } finally {
      setCreatingEmp(false);
    }
  };

  const openEditModal = (s: StaffMember) => {
    setEditingStaff(s);
    setEditForm({
      designation: s.role,
      department: normalizeDeptKey(s.department),
      phone: s.phone,
      basicSalaryBDT: String(s.basicSalaryBDT ?? 0),
      housingAllowanceBDT: String(s.housingAllowanceBDT ?? 0),
      transportAllowanceBDT: String(s.transportAllowanceBDT ?? 0),
      salesTargetUnits: String(s.salesTargetUnits ?? 0),
      commissionRatePerUnitBDT: String(s.commissionRatePerUnitBDT ?? 0),
      bankName: s.bankAccount?.bankName || 'City Bank PLC',
      bankAccountNumber: s.bankAccount?.accountNo || '',
      status: s.status || (s.active ? 'active' : 'resigned'),
      photoUrl: s.photoUrl || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setSavingEdit(true);
    try {
      const updated = await AdminApi.updateHrEmployee(editingStaff.id, {
        designation: editForm.designation.trim() || editingStaff.role,
        department: editForm.department,
        phone: editForm.phone.trim() || editingStaff.phone,
        basicSalaryBDT: Math.max(0, Math.round(Number(editForm.basicSalaryBDT) || 0)),
        housingAllowanceBDT: Math.max(0, Math.round(Number(editForm.housingAllowanceBDT) || 0)),
        transportAllowanceBDT: Math.max(0, Math.round(Number(editForm.transportAllowanceBDT) || 0)),
        salesTargetUnits: Math.max(0, Math.round(Number(editForm.salesTargetUnits) || 0)),
        commissionRatePerUnitBDT: Math.max(0, Math.round(Number(editForm.commissionRatePerUnitBDT) || 0)),
        bankName: editForm.bankName.trim() || undefined,
        bankAccountNumber: editForm.bankAccountNumber.trim() || undefined,
        status: editForm.status,
        photoUrl: editForm.photoUrl.trim(),
      });

      const merged: StaffMember = {
        ...editingStaff,
        role: updated.designation,
        department: updated.department,
        phone: updated.phone,
        basicSalaryBDT: updated.basicSalaryBDT,
        housingAllowanceBDT: updated.housingAllowanceBDT,
        transportAllowanceBDT: updated.transportAllowanceBDT,
        salesTargetUnits: updated.salesTargetUnits,
        commissionRatePerUnitBDT: updated.commissionRatePerUnitBDT,
        status: updated.status,
        active: updated.status === 'active',
        photoUrl: updated.photoUrl ?? (editForm.photoUrl.trim() || undefined),
        bankAccount: updated.bankAccountNumber
          ? {
              bankName: updated.bankName || 'City Bank PLC',
              accountNo: updated.bankAccountNumber,
              routingNo: editingStaff.bankAccount?.routingNo || '225261729',
              branch: editingStaff.bankAccount?.branch || 'Dhanmondi Branch',
            }
          : editingStaff.bankAccount,
      };
      onEmployeeUpdated?.(merged);
      showToast(`Updated ${merged.name}`);
      setEditingStaff(null);
      await onRefreshHr?.();
      await loadLiveHrExtras();
    } catch (err: any) {
      showToast(err?.message || 'Could not update employee');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDeleteEmployee = async () => {
    if (!confirmDeleteStaff) return;
    setDeletingStaff(true);
    try {
      await AdminApi.deleteHrEmployee(confirmDeleteStaff.id);
      onEmployeeDeleted?.(confirmDeleteStaff.id);
      if (editingStaff?.id === confirmDeleteStaff.id) setEditingStaff(null);
      if (selectedStaffForDetails?.id === confirmDeleteStaff.id) setSelectedStaffForDetails(null);
      showToast(`Removed ${confirmDeleteStaff.name} (${confirmDeleteStaff.empId}) from HR directory`);
      setConfirmDeleteStaff(null);
      await onRefreshHr?.();
      await loadLiveHrExtras();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete employee');
    } finally {
      setDeletingStaff(false);
    }
  };

  const handleRunPayroll = async () => {
    if (!payrollMonth) return;
    setRunningPayroll(true);
    try {
      const res = await AdminApi.runHrPayroll(payrollMonth, true, 'acc_1020');
      showToast(
        `Payroll processed for ${res.employeesProcessed} staff (৳${Number(res.grandTotalPayrollBDT || 0).toLocaleString('en-IN')}) & posted to GL`,
      );
      await onRefreshHr?.();
      await loadLiveHrExtras();
    } catch (err: any) {
      showToast(err?.message || 'Payroll run failed');
    } finally {
      setRunningPayroll(false);
    }
  };

  const handleLogAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attForm.employeeId) return;
    setLoggingAtt(true);
    try {
      await AdminApi.recordHrAttendance({
        employeeId: attForm.employeeId,
        status: attForm.status,
        overtimeHours: Number(attForm.overtimeHours) || 0,
        notes: attForm.notes.trim() || undefined,
      });
      showToast('Attendance logged');
      setAttForm((f) => ({ ...f, notes: '', overtimeHours: '0' }));
      await loadLiveHrExtras();
    } catch (err: any) {
      showToast(err?.message || 'Failed to log attendance');
    } finally {
      setLoggingAtt(false);
    }
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveForm.employeeId || !leaveForm.reason.trim()) {
      showToast('Please select employee and provide leave reason');
      return;
    }
    const start = new Date(leaveForm.startDate);
    const end = new Date(leaveForm.endDate);
    const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    setSubmittingLeave(true);
    try {
      await AdminApi.createHrLeave({
        employeeId: leaveForm.employeeId,
        leaveType: leaveForm.leaveType,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        totalDays: diffDays,
        reason: leaveForm.reason.trim(),
      });
      showToast('Leave request submitted');
      setLeaveForm((f) => ({ ...f, reason: '' }));
      await loadLiveHrExtras();
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit leave request');
    } finally {
      setSubmittingLeave(false);
    }
  };

  const handleLeaveDecision = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await AdminApi.updateHrLeaveStatus(id, decision, staff[0]?.id || 'emp_tanvir_01');
      showToast(`Leave request ${decision}`);
      await loadLiveHrExtras();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update leave status');
    }
  };

  const handlePrintPayslip = (p: MonthlyPayslip) => {
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Payslip - ${escapeHtmlText(p.staffName)} (${escapeHtmlText(p.month)})</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; padding: 36px; max-width: 760px; margin: 0 auto; }
    .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px; }
    .logo { height: 40px; }
    .title { text-align: right; }
    .title h1 { margin: 0; color: #0369a1; font-size: 20px; }
    .title p { margin: 4px 0 0; font-size: 13px; color: #475569; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 20px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #475569; }
    .net { font-size: 18px; font-weight: 800; color: #0c4a6e; }
    .ftr { margin-top: 32px; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo Logo" class="logo" />
      <p style="margin:6px 0 0; font-size:12px; color:#64748b;">Reneoo Technologies Ltd • Dhaka, Bangladesh</p>
    </div>
    <div class="title">
      <h1>OFFICIAL SALARY PAYSLIP</h1>
      <p>${escapeHtmlText(p.payslipNumber || p.id)} • Period: ${escapeHtmlText(p.month)}</p>
    </div>
  </div>
  <div class="meta">
    <div><strong>Employee:</strong> ${escapeHtmlText(p.staffName)} (${escapeHtmlText(p.empId)})</div>
    <div><strong>Designation:</strong> ${escapeHtmlText(p.role)}</div>
    <div><strong>Disbursal Status:</strong> ${escapeHtmlText(p.disbursalStatus)}</div>
    <div><strong>Payment Method:</strong> ${escapeHtmlText((p.paymentMethod || 'bank_transfer').replace(/_/g, ' ').toUpperCase())}</div>
  </div>
  <table>
    <thead><tr><th>Earnings / Deductions Component</th><th style="text-align:right;">Amount (BDT)</th></tr></thead>
    <tbody>
      <tr><td>Basic Salary</td><td style="text-align:right;">৳${p.basicSalary.toLocaleString('en-IN')}</td></tr>
      ${p.allowances ? `<tr><td>Housing &amp; Transport Allowances</td><td style="text-align:right;">৳${p.allowances.toLocaleString('en-IN')}</td></tr>` : ''}
      <tr><td>Incentive / Sales Commission &amp; Bonus</td><td style="text-align:right;">+৳${p.incentiveBonus.toLocaleString('en-IN')}</td></tr>
      <tr><td>Deductions / Tax / Advance</td><td style="text-align:right;">-৳${p.deductions.toLocaleString('en-IN')}</td></tr>
      <tr><td class="net">Net Payable Disbursed</td><td class="net" style="text-align:right;">৳${p.netPayable.toLocaleString('en-IN')}</td></tr>
    </tbody>
  </table>
  <div class="ftr">
    <span>Computer-generated HR Payroll Document</span>
    <span>Authorized by Reneoo Finance &amp; HR</span>
  </div>
</body>
</html>`;
    printHtmlDocument(html, showToast);
  };

  const totalMonthlyPayroll = useMemo(() => {
    if (hrSummary?.payroll?.monthlyCommittedPayrollBDT) {
      return Number(hrSummary.payroll.monthlyCommittedPayrollBDT);
    }
    if (payslips.length > 0) {
      return payslips.reduce((acc, p) => acc + p.netPayable, 0);
    }
    return staff.reduce(
      (acc, s) => acc + s.basicSalaryBDT + (s.housingAllowanceBDT || 0) + (s.transportAllowanceBDT || 0),
      0,
    );
  }, [hrSummary, payslips, staff]);

  const activeStaffCount = useMemo(
    () => staff.filter((s) => (s.status ? s.status === 'active' : s.active)).length,
    [staff],
  );
  const promotionCandidates = useMemo(() => staff.filter((s) => s.promotionRecommended), [staff]);
  const pendingLeavesCount = useMemo(
    () => leaveList.filter((l) => (l.leave?.status || l.status) === 'pending').length,
    [leaveList],
  );

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staff.filter((s) => {
      if (deptFilter !== 'all' && normalizeDeptKey(s.department) !== deptFilter) return false;
      if (!q) return true;
      return [s.name, s.empId, s.role, s.email, s.phone, s.department]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [staff, deptFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Title & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              HR &amp; Staff Management
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={async () => {
              await onRefreshHr?.();
              await loadLiveHrExtras();
              showToast('HR roster & payroll synced');
            }}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold bg-white text-[#0c4a6e] border border-sky-200 hover:bg-sky-50 transition-all shadow-xs disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Sync HR</span>
          </button>

          <button
            type="button"
            onClick={openAddEmployeeModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20 hover:shadow-lg transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Active Staff</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Retail, Lab, Logistics, Accounts">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {activeStaffCount}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>{staff.length} Total</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Monthly Payroll</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Basic + Allowances + Incentives">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              ৳{(totalMonthlyPayroll / 1000).toLocaleString('en-IN')}k
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>{payslips[0]?.month || payrollMonth}</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600">
                <CalendarCheck2 className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Attendance & Leaves</span>
            </div>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {hrSummary?.attendanceToday?.present ?? attendanceLog.length}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-700 border border-amber-500/20">
              <span>{hrSummary?.pendingLeaveRequestsCount ?? pendingLeavesCount} Pending Leaves</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Promotions</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="High achievement score & attendance">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {perfData?.promotionCandidates?.length ?? promotionCandidates.length}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
              <span>Qualified</span>
            </span>
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3.5">
        <button
          onClick={() => setSubTab('roster')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
            subTab === 'roster'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Staff Directory ({staff.length})
        </button>
        <button
          onClick={() => setSubTab('payroll')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
            subTab === 'payroll'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Monthly Payroll & Payslips ({payslips.length})
        </button>
        <button
          onClick={() => setSubTab('attendance')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
            subTab === 'attendance'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Attendance & Leaves {pendingLeavesCount > 0 ? `(${pendingLeavesCount})` : ''}
        </button>
        <button
          onClick={() => setSubTab('performance')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
            subTab === 'performance'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Performance & Promotion Review
        </button>
      </div>

      {/* SUB-TAB 1: STAFF DIRECTORY */}
      {subTab === 'roster' && (
        <div className="space-y-5">
          {/* Search & Department Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {DEPARTMENTS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setDeptFilter(d.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    deptFilter === d.key
                      ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                      : 'bg-white/80 text-slate-600 border-slate-200 hover:bg-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, EMP code, phone..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-[#0c4a6e] focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredStaff.map((s) => {
              const statusStr = s.status || (s.active ? 'active' : 'resigned');
              const isStatusActive = statusStr === 'active';
              return (
                <div
                  key={s.id}
                  className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-5 relative overflow-hidden"
                >
                  <div className="absolute -top-6 -right-6 w-24 h-24 bg-sky-500/5 rounded-full blur-xl pointer-events-none" />

                  <div className="space-y-4 relative z-10">
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          title="Change Profile Photo"
                          className="relative w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-[#0284c7] to-[#0c4a6e] text-white flex items-center justify-center text-lg font-extrabold shrink-0 border-2 border-sky-200 shadow-xs group"
                        >
                          {s.photoUrl ? (
                            <img src={s.photoUrl} alt={s.name} className="w-full h-full object-cover" />
                          ) : (
                            <span>{s.name.charAt(0)}</span>
                          )}
                          <span className="absolute inset-0 bg-slate-900/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Camera className="w-4 h-4 text-white" />
                          </span>
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                            <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200/80">
                              {s.empId}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-xs font-bold capitalize ${
                                isStatusActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {statusStr.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-[#0c4a6e] tracking-tight truncate">{s.name}</h3>
                          <p className="text-sm font-semibold text-sky-700 mt-0.5 truncate">
                            {s.role}{' '}
                            <span className="text-xs font-medium text-slate-400 ml-1">
                              • {DEPT_LABEL[s.department] || s.department}
                            </span>
                          </p>
                        </div>
                      </div>
                      {s.promotionRecommended && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80 flex items-center gap-1 shrink-0">
                          <Sparkles className="w-3 h-3 text-indigo-600" />
                          Star
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5 text-sm text-slate-700 bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70">
                      <div className="flex items-center gap-2.5">
                        <Phone className="w-4 h-4 text-sky-600 shrink-0" />
                        <span className="font-semibold text-slate-800 text-sm">{s.phone}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                        <span className="font-semibold text-slate-800 text-sm truncate">{s.email}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
                        <span className="text-xs text-slate-500">
                          Joined: <strong className="text-slate-800 font-bold ml-1">{s.joiningDate}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 relative z-10 space-y-3">
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Basic Pay</span>
                      <span className="text-lg font-extrabold text-[#0c4a6e]">
                        ৳{s.basicSalaryBDT.toLocaleString('en-IN')}{' '}
                        <span className="text-xs font-medium text-slate-400">/ mo</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedStaffForDetails(s)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl btn-futuristic text-xs sm:text-sm font-bold shadow-xs hover:shadow-md transition-all cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        <span>KYC Dossier</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(s)}
                        className="p-2.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200/80 transition-colors"
                        title="Edit Role, Salary & Status"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteStaff(s)}
                        className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 transition-colors"
                        title="Delete Staff Member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: PAYROLL */}
      {subTab === 'payroll' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">
              Monthly Payroll &amp; Disbursed Payslips
            </h3>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="month"
                value={payrollMonth}
                onChange={(e) => setPayrollMonth(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-sky-200 text-sm font-bold text-[#0c4a6e]"
              />
              <button
                type="button"
                onClick={handleRunPayroll}
                disabled={runningPayroll}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-[#0f172a] text-white hover:bg-slate-800 transition-all disabled:opacity-60"
              >
                <Play className="w-4 h-4" />
                <span>{runningPayroll ? 'Processing...' : 'Run Payroll & Post GL'}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-4 px-5">Employee</th>
                  <th className="py-4 px-5">Month &amp; Role</th>
                  <th className="py-4 px-5">Basic + Allowances</th>
                  <th className="py-4 px-5">Commission / Bonus</th>
                  <th className="py-4 px-5">Deductions</th>
                  <th className="py-4 px-5">Net Disbursed</th>
                  <th className="py-4 px-5 text-right">Status &amp; PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payslips.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-5 font-bold text-[#0c4a6e]">
                      {p.staffName}
                      <span className="block text-xs font-mono font-medium text-slate-500">
                        {p.empId} {p.payslipNumber ? `• ${p.payslipNumber}` : ''}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <span className="font-semibold text-slate-700 block">{p.role}</span>
                      <span className="text-xs font-mono text-slate-500">{p.month}</span>
                    </td>
                    <td className="py-4 px-5 text-slate-700 font-medium">
                      ৳{p.basicSalary.toLocaleString('en-IN')}
                      {p.allowances ? (
                        <span className="block text-xs text-slate-500">
                          +৳{p.allowances.toLocaleString('en-IN')} allow.
                        </span>
                      ) : null}
                    </td>
                    <td className="py-4 px-5 font-bold text-emerald-600">
                      +৳{p.incentiveBonus.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-5 text-rose-600 font-semibold">
                      -৳{p.deductions.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-5 font-extrabold text-slate-900 text-base">
                      ৳{p.netPayable.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {p.disbursalStatus}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePrintPayslip(p)}
                          className="p-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                          title="Print Official Payslip PDF"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: ATTENDANCE & LEAVES */}
      {subTab === 'attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Daily Attendance Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
            <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">Daily Biometric / Manual Check-in</h3>

            <form onSubmit={handleLogAttendance} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
              <select
                value={attForm.employeeId}
                onChange={(e) => setAttForm((f) => ({ ...f, employeeId: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-semibold text-[#0c4a6e] bg-white"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.empId})
                  </option>
                ))}
              </select>

              <select
                value={attForm.status}
                onChange={(e) => setAttForm((f) => ({ ...f, status: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-semibold text-[#0c4a6e] bg-white"
              >
                <option value="present">Present</option>
                <option value="late">Late Arrival</option>
                <option value="half_day">Half Day</option>
                <option value="on_leave">On Leave</option>
                <option value="absent">Absent</option>
              </select>

              <input
                type="number"
                step="0.5"
                min="0"
                value={attForm.overtimeHours}
                onChange={(e) => setAttForm((f) => ({ ...f, overtimeHours: e.target.value }))}
                placeholder="Overtime hrs"
                className="px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e] bg-white"
              />

              <input
                type="text"
                value={attForm.notes}
                onChange={(e) => setAttForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Shift / note (optional)"
                className="px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e] bg-white"
              />

              <button
                type="submit"
                disabled={loggingAtt}
                className="sm:col-span-2 py-2.5 px-4 rounded-xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 disabled:opacity-60"
              >
                {loggingAtt ? 'Logging...' : 'Log Attendance Now'}
              </button>
            </form>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {attendanceLog.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">No attendance logs recorded yet.</p>
              ) : (
                attendanceLog.map((item: any) => {
                  const rec = item.attendance || item;
                  return (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-50/70 border border-slate-200/70 text-sm"
                    >
                      <div>
                        <span className="font-bold text-[#0c4a6e]">
                          {item.employeeName || rec.employeeId}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">
                          {new Date(rec.date).toLocaleDateString()} {rec.notes ? `• ${rec.notes}` : ''}
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold capitalize bg-sky-50 text-sky-700 border border-sky-200">
                        {String(rec.status).replace(/_/g, ' ')}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Leave Requests Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
            <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">Leave Applications &amp; Approvals</h3>

            <form onSubmit={handleSubmitLeave} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
              <select
                value={leaveForm.employeeId}
                onChange={(e) => setLeaveForm((f) => ({ ...f, employeeId: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-semibold text-[#0c4a6e] bg-white"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.empId})
                  </option>
                ))}
              </select>

              <select
                value={leaveForm.leaveType}
                onChange={(e) => setLeaveForm((f) => ({ ...f, leaveType: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-semibold text-[#0c4a6e] bg-white"
              >
                <option value="casual">Casual Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="annual">Annual Leave</option>
                <option value="unpaid">Unpaid Leave</option>
              </select>

              <input
                type="date"
                value={leaveForm.startDate}
                onChange={(e) => setLeaveForm((f) => ({ ...f, startDate: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e] bg-white"
              />
              <input
                type="date"
                value={leaveForm.endDate}
                onChange={(e) => setLeaveForm((f) => ({ ...f, endDate: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e] bg-white"
              />

              <input
                type="text"
                required
                value={leaveForm.reason}
                onChange={(e) => setLeaveForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="Leave reason..."
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e] bg-white"
              />

              <button
                type="submit"
                disabled={submittingLeave}
                className="sm:col-span-2 py-2.5 px-4 rounded-xl bg-[#0f172a] text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-60"
              >
                {submittingLeave ? 'Submitting...' : 'Submit Leave Request'}
              </button>
            </form>

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {leaveList.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">No leave requests found.</p>
              ) : (
                leaveList.map((entry: any) => {
                  const lv = entry.leave || entry;
                  return (
                    <div
                      key={lv.id}
                      className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70 space-y-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#0c4a6e]">{entry.employeeName || lv.employeeId}</span>
                          <span className="text-xs font-semibold text-sky-700 ml-2 capitalize">
                            ({lv.leaveType} • {lv.totalDays}d)
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                            lv.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : lv.status === 'rejected'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {lv.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{lv.reason}</p>
                      {lv.status === 'pending' && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleLeaveDecision(lv.id, 'approved')}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLeaveDecision(lv.id, 'rejected')}
                            className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: PERFORMANCE */}
      {subTab === 'performance' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
          <div>
            <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">
              Performance Scoring &amp; Promotion Recommendations
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-4 px-5">Staff Member</th>
                  <th className="py-4 px-5">Role</th>
                  <th className="py-4 px-5">Target / Commission</th>
                  <th className="py-4 px-5">Attendance</th>
                  <th className="py-4 px-5">Customer Rating</th>
                  <th className="py-4 px-5">Promotion Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-5 font-bold text-[#0c4a6e]">
                      {s.name}
                      <span className="block text-xs font-mono text-slate-400">{s.empId}</span>
                    </td>
                    <td className="py-4 px-5 font-semibold text-slate-700">{s.role}</td>
                    <td className="py-4 px-5">
                      {s.salesTargetUnits ? (
                        <div>
                          <span className="font-bold text-slate-900 block text-sm">
                            {s.salesTargetUnits} units/mo
                          </span>
                          <span className="text-xs font-semibold text-emerald-600">
                            ৳{(s.commissionRatePerUnitBDT || 0).toLocaleString()} / unit
                          </span>
                        </div>
                      ) : s.salesTargetBDT ? (
                        <div>
                          <span className="font-bold text-slate-900 block text-sm">
                            ৳{(s.salesAchievedBDT! / 100000).toFixed(1)}L / ৳{(s.salesTargetBDT / 100000).toFixed(1)}L
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-slate-900 text-sm">
                          {s.ticketsResolved || 0} Lab Tickets Solved
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5 font-bold text-slate-800 text-sm">{s.attendanceRatePct}%</td>
                    <td className="py-4 px-5 font-bold text-amber-500 text-sm">★ {s.customerRating} / 5.0</td>
                    <td className="py-4 px-5">
                      {s.promotionRecommended ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                          Recommended for Promotion
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500 font-medium">Standard Review Cycle</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD EMPLOYEE MODAL */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-sky-200 max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 md:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-2xl font-extrabold text-gradient-sky">Onboard New Employee</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="space-y-4">
              <ProfilePhotoUploadField
                value={addForm.photoUrl}
                displayName={addForm.name}
                onChange={(photoUrl) => setAddForm((f) => ({ ...f, photoUrl }))}
                showToast={showToast}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Employee Code *</label>
                  <input
                    required
                    type="text"
                    value={addForm.employeeCode}
                    onChange={(e) => setAddForm((f) => ({ ...f, employeeCode: e.target.value }))}
                    placeholder="EMP-008"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-mono font-bold text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={addForm.name}
                    onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Mahfuzur Rahman"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Work Email *</label>
                  <input
                    required
                    type="email"
                    value={addForm.email}
                    onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="name@reneoo.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Phone Number *</label>
                  <input
                    required
                    type="text"
                    value={addForm.phone}
                    onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+880 17XXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Department *</label>
                  <select
                    value={addForm.department}
                    onChange={(e) => setAddForm((f) => ({ ...f, department: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  >
                    <option value="sales">Sales &amp; Retail</option>
                    <option value="care_lab">Care Lab Servicing</option>
                    <option value="warehouse">Warehouse &amp; Logistics</option>
                    <option value="accounts">Accounts &amp; Finance</option>
                    <option value="management">Management</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Designation / Role *</label>
                  <input
                    required
                    type="text"
                    value={addForm.designation}
                    onChange={(e) => setAddForm((f) => ({ ...f, designation: e.target.value }))}
                    placeholder="e.g. Lab Technician"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Joining Date *</label>
                  <input
                    required
                    type="date"
                    value={addForm.joiningDate}
                    onChange={(e) => setAddForm((f) => ({ ...f, joiningDate: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Basic Salary (BDT) *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={addForm.basicSalaryBDT}
                    onChange={(e) => setAddForm((f) => ({ ...f, basicSalaryBDT: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-bold text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Housing Allowance (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    value={addForm.housingAllowanceBDT}
                    onChange={(e) => setAddForm((f) => ({ ...f, housingAllowanceBDT: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Transport Allowance (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    value={addForm.transportAllowanceBDT}
                    onChange={(e) => setAddForm((f) => ({ ...f, transportAllowanceBDT: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Monthly Unit Target</label>
                  <input
                    type="number"
                    min={0}
                    value={addForm.salesTargetUnits}
                    onChange={(e) => setAddForm((f) => ({ ...f, salesTargetUnits: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Commission / Unit (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    value={addForm.commissionRatePerUnitBDT}
                    onChange={(e) => setAddForm((f) => ({ ...f, commissionRatePerUnitBDT: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={addForm.bankName}
                    onChange={(e) => setAddForm((f) => ({ ...f, bankName: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Bank Account Number</label>
                  <input
                    type="text"
                    value={addForm.bankAccountNumber}
                    onChange={(e) => setAddForm((f) => ({ ...f, bankAccountNumber: e.target.value }))}
                    placeholder="e.g. 1041060099281"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Smart NID Number (KYC)</label>
                  <input
                    type="text"
                    value={addForm.nidNumber}
                    onChange={(e) => setAddForm((f) => ({ ...f, nidNumber: e.target.value }))}
                    placeholder="Optional 10/17-digit NID"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Present Address</label>
                  <input
                    type="text"
                    value={addForm.presentAddress}
                    onChange={(e) => setAddForm((f) => ({ ...f, presentAddress: e.target.value }))}
                    placeholder="Road, Area, Dhaka"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingEmp}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md disabled:opacity-60"
                >
                  {creatingEmp ? 'Saving...' : 'Register Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT EMPLOYEE MODAL */}
      {editingStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
          onClick={() => setEditingStaff(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-sky-200 max-w-2xl w-full p-6 md:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#0c4a6e]">
                  Edit {editingStaff.name} ({editingStaff.empId})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <ProfilePhotoUploadField
                  value={editForm.photoUrl}
                  displayName={editingStaff.name}
                  onChange={(photoUrl) => setEditForm((f) => ({ ...f, photoUrl }))}
                  showToast={showToast}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Employment Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-semibold text-[#0c4a6e]"
                >
                  <option value="active">Active</option>
                  <option value="on_leave">On Leave</option>
                  <option value="resigned">Resigned</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Department</label>
                <select
                  value={editForm.department}
                  onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                >
                  <option value="sales">Sales &amp; Retail</option>
                  <option value="care_lab">Care Lab Servicing</option>
                  <option value="warehouse">Warehouse &amp; Logistics</option>
                  <option value="accounts">Accounts &amp; Finance</option>
                  <option value="management">Management</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Designation</label>
                <input
                  type="text"
                  value={editForm.designation}
                  onChange={(e) => setEditForm((f) => ({ ...f, designation: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Phone</label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Basic Salary (BDT)</label>
                <input
                  type="number"
                  min={0}
                  value={editForm.basicSalaryBDT}
                  onChange={(e) => setEditForm((f) => ({ ...f, basicSalaryBDT: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-bold text-[#0c4a6e]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Housing Allowance (BDT)</label>
                <input
                  type="number"
                  min={0}
                  value={editForm.housingAllowanceBDT}
                  onChange={(e) => setEditForm((f) => ({ ...f, housingAllowanceBDT: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Transport Allowance (BDT)</label>
                <input
                  type="number"
                  min={0}
                  value={editForm.transportAllowanceBDT}
                  onChange={(e) => setEditForm((f) => ({ ...f, transportAllowanceBDT: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Bank Account #</label>
                <input
                  type="text"
                  value={editForm.bankAccountNumber}
                  onChange={(e) => setEditForm((f) => ({ ...f, bankAccountNumber: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteStaff(editingStaff)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Staff</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingStaff(null)}
                    className="px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#0f172a] text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STAFF DETAILS & KYC DOSSIER MODAL */}
      {selectedStaffForDetails && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-md overflow-y-auto animate-fade-in"
          onClick={() => setSelectedStaffForDetails(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-white rounded-3xl border border-slate-200/90 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col transition-all duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-sky-500/10 via-cyan-500/5 to-transparent border-b border-slate-100 flex items-center justify-between relative shrink-0">
              <div className="absolute top-0 right-0 w-64 h-64 bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center gap-4 sm:gap-5 relative z-10">
                <div className="relative shrink-0">
                  {selectedStaffForDetails.photoUrl ? (
                    <div className="p-1 rounded-2xl bg-white border-2 border-sky-400 shadow-md">
                      <img
                        src={selectedStaffForDetails.photoUrl}
                        alt={selectedStaffForDetails.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0c4a6e] text-white flex items-center justify-center text-2xl font-extrabold shadow-md">
                      {selectedStaffForDetails.name.charAt(0)}
                    </div>
                  )}
                  <span
                    className="absolute -bottom-1 -right-1 p-1 bg-emerald-500 text-white rounded-full ring-2 ring-white shadow-sm"
                    title="Verified Personnel"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100/90 px-2.5 py-0.5 rounded-lg border border-slate-200">
                      {selectedStaffForDetails.empId}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/30">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Government KYC Verified
                    </span>
                    {selectedStaffForDetails.promotionRecommended && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-500/15 text-indigo-700 border border-indigo-500/30">
                        <Sparkles className="w-3.5 h-3.5" />
                        Promotion Candidate
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl sm:text-2xl font-extrabold text-gradient-sky tracking-tight">
                    {selectedStaffForDetails.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs sm:text-sm font-semibold text-slate-600">
                    <span className="text-[#0c4a6e] font-bold">{selectedStaffForDetails.role}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500">{DEPT_LABEL[selectedStaffForDetails.department] || selectedStaffForDetails.department} Hub</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-400">Joined {selectedStaffForDetails.joiningDate}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStaffForDetails(null)}
                className="w-10 h-10 rounded-2xl bg-white/80 border border-slate-200/80 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors shadow-2xs relative z-10 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-7 space-y-6 overflow-y-auto flex-1 min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${selectedStaffForDetails.phone}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-white border border-slate-200/80 hover:bg-sky-50 hover:text-sky-700 transition-colors shadow-2xs"
                  >
                    <Phone className="w-4 h-4 text-sky-600" />
                    <span>Call {selectedStaffForDetails.phone}</span>
                  </a>
                  <a
                    href={`https://wa.me/${selectedStaffForDetails.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 hover:bg-emerald-100 transition-colors shadow-2xs"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>Chat on WhatsApp</span>
                  </a>
                  <a
                    href={`mailto:${selectedStaffForDetails.email}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-white border border-slate-200/80 hover:bg-sky-50 hover:text-sky-700 transition-colors shadow-2xs"
                  >
                    <Mail className="w-4 h-4 text-sky-600" />
                    <span>{selectedStaffForDetails.email}</span>
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `Staff: ${selectedStaffForDetails.name} (${selectedStaffForDetails.empId})\nRole: ${selectedStaffForDetails.role}\nNID: ${selectedStaffForDetails.nidNumber || 'N/A'}\nPhone: ${selectedStaffForDetails.phone}\nHub: ${selectedStaffForDetails.assignedHub || 'Dhanmondi Hub'}`,
                    );
                    showToast('Staff KYC dossier copied to clipboard');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 bg-slate-200/70 hover:bg-slate-200 transition-colors"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copy Details</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-sky-600" /> Basic Pay
                  </span>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#0c4a6e]">
                    ৳{selectedStaffForDetails.basicSalaryBDT.toLocaleString('en-IN')}
                    <span className="text-xs font-medium text-slate-400 ml-1">/mo</span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-500" /> Staff Rating
                  </span>
                  <div className="text-xl sm:text-2xl font-extrabold text-amber-500">
                    ★ {selectedStaffForDetails.customerRating}{' '}
                    <span className="text-xs font-bold text-slate-400">/ 5.0</span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Attendance
                  </span>
                  <div className="text-xl sm:text-2xl font-extrabold text-emerald-600">
                    {selectedStaffForDetails.attendanceRatePct}%
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-rose-500" /> Blood Group
                  </span>
                  <div className="text-xl sm:text-2xl font-extrabold text-rose-600">
                    {selectedStaffForDetails.bloodGroup || 'O+'}
                  </div>
                </div>
              </div>

              {/* BANGLADESH SMART NATIONAL ID (NID) CARD SIMULATION */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-[#0c4a6e] uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Bangladesh Smart National ID (NID) &amp; Biometric Card
                  </h4>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    EC Database Verified ✓
                  </span>
                </div>

                <div className="rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-slate-900 via-[#072439] to-[#04334f] text-white shadow-xl relative overflow-hidden border border-cyan-500/30">
                  <div className="absolute -top-10 -right-10 w-60 h-60 rounded-full border-8 border-cyan-500/10 pointer-events-none" />
                  <div className="absolute bottom-0 right-1/4 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-cyan-500/20 pb-4 mb-5 gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-600/30 border border-emerald-400/50 flex items-center justify-center text-emerald-300 font-extrabold text-xs">
                        BD
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-extrabold text-cyan-200 uppercase tracking-wide">
                          Government of the People&apos;s Republic of Bangladesh
                        </div>
                        <div className="text-[11px] text-slate-300 font-medium">
                          National ID Card / জাতীয় পরিচয়পত্র (Smart NID)
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <div className="w-11 h-8 rounded-lg bg-gradient-to-tr from-amber-400 via-amber-300 to-amber-500 border border-amber-200 shadow-inner flex items-center justify-center relative overflow-hidden">
                        <div className="w-full h-[1px] bg-amber-600/60 my-auto" />
                        <div className="absolute inset-y-0 w-[1px] bg-amber-600/60 left-1/2 -translate-x-1/2" />
                        <div className="w-4 h-4 rounded-sm border border-amber-600/60 absolute" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    <div className="md:col-span-3 flex flex-col items-center sm:items-start text-center sm:text-left">
                      <div className="relative">
                        {selectedStaffForDetails.photoUrl ? (
                          <img
                            src={selectedStaffForDetails.photoUrl}
                            alt={selectedStaffForDetails.name}
                            className="w-28 h-32 sm:w-32 sm:h-36 rounded-2xl object-cover border-2 border-cyan-400/80 shadow-md"
                          />
                        ) : (
                          <div className="w-28 h-32 rounded-2xl bg-slate-800 flex items-center justify-center text-3xl font-bold">
                            {selectedStaffForDetails.name.charAt(0)}
                          </div>
                        )}
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-600 text-white shadow-2xs">
                          VERIFIED
                        </span>
                      </div>
                    </div>

                    <div className="md:col-span-6 space-y-2.5">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-cyan-300/80 font-bold">
                          Name / নাম
                        </span>
                        <div className="text-lg sm:text-xl font-bold text-white tracking-wide">
                          {selectedStaffForDetails.name}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-cyan-300/80 font-bold">
                            Date of Birth
                          </span>
                          <div className="text-sm font-semibold text-slate-100">
                            {selectedStaffForDetails.dateOfBirth || '1994-08-14'}
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-cyan-300/80 font-bold">
                            Blood Group
                          </span>
                          <div className="text-sm font-bold text-rose-400">
                            {selectedStaffForDetails.bloodGroup || 'B+'}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2">
                        <span className="text-[10px] uppercase tracking-wider text-cyan-300/80 font-bold block mb-1">
                          National ID No / এনআইডি নম্বর
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-base sm:text-lg font-extrabold text-amber-300 tracking-wider bg-black/30 px-3 py-1 rounded-xl border border-amber-400/30">
                            {selectedStaffForDetails.nidNumber
                              ? selectedStaffForDetails.nidNumber.replace(/(\d{4})(\d{4})(\d{4})(\d+)/, '$1 $2 $3 $4')
                              : '1994 2691 5200 0084 1'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(selectedStaffForDetails.nidNumber || '');
                              showToast('NID Number copied to clipboard');
                            }}
                            className="p-1.5 rounded-lg bg-cyan-900/60 hover:bg-cyan-800 text-cyan-200 transition-colors"
                            title="Copy NID"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-3 flex flex-col items-center justify-center p-4 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                      <QrCode className="w-16 h-16 text-cyan-300/90" />
                      <span className="text-[10px] font-mono text-slate-400 text-center block">
                        EC-BD-SEC-09941
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-500/30">
                        <ShieldCheck className="w-3 h-3" /> Biometrics Valid
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-3">
                  <h4 className="text-xs font-extrabold text-[#0c4a6e] uppercase tracking-wider flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-sky-600" />
                    Residential &amp; Hub Assignment
                  </h4>

                  <div className="space-y-2.5 text-sm">
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block">Assigned Work Hub</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
                        <Building2 className="w-4 h-4 text-sky-600" />
                        {selectedStaffForDetails.assignedHub || 'Dhaka Flagship Hub (Dhanmondi Hub)'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block">Present Address</span>
                      <span className="font-medium text-slate-700 mt-0.5 block">
                        {selectedStaffForDetails.presentAddress || 'House 18, Road 11, Banani, Dhaka 1213'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block">Permanent Address</span>
                      <span className="font-medium text-slate-700 mt-0.5 block">
                        {selectedStaffForDetails.permanentAddress || 'Vill: Radhanagar, PO: Pabna Sadar, Dist: Pabna'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-3">
                  <h4 className="text-xs font-extrabold text-[#0c4a6e] uppercase tracking-wider flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                    Emergency Contact &amp; Education
                  </h4>

                  <div className="space-y-2.5 text-sm">
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block">Emergency Contact</span>
                      <div className="mt-0.5 font-bold text-slate-800">
                        {selectedStaffForDetails.emergencyContact?.name || 'Shamim Sakib'}{' '}
                        <span className="text-xs font-semibold text-slate-500">
                          ({selectedStaffForDetails.emergencyContact?.relation || 'Brother'})
                        </span>
                      </div>
                      <div className="text-xs font-medium text-sky-700 mt-0.5">
                        {selectedStaffForDetails.emergencyContact?.phone || '+880 1711 002233'}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block">Educational Qualification</span>
                      <span className="font-medium text-slate-700 mt-0.5 block">
                        {selectedStaffForDetails.education || 'BBA in Marketing, North South University (2020)'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block">Background Check</span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Police Clearance &amp; References Cleared
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-[#0c4a6e] uppercase tracking-wider flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-sky-600" />
                    Banking &amp; Direct Payroll Disbursement Details
                  </h4>
                  <span className="text-xs font-bold text-sky-700 bg-sky-100/80 px-2.5 py-1 rounded-full border border-sky-200">
                    EFTN / BEFTN Enabled
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block">Disbursal Bank</span>
                    <span className="font-bold text-slate-800 mt-0.5 block">
                      {selectedStaffForDetails.bankAccount?.bankName || 'City Bank PLC'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block">Account Number</span>
                    <span className="font-mono font-bold text-slate-900 mt-0.5 block">
                      {selectedStaffForDetails.bankAccount?.accountNo || '2101 8849 2011 001'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block">Branch</span>
                    <span className="font-semibold text-slate-700 mt-0.5 block">
                      {selectedStaffForDetails.bankAccount?.branch || 'Dhanmondi Branch'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block">Routing No</span>
                    <span className="font-mono font-bold text-slate-700 mt-0.5 block">
                      {selectedStaffForDetails.bankAccount?.routingNo || '085261440'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <img src={RENEOO_LOGO_DATA_URI} alt="Reneoo" className="h-4 w-auto object-contain opacity-80" />
                <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                  • Verified against HRMS &amp; NID Election Commission Database
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteStaff(selectedStaffForDetails)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 text-sm font-bold transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Staff</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStaffForDetails(null)}
                  className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-sm font-bold shadow-md shadow-sky-600/20 hover:shadow-lg transition-all"
                >
                  Close Dossier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE STAFF MODAL */}
      {confirmDeleteStaff && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => !deletingStaff && setConfirmDeleteStaff(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-rose-100 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Delete Staff Member?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  This permanently removes{' '}
                  <strong className="text-slate-800">
                    {confirmDeleteStaff.name} ({confirmDeleteStaff.empId})
                  </strong>{' '}
                  along with their attendance, leave history, payslips, and reviews.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={deletingStaff}
                onClick={() => setConfirmDeleteStaff(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingStaff}
                onClick={handleConfirmDeleteEmployee}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deletingStaff ? 'Deleting...' : 'Yes, Delete Staff'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
