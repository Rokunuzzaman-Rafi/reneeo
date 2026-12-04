import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  BarChart2,
  CheckCircle2,
  Search,
  Filter,
  Wrench,
  Clock,
  Info,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Printer,
  X,
  ShieldAlert,
  Calendar,
  FileCheck,
  Sparkles,
  Phone,
  User,
  Hash,
  AlertCircle,
  TrendingDown,
  Cpu,
} from 'lucide-react';
import { AdminApi } from '../api';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { WarrantyClaimRecord, ProductLongevityMetric } from '../types';

export interface WarrantyRecordItem {
  id: string;
  serialNumber: string;
  modelName: string;
  customerName: string;
  customerPhone: string;
  warrantyMonths: number;
  startDate: string;
  expiryDate: string;
  status: 'active' | 'expired' | 'voided';
  claimsCount: number;
  totalClaimsValueBDT: number;
  deviceUnitId?: string | null;
  orderId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface LiveWarrantyClaimItem {
  id: string;
  claimNumber: string;
  warrantyId: string;
  ticketId?: string | null;
  serialNumber: string;
  customerId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  modelName?: string | null;
  claimsCount?: number;
  claimDate: string;
  claimType: string;
  status: string;
  rejectionReason?: string | null;
  coverageAmountBDT: number;
  resolvedBy: string;
  notes?: string | null;
  createdAt?: string;
}

export interface LongevityAnalyticsData {
  overview: {
    totalHardwareInspected: number;
    avgMonthsToFailure: number;
    primaryFailureComponent: string;
  };
  issueBreakdown: Array<{
    issue: string;
    count: number;
    percentage: number;
  }>;
  modelReliability: Array<{
    modelName: string;
    serviceFrequency: number;
    warrantyRepairsCount: number;
    totalRepairCostBDT: number;
    riskLevel: string;
  }>;
  financialImpact: {
    totalPartsCostBDT: number;
    totalLaborChargeBDT: number;
    totalWarrantyCoveredBDT: number;
    totalCustomerPaidBDT: number;
  };
}

interface Props {
  claims?: WarrantyClaimRecord[];
  metrics?: ProductLongevityMetric[];
  onUpdateClaimStatus?: (id: string, status: any) => void;
  showToast: (msg: string) => void;
}

export function WarrantyLongevityModule({
  claims: initialClaims,
  metrics: initialMetrics,
  onUpdateClaimStatus,
  showToast,
}: Props) {
  const [subTab, setSubTab] = useState<'registry' | 'claims' | 'analytics'>('registry');

  // Live Data State
  const [records, setRecords] = useState<WarrantyRecordItem[]>([]);
  const [claimsList, setClaimsList] = useState<LiveWarrantyClaimItem[]>([]);
  const [analytics, setAnalytics] = useState<LongevityAnalyticsData | null>(null);
  const [recordsSummary, setRecordsSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Filters & Search
  const [recordSearch, setRecordSearch] = useState('');
  const [recordStatusFilter, setRecordStatusFilter] = useState<'all' | 'active' | 'expired' | 'voided'>('all');
  const [claimSearch, setClaimSearch] = useState('');
  const [claimStatusFilter, setClaimStatusFilter] = useState('all');

  // Modals
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issuingWarranty, setIssuingWarranty] = useState(false);
  const [issueForm, setIssueForm] = useState({
    serialNumber: '',
    modelName: '',
    customerName: '',
    customerPhone: '',
    warrantyMonths: 12,
  });

  const [showFileClaimModal, setShowFileClaimModal] = useState(false);
  const [filingClaim, setFilingClaim] = useState(false);
  const [claimForm, setClaimForm] = useState({
    serialNumber: '',
    claimType: 'screen_issue',
    coverageAmountBDT: '22000',
    resolvedBy: 'Tanvir Hasan (Lead Lab Tech)',
    notes: 'Warranty repair verified and approved under Reneoo Guarantee',
  });

  // Quick Serial Validator Modal
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifySerialInput, setVerifySerialInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<any>(null);

  // Status Action Modal (Extend / Void)
  const [actionRecord, setActionRecord] = useState<WarrantyRecordItem | null>(null);
  const [updatingRecord, setUpdatingRecord] = useState(false);
  const [extendMonthsInput, setExtendMonthsInput] = useState(6);

  // Fetch all live data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [recordsRes, claimsRes, analyticsRes] = await Promise.all([
        AdminApi.getWarrantyRecords({ search: recordSearch || undefined, status: recordStatusFilter !== 'all' ? recordStatusFilter : undefined }),
        AdminApi.getWarrantyClaims({ search: claimSearch || undefined, status: claimStatusFilter !== 'all' ? claimStatusFilter : undefined }),
        AdminApi.getLongevityAnalytics().catch(() => null),
      ]);

      if (recordsRes?.records) {
        setRecords(recordsRes.records);
        setRecordsSummary(recordsRes.summary);
      }
      if (Array.isArray(claimsRes)) {
        setClaimsList(claimsRes);
      }
      if (analyticsRes) {
        setAnalytics(analyticsRes);
      }
    } catch (err: any) {
      showToast(`Sync error: ${err.message || 'Failed to load warranty data'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [recordStatusFilter, claimStatusFilter]);

  // Handle Quick Serial Verification
  const handleCheckSerial = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!verifySerialInput.trim()) {
      showToast('Please enter a Serial Number or IMEI');
      return;
    }
    setVerifying(true);
    setVerifyResult(null);
    try {
      const result = await AdminApi.checkWarrantyStatus(verifySerialInput.trim());
      setVerifyResult(result);
    } catch (err: any) {
      showToast(`Verification failed: ${err.message || 'Unknown error'}`);
    } finally {
      setVerifying(false);
    }
  };

  // Issue Warranty Certificate
  const handleIssueWarrantySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.serialNumber.trim() || !issueForm.modelName.trim() || !issueForm.customerName.trim()) {
      showToast('Please fill in serial number, model, and customer name');
      return;
    }

    setIssuingWarranty(true);
    try {
      const created = await AdminApi.createWarrantyRecord({
        serialNumber: issueForm.serialNumber.trim().toUpperCase(),
        modelName: issueForm.modelName.trim(),
        customerName: issueForm.customerName.trim(),
        customerPhone: issueForm.customerPhone.trim(),
        warrantyMonths: Number(issueForm.warrantyMonths) || 12,
      });

      showToast(`Issued ${issueForm.warrantyMonths}-month warranty for ${created.serialNumber}`);
      setShowIssueModal(false);
      setIssueForm({
        serialNumber: '',
        modelName: '',
        customerName: '',
        customerPhone: '',
        warrantyMonths: 12,
      });
      fetchData();
    } catch (err: any) {
      showToast(`Failed to issue warranty: ${err.message || 'Unknown error'}`);
    } finally {
      setIssuingWarranty(false);
    }
  };

  // File Claim Submit
  const handleFileClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimForm.serialNumber.trim()) {
      showToast('Please specify device serial number');
      return;
    }

    setFilingClaim(true);
    try {
      const created = await AdminApi.fileWarrantyClaim({
        serialNumber: claimForm.serialNumber.trim().toUpperCase(),
        claimType: claimForm.claimType,
        coverageAmountBDT: Number(claimForm.coverageAmountBDT) || 0,
        resolvedBy: claimForm.resolvedBy,
        notes: claimForm.notes,
      });

      showToast(`Claim ${created.claimNumber} registered and approved!`);
      setShowFileClaimModal(false);
      setClaimForm({
        serialNumber: '',
        claimType: 'screen_issue',
        coverageAmountBDT: '22000',
        resolvedBy: 'Tanvir Hasan (Lead Lab Tech)',
        notes: 'Warranty repair verified and approved under Reneoo Guarantee',
      });
      fetchData();
    } catch (err: any) {
      showToast(`Failed to file warranty claim: ${err.message || 'Unknown error'}`);
    } finally {
      setFilingClaim(false);
    }
  };

  // Update Claim Status
  const handleUpdateClaimResolution = async (claimId: string, status: string) => {
    try {
      await AdminApi.updateWarrantyClaim(claimId, { status });
      setClaimsList((prev) =>
        prev.map((c) => (c.id === claimId ? { ...c, status } : c)),
      );
      if (onUpdateClaimStatus) {
        onUpdateClaimStatus(claimId, status);
      }
      showToast(`Claim status updated to ${status}`);
    } catch (err: any) {
      showToast(`Failed to update claim: ${err.message || 'Unknown error'}`);
    }
  };

  // Extend or Void Record
  const handleUpdateRecordStatus = async (status: 'active' | 'voided', extendMonths?: number) => {
    if (!actionRecord) return;
    setUpdatingRecord(true);
    try {
      await AdminApi.updateWarrantyRecord(actionRecord.id, {
        status,
        extendMonths: extendMonths || 0,
      });
      showToast(
        extendMonths
          ? `Extended warranty for ${actionRecord.serialNumber} by ${extendMonths} months`
          : `Warranty for ${actionRecord.serialNumber} marked as ${status}`,
      );
      setActionRecord(null);
      fetchData();
    } catch (err: any) {
      showToast(`Action failed: ${err.message || 'Unknown error'}`);
    } finally {
      setUpdatingRecord(false);
    }
  };

  // Print Official Warranty Guarantee Certificate
  const handlePrintWarrantyCertificate = (rec: WarrantyRecordItem) => {
    const isExpired = new Date(rec.expiryDate) < new Date();
    const daysLeft = Math.max(0, Math.ceil((new Date(rec.expiryDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24)));

    const bodyHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; max-width: 780px; margin: 0 auto; padding: 24px;">
        <div style="border: 3px double #0284c7; border-radius: 20px; padding: 36px 40px; background: #ffffff; position: relative; overflow: hidden;">
          <div style="position: absolute; right: -40px; top: -40px; width: 140px; height: 140px; background: rgba(2, 132, 199, 0.06); border-radius: 50%;"></div>
          
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 24px;">
            <div>
              <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height: 38px; object-fit: contain;" />
              <div style="font-size: 11px; color: #64748b; font-weight: 600; margin-top: 4px; letter-spacing: 0.5px; text-transform: uppercase;">
                Official Care & Guarantee Certificate
              </div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 13px; font-weight: 800; color: #0284c7; letter-spacing: 0.5px;">
                CERTIFICATE ID: ${escapeHtmlText(rec.id.toUpperCase())}
              </div>
              <div style="font-size: 11px; color: #64748b; margin-top: 2px;">
                Issued: ${new Date(rec.startDate).toLocaleDateString('en-US', { dateStyle: 'medium' })}
              </div>
            </div>
          </div>

          <div style="text-align: center; margin: 30px 0 24px;">
            <div style="display: inline-block; padding: 6px 18px; background: ${isExpired ? '#fef2f2' : '#ecfdf5'}; color: ${isExpired ? '#991b1b' : '#065f46'}; border: 1px solid ${isExpired ? '#fecaca' : '#a7f3d0'}; border-radius: 9999px; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">
              ${rec.status === 'voided' ? 'VOIDED / TAMPERED' : isExpired ? 'EXPIRED' : `${rec.warrantyMonths}-MONTH ACTIVE GUARANTEE`}
            </div>
            <h1 style="font-size: 26px; font-weight: 900; color: #0c4a6e; margin: 14px 0 6px;">
              ${escapeHtmlText(rec.modelName)}
            </h1>
            <div style="font-family: monospace; font-size: 14px; font-weight: 700; color: #0369a1; letter-spacing: 1.5px;">
              SERIAL NUMBER: ${escapeHtmlText(rec.serialNumber)}
            </div>
          </div>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 35%;">Registered Customer:</td>
                <td style="padding: 6px 0; font-weight: 800; color: #0f172a;">${escapeHtmlText(rec.customerName)}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Customer Contact:</td>
                <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">${escapeHtmlText(rec.customerPhone)}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Guarantee Valid Until:</td>
                <td style="padding: 6px 0; font-weight: 800; color: ${isExpired ? '#dc2626' : '#059669'};">
                  ${new Date(rec.expiryDate).toLocaleDateString('en-US', { dateStyle: 'full' })} 
                  (${isExpired ? 'Coverage Ended' : `${daysLeft} Days Remaining`})
                </td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Claims Filed:</td>
                <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">
                  ${rec.claimsCount} claims (${rec.totalClaimsValueBDT.toLocaleString()} BDT absorbed)
                </td>
              </tr>
            </table>
          </div>

          <div style="margin-bottom: 24px; padding: 16px; border-left: 4px solid #0284c7; background: #f0f9ff; border-radius: 0 10px 10px 0; font-size: 11px; line-height: 1.6; color: #334155;">
            <div style="font-weight: 800; color: #0369a1; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px;">Coverage Terms:</div>
            • 100% Genuine OEM parts replacement covered with zero deductible.<br/>
            • Includes Logic Board, Camera Sensors, Certified Battery & Display.<br/>
            • 40-Point Pre-Certified Bench Diagnostic Verification.<br/>
            • Tampering with warranty seals or unauthorized liquid exposure voids coverage.
          </div>

          <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 20px; border-top: 1px dashed #cbd5e1; font-size: 11px; color: #64748b;">
            <div>
              <div style="font-weight: 700; color: #0f172a;">Reneoo Care Diagnostics Lab</div>
              <div>Gulshan 2 Flagship Hub • Dhaka, Bangladesh</div>
              <div>Hotline: +880 1711 002233 • support@reneoo.com</div>
            </div>
            <div style="text-align: center;">
              <div style="width: 140px; border-bottom: 1.5px solid #94a3b8; margin-bottom: 4px; height: 32px;"></div>
              <div style="font-size: 10px; font-weight: 700; text-transform: uppercase;">Authorized Lab Officer</div>
            </div>
          </div>
        </div>
      </div>
    `;

    const fullDoc = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Warranty-Certificate-${rec.serialNumber}</title>
          <style>@page { margin: 12mm; size: auto; } body { margin: 0; background: #fff; }</style>
        </head>
        <body>${bodyHtml}</body>
      </html>
    `;
    printHtmlDocument(fullDoc);
  };

  // Print Claim Authorization Voucher
  const handlePrintClaimVoucher = (claim: LiveWarrantyClaimItem) => {
    const bodyHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; max-width: 740px; margin: 0 auto; padding: 24px;">
        <div style="border: 2px solid #cbd5e1; border-radius: 16px; padding: 28px; background: #ffffff;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 18px;">
            <div>
              <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height: 34px; object-fit: contain;" />
              <div style="font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase; margin-top: 4px;">
                Warranty Claim Settlement Voucher
              </div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 14px; font-weight: 800; color: #0284c7;">
                CLAIM REF: ${escapeHtmlText(claim.claimNumber)}
              </div>
              <div style="font-size: 11px; color: #64748b;">
                Date: ${new Date(claim.claimDate).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div style="margin: 20px 0; padding: 16px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 12px;">
              <div>
                <span style="color: #64748b; font-weight: 600;">Customer:</span>
                <span style="font-weight: 800; margin-left: 6px;">${escapeHtmlText(claim.customerName || 'Registered Buyer')}</span>
              </div>
              <div>
                <span style="color: #64748b; font-weight: 600;">Contact:</span>
                <span style="font-weight: 700; margin-left: 6px;">${escapeHtmlText(claim.customerPhone || '—')}</span>
              </div>
              <div>
                <span style="color: #64748b; font-weight: 600;">Device Serial:</span>
                <span style="font-family: monospace; font-weight: 700; margin-left: 6px;">${escapeHtmlText(claim.serialNumber)}</span>
              </div>
              <div>
                <span style="color: #64748b; font-weight: 600;">Model:</span>
                <span style="font-weight: 700; margin-left: 6px;">${escapeHtmlText(claim.modelName || 'Device Unit')}</span>
              </div>
            </div>
          </div>

          <div style="margin-bottom: 20px;">
            <h4 style="font-size: 13px; font-weight: 800; color: #0f172a; margin-bottom: 8px; text-transform: uppercase;">
              Resolution & Settlement Details:
            </h4>
            <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 8px 0; color: #64748b;">Issue Category:</td>
                <td style="padding: 8px 0; font-weight: 700; text-transform: capitalize;">${escapeHtmlText(claim.claimType.replace('_', ' '))}</td>
              </tr>
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 8px 0; color: #64748b;">Resolution Status:</td>
                <td style="padding: 8px 0; font-weight: 800; color: #0284c7;">${escapeHtmlText(claim.status)}</td>
              </tr>
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 8px 0; color: #64748b;">Diagnostic Notes:</td>
                <td style="padding: 8px 0; color: #334155;">${escapeHtmlText(claim.notes || 'Repaired under standard guarantee')}</td>
              </tr>
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 8px 0; color: #64748b;">Resolved By:</td>
                <td style="padding: 8px 0; font-weight: 700;">${escapeHtmlText(claim.resolvedBy)}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; font-weight: 800; color: #0f172a; font-size: 13px;">Coverage Amount Settled:</td>
                <td style="padding: 12px 0; font-weight: 900; color: #059669; font-size: 15px;">৳${(claim.coverageAmountBDT || 0).toLocaleString()} BDT (100% Absorbed)</td>
              </tr>
            </table>
          </div>

          <div style="display: flex; justify-content: space-between; margin-top: 36px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
            <div style="text-align: center;">
              <div style="width: 160px; border-bottom: 1px solid #94a3b8; height: 32px; margin-bottom: 6px;"></div>
              <div>Customer Signature</div>
            </div>
            <div style="text-align: center;">
              <div style="width: 160px; border-bottom: 1px solid #94a3b8; height: 32px; margin-bottom: 6px;"></div>
              <div>Care Center Technician</div>
            </div>
          </div>
        </div>
      </div>
    `;

    const fullDoc = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Claim-Settlement-${claim.claimNumber}</title>
          <style>@page { margin: 12mm; size: auto; } body { margin: 0; background: #fff; }</style>
        </head>
        <body>${bodyHtml}</body>
      </html>
    `;
    printHtmlDocument(fullDoc);
  };

  // Filtered lists
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchSearch =
        !recordSearch ||
        r.serialNumber.toLowerCase().includes(recordSearch.toLowerCase()) ||
        r.modelName.toLowerCase().includes(recordSearch.toLowerCase()) ||
        r.customerName.toLowerCase().includes(recordSearch.toLowerCase()) ||
        r.customerPhone.toLowerCase().includes(recordSearch.toLowerCase());

      const matchStatus =
        recordStatusFilter === 'all' || r.status === recordStatusFilter;

      return matchSearch && matchStatus;
    });
  }, [records, recordSearch, recordStatusFilter]);

  const filteredClaims = useMemo(() => {
    return claimsList.filter((c) => {
      const matchSearch =
        !claimSearch ||
        c.claimNumber.toLowerCase().includes(claimSearch.toLowerCase()) ||
        c.serialNumber.toLowerCase().includes(claimSearch.toLowerCase()) ||
        (c.customerName || '').toLowerCase().includes(claimSearch.toLowerCase());

      const matchStatus =
        claimStatusFilter === 'all' ||
        c.status.toLowerCase() === claimStatusFilter.toLowerCase();

      return matchSearch && matchStatus;
    });
  }, [claimsList, claimSearch, claimStatusFilter]);

  const abuseAlertsCount = useMemo(() => {
    return claimsList.filter((c) => (c.claimsCount || 0) >= 2).length;
  }, [claimsList]);

  const totalAbsorbedBDT = useMemo(() => {
    return claimsList.reduce((acc, c) => acc + (c.coverageAmountBDT || 0), 0);
  }, [claimsList]);

  return (
    <div className="space-y-6">
      {/* CLEAN HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              Warranty & Longevity
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setVerifyResult(null);
              setVerifySerialInput('');
              setShowVerifyModal(true);
            }}
            className="px-4 py-2 bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 rounded-xl font-bold text-xs shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Validate Serial</span>
          </button>

          <button
            type="button"
            onClick={() => setShowIssueModal(true)}
            className="px-4 py-2 bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 rounded-xl font-bold text-xs shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Issue Warranty</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFileClaimModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#075985] text-white rounded-xl font-bold text-xs shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>File Claim</span>
          </button>

          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="p-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-xl transition-all cursor-pointer"
            title="Refresh Warranty Ledger"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-sky-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        <div className="glass-panel glass-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#33506e]">Active Warranties</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600">
              <span>{recordsSummary?.active ?? records.filter((r) => r.status === 'active').length} units</span>
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              {recordsSummary?.active ?? records.filter((r) => r.status === 'active').length}
            </span>
            <span className="text-xs font-medium text-slate-500">
              / {recordsSummary?.total ?? records.length} Registered
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600">
                <Clock className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#33506e]">Avg Months to Service</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-500/10 text-sky-600">
              <span>MTBF Metric</span>
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              {analytics?.overview?.avgMonthsToFailure ?? 6.2} Mo
            </span>
            <span className="text-xs font-medium text-slate-500">Post Sale</span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#33506e]">Abuse Alerts</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600">
              <span>Review Alert</span>
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              {recordsSummary?.abuseAlerts ?? abuseAlertsCount}
            </span>
            <span className="text-xs font-medium text-slate-500">Repeat Claimants</span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#33506e]">Claims Value Absorbed</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600">
              <span>100% Free Care</span>
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              ৳{(recordsSummary?.totalClaimsValueBDT ?? totalAbsorbedBDT).toLocaleString()}
            </span>
            <span className="text-xs font-medium text-slate-500">BDT</span>
          </div>
        </div>
      </div>

      {/* SUB TABS */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('registry')}
          className={`text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition-all cursor-pointer ${
            subTab === 'registry'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Active Warranties ({records.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('claims')}
          className={`text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition-all cursor-pointer ${
            subTab === 'claims'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Warranty Claims ({claimsList.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('analytics')}
          className={`text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition-all cursor-pointer ${
            subTab === 'analytics'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Longevity & Defect Analytics
        </button>
      </div>

      {/* TAB 1: ACTIVE WARRANTIES REGISTRY */}
      {subTab === 'registry' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search serial number, customer name, phone, model..."
                value={recordSearch}
                onChange={(e) => setRecordSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Status:</span>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
                {(['all', 'active', 'expired', 'voided'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRecordStatusFilter(s)}
                    className={`px-3 py-1 rounded-lg font-bold capitalize transition-all cursor-pointer ${
                      recordStatusFilter === s
                        ? 'bg-white text-[#0c4a6e] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-4">Serial Number & Model</th>
                    <th className="py-3.5 px-4">Registered Customer</th>
                    <th className="py-3.5 px-4">Term & Start Date</th>
                    <th className="py-3.5 px-4">Expiry Date</th>
                    <th className="py-3.5 px-4">Coverage Status</th>
                    <th className="py-3.5 px-4">Claims Settled</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No warranty records found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => {
                      const isExpired = new Date(rec.expiryDate) < new Date();
                      const daysLeft = Math.max(
                        0,
                        Math.ceil((new Date(rec.expiryDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24)),
                      );

                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-bold text-[#0c4a6e] block text-xs">
                              {rec.serialNumber}
                            </span>
                            <span className="font-semibold text-slate-600 text-[11px]">
                              {rec.modelName}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-900 block">
                              {rec.customerName}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              {rec.customerPhone}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-800 block">
                              {rec.warrantyMonths} Months
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {new Date(rec.startDate).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-800 block">
                              {new Date(rec.expiryDate).toLocaleDateString()}
                            </span>
                            {!isExpired && rec.status === 'active' && (
                              <span className="text-[10px] font-semibold text-emerald-600">
                                {daysLeft} days remaining
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {rec.status === 'voided' ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Voided
                              </span>
                            ) : isExpired ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                Expired
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Active Coverage
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-900 block">
                              {rec.claimsCount} claims
                            </span>
                            <span className="text-[11px] text-slate-500">
                              ৳{(rec.totalClaimsValueBDT || 0).toLocaleString()} BDT
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handlePrintWarrantyCertificate(rec)}
                                className="p-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl border border-sky-200 transition-colors cursor-pointer"
                                title="Print Guarantee Certificate"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setActionRecord(rec)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-[11px] transition-colors cursor-pointer"
                                title="Extend or Void Warranty"
                              >
                                Manage
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CLAIMS & ABUSE RADAR */}
      {subTab === 'claims' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search claim #, serial number, customer..."
                value={claimSearch}
                onChange={(e) => setClaimSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Filter Status:</span>
              <select
                value={claimStatusFilter}
                onChange={(e) => setClaimStatusFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="approved">Approved</option>
                <option value="Under Evaluation">Under Evaluation</option>
                <option value="Free Lab Repair">Free Lab Repair</option>
                <option value="Approved Replacement">Approved Replacement</option>
                <option value="Rejected (Void)">Rejected (Void)</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-4">Claim Ref & Date</th>
                    <th className="py-3.5 px-4">Device Serial & Model</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Defect Issue Reported</th>
                    <th className="py-3.5 px-4">Abuse Radar</th>
                    <th className="py-3.5 px-4">Settled Coverage</th>
                    <th className="py-3.5 px-4">Resolution Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClaims.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No warranty claims found.
                      </td>
                    </tr>
                  ) : (
                    filteredClaims.map((c) => {
                      const isAbuse = (c.claimsCount || 0) >= 2;
                      return (
                        <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-[#0c4a6e] block text-xs">
                              {c.claimNumber}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {new Date(c.claimDate).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-bold text-slate-800 block text-xs">
                              {c.serialNumber}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {c.modelName || 'Device Unit'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-900 block">
                              {c.customerName || 'Registered Buyer'}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              {c.customerPhone || '—'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-800 block capitalize">
                              {c.claimType.replace('_', ' ')}
                            </span>
                            <span className="text-[11px] text-slate-500 block truncate max-w-xs">
                              {c.notes || 'Under warranty verification'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {isAbuse ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                                <AlertTriangle className="w-3 h-3" /> Repeat Claim ({c.claimsCount})
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Normal Claim
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-emerald-700">
                            ৳{(c.coverageAmountBDT || 0).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={c.status}
                              onChange={(e) => handleUpdateClaimResolution(c.id, e.target.value)}
                              className="text-[11px] bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 font-semibold focus:outline-none focus:border-sky-500"
                            >
                              <option value="approved">Approved</option>
                              <option value="Under Evaluation">Under Evaluation</option>
                              <option value="Free Lab Repair">Free Lab Repair</option>
                              <option value="Approved Replacement">Approved Replacement</option>
                              <option value="Rejected (Void)">Rejected (Void)</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handlePrintClaimVoucher(c)}
                              className="p-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl border border-sky-200 transition-colors cursor-pointer"
                              title="Print Settlement Voucher"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LONGEVITY & DEFECT ANALYTICS */}
      {subTab === 'analytics' && (
        <div className="space-y-6">
          {/* COMPONENT BREAKDOWN & FINANCIALS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Component Defect Frequency */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-[#0c4a6e] text-base">
                    Component Failure Breakdown
                  </h3>
                </div>
                <span className="text-xs font-bold text-slate-500">
                  {analytics?.overview?.totalHardwareInspected ?? 9} Devices Inspected
                </span>
              </div>

              <div className="space-y-3 pt-2">
                {(analytics?.issueBreakdown || [
                  { issue: 'battery_drain', count: 5, percentage: 56 },
                  { issue: 'screen_flicker', count: 4, percentage: 44 },
                  { issue: 'camera_sensor', count: 2, percentage: 22 },
                  { issue: 'logic_board_ic', count: 1, percentage: 11 },
                ]).map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="capitalize text-slate-800">
                        {item.issue.replace(/_/g, ' ')}
                      </span>
                      <span className="text-sky-700 font-mono">
                        {item.count} tickets ({item.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-sky-500 to-cyan-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, item.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Care Impact */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div>
                <h3 className="font-extrabold text-[#0c4a6e] text-base">
                  Care Lab Financial & Warranty Absorption
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="p-4 bg-sky-50/60 border border-sky-100 rounded-2xl">
                  <span className="text-xs font-semibold text-slate-500 block">Total Parts Cost</span>
                  <span className="text-lg sm:text-xl font-extrabold text-[#0c4a6e] block mt-1">
                    ৳{(analytics?.financialImpact?.totalPartsCostBDT ?? 161500).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-slate-400">OEM inventory consumed</span>
                </div>

                <div className="p-4 bg-cyan-50/60 border border-cyan-100 rounded-2xl">
                  <span className="text-xs font-semibold text-slate-500 block">Bench Labor Value</span>
                  <span className="text-lg sm:text-xl font-extrabold text-[#0c4a6e] block mt-1">
                    ৳{(analytics?.financialImpact?.totalLaborChargeBDT ?? 56775).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-slate-400">Certified technicians</span>
                </div>

                <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl">
                  <span className="text-xs font-semibold text-emerald-700 block">Guarantee Absorbed</span>
                  <span className="text-lg sm:text-xl font-extrabold text-emerald-800 block mt-1">
                    ৳{(analytics?.financialImpact?.totalWarrantyCoveredBDT ?? 98000).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-emerald-600 font-semibold">100% Free to customer</span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-xs font-semibold text-slate-600 block">Customer Paid Out-of-Warranty</span>
                  <span className="text-lg sm:text-xl font-extrabold text-slate-900 block mt-1">
                    ৳{(analytics?.financialImpact?.totalCustomerPaidBDT ?? 120275).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-slate-500">Billed servicing revenue</span>
                </div>
              </div>
            </div>
          </div>

          {/* MODEL RELIABILITY MATRIX */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div>
              <h3 className="font-extrabold text-[#0c4a6e] text-base">
                Model Reliability & Defect Risk Matrix
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Device Model</th>
                    <th className="py-3 px-4">Diagnostic Frequency</th>
                    <th className="py-3 px-4">Warranty Claims</th>
                    <th className="py-3 px-4">Cumulative Repair Cost</th>
                    <th className="py-3 px-4 text-right">Reliability Risk Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(analytics?.modelReliability || [
                    { modelName: 'iPhone 15 Pro Max', serviceFrequency: 4, warrantyRepairsCount: 3, totalRepairCostBDT: 103500, riskLevel: 'high_failure_rate' },
                    { modelName: 'iPhone 14 Pro', serviceFrequency: 1, warrantyRepairsCount: 1, totalRepairCostBDT: 24500, riskLevel: 'stable' },
                    { modelName: 'iPhone 14 Pro Max', serviceFrequency: 2, warrantyRepairsCount: 0, totalRepairCostBDT: 19000, riskLevel: 'stable' },
                    { modelName: 'iPhone XR / XS', serviceFrequency: 1, warrantyRepairsCount: 0, totalRepairCostBDT: 47770, riskLevel: 'stable' },
                  ]).map((m, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-[#0c4a6e]">
                        {m.modelName}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">
                        {m.serviceFrequency} times
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">
                        {m.warrantyRepairsCount} claims
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-slate-900">
                        ৳{m.totalRepairCostBDT.toLocaleString()} BDT
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                            m.riskLevel === 'high_failure_rate'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {m.riskLevel === 'high_failure_rate' ? 'Elevated Defect Rate' : 'Stable & Certified'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* QUICK VALIDATE SERIAL / IMEI MODAL */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-200 space-y-4 my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2 text-[#0c4a6e]">
                <ShieldCheck className="w-5 h-5 text-sky-600" />
                <h3 className="font-extrabold text-lg text-slate-900">Validate Device Serial</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowVerifyModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCheckSerial} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Serial Number or IMEI
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="e.g. H0GJ82AK091 or FK9X72LM441"
                    value={verifySerialInput}
                    onChange={(e) => setVerifySerialInput(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-sky-500 uppercase"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="px-5 py-2.5 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Search className="w-4 h-4" />
                    <span>{verifying ? 'Checking...' : 'Check'}</span>
                  </button>
                </div>
              </div>
            </form>

            {verifyResult && (
              <div className="pt-3 border-t border-slate-100 space-y-3 animate-in fade-in duration-150">
                {verifyResult.hasWarranty ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-2xl">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        <div>
                          <span className="font-bold text-emerald-900 block text-xs">
                            Active 12-Month Guarantee Verified
                          </span>
                          <span className="text-[11px] text-emerald-700">
                            {verifyResult.remainingDays} days remaining validity
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 bg-emerald-600 text-white font-bold rounded-lg text-[10px] uppercase">
                        Eligible
                      </span>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Model:</span>
                        <span className="font-bold text-slate-900">{verifyResult.warrantyRecord?.modelName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Registered Customer:</span>
                        <span className="font-bold text-slate-900">{verifyResult.warrantyRecord?.customerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Contact:</span>
                        <span className="font-mono text-slate-700">{verifyResult.warrantyRecord?.customerPhone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Abuse Alert Radar:</span>
                        <span className={`font-bold ${verifyResult.abuseRisk === 'warning' ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {verifyResult.abuseRisk === 'warning' ? '⚠️ Caution: Repeat Claims' : '✓ Normal History'}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setClaimForm((prev) => ({
                            ...prev,
                            serialNumber: verifyResult.serialNumber,
                          }));
                          setShowVerifyModal(false);
                          setShowFileClaimModal(true);
                        }}
                        className="px-4 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl font-bold text-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>File Claim for This Device</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-rose-900 block text-xs">
                        No Active Warranty Found
                      </span>
                      <p className="text-[11px] text-rose-700 mt-0.5">
                        {verifyResult.message || 'This serial number is not registered under an active Reneoo Care warranty.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ISSUE / REGISTER WARRANTY MODAL */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-200 space-y-4 my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2 text-[#0c4a6e]">
                <Plus className="w-5 h-5 text-sky-600" />
                <h3 className="font-extrabold text-lg text-slate-900">Issue Warranty Certificate</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueWarrantySubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Serial Number or IMEI <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FK9X72LM991"
                  value={issueForm.serialNumber}
                  onChange={(e) => setIssueForm({ ...issueForm, serialNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-sky-500 uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Device Model Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. iPhone 15 Pro Max 256GB"
                  value={issueForm.modelName}
                  onChange={(e) => setIssueForm({ ...issueForm, modelName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Customer Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Monirul Haque"
                    value={issueForm.customerName}
                    onChange={(e) => setIssueForm({ ...issueForm, customerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Customer Phone <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="01711223344"
                    value={issueForm.customerPhone}
                    onChange={(e) => setIssueForm({ ...issueForm, customerPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-semibold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Warranty Term Period
                </label>
                <select
                  value={issueForm.warrantyMonths}
                  onChange={(e) => setIssueForm({ ...issueForm, warrantyMonths: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                >
                  <option value={6}>6 Months Standard Guarantee</option>
                  <option value={12}>12 Months Reneoo Care Complete Guarantee (Recommended)</option>
                  <option value={24}>24 Months Extended Care Plus</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowIssueModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={issuingWarranty}
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{issuingWarranty ? 'Issuing...' : 'Issue Guarantee'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FILE CLAIM MODAL */}
      {showFileClaimModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-200 space-y-4 my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2 text-[#0c4a6e]">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <h3 className="font-extrabold text-lg text-slate-900">File Warranty Claim</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFileClaimModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFileClaimSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Device Serial Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. H0GJ82AK091"
                  value={claimForm.serialNumber}
                  onChange={(e) => setClaimForm({ ...claimForm, serialNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-sky-500 uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Claim Issue Type
                  </label>
                  <select
                    value={claimForm.claimType}
                    onChange={(e) => setClaimForm({ ...claimForm, claimType: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500 capitalize"
                  >
                    <option value="screen_issue">Screen / OLED Damage</option>
                    <option value="battery_degradation">Battery Health &lt;80%</option>
                    <option value="logic_board_failure">Logic Board Failure</option>
                    <option value="camera_malfunction">Camera Module Malfunction</option>
                    <option value="other">Other Defect</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Coverage Absorbed (BDT)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={claimForm.coverageAmountBDT}
                    onChange={(e) => setClaimForm({ ...claimForm, coverageAmountBDT: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Resolved By (Lead Lab Tech)
                </label>
                <input
                  type="text"
                  required
                  value={claimForm.resolvedBy}
                  onChange={(e) => setClaimForm({ ...claimForm, resolvedBy: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Diagnostic Findings & Settlement Notes
                </label>
                <textarea
                  rows={2}
                  value={claimForm.notes}
                  onChange={(e) => setClaimForm({ ...claimForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFileClaimModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={filingClaim}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>{filingClaim ? 'Filing Claim...' : 'Approve & Settle Claim'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGE WARRANTY RECORD MODAL (EXTEND / VOID) */}
      {actionRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-sky-200 space-y-4 my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2 text-[#0c4a6e]">
                <FileCheck className="w-5 h-5 text-sky-600" />
                <h3 className="font-extrabold text-base text-slate-900">Manage Warranty Guarantee</h3>
              </div>
              <button
                type="button"
                onClick={() => setActionRecord(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
              <div className="font-mono font-bold text-slate-900">{actionRecord.serialNumber}</div>
              <div className="font-semibold text-slate-600">{actionRecord.modelName}</div>
              <div className="text-slate-500">Customer: {actionRecord.customerName} ({actionRecord.customerPhone})</div>
              <div className="text-slate-500">Expires: {new Date(actionRecord.expiryDate).toLocaleDateString()}</div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Extend Validity Period
                </label>
                <div className="flex gap-2">
                  <select
                    value={extendMonthsInput}
                    onChange={(e) => setExtendMonthsInput(Number(e.target.value))}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none"
                  >
                    <option value={3}>+3 Months Extension</option>
                    <option value={6}>+6 Months Extension</option>
                    <option value={12}>+12 Months Extension</option>
                  </select>
                  <button
                    type="button"
                    disabled={updatingRecord}
                    onClick={() => handleUpdateRecordStatus('active', extendMonthsInput)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer transition-colors"
                  >
                    Extend
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="block font-bold text-slate-700 mb-1">
                  Void Warranty (Tampering / Liquid Damage)
                </label>
                <button
                  type="button"
                  disabled={updatingRecord}
                  onClick={() => handleUpdateRecordStatus('voided')}
                  className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Void Warranty for This Serial</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActionRecord(null)}
                className="px-4 py-1.5 border border-slate-200 text-slate-600 rounded-xl font-bold text-xs hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
