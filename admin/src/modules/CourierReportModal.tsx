import React, { useState, useEffect, useMemo } from 'react';
import {
  Truck,
  Calendar,
  DollarSign,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  X,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  PackageCheck,
  PackageX,
  CreditCard,
  Building2,
  ExternalLink,
  ChevronDown,
  ArrowUpRight,
  Sparkles,
  Layers,
  Copy,
  Check,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { AdminApi } from '../api';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';

interface CourierReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrackOrder?: (orderId: string) => void;
  onPrintWaybill?: (orderId: string) => void;
  showToast?: (msg: string) => void;
}

export const CourierReportModal: React.FC<CourierReportModalProps> = ({
  isOpen,
  onClose,
  onTrackOrder,
  onPrintWaybill,
  showToast,
}) => {
  // Period & Filter State
  const [period, setPeriod] = useState<'daily' | 'monthly' | 'custom' | 'all'>('monthly');
  const [selectedDate, setSelectedDate] = useState<string>('2026-11-20');
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-11');
  const [startDate, setStartDate] = useState<string>('2026-11-01');
  const [endDate, setEndDate] = useState<string>('2026-11-20');
  const [selectedCourier, setSelectedCourier] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Data & Loading State
  const [loading, setLoading] = useState<boolean>(false);
  const [reportData, setReportData] = useState<any>(null);
  const [copiedTracking, setCopiedTracking] = useState<string | null>(null);

  // Fetch Report Data from Backend API
  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await AdminApi.getCourierReport({
        period,
        date: period === 'daily' ? selectedDate : undefined,
        month: period === 'monthly' ? selectedMonth : undefined,
        startDate: period === 'custom' ? startDate : undefined,
        endDate: period === 'custom' ? endDate : undefined,
        courier: selectedCourier !== 'all' ? selectedCourier : undefined,
      });
      setReportData(res);
    } catch (err: any) {
      if (showToast) {
        showToast(err.message || 'Failed to load courier report');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchReport();
    }
  }, [isOpen, period, selectedDate, selectedMonth, startDate, endDate, selectedCourier]);

  // Filtered orders list by search query
  const filteredOrders = useMemo(() => {
    if (!reportData?.orders) return [];
    if (!searchQuery.trim()) return reportData.orders;
    const q = searchQuery.toLowerCase().trim();
    return reportData.orders.filter(
      (o: any) =>
        o.id?.toLowerCase().includes(q) ||
        o.customerName?.toLowerCase().includes(q) ||
        o.customerPhone?.toLowerCase().includes(q) ||
        o.trackingNumber?.toLowerCase().includes(q) ||
        o.courierName?.toLowerCase().includes(q) ||
        o.city?.toLowerCase().includes(q) ||
        o.status?.toLowerCase().includes(q)
    );
  }, [reportData, searchQuery]);

  if (!isOpen) return null;

  const summary = reportData?.summary || {
    totalOrders: 0,
    dispatchedOrders: 0,
    deliveredOrders: 0,
    inTransitOrders: 0,
    pendingPickupOrders: 0,
    returnedOrders: 0,
    overallSuccessRate: 0,
    overallReturnRate: 0,
    totalOrderValueBDT: 0,
    totalCodValueBDT: 0,
    totalCodCollectedBDT: 0,
    totalCodSettledBDT: 0,
    totalCodPendingBDT: 0,
    totalEstimatedShippingFeesBDT: 0,
    netCashRealizedBDT: 0,
  };

  const byCourierList: any[] = reportData?.byCourierPartner || [];
  const dailyTimeline: any[] = reportData?.dailyTimeline || [];

  // Copy tracking helper
  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedTracking(code);
    setTimeout(() => setCopiedTracking(null), 2000);
    if (showToast) showToast(`Tracking #${code} copied!`);
  };

  // CSV Export with UTF-8 BOM for Excel
  const handleExportCSV = () => {
    if (!reportData?.orders || reportData.orders.length === 0) {
      if (showToast) showToast('No data available to export');
      return;
    }

    const headers = [
      'Order ID',
      'Date',
      'Customer Name',
      'Phone',
      'City',
      'Area',
      'Courier Partner',
      'Tracking Number',
      'Order Status',
      'Courier Delivery Status',
      'Payment Method',
      'Order Total (BDT)',
      'Estimated Shipping Fee (BDT)',
      'COD Collected (BDT)',
      'COD Settled',
    ];

    const rows = reportData.orders.map((o: any) => [
      `"${o.id}"`,
      `"${new Date(o.createdAt).toLocaleDateString()}"`,
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      `"${(o.customerPhone || '').replace(/"/g, '""')}"`,
      `"${(o.city || '').replace(/"/g, '""')}"`,
      `"${(o.area || '').replace(/"/g, '""')}"`,
      `"${(o.courierName || 'Unassigned').replace(/"/g, '""')}"`,
      `"${(o.trackingNumber || '').replace(/"/g, '""')}"`,
      `"${(o.status || '').replace(/"/g, '""')}"`,
      `"${(o.courierStatus || '').replace(/"/g, '""')}"`,
      `"${(o.paymentMethod || '').replace(/"/g, '""')}"`,
      o.total || 0,
      o.deliveryFee || 0,
      o.codCollectedBDT || 0,
      o.codSettled ? 'Yes' : 'No',
    ]);

    // Prepend UTF-8 BOM (\uFEFF) so Excel displays UTF-8 correctly
    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((e: any) => e.join(','))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Reneoo_Courier_Logistics_Report_${period}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    if (showToast) showToast('CSV report downloaded successfully!');
  };

  // Professional Branded Logistics Manifest / Statement Print via printHtmlDocument
  const handlePrint = () => {
    const periodLabel =
      period === 'daily'
        ? `Daily Report: ${selectedDate}`
        : period === 'monthly'
          ? `Monthly Statement: ${selectedMonth}`
          : period === 'custom'
            ? `Custom Period: ${startDate} to ${endDate}`
            : 'All-Time Cumulative';

    const courierFilterLabel =
      selectedCourier !== 'all' ? selectedCourier : 'All Integrated Couriers';

    const courierRows = byCourierList
      .map(
        (c) => `<tr>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;">${escapeHtmlText(c.courierName)}</td>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:700;">${c.totalOrders}</td>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;text-align:center;color:#059669;font-weight:700;">${c.deliveredCount} (${c.successRate}%)</td>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0284c7;">${c.inTransitCount}</td>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;text-align:center;color:#e11d48;">${c.returnedCount}</td>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;">৳${Number(c.totalValueBDT).toLocaleString('en-IN')}</td>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:700;color:#059669;">৳${Number(c.codSettledBDT).toLocaleString('en-IN')}</td>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;color:#d97706;">৳${Number(c.codPendingBDT).toLocaleString('en-IN')}</td>
          <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;color:#64748b;">৳${Number(c.estimatedShippingFeeBDT).toLocaleString('en-IN')}</td>
        </tr>`
      )
      .join('');

    const parcelRows = (filteredOrders || [])
      .map(
        (o: any) => `<tr>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:700;color:#0369a1;">${escapeHtmlText(o.id)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;color:#475569;">${new Date(o.createdAt).toLocaleDateString()}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;"><strong>${escapeHtmlText(o.customerName)}</strong><br/><span style="font-size:10px;color:#64748b;">${escapeHtmlText(o.customerPhone)}</span></td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${escapeHtmlText(o.city || 'Dhaka')}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtmlText(o.courierName)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${escapeHtmlText(o.trackingNumber || '-')}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:700;">৳${Number(o.total).toLocaleString('en-IN')}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-size:10px;">${escapeHtmlText(o.paymentMethod)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">
            <span style="font-size:10px;padding:2px 6px;border-radius:4px;background:#f1f5f9;font-weight:700;color:${o.status === 'Delivered' ? '#047857' : o.status === 'Shipped' ? '#0284c7' : '#475569'};">${escapeHtmlText(o.status)}</span>
          </td>
        </tr>`
      )
      .join('');

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Reneoo Courier Logistics & Settlement Manifest</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; font-size: 11px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 14px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 16px; }
    .kpi-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; }
    .kpi-title { font-size: 9px; text-transform: uppercase; font-weight: 700; color: #64748b; margin-bottom: 2px; }
    .kpi-val { font-size: 14px; font-weight: 800; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; margin-bottom: 18px; }
    th { background: #0c4a6e; color: #ffffff; padding: 7px 8px; text-align: left; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.5px; }
    .sec-title { font-size: 12px; font-weight: 800; color: #0f172a; text-transform: uppercase; margin: 12px 0 6px 0; }
    .sign-row { display: flex; justify-content: space-between; margin-top: 36px; padding-top: 14px; border-top: 1px dashed #cbd5e1; }
    .sign-block { width: 22%; text-align: center; }
    .sign-line { border-top: 1px solid #475569; margin-top: 36px; padding-top: 4px; font-size: 9.5px; font-weight: 700; color: #334155; }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:16px;">
      <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height:38px;width:auto;display:block;" />
      <div style="border-left:2px solid #e2e8f0;padding-left:14px;">
        <h1 style="margin:0;font-size:18px;font-weight:900;color:#0284c7;letter-spacing:-0.5px;">RENEOO LOGISTICS &amp; COURIER MANIFEST</h1>
        <div style="font-size:10px;color:#475569;margin-top:2px;">Certified Hardware Distribution Hub • Central Dispatch Station</div>
        <div style="font-size:10.5px;font-weight:700;color:#0c4a6e;margin-top:4px;">Period: ${escapeHtmlText(periodLabel)} | Carrier: ${escapeHtmlText(courierFilterLabel)}</div>
      </div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:10px;color:#64748b;">Generated: ${new Date().toLocaleString()}</div>
      <div style="font-size:10px;font-weight:700;color:#047857;">Audit Status: Verified &amp; Synced</div>
      <div style="font-size:9.5px;color:#64748b;margin-top:2px;">Ref: LOG-REP-${Date.now().toString().slice(-6)}</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-box">
      <div class="kpi-title">Total Parcels</div>
      <div class="kpi-val">${summary.totalOrders} <span style="font-size:10px;font-weight:600;color:#0284c7;">(${summary.dispatchedOrders} routed)</span></div>
    </div>
    <div class="kpi-box">
      <div class="kpi-title">Success Rate</div>
      <div class="kpi-val" style="color:#059669;">${summary.overallSuccessRate}% <span style="font-size:10px;font-weight:600;">(${summary.deliveredOrders} done)</span></div>
    </div>
    <div class="kpi-box">
      <div class="kpi-title">Active In-Transit</div>
      <div class="kpi-val" style="color:#0284c7;">${summary.inTransitOrders}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-title">Total COD Tagged</div>
      <div class="kpi-val">৳${Number(summary.totalCodValueBDT).toLocaleString('en-IN')}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-title">COD Settled</div>
      <div class="kpi-val" style="color:#059669;">৳${Number(summary.totalCodSettledBDT).toLocaleString('en-IN')}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-title">Pending Remittance</div>
      <div class="kpi-val" style="color:#d97706;">৳${Number(summary.totalCodPendingBDT).toLocaleString('en-IN')}</div>
    </div>
  </div>

  <div class="sec-title">1. Courier Partner Reconciliation Summary</div>
  <table>
    <thead>
      <tr>
        <th>Courier Partner</th>
        <th style="text-align:center;">Shipments</th>
        <th style="text-align:center;">Delivered</th>
        <th style="text-align:center;">In-Transit</th>
        <th style="text-align:center;">Returns</th>
        <th style="text-align:right;">Total Value</th>
        <th style="text-align:right;">COD Settled</th>
        <th style="text-align:right;">Pending Remittance</th>
        <th style="text-align:right;">Est. Shipping Fees</th>
      </tr>
    </thead>
    <tbody>
      ${courierRows}
    </tbody>
  </table>

  <div class="sec-title">2. Parcel Dispatch & Consignment Detail Log (${filteredOrders.length} records)</div>
  <table>
    <thead>
      <tr>
        <th>Order ID</th>
        <th>Date</th>
        <th>Customer</th>
        <th>City</th>
        <th>Courier Partner</th>
        <th>Tracking #</th>
        <th style="text-align:right;">Order Total</th>
        <th>Payment</th>
        <th style="text-align:center;">Status</th>
      </tr>
    </thead>
    <tbody>
      ${parcelRows}
    </tbody>
  </table>

  <div class="sign-row">
    <div class="sign-block">
      <div class="sign-line">Prepared By (Logistics Executive)</div>
    </div>
    <div class="sign-block">
      <div class="sign-line">Hub In-Charge (Operations)</div>
    </div>
    <div class="sign-block">
      <div class="sign-line">Courier Remittance Auditor (Accounts)</div>
    </div>
    <div class="sign-block">
      <div class="sign-line">Courier Agency Representative</div>
    </div>
  </div>
</body>
</html>`;

    printHtmlDocument(html, showToast);
    if (showToast) showToast('Generated formal Courier Logistics Manifest!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="bg-white text-slate-800 w-full max-w-6xl rounded-3xl shadow-2xl border border-sky-100 overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header - Compact & Clean without subheadings */}
        <div className="bg-gradient-to-r from-sky-950 via-[#075985] to-[#0369a1] text-white px-5 py-4 sm:px-6 sm:py-4.5 relative overflow-hidden flex-shrink-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3">
              <div className="h-10 px-3.5 rounded-2xl bg-white flex items-center justify-center shadow-md shrink-0 border border-white/40">
                <img src={RENEOO_LOGO_DATA_URI} alt="Reneoo" className="h-6 w-auto object-contain block" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                    Reneoo Courier Logistics & Reports
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 border border-sky-300/30 text-[10px] font-bold uppercase tracking-wider hidden sm:inline-block">
                    Daily • Monthly • Custom
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCSV}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="Export report into CSV Excel file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="Print formal courier manifest report"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Report</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Period Filter Bar */}
          <div className="mt-3.5 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2.5 relative z-10 text-xs">
            {/* Period Tabs */}
            <div className="flex items-center gap-1 bg-black/25 p-1 rounded-2xl border border-white/10">
              <button
                type="button"
                onClick={() => setPeriod('daily')}
                className={`px-3 py-1 rounded-xl font-bold transition-all text-xs ${
                  period === 'daily'
                    ? 'bg-white text-[#0369a1] shadow-md'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                📅 Daily Report
              </button>
              <button
                type="button"
                onClick={() => setPeriod('monthly')}
                className={`px-3 py-1 rounded-xl font-bold transition-all text-xs ${
                  period === 'monthly'
                    ? 'bg-white text-[#0369a1] shadow-md'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                📆 Monthly Report
              </button>
              <button
                type="button"
                onClick={() => setPeriod('custom')}
                className={`px-3 py-1 rounded-xl font-bold transition-all text-xs ${
                  period === 'custom'
                    ? 'bg-white text-[#0369a1] shadow-md'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                🗓️ Custom Range
              </button>
              <button
                type="button"
                onClick={() => setPeriod('all')}
                className={`px-3 py-1 rounded-xl font-bold transition-all text-xs ${
                  period === 'all'
                    ? 'bg-white text-[#0369a1] shadow-md'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                🌐 All Time
              </button>
            </div>

            {/* Courier Filter Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-white/70 font-semibold text-[11px]">Courier:</span>
              <select
                value={selectedCourier}
                onChange={(e) => setSelectedCourier(e.target.value)}
                className="bg-black/30 border border-white/20 text-white rounded-xl px-2.5 py-1 font-bold text-xs focus:outline-hidden focus:ring-2 focus:ring-sky-300"
              >
                <option value="all" className="bg-slate-900 text-white">
                  All Couriers (Comparison)
                </option>
                <option value="Steadfast" className="bg-slate-900 text-white">
                  Steadfast Courier
                </option>
                <option value="Pathao" className="bg-slate-900 text-white">
                  Pathao Logistics
                </option>
                <option value="RedX" className="bg-slate-900 text-white">
                  RedX Delivery
                </option>
                <option value="Paperfly" className="bg-slate-900 text-white">
                  Paperfly Go
                </option>
                <option value="In-House" className="bg-slate-900 text-white">
                  In-House VIP Fleet
                </option>
              </select>

              <button
                type="button"
                onClick={fetchReport}
                disabled={loading}
                className="p-1 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all cursor-pointer"
                title="Refresh Report"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Sub-controls based on period */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
            {period === 'daily' && (
              <div className="flex items-center gap-2 flex-wrap bg-white/10 px-3 py-1 rounded-xl border border-white/15">
                <span className="font-bold text-white/90">Select Date:</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-black/30 border border-white/20 rounded-lg px-2 py-0.5 text-white font-mono text-xs focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => setSelectedDate(new Date().toISOString().slice(0, 10))}
                  className="px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-[11px] font-bold text-white"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const y = new Date();
                    y.setDate(y.getDate() - 1);
                    setSelectedDate(y.toISOString().slice(0, 10));
                  }}
                  className="px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-[11px] font-bold text-white"
                >
                  Yesterday
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate('2026-11-20')}
                  className="px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-[11px] font-bold text-white"
                >
                  Nov 20
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate('2026-11-16')}
                  className="px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-[11px] font-bold text-white"
                >
                  Nov 16
                </button>
              </div>
            )}

            {period === 'monthly' && (
              <div className="flex items-center gap-2 flex-wrap bg-white/10 px-3 py-1 rounded-xl border border-white/15">
                <span className="font-bold text-white/90">Select Month:</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-black/30 border border-white/20 rounded-lg px-2 py-0.5 text-white font-mono text-xs focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => setSelectedMonth('2026-11')}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all ${
                    selectedMonth === '2026-11'
                      ? 'bg-white text-[#0369a1]'
                      : 'bg-white/20 hover:bg-white/30 text-white'
                  }`}
                >
                  November 2026
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMonth('2026-10')}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all ${
                    selectedMonth === '2026-10'
                      ? 'bg-white text-[#0369a1]'
                      : 'bg-white/20 hover:bg-white/30 text-white'
                  }`}
                >
                  October 2026
                </button>
              </div>
            )}

            {period === 'custom' && (
              <div className="flex items-center gap-2 flex-wrap bg-white/10 px-3 py-1 rounded-xl border border-white/15">
                <span className="font-bold text-white/90">From:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-black/30 border border-white/20 rounded-lg px-2 py-0.5 text-white font-mono text-xs focus:outline-hidden"
                />
                <span className="font-bold text-white/90">To:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-black/30 border border-white/20 rounded-lg px-2 py-0.5 text-white font-mono text-xs focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('2026-11-01');
                    setEndDate('2026-11-20');
                  }}
                  className="px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-[11px] font-bold text-white"
                >
                  This Month (Nov 1-20)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('2026-10-01');
                    setEndDate('2026-11-20');
                  }}
                  className="px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-[11px] font-bold text-white"
                >
                  Last 60 Days
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
          {/* Executive KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            <div className="bg-white p-4 rounded-2xl border border-sky-100 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Total Orders
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-slate-900">{summary.totalOrders}</span>
                <span className="text-xs font-semibold text-sky-600">
                  ({summary.dispatchedOrders} routed)
                </span>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                Period volume
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-xs">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block flex items-center justify-between">
                <span>Success Rate</span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-emerald-600">
                  {summary.overallSuccessRate}%
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {summary.deliveredOrders} done
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                <div
                  className="bg-emerald-500 h-1.5 rounded-full"
                  style={{ width: `${Math.min(100, summary.overallSuccessRate)}%` }}
                />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-indigo-100 shadow-xs">
              <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider block">
                Active In-Transit
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-indigo-600">
                  {summary.inTransitOrders}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {summary.pendingPickupOrders} pending
                </span>
              </div>
              <span className="text-[10px] text-indigo-500 mt-1 block">
                With courier riders
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-sky-100 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Total COD Value
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl font-black text-slate-900">
                  ৳{Number(summary.totalCodValueBDT).toLocaleString()}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Total parcel cash tag
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-teal-100 shadow-xs">
              <span className="text-[11px] font-bold text-teal-700 uppercase tracking-wider block">
                COD Collected / Settled
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl font-black text-teal-600">
                  ৳{Number(summary.totalCodSettledBDT).toLocaleString()}
                </span>
              </div>
              <span className="text-[10px] text-teal-600 mt-1 block">
                Bank remittance credited
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-amber-100 shadow-xs">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">
                Pending Remittance
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl font-black text-amber-600">
                  ৳{Number(summary.totalCodPendingBDT).toLocaleString()}
                </span>
              </div>
              <span className="text-[10px] text-amber-600 mt-1 block">
                Due from couriers
              </span>
            </div>
          </div>

          {/* Courier Partner Comparison Cards / Matrix */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-600" />
                  <span>Courier Partner Breakdown & Performance Comparison</span>
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {selectedCourier !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCourier('all')}
                    className="text-xs font-bold text-sky-600 hover:text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Show All Couriers</span>
                  </button>
                )}
                <span className="text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1 rounded-xl">
                  {byCourierList.length} Couriers Active
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {byCourierList.map((c) => {
                const isSelected =
                  selectedCourier.toLowerCase() === c.courierName.toLowerCase();
                return (
                  <div
                    key={c.courierName}
                    onClick={() =>
                      setSelectedCourier(
                        isSelected ? 'all' : c.courierName
                      )
                    }
                    className={`bg-white rounded-2xl p-4.5 border transition-all cursor-pointer shadow-xs hover:shadow-md relative overflow-hidden ${
                      isSelected
                        ? 'border-sky-500 ring-2 ring-sky-400/20 bg-sky-50/20'
                        : 'border-slate-200/80 hover:border-sky-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 text-white flex items-center justify-center font-black text-xs shadow-xs">
                          {c.courierName.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-sm text-slate-900">
                            {c.courierName}
                          </h4>
                          <span className="text-[11px] text-slate-500">
                            {c.totalOrders} shipments routed
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className={`text-xs font-black px-2 py-0.5 rounded-full border ${
                            c.successRate >= 90
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : c.successRate >= 70
                                ? 'bg-sky-50 text-sky-700 border-sky-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {c.successRate}% Success
                        </span>
                      </div>
                    </div>

                    {/* Performance Metrics Grid */}
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-center">
                      <div className="bg-slate-50 p-2 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">
                          Delivered
                        </span>
                        <span className="text-sm font-black text-emerald-600">
                          {c.deliveredCount}
                        </span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">
                          In-Transit
                        </span>
                        <span className="text-sm font-black text-sky-600">
                          {c.inTransitCount}
                        </span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">
                          Return/Fail
                        </span>
                        <span className="text-sm font-black text-rose-500">
                          {c.returnedCount}
                        </span>
                      </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="mt-3.5 space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span>Total Parcel Value:</span>
                        <span className="font-bold text-slate-900">
                          ৳{Number(c.totalValueBDT).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>COD Collected / Settled:</span>
                        <span className="font-bold text-teal-600">
                          ৳{Number(c.codSettledBDT).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Unremitted COD:</span>
                        <span className="font-bold text-amber-600">
                          ৳{Number(c.codPendingBDT).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Est. Shipping Charges:</span>
                        <span className="font-bold text-slate-500">
                          ৳{Number(c.estimatedShippingFeeBDT).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 text-center">
                      <span className="text-[11px] font-bold text-sky-600 hover:text-sky-700">
                        {isSelected ? '✓ Showing This Courier (Click to Reset)' : 'Click to Filter by this Courier →'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily Timeline Table (For Monthly/Custom periods) */}
          {dailyTimeline.length > 1 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-sky-600" />
                <span>Day-by-Day Dispatch Timeline</span>
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Total Shipments</th>
                      <th className="py-2.5 px-3">Delivered</th>
                      <th className="py-2.5 px-3">In-Transit</th>
                      <th className="py-2.5 px-3">Returned</th>
                      <th className="py-2.5 px-3">Total Value</th>
                      <th className="py-2.5 px-3">COD Collected</th>
                      <th className="py-2.5 px-3">Couriers Used</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {dailyTimeline.map((d: any) => (
                      <tr key={d.date} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          {d.date}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-sky-700">
                          {d.totalOrders}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-emerald-600">
                          {d.deliveredCount}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-indigo-600">
                          {d.inTransitCount}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-rose-500">
                          {d.returnedCount}
                        </td>
                        <td className="py-2.5 px-3 font-mono">
                          ৳{Number(d.totalValueBDT).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-teal-600">
                          ৳{Number(d.codCollectedBDT).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex gap-1 flex-wrap">
                            {Object.entries(d.couriers || {}).map(([cName, count]: any) => (
                              <span
                                key={cName}
                                className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold"
                              >
                                {cName}: {count}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Detailed Parcels & Orders Audit Table - Clean Header without subheading */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-sky-600" />
                  <span>Parcel Dispatch Log & Waybill Audit ({filteredOrders.length} records)</span>
                </h3>
              </div>

              {/* Search bar */}
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search Order, Tracking, Customer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                    <th className="py-3 px-3">Order ID</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Destination</th>
                    <th className="py-3 px-3">Courier Partner</th>
                    <th className="py-3 px-3">Tracking Number</th>
                    <th className="py-3 px-3">Order Total</th>
                    <th className="py-3 px-3">Payment</th>
                    <th className="py-3 px-3">COD Settlement</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-slate-400">
                        No orders or parcels found for the selected period and courier filter.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o: any) => {
                      const isDelivered =
                        o.status === 'Delivered' ||
                        o.courierStatus === 'delivered' ||
                        o.courierStatus === 'delivered_and_collected';
                      const isShipped =
                        o.status === 'Shipped' ||
                        (o.courierStatus && o.courierStatus.includes('in_transit'));

                      return (
                        <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3 font-mono font-bold text-sky-700">
                            {o.id}
                          </td>
                          <td className="py-3 px-3 text-slate-500">
                            {new Date(o.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-slate-900 block">
                              {o.customerName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {o.customerPhone}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-slate-800 block">{o.city}</span>
                            <span className="text-[10px] text-slate-400">{o.area}</span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-bold">
                              <Truck className="w-3 h-3 text-sky-600" />
                              {o.courierName}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono">
                            {o.trackingNumber ? (
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900">
                                  {o.trackingNumber}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(o.trackingNumber)}
                                  className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                                  title="Copy tracking code"
                                >
                                  {copiedTracking === o.trackingNumber ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Not Assigned</span>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-900">
                            ৳{Number(o.total).toLocaleString()}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                o.paymentMethod === 'Cash on delivery'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {o.paymentMethod}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            {o.paymentMethod === 'Cash on delivery' ? (
                              o.codSettled ? (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                  ✓ Settled
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                  Pending COD
                                </span>
                              )
                            ) : (
                              <span className="text-[10px] text-slate-400">Prepaid</span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                                isDelivered
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : isShipped
                                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {onTrackOrder && o.trackingNumber && (
                                <button
                                  type="button"
                                  onClick={() => onTrackOrder(o.id)}
                                  className="p-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors cursor-pointer"
                                  title="Track Live Courier Timeline"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onPrintWaybill && (
                                <button
                                  type="button"
                                  onClick={() => onPrintWaybill(o.id)}
                                  className="p-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                                  title="Print Waybill / Shipping Label"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              )}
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

        {/* Modal Footer */}
        <div className="p-4 bg-slate-100/80 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs flex-shrink-0">
          <div className="flex items-center gap-2 text-slate-500">
            <ShieldCheck className="w-4 h-4 text-sky-600" />
            <span>
              Report generated from Reneoo Logistics Engine & Database records.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Manifest</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
