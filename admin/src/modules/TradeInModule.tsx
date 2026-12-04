import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  MapPin,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  Tag,
  Ticket,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { ExchangeTicket } from '../data';
import { AdminApi } from '../api';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';

export interface TradeInAppraisal {
  id: string;
  appraisalNumber: string;
  customerName: string;
  customerPhone: string;
  deviceCategory: string;
  modelName: string;
  serialNumberOrImei?: string | null;
  storage: string;
  screenCondition: 'mint' | 'minor_scratches' | 'deep_scratches' | 'cracked';
  batteryHealthPercent: number;
  bodyCondition: 'mint' | 'light_wear' | 'dents_scuffs' | 'bent';
  icloudUnlocked: boolean;
  genuinePartsStatus: 'all_original' | 'battery_replaced' | 'screen_replaced' | 'unknown';
  boxAndAccessories: 'full_box_and_cable' | 'cable_only' | 'device_only';
  systemSuggestedValueBDT: number;
  staffAdjustedValueBDT: number;
  status: string;
  payoutMode: string;
  voucherCode?: string | null;
  inspectedBy: string;
  createdAt: string;
}

export interface TradeInModelItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  kind?: string;
  basePrice: number;
  variants: Array<{ label: string; add: number }>;
  isActive?: boolean;
  updatedAt?: string;
}

interface TradeInModuleProps {
  exchange: ExchangeTicket[];
  appraisals: TradeInAppraisal[];
  tradeInModels: TradeInModelItem[];
  lastSyncedAt: string | null;
  onSync: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
  currentRoleLabel?: string;
}

const EXCHANGE_STATUSES: ExchangeTicket['status'][] = [
  'Submitted',
  'Device Received',
  'Lab Inspected',
  'Approved',
  'Payout Complete',
  'Rejected',
];

const EXCHANGE_STATUS_STYLE: Record<string, string> = {
  Submitted: 'bg-sky-500/15 text-sky-700 border-sky-200',
  'Device Received': 'bg-indigo-500/15 text-indigo-700 border-indigo-200',
  'Lab Inspected': 'bg-amber-500/15 text-amber-700 border-amber-200',
  Approved: 'bg-emerald-500/15 text-emerald-700 border-emerald-200',
  'Payout Complete': 'bg-emerald-600/20 text-emerald-800 border-emerald-300',
  Rejected: 'bg-rose-500/15 text-rose-700 border-rose-200',
};

const APPRAISAL_STATUS_STYLE: Record<string, string> = {
  accepted: 'bg-emerald-500/15 text-emerald-700 border-emerald-200',
  redeemed: 'bg-sky-500/15 text-sky-700 border-sky-200',
  rejected: 'bg-rose-500/15 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-500/15 text-slate-600 border-slate-200',
};

function getBenchmarkMSRP(modelName: string, storage: string, catalog: TradeInModelItem[]): number {
  const m = modelName.toLowerCase().trim();
  const match = catalog.find(
    (item) =>
      item.isActive !== false &&
      (item.name.toLowerCase() === m || m.includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(m)),
  );
  if (match) {
    const sNorm = storage.toLowerCase().replace(/\s+/g, '');
    const variant = (match.variants || []).find(
      (v) => (v.label || '').toLowerCase().replace(/\s+/g, '') === sNorm,
    );
    return Number(match.basePrice || 45000) + Number(variant?.add || 0);
  }
  if (m.includes('15 pro max')) return 135000;
  if (m.includes('15 pro')) return 112000;
  if (m.includes('15')) return 85000;
  if (m.includes('14 pro max')) return 98000;
  if (m.includes('14 pro')) return 82000;
  if (m.includes('14')) return 65000;
  if (m.includes('13 pro max')) return 75000;
  if (m.includes('13')) return 50000;
  if (m.includes('macbook pro')) return 140000;
  if (m.includes('macbook air')) return 95000;
  if (m.includes('ipad pro')) return 80000;
  if (m.includes('watch')) return 32000;
  return 45000;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const TradeInModule: React.FC<TradeInModuleProps> = ({
  exchange,
  appraisals,
  tradeInModels,
  lastSyncedAt,
  onSync,
  onToast,
  currentRoleLabel = 'Admin Lead',
}) => {
  const [subTab, setSubTab] = useState<'exchange' | 'appraisals' | 'catalog'>('exchange');
  const [syncing, setSyncing] = useState(false);

  // Queue filters
  const [exchangeSearch, setExchangeSearch] = useState('');
  const [exchangeStatusFilter, setExchangeStatusFilter] = useState<string>('ALL');
  const [appraisalSearch, setAppraisalSearch] = useState('');
  const [appraisalStatusFilter, setAppraisalStatusFilter] = useState<string>('ALL');
  const [catalogSearch, setCatalogSearch] = useState('');

  // Exchange Update Modal
  const [editingExchange, setEditingExchange] = useState<ExchangeTicket | null>(null);
  const [exStatusDraft, setExStatusDraft] = useState<string>('Submitted');
  const [exPayoutDraft, setExPayoutDraft] = useState<string>('');
  const [exAccountDraft, setExAccountDraft] = useState<string>('');
  const [savingExchange, setSavingExchange] = useState(false);

  // Appraisal Update Modal
  const [editingAppraisal, setEditingAppraisal] = useState<TradeInAppraisal | null>(null);
  const [apStatusDraft, setApStatusDraft] = useState<string>('accepted');
  const [apValueDraft, setApValueDraft] = useState<string>('');
  const [apPayoutModeDraft, setApPayoutModeDraft] = useState<string>('store_credit_voucher');
  const [savingAppraisalEdit, setSavingAppraisalEdit] = useState(false);

  // 6-Point Appraisal Modal
  const [showAppraisalModal, setShowAppraisalModal] = useState(false);
  const [submittingAppraisal, setSubmittingAppraisal] = useState(false);
  const [appForm, setAppForm] = useState({
    customerName: '',
    customerPhone: '',
    deviceCategory: 'iphone',
    modelName: tradeInModels[0]?.name || 'iPhone 15 Pro Max',
    serialNumberOrImei: '',
    storage: tradeInModels[0]?.variants?.[0]?.label || '256 GB',
    screenCondition: 'mint' as 'mint' | 'minor_scratches' | 'deep_scratches' | 'cracked',
    batteryHealthPercent: 92,
    bodyCondition: 'mint' as 'mint' | 'light_wear' | 'dents_scuffs' | 'bent',
    icloudUnlocked: true,
    genuinePartsStatus: 'all_original' as 'all_original' | 'battery_replaced' | 'screen_replaced' | 'unknown',
    boxAndAccessories: 'full_box_and_cable' as 'full_box_and_cable' | 'cable_only' | 'device_only',
    staffAdjustedValueBDT: '',
    payoutMode: 'store_credit_voucher' as 'store_credit_voucher' | 'bkash' | 'cash',
    inspectedBy: currentRoleLabel,
  });

  // Buyback Catalog Modal
  const [showModelModal, setShowModelModal] = useState(false);
  const [savingModel, setSavingModel] = useState(false);
  const [modelForm, setModelForm] = useState<{
    id: string;
    name: string;
    brand: string;
    category: string;
    kind: string;
    basePrice: string;
    isActive: boolean;
    variants: Array<{ label: string; add: string }>;
  }>({
    id: '',
    name: '',
    brand: 'Apple',
    category: 'Phones',
    kind: 'phone',
    basePrice: '65000',
    isActive: true,
    variants: [
      { label: '128 GB', add: '0' },
      { label: '256 GB', add: '8000' },
    ],
  });

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await onSync();
      onToast('Trade-in desk synced with PostgreSQL', 'success');
    } catch (err: any) {
      onToast(err?.message || 'Sync failed', 'error');
    } finally {
      setSyncing(false);
    }
  };

  // KPI metrics
  const kpis = useMemo(() => {
    const pendingExchange = exchange.filter((e) => !['Payout Complete', 'Rejected'].includes(e.status)).length;
    const acceptedAppraisals = appraisals.filter((a) => a.status === 'accepted' || a.status === 'redeemed');
    const activeVouchers = appraisals.filter((a) => Boolean(a.voucherCode) && a.status === 'accepted');
    const voucherTotalBDT = activeVouchers.reduce((sum, a) => sum + Number(a.staffAdjustedValueBDT || 0), 0);
    const totalPayoutBDT =
      exchange
        .filter((e) => e.status === 'Approved' || e.status === 'Payout Complete')
        .reduce((sum, e) => sum + Number(e.finalPayoutAmount ?? e.estimatedValue ?? 0), 0) +
      acceptedAppraisals.reduce((sum, a) => sum + Number(a.staffAdjustedValueBDT || 0), 0);
    const activeCatalogCount = tradeInModels.filter((m) => m.isActive !== false).length;

    return {
      totalExchange: exchange.length,
      pendingExchange,
      totalAppraisals: appraisals.length,
      acceptedCount: acceptedAppraisals.length,
      activeVoucherCount: activeVouchers.length,
      voucherTotalBDT,
      totalPayoutBDT,
      activeCatalogCount,
    };
  }, [exchange, appraisals, tradeInModels]);

  // Filtered lists
  const filteredExchange = useMemo(() => {
    const q = exchangeSearch.trim().toLowerCase();
    return exchange.filter((ex) => {
      if (exchangeStatusFilter !== 'ALL' && ex.status !== exchangeStatusFilter) return false;
      if (!q) return true;
      return (
        ex.deviceModel.toLowerCase().includes(q) ||
        ex.deviceBrand.toLowerCase().includes(q) ||
        ex.customerName.toLowerCase().includes(q) ||
        ex.customerPhone.toLowerCase().includes(q) ||
        ex.id.toLowerCase().includes(q) ||
        (ex.pickupAddress || '').toLowerCase().includes(q)
      );
    });
  }, [exchange, exchangeSearch, exchangeStatusFilter]);

  const filteredAppraisals = useMemo(() => {
    const q = appraisalSearch.trim().toLowerCase();
    return appraisals.filter((ap) => {
      if (appraisalStatusFilter !== 'ALL' && ap.status !== appraisalStatusFilter) return false;
      if (!q) return true;
      return (
        ap.appraisalNumber.toLowerCase().includes(q) ||
        ap.modelName.toLowerCase().includes(q) ||
        ap.customerName.toLowerCase().includes(q) ||
        ap.customerPhone.toLowerCase().includes(q) ||
        (ap.voucherCode || '').toLowerCase().includes(q) ||
        (ap.serialNumberOrImei || '').toLowerCase().includes(q)
      );
    });
  }, [appraisals, appraisalSearch, appraisalStatusFilter]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return tradeInModels.filter((m) => {
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [tradeInModels, catalogSearch]);

  // Live 6-point preview calculation matching backend multipliers
  const livePreview = useMemo(() => {
    const baseMSRP = getBenchmarkMSRP(appForm.modelName, appForm.storage, tradeInModels);
    const screenMult =
      appForm.screenCondition === 'minor_scratches'
        ? 0.92
        : appForm.screenCondition === 'deep_scratches'
          ? 0.78
          : appForm.screenCondition === 'cracked'
            ? 0.45
            : 1.0;
    const batteryMult =
      appForm.batteryHealthPercent >= 90
        ? 1.0
        : appForm.batteryHealthPercent >= 85
          ? 0.94
          : appForm.batteryHealthPercent >= 80
            ? 0.88
            : 0.75;
    const bodyMult =
      appForm.bodyCondition === 'light_wear'
        ? 0.94
        : appForm.bodyCondition === 'dents_scuffs'
          ? 0.8
          : appForm.bodyCondition === 'bent'
            ? 0.4
            : 1.0;
    const icloudMult = appForm.icloudUnlocked ? 1.0 : 0.0;
    const partsMult =
      appForm.genuinePartsStatus === 'battery_replaced'
        ? 0.92
        : appForm.genuinePartsStatus === 'screen_replaced'
          ? 0.85
          : appForm.genuinePartsStatus === 'unknown'
            ? 0.78
            : 1.0;
    const accMult =
      appForm.boxAndAccessories === 'full_box_and_cable'
        ? 1.05
        : appForm.boxAndAccessories === 'cable_only'
          ? 1.0
          : 0.95;

    const suggested = Math.round(baseMSRP * screenMult * batteryMult * bodyMult * icloudMult * partsMult * accMult);
    return {
      baseMSRP,
      screenMult,
      batteryMult,
      bodyMult,
      icloudMult,
      partsMult,
      accMult,
      suggested,
    };
  }, [appForm, tradeInModels]);

  // Handlers
  const openEditExchange = (ex: ExchangeTicket) => {
    setEditingExchange(ex);
    setExStatusDraft(ex.status);
    setExPayoutDraft(String(ex.finalPayoutAmount ?? ex.estimatedValue ?? 0));
    setExAccountDraft(ex.payoutAccount || '');
  };

  const handleSaveExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExchange) return;
    setSavingExchange(true);
    try {
      const parsedAmount = Number(exPayoutDraft);
      await AdminApi.updateExchange(
        editingExchange.id,
        exStatusDraft,
        Number.isFinite(parsedAmount) && parsedAmount >= 0 ? Math.round(parsedAmount) : undefined,
        exAccountDraft.trim() || undefined,
      );
      onToast(`Updated exchange #${editingExchange.id} to ${exStatusDraft}`, 'success');
      setEditingExchange(null);
      await onSync();
    } catch (err: any) {
      onToast(err?.message || 'Failed to update exchange request', 'error');
    } finally {
      setSavingExchange(false);
    }
  };

  const handleQuickExchangeStatus = async (ex: ExchangeTicket, nextStatus: ExchangeTicket['status']) => {
    try {
      await AdminApi.updateExchange(ex.id, nextStatus, ex.finalPayoutAmount ?? ex.estimatedValue);
      onToast(`${ex.deviceModel} marked as ${nextStatus}`, 'success');
      await onSync();
    } catch (err: any) {
      onToast(err?.message || 'Failed to update status', 'error');
    }
  };

  const handleDeleteExchange = async (ex: ExchangeTicket) => {
    if (!window.confirm(`Delete exchange request #${ex.id} (${ex.deviceModel})?`)) return;
    try {
      await AdminApi.deleteExchange(ex.id);
      onToast(`Exchange #${ex.id} deleted`, 'success');
      await onSync();
    } catch (err: any) {
      onToast(err?.message || 'Failed to delete exchange request', 'error');
    }
  };

  const handleSubmitAppraisal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appForm.customerName.trim() || !appForm.customerPhone.trim() || !appForm.modelName.trim()) {
      onToast('Customer name, phone, and model name are required', 'error');
      return;
    }
    setSubmittingAppraisal(true);
    try {
      const overrideVal = Number(appForm.staffAdjustedValueBDT);
      const res = await AdminApi.appraiseTradeIn({
        customerName: appForm.customerName.trim(),
        customerPhone: appForm.customerPhone.trim(),
        deviceCategory: appForm.deviceCategory,
        modelName: appForm.modelName.trim(),
        serialNumberOrImei: appForm.serialNumberOrImei.trim() || undefined,
        storage: appForm.storage.trim() || '128 GB',
        screenCondition: appForm.screenCondition,
        batteryHealthPercent: Number(appForm.batteryHealthPercent),
        bodyCondition: appForm.bodyCondition,
        icloudUnlocked: appForm.icloudUnlocked,
        genuinePartsStatus: appForm.genuinePartsStatus,
        boxAndAccessories: appForm.boxAndAccessories,
        staffAdjustedValueBDT:
          appForm.staffAdjustedValueBDT !== '' && Number.isFinite(overrideVal) && overrideVal > 0
            ? Math.round(overrideVal)
            : undefined,
        payoutMode: appForm.payoutMode,
        inspectedBy: appForm.inspectedBy.trim() || currentRoleLabel,
      });
      const code = res?.appraisal?.voucherCode;
      const num = res?.appraisal?.appraisalNumber || 'Appraisal';
      onToast(
        code ? `${num} saved! Voucher issued: ${code}` : `${num} saved (${res?.appraisal?.status || 'done'})`,
        'success',
      );
      setShowAppraisalModal(false);
      setAppForm((prev) => ({
        ...prev,
        customerName: '',
        customerPhone: '',
        serialNumberOrImei: '',
        staffAdjustedValueBDT: '',
      }));
      await onSync();
      setSubTab('appraisals');
    } catch (err: any) {
      onToast(err?.message || 'Failed to submit 6-point appraisal', 'error');
    } finally {
      setSubmittingAppraisal(false);
    }
  };

  const handleUpdateAppraisalStatus = async (ap: TradeInAppraisal, nextStatus: string) => {
    try {
      await AdminApi.updateTradeInAppraisal(ap.id, { status: nextStatus });
      onToast(`Appraisal ${ap.appraisalNumber} marked ${nextStatus}`, 'success');
      await onSync();
    } catch (err: any) {
      onToast(err?.message || 'Failed to update appraisal', 'error');
    }
  };

  const openEditAppraisal = (ap: TradeInAppraisal) => {
    setEditingAppraisal(ap);
    setApStatusDraft(ap.status);
    setApValueDraft(String(ap.staffAdjustedValueBDT ?? ap.systemSuggestedValueBDT ?? 0));
    setApPayoutModeDraft(ap.payoutMode || 'store_credit_voucher');
  };

  const handleSaveAppraisalEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppraisal) return;
    setSavingAppraisalEdit(true);
    try {
      const parsedVal = Number(apValueDraft);
      await AdminApi.updateTradeInAppraisal(editingAppraisal.id, {
        status: apStatusDraft,
        staffAdjustedValueBDT: Number.isFinite(parsedVal) && parsedVal >= 0 ? Math.round(parsedVal) : undefined,
        payoutMode: apPayoutModeDraft,
      });
      onToast(`Updated appraisal ${editingAppraisal.appraisalNumber}`, 'success');
      setEditingAppraisal(null);
      await onSync();
    } catch (err: any) {
      onToast(err?.message || 'Failed to update appraisal', 'error');
    } finally {
      setSavingAppraisalEdit(false);
    }
  };

  const openAddModelModal = () => {
    setModelForm({
      id: `m-${Date.now().toString(36)}`,
      name: '',
      brand: 'Apple',
      category: 'Phones',
      kind: 'phone',
      basePrice: '65000',
      isActive: true,
      variants: [
        { label: '128 GB', add: '0' },
        { label: '256 GB', add: '8000' },
      ],
    });
    setShowModelModal(true);
  };

  const openEditModelModal = (m: TradeInModelItem) => {
    setModelForm({
      id: m.id,
      name: m.name,
      brand: m.brand || 'Apple',
      category: m.category || 'Phones',
      kind: m.kind || 'phone',
      basePrice: String(m.basePrice || 0),
      isActive: m.isActive !== false,
      variants:
        Array.isArray(m.variants) && m.variants.length > 0
          ? m.variants.map((v) => ({ label: String(v.label || ''), add: String(v.add || 0) }))
          : [{ label: 'Standard', add: '0' }],
    });
    setShowModelModal(true);
  };

  const handleSaveModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelForm.name.trim()) {
      onToast('Model name is required', 'error');
      return;
    }
    setSavingModel(true);
    try {
      await AdminApi.upsertTradeInModel({
        id: modelForm.id.trim() || `m-${Date.now().toString(36)}`,
        name: modelForm.name.trim(),
        brand: modelForm.brand.trim() || 'Apple',
        category: modelForm.category.trim() || 'Phones',
        kind: modelForm.kind.trim() || 'phone',
        basePrice: Math.max(0, Math.round(Number(modelForm.basePrice) || 0)),
        isActive: modelForm.isActive,
        variants: modelForm.variants
          .filter((v) => v.label.trim() !== '')
          .map((v) => ({ label: v.label.trim(), add: Math.round(Number(v.add) || 0) })),
      });
      onToast(`Saved buyback model "${modelForm.name.trim()}"`, 'success');
      setShowModelModal(false);
      await onSync();
    } catch (err: any) {
      onToast(err?.message || 'Failed to save buyback model', 'error');
    } finally {
      setSavingModel(false);
    }
  };

  const handleDeleteModel = async (m: TradeInModelItem) => {
    if (!window.confirm(`Remove "${m.name}" from the Buyback Catalog?`)) return;
    try {
      await AdminApi.deleteTradeInModel(m.id);
      onToast(`Deleted "${m.name}"`, 'success');
      await onSync();
    } catch (err: any) {
      onToast(err?.message || 'Failed to delete model', 'error');
    }
  };

  const handleDeleteAppraisal = async (ap: TradeInAppraisal) => {
    if (!window.confirm(`Delete appraisal #${ap.appraisalNumber} for ${ap.customerName}?`)) return;
    try {
      await AdminApi.deleteTradeInAppraisal(ap.id);
      onToast(`Deleted appraisal #${ap.appraisalNumber}`, 'success');
      await onSync();
    } catch (err: any) {
      onToast(err?.message || 'Failed to delete appraisal', 'error');
    }
  };

  const printValuationCertificate = (opts: {
    refNumber: string;
    title: string;
    customerName: string;
    customerPhone: string;
    deviceLabel: string;
    serialOrStorage: string;
    payoutLabel: string;
    amountBDT: number;
    status: string;
    voucherCode?: string | null;
    inspector?: string;
    checklistRows: Array<[string, string]>;
  }) => {
    const rowsHtml = opts.checklistRows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;">${escapeHtmlText(k)}</td><td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;text-align:right;">${escapeHtmlText(v)}</td></tr>`,
      )
      .join('');

    const fullDoc = `<!doctype html>
<html>
<head>
  <title>Reneoo Valuation Certificate — ${escapeHtmlText(opts.refNumber)}</title>
  <style>
    @page { margin: 12mm; size: auto; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; background: #fff; margin: 0; }
    .card { max-width: 720px; margin: 0 auto; border: 1.5px solid #cbd5e1; border-radius: 16px; padding: 28px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0284c7; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 20px; font-weight: 900; color: #0c4a6e; letter-spacing: -0.02em; }
    .sub { font-size: 11px; color: #64748b; margin-top: 4px; font-weight: 600; text-transform: uppercase; }
    .badge { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 800; text-transform: uppercase; }
    .amount-box { background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 12px; padding: 16px 20px; margin: 20px 0; display: flex; justify-content: space-between; align-items: center; }
    .voucher { background: #ecfdf5; border: 1.5px dashed #10b981; color: #047857; padding: 12px 16px; border-radius: 10px; font-family: monospace; font-size: 15px; font-weight: 800; text-align: center; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
    .footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div style="display: flex; align-items: center; gap: 14px;">
        <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height: 36px; object-fit: contain;" />
        <div>
          <div class="brand">RENEOO VALUATION DESK</div>
          <div class="sub">${escapeHtmlText(opts.title)} • Dhaka Flagship Hub</div>
        </div>
      </div>
      <div style="text-align:right;">
        <div style="font-family:monospace;font-weight:800;font-size:14px;color:#0284c7;">${escapeHtmlText(opts.refNumber)}</div>
        <div class="badge" style="margin-top:6px;">${escapeHtmlText(opts.status)}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:13px;margin-bottom:16px;background:#f8fafc;padding:14px;border-radius:12px;border:1px solid #e2e8f0;">
      <div>
        <div style="color:#64748b;font-size:11px;text-transform:uppercase;font-weight:700;">Customer</div>
        <div style="font-weight:800;margin-top:2px;">${escapeHtmlText(opts.customerName)}</div>
        <div style="color:#334155;font-family:monospace;">${escapeHtmlText(opts.customerPhone)}</div>
      </div>
      <div>
        <div style="color:#64748b;font-size:11px;text-transform:uppercase;font-weight:700;">Device</div>
        <div style="font-weight:800;margin-top:2px;">${escapeHtmlText(opts.deviceLabel)}</div>
        <div style="color:#334155;">${escapeHtmlText(opts.serialOrStorage)}</div>
      </div>
    </div>

    ${opts.voucherCode ? `<div class="voucher">STORE CREDIT VOUCHER: ${escapeHtmlText(opts.voucherCode)}</div>` : ''}

    <div class="amount-box">
      <div>
        <div style="font-size:11px;text-transform:uppercase;color:#0369a1;font-weight:700;">Approved Buyback Value</div>
        <div style="font-size:12px;color:#475569;margin-top:2px;">Payout Mode: ${escapeHtmlText(opts.payoutLabel)}</div>
      </div>
      <div style="font-size:26px;font-weight:900;color:#059669;">৳${Number(opts.amountBDT || 0).toLocaleString()}</div>
    </div>

    <table>${rowsHtml}</table>

    <div class="footer">
      <span>Inspected / Verified By: ${escapeHtmlText(opts.inspector || 'Reneoo Lab Desk')}</span>
      <span>Printed: ${new Date().toLocaleString()}</span>
    </div>
  </div>
</body>
</html>`;

    printHtmlDocument(fullDoc, (msg) => onToast(msg, 'error'));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-200 flex items-center justify-center text-sky-600">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-extrabold text-gradient-sky tracking-tight">
                Trade-in & Valuations Desk
              </h1>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleManualSync}
            disabled={syncing}
            className="px-4 py-2.5 rounded-xl bg-white/80 hover:bg-white border border-sky-200/80 text-xs font-bold text-[#0c4a6e] flex items-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Sync Live
          </button>
          <button
            type="button"
            onClick={() => setShowAppraisalModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#0a192f] hover:bg-[#112240] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            + New 6-Point Appraisal
          </button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64809c]">
            <span>Exchange Queue</span>
            <ArrowLeftRight className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-extrabold text-[#0c4a6e] mt-2">{kpis.totalExchange}</div>
          <div className="text-xs text-sky-600 font-semibold mt-1">{kpis.pendingExchange} Active / In Review</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64809c]">
            <span>Lab Appraisals</span>
            <ClipboardCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-extrabold text-[#0c4a6e] mt-2">{kpis.totalAppraisals}</div>
          <div className="text-xs text-emerald-600 font-semibold mt-1">{kpis.acceptedCount} Accepted / Redeemed</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64809c]">
            <span>Active Vouchers</span>
            <Ticket className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-[#0c4a6e] mt-2">{kpis.activeVoucherCount}</div>
          <div className="text-xs text-emerald-600 font-semibold mt-1">
            ৳{kpis.voucherTotalBDT.toLocaleString()} Credit
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64809c]">
            <span>Buyback Volume</span>
            <Wallet className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-[#0c4a6e] mt-2">
            ৳{kpis.totalPayoutBDT.toLocaleString()}
          </div>
          <div className="text-xs text-[#64809c] font-semibold mt-1">Approved & Paid</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64809c]">
            <span>Buyback Catalog</span>
            <Tag className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-[#0c4a6e] mt-2">{kpis.activeCatalogCount}</div>
          <div className="text-xs text-sky-600 font-semibold mt-1">{tradeInModels.length} Total SKUs</div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="glass-panel rounded-3xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('exchange')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                subTab === 'exchange'
                  ? 'bg-[#0a192f] text-white shadow-sm'
                  : 'bg-sky-50 text-[#33506e] hover:bg-sky-100'
              }`}
            >
              Customer Exchange Queue ({exchange.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('appraisals')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                subTab === 'appraisals'
                  ? 'bg-[#0a192f] text-white shadow-sm'
                  : 'bg-sky-50 text-[#33506e] hover:bg-sky-100'
              }`}
            >
              6-Point Lab Appraisals ({appraisals.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('catalog')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                subTab === 'catalog'
                  ? 'bg-[#0a192f] text-white shadow-sm'
                  : 'bg-sky-50 text-[#33506e] hover:bg-sky-100'
              }`}
            >
              Buyback Model Catalog ({tradeInModels.length})
            </button>
          </div>

          {subTab === 'catalog' && (
            <button
              type="button"
              onClick={openAddModelModal}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Buyback Model
            </button>
          )}
        </div>

        {/* SUB-TAB 1: CUSTOMER EXCHANGE QUEUE */}
        {subTab === 'exchange' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {['ALL', ...EXCHANGE_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setExchangeStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                      exchangeStatusFilter === st
                        ? 'bg-[#0a192f] text-white border-[#0a192f]'
                        : 'bg-white/70 text-[#33506e] border-sky-200/70 hover:bg-sky-50'
                    }`}
                  >
                    {st === 'ALL' ? `All (${exchange.length})` : st}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-3.5 h-3.5 text-[#64809c] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exchangeSearch}
                  onChange={(e) => setExchangeSearch(e.target.value)}
                  placeholder="Search model, customer, phone..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/80 border border-sky-200/80 text-xs text-[#0c4a6e] focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            {filteredExchange.length === 0 ? (
              <div className="text-center py-12 text-sm text-[#64809c] bg-sky-50/40 rounded-2xl border border-dashed border-sky-200">
                No customer exchange requests match your current filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filteredExchange.map((ex) => {
                  const answerEntries = Object.entries(ex.answers || {});
                  const finalAmount = ex.finalPayoutAmount ?? ex.estimatedValue;
                  return (
                    <div
                      key={ex.id}
                      className="rounded-3xl bg-white/80 border border-sky-100 p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-base font-extrabold text-[#0c4a6e]">{ex.deviceModel}</span>
                              <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-700 border border-sky-200">
                                {ex.mode}
                              </span>
                            </div>
                            <div className="text-xs text-[#64809c] mt-0.5">
                              {ex.deviceBrand} • {ex.deviceCategory} • <span className="font-mono">#{ex.id}</span>
                            </div>
                          </div>

                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${
                              EXCHANGE_STATUS_STYLE[ex.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {ex.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#33506e] bg-sky-50/60 rounded-2xl p-3 border border-sky-100/80">
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                            <span className="font-semibold truncate">{ex.customerName}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                            <span>{ex.customerPhone}</span>
                          </div>
                          {ex.pickupAddress && (
                            <div className="sm:col-span-2 flex items-start gap-1.5 text-[#33506e]">
                              <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                              <span>{ex.pickupAddress}</span>
                            </div>
                          )}
                        </div>

                        {answerEntries.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {answerEntries.map(([k, v]) => (
                              <span
                                key={k}
                                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-[#33506e] border border-slate-200/80"
                              >
                                <span className="font-semibold text-[#64809c]">{k}:</span>{' '}
                                <span className="font-bold text-[#0c4a6e]">{String(v)}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div>
                            <div className="text-[11px] text-[#64809c] font-semibold">
                              Estimated: ৳{Number(ex.estimatedValue || 0).toLocaleString()} • Payout:{' '}
                              <span className="uppercase font-bold text-[#0c4a6e]">{ex.payoutMethod}</span>
                              {ex.payoutAccount ? ` (${ex.payoutAccount})` : ''}
                            </div>
                            <div className="text-lg font-extrabold text-emerald-600">
                              {ex.finalPayoutAmount ? 'Final Payout: ' : 'Appraisal: '}৳
                              {Number(finalAmount || 0).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-sky-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ex.status === 'Submitted' && (
                            <button
                              type="button"
                              onClick={() => handleQuickExchangeStatus(ex, 'Device Received')}
                              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                            >
                              Mark Received
                            </button>
                          )}
                          {ex.status === 'Device Received' && (
                            <button
                              type="button"
                              onClick={() => handleQuickExchangeStatus(ex, 'Lab Inspected')}
                              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer"
                            >
                              Mark Inspected
                            </button>
                          )}
                          {['Submitted', 'Device Received', 'Lab Inspected'].includes(ex.status) && (
                            <button
                              type="button"
                              onClick={() => handleQuickExchangeStatus(ex, 'Approved')}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {ex.status === 'Approved' && (
                            <button
                              type="button"
                              onClick={() => handleQuickExchangeStatus(ex, 'Payout Complete')}
                              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
                            >
                              Complete Payout
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditExchange(ex)}
                            className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0c4a6e] border border-sky-200 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              printValuationCertificate({
                                refNumber: `#${ex.id}`,
                                title: `Storefront ${ex.mode === 'exchange' ? 'Trade-In Exchange' : 'Direct Buyback'}`,
                                customerName: ex.customerName,
                                customerPhone: ex.customerPhone,
                                deviceLabel: `${ex.deviceBrand} ${ex.deviceModel}`,
                                serialOrStorage: `${ex.deviceCategory}${ex.pickupAddress ? ` • ${ex.pickupAddress}` : ''}`,
                                payoutLabel: `${ex.payoutMethod.toUpperCase()}${ex.payoutAccount ? ` (${ex.payoutAccount})` : ''}`,
                                amountBDT: Number(finalAmount || 0),
                                status: ex.status,
                                checklistRows: [
                                  ['Estimated Quote', `৳${Number(ex.estimatedValue || 0).toLocaleString()}`],
                                  ['Final Approved Payout', `৳${Number(finalAmount || 0).toLocaleString()}`],
                                  ...answerEntries.map(([k, v]) => [k, String(v)] as [string, string]),
                                ],
                              })
                            }
                            className="px-3 py-1.5 rounded-xl bg-[#0a192f] hover:bg-[#112240] text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" /> PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExchange(ex)}
                            title="Delete request"
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 2: 6-POINT LAB APPRAISALS */}
        {subTab === 'appraisals' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {['ALL', 'accepted', 'redeemed', 'rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAppraisalStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border capitalize transition cursor-pointer ${
                      appraisalStatusFilter === st
                        ? 'bg-[#0a192f] text-white border-[#0a192f]'
                        : 'bg-white/70 text-[#33506e] border-sky-200/70 hover:bg-sky-50'
                    }`}
                  >
                    {st === 'ALL' ? `All (${appraisals.length})` : st}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-3.5 h-3.5 text-[#64809c] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={appraisalSearch}
                  onChange={(e) => setAppraisalSearch(e.target.value)}
                  placeholder="Search TRD#, voucher, IMEI, customer..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/80 border border-sky-200/80 text-xs text-[#0c4a6e] focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            {filteredAppraisals.length === 0 ? (
              <div className="text-center py-12 text-sm text-[#64809c] bg-sky-50/40 rounded-2xl border border-dashed border-sky-200">
                No 6-point appraisals found. Click "+ New 6-Point Appraisal" to inspect a walk-in device.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filteredAppraisals.map((ap) => (
                  <div
                    key={ap.id}
                    className="rounded-3xl bg-white/80 border border-sky-100 p-6 flex flex-col justify-between shadow-sm"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-base font-extrabold text-[#0c4a6e]">{ap.modelName}</span>
                            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-700 border border-sky-200">
                              {ap.appraisalNumber}
                            </span>
                          </div>
                          <div className="text-xs text-[#64809c] mt-0.5">
                            {ap.storage} • {ap.deviceCategory.toUpperCase()}
                            {ap.serialNumberOrImei ? ` • S/N: ${ap.serialNumberOrImei}` : ''}
                          </div>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${
                            APPRAISAL_STATUS_STYLE[ap.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {ap.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#33506e] bg-sky-50/60 rounded-2xl p-3 border border-sky-100">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <User className="w-3.5 h-3.5 text-sky-600" /> {ap.customerName}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-sky-600" /> {ap.customerPhone}
                        </span>
                        <span className="text-[#64809c] ml-auto">Inspector: {ap.inspectedBy}</span>
                      </div>

                      {/* 6-Point Badges */}
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-[#33506e]">
                          Screen: {ap.screenCondition.replace(/_/g, ' ')}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-[#33506e]">
                          Battery: {ap.batteryHealthPercent}%
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-[#33506e]">
                          Body: {ap.bodyCondition.replace(/_/g, ' ')}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-lg font-bold ${
                            ap.icloudUnlocked ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          iCloud: {ap.icloudUnlocked ? 'Unlocked' : 'LOCKED'}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-[#33506e]">
                          Parts: {ap.genuinePartsStatus.replace(/_/g, ' ')}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-[#33506e]">
                          Box: {ap.boxAndAccessories.replace(/_/g, ' ')}
                        </span>
                      </div>

                      {ap.voucherCode && (
                        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                          <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                            <Ticket className="w-3.5 h-3.5" /> Store Credit Voucher
                          </span>
                          <span className="font-mono font-extrabold text-emerald-700">{ap.voucherCode}</span>
                        </div>
                      )}

                      <div className="flex items-baseline justify-between pt-1">
                        <span className="text-xs text-[#64809c]">
                          System Quote: ৳{Number(ap.systemSuggestedValueBDT || 0).toLocaleString()} • Mode:{' '}
                          <span className="font-bold text-[#0c4a6e]">{ap.payoutMode.replace(/_/g, ' ')}</span>
                        </span>
                        <span className="text-lg font-extrabold text-emerald-600">
                          ৳{Number(ap.staffAdjustedValueBDT || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-sky-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {ap.status === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateAppraisalStatus(ap, 'redeemed')}
                            className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" /> Mark Redeemed
                          </button>
                        )}
                        {ap.status === 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateAppraisalStatus(ap, 'accepted')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {ap.status !== 'rejected' && ap.status !== 'redeemed' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateAppraisalStatus(ap, 'rejected')}
                            className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditAppraisal(ap)}
                          className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0c4a6e] border border-sky-200 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAppraisal(ap)}
                          className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold transition cursor-pointer"
                          title={`Delete appraisal #${ap.appraisalNumber}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          printValuationCertificate({
                            refNumber: ap.appraisalNumber,
                            title: '6-Point Lab Valuation Certificate',
                            customerName: ap.customerName,
                            customerPhone: ap.customerPhone,
                            deviceLabel: ap.modelName,
                            serialOrStorage: `${ap.storage}${ap.serialNumberOrImei ? ` • S/N: ${ap.serialNumberOrImei}` : ''}`,
                            payoutLabel: ap.payoutMode.replace(/_/g, ' ').toUpperCase(),
                            amountBDT: Number(ap.staffAdjustedValueBDT || 0),
                            status: ap.status.toUpperCase(),
                            voucherCode: ap.voucherCode,
                            inspector: ap.inspectedBy,
                            checklistRows: [
                              ['1. Screen Condition', ap.screenCondition.replace(/_/g, ' ')],
                              ['2. Battery Health', `${ap.batteryHealthPercent}%`],
                              ['3. Body & Frame', ap.bodyCondition.replace(/_/g, ' ')],
                              ['4. iCloud / Find My Lock', ap.icloudUnlocked ? 'Unlocked (Passed)' : 'LOCKED (Failed)'],
                              ['5. Genuine Parts', ap.genuinePartsStatus.replace(/_/g, ' ')],
                              ['6. Box & Accessories', ap.boxAndAccessories.replace(/_/g, ' ')],
                              ['System Suggested Value', `৳${Number(ap.systemSuggestedValueBDT || 0).toLocaleString()}`],
                              ['Final Approved Value', `৳${Number(ap.staffAdjustedValueBDT || 0).toLocaleString()}`],
                            ],
                          })
                        }
                        className="px-3 py-1.5 rounded-xl bg-[#0a192f] hover:bg-[#112240] text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print Certificate
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 3: BUYBACK MODEL CATALOG */}
        {subTab === 'catalog' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-bold text-[#0c4a6e]">
                Buyback Model Catalog ({filteredCatalog.length})
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-[#64809c] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Search model, brand, category..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/80 border border-sky-200/80 text-xs text-[#0c4a6e] focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-sky-100 bg-white/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-sky-50/80 text-[#64809c] uppercase text-[11px] font-bold">
                  <tr>
                    <th className="px-4 py-3">Device Model</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Base Buyback Price</th>
                    <th className="px-4 py-3">Storage / Variant Tiers</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100/80">
                  {filteredCatalog.map((m) => (
                    <tr key={m.id} className="hover:bg-sky-50/40 transition">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#0c4a6e] flex items-center gap-2">
                          <Smartphone className="w-3.5 h-3.5 text-sky-500" />
                          {m.name}
                        </div>
                        <div className="text-[11px] text-[#64809c]">{m.brand}</div>
                      </td>
                      <td className="px-4 py-3 text-[#33506e] font-semibold">{m.category}</td>
                      <td className="px-4 py-3 font-extrabold text-emerald-600">
                        ৳{Number(m.basePrice || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(m.variants || []).map((v, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-sky-50 text-[#0c4a6e] border border-sky-200/70 text-[11px] font-semibold"
                            >
                              {v.label} (+৳{Number(v.add || 0).toLocaleString()})
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            m.isActive !== false
                              ? 'bg-emerald-500/15 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {m.isActive !== false ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModelModal(m)}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0c4a6e] font-bold transition cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteModel(m)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredCatalog.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#64809c]">
                        No buyback models found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: INSPECT & UPDATE CUSTOMER EXCHANGE */}
      {editingExchange && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveExchange}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-100 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#0c4a6e]">Update Exchange Valuation</h3>
                <p className="text-xs text-[#64809c]">
                  {editingExchange.deviceModel} • #{editingExchange.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingExchange(null)}
                className="p-1.5 rounded-xl hover:bg-sky-50 text-[#64809c] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#33506e] mb-1">Workflow Status</label>
                <select
                  value={exStatusDraft}
                  onChange={(e) => setExStatusDraft(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-[#0c4a6e] font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  {EXCHANGE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">
                  Final Approved Payout (৳) — Initial Estimate: ৳
                  {Number(editingExchange.estimatedValue || 0).toLocaleString()}
                </label>
                <input
                  type="number"
                  min={0}
                  value={exPayoutDraft}
                  onChange={(e) => setExPayoutDraft(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-[#0c4a6e] font-bold focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">
                  Payout Account / Transaction Reference ({editingExchange.payoutMethod})
                </label>
                <input
                  type="text"
                  value={exAccountDraft}
                  onChange={(e) => setExAccountDraft(e.target.value)}
                  placeholder="e.g. 017XXXXXXXX or TRX-BKASH-..."
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-[#0c4a6e] focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingExchange(null)}
                className="px-4 py-2 rounded-xl border border-sky-200 text-xs font-bold text-[#33506e] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingExchange}
                className="px-5 py-2 rounded-xl bg-[#0a192f] hover:bg-[#112240] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingExchange ? 'Saving...' : 'Save Update'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 1B: EDIT 6-POINT APPRAISAL */}
      {editingAppraisal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAppraisalEdit}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-100 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#0c4a6e]">Edit 6-Point Appraisal</h3>
                <p className="text-xs text-[#64809c]">
                  {editingAppraisal.modelName} • {editingAppraisal.appraisalNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAppraisal(null)}
                className="p-1.5 rounded-xl hover:bg-sky-50 text-[#64809c] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#33506e] mb-1">Appraisal Status</label>
                <select
                  value={apStatusDraft}
                  onChange={(e) => setApStatusDraft(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-[#0c4a6e] font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  <option value="accepted">accepted</option>
                  <option value="redeemed">redeemed</option>
                  <option value="rejected">rejected</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">
                  Approved Valuation (৳) — System Suggested: ৳
                  {Number(editingAppraisal.systemSuggestedValueBDT || 0).toLocaleString()}
                </label>
                <input
                  type="number"
                  min={0}
                  value={apValueDraft}
                  onChange={(e) => setApValueDraft(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-[#0c4a6e] font-bold focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">Payout Mode</label>
                <select
                  value={apPayoutModeDraft}
                  onChange={(e) => setApPayoutModeDraft(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-[#0c4a6e] font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  <option value="store_credit_voucher">Store Credit Voucher</option>
                  <option value="bkash">bKash Transfer</option>
                  <option value="cash">Cash at Hub</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAppraisal(null)}
                className="px-4 py-2 rounded-xl border border-sky-200 text-xs font-bold text-[#33506e] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAppraisalEdit}
                className="px-5 py-2 rounded-xl bg-[#0a192f] hover:bg-[#112240] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingAppraisalEdit ? 'Saving...' : 'Save Update'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: NEW 6-POINT HARDWARE APPRAISAL */}
      {showAppraisalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitAppraisal}
            className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-sky-100 space-y-5 my-6"
          >
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#0c4a6e]">6-Point Walk-In Appraisal</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAppraisalModal(false)}
                className="p-1.5 rounded-xl hover:bg-sky-50 text-[#64809c] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-[#33506e] mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={appForm.customerName}
                  onChange={(e) => setAppForm({ ...appForm, customerName: e.target.value })}
                  placeholder="e.g. Tariqul Islam"
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#33506e] mb-1">Customer Phone *</label>
                <input
                  type="text"
                  required
                  value={appForm.customerPhone}
                  onChange={(e) => setAppForm({ ...appForm, customerPhone: e.target.value })}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#33506e] mb-1">Inspected By *</label>
                <input
                  type="text"
                  required
                  value={appForm.inspectedBy}
                  onChange={(e) => setAppForm({ ...appForm, inspectedBy: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">Device Category</label>
                <select
                  value={appForm.deviceCategory}
                  onChange={(e) => setAppForm({ ...appForm, deviceCategory: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                >
                  <option value="iphone">iPhone</option>
                  <option value="mac">MacBook / Mac</option>
                  <option value="ipad">iPad</option>
                  <option value="watch">Apple Watch</option>
                  <option value="android">Android / Other</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#33506e] mb-1">Device Model *</label>
                <input
                  type="text"
                  list="trade-in-model-list"
                  required
                  value={appForm.modelName}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    const found = tradeInModels.find((m) => m.name.toLowerCase() === nextName.toLowerCase());
                    setAppForm({
                      ...appForm,
                      modelName: nextName,
                      storage: found?.variants?.[0]?.label || appForm.storage,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                />
                <datalist id="trade-in-model-list">
                  {tradeInModels.map((m) => (
                    <option key={m.id} value={m.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-bold text-[#33506e] mb-1">Storage / Spec *</label>
                <input
                  type="text"
                  required
                  value={appForm.storage}
                  onChange={(e) => setAppForm({ ...appForm, storage: e.target.value })}
                  placeholder="256 GB"
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block font-bold text-[#33506e] mb-1">Serial Number / IMEI (Optional)</label>
                <input
                  type="text"
                  value={appForm.serialNumberOrImei}
                  onChange={(e) => setAppForm({ ...appForm, serialNumberOrImei: e.target.value })}
                  placeholder="IMEI or Apple Serial Number"
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e] font-mono"
                />
              </div>
            </div>

            {/* 6-Point Checklist */}
            <div className="rounded-2xl bg-sky-50/70 border border-sky-100 p-4 space-y-3 text-xs">
              <div className="font-extrabold text-[#0c4a6e] uppercase tracking-wider text-[11px]">
                6-Point Inspection Checklist
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#33506e] mb-1">
                    1. Screen ({livePreview.screenMult}x)
                  </label>
                  <select
                    value={appForm.screenCondition}
                    onChange={(e) => setAppForm({ ...appForm, screenCondition: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-[#0c4a6e]"
                  >
                    <option value="mint">Mint / Flawless (1.0x)</option>
                    <option value="minor_scratches">Minor Scratches (0.92x)</option>
                    <option value="deep_scratches">Deep Scratches (0.78x)</option>
                    <option value="cracked">Cracked / Dead Pixels (0.45x)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#33506e] mb-1">
                    2. Battery Health % ({livePreview.batteryMult}x)
                  </label>
                  <input
                    type="number"
                    min={40}
                    max={100}
                    value={appForm.batteryHealthPercent}
                    onChange={(e) =>
                      setAppForm({ ...appForm, batteryHealthPercent: Math.min(100, Math.max(40, Number(e.target.value) || 80)) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-[#0c4a6e] font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#33506e] mb-1">
                    3. Body & Frame ({livePreview.bodyMult}x)
                  </label>
                  <select
                    value={appForm.bodyCondition}
                    onChange={(e) => setAppForm({ ...appForm, bodyCondition: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-[#0c4a6e]"
                  >
                    <option value="mint">Mint / Like New (1.0x)</option>
                    <option value="light_wear">Light Wear (0.94x)</option>
                    <option value="dents_scuffs">Dents & Scuffs (0.80x)</option>
                    <option value="bent">Bent Chassis (0.40x)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#33506e] mb-1">
                    4. iCloud / Find My ({livePreview.icloudMult}x)
                  </label>
                  <select
                    value={appForm.icloudUnlocked ? 'unlocked' : 'locked'}
                    onChange={(e) => setAppForm({ ...appForm, icloudUnlocked: e.target.value === 'unlocked' })}
                    className={`w-full px-3 py-2 rounded-xl border font-bold ${
                      appForm.icloudUnlocked
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-rose-300 bg-rose-50 text-rose-800'
                    }`}
                  >
                    <option value="unlocked">Unlocked & Signed Out (Pass)</option>
                    <option value="locked">Activation Locked (Reject 0x)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#33506e] mb-1">
                    5. Genuine Parts ({livePreview.partsMult}x)
                  </label>
                  <select
                    value={appForm.genuinePartsStatus}
                    onChange={(e) => setAppForm({ ...appForm, genuinePartsStatus: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-[#0c4a6e]"
                  >
                    <option value="all_original">All Original Apple Parts (1.0x)</option>
                    <option value="battery_replaced">Battery Replaced (0.92x)</option>
                    <option value="screen_replaced">Screen Replaced (0.85x)</option>
                    <option value="unknown">Third-Party / Unknown (0.78x)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#33506e] mb-1">
                    6. Box & Accessories ({livePreview.accMult}x)
                  </label>
                  <select
                    value={appForm.boxAndAccessories}
                    onChange={(e) => setAppForm({ ...appForm, boxAndAccessories: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-[#0c4a6e]"
                  >
                    <option value="full_box_and_cable">Original Box + Cable (1.05x)</option>
                    <option value="cable_only">Cable Only (1.0x)</option>
                    <option value="device_only">Device Only (0.95x)</option>
                  </select>
                </div>
              </div>

              {!appForm.icloudUnlocked && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Activation Lock detected — appraisal will be recorded as REJECTED with ৳0 quote unless overridden.
                </div>
              )}
            </div>

            {/* Valuation Summary & Override */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end text-xs">
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5">
                <div className="text-[11px] font-bold text-emerald-700 uppercase">
                  System Suggested (Base ৳{livePreview.baseMSRP.toLocaleString()})
                </div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-0.5">
                  ৳{livePreview.suggested.toLocaleString()}
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">Staff Adjusted Override (৳ Optional)</label>
                <input
                  type="number"
                  min={0}
                  value={appForm.staffAdjustedValueBDT}
                  onChange={(e) => setAppForm({ ...appForm, staffAdjustedValueBDT: e.target.value })}
                  placeholder={`Leave blank for ৳${livePreview.suggested.toLocaleString()}`}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-[#0c4a6e] font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">Payout Mode</label>
                <select
                  value={appForm.payoutMode}
                  onChange={(e) => setAppForm({ ...appForm, payoutMode: e.target.value as any })}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-[#0c4a6e] font-semibold"
                >
                  <option value="store_credit_voucher">Store Credit Voucher (Instant VOUCH-TRD)</option>
                  <option value="bkash">bKash Transfer</option>
                  <option value="cash">Cash at Hub</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-sky-100">
              <button
                type="button"
                onClick={() => setShowAppraisalModal(false)}
                className="px-4 py-2 rounded-xl border border-sky-200 text-xs font-bold text-[#33506e] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingAppraisal}
                className="px-5 py-2.5 rounded-xl bg-[#0a192f] hover:bg-[#112240] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {submittingAppraisal ? 'Saving Appraisal...' : 'Complete Appraisal & Issue Quote'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: ADD / EDIT BUYBACK MODEL */}
      {showModelModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveModel}
            className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-sky-100 space-y-4 my-6"
          >
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <h3 className="text-lg font-extrabold text-[#0c4a6e]">Buyback Model & Base Pricing</h3>
              <button
                type="button"
                onClick={() => setShowModelModal(false)}
                className="p-1.5 rounded-xl hover:bg-sky-50 text-[#64809c] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-[#33506e] mb-1">Model Name *</label>
                <input
                  type="text"
                  required
                  value={modelForm.name}
                  onChange={(e) => setModelForm({ ...modelForm, name: e.target.value })}
                  placeholder="e.g. iPhone 15 Pro Max"
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e] font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">Brand</label>
                <input
                  type="text"
                  value={modelForm.brand}
                  onChange={(e) => setModelForm({ ...modelForm, brand: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">Category</label>
                <select
                  value={modelForm.category}
                  onChange={(e) => setModelForm({ ...modelForm, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                >
                  <option value="Phones">Phones</option>
                  <option value="Mac">Mac</option>
                  <option value="iPad">iPad</option>
                  <option value="Watch">Watch</option>
                  <option value="Audio">Audio</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#33506e] mb-1">Base Buyback Price (৳)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={modelForm.basePrice}
                  onChange={(e) => setModelForm({ ...modelForm, basePrice: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e] font-bold"
                />
              </div>

              <div className="flex items-center gap-2 pt-5">
                <input
                  id="model-active-toggle"
                  type="checkbox"
                  checked={modelForm.isActive}
                  onChange={(e) => setModelForm({ ...modelForm, isActive: e.target.checked })}
                  className="w-4 h-4 accent-sky-600"
                />
                <label htmlFor="model-active-toggle" className="font-bold text-[#0c4a6e]">
                  Active in Buyback Catalog
                </label>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#33506e]">Storage / Variant Tiers</span>
                <button
                  type="button"
                  onClick={() =>
                    setModelForm({
                      ...modelForm,
                      variants: [...modelForm.variants, { label: '', add: '0' }],
                    })
                  }
                  className="text-sky-600 hover:text-sky-700 font-bold cursor-pointer"
                >
                  + Add Tier
                </button>
              </div>

              {modelForm.variants.map((v, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={v.label}
                    onChange={(e) => {
                      const next = [...modelForm.variants];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setModelForm({ ...modelForm, variants: next });
                    }}
                    placeholder="256 GB"
                    className="flex-1 px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                  />
                  <input
                    type="number"
                    value={v.add}
                    onChange={(e) => {
                      const next = [...modelForm.variants];
                      next[idx] = { ...next[idx], add: e.target.value };
                      setModelForm({ ...modelForm, variants: next });
                    }}
                    placeholder="Add ৳"
                    className="w-32 px-3 py-2 rounded-xl border border-sky-200 text-[#0c4a6e]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setModelForm({
                        ...modelForm,
                        variants: modelForm.variants.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-sky-100">
              <button
                type="button"
                onClick={() => setShowModelModal(false)}
                className="px-4 py-2 rounded-xl border border-sky-200 text-xs font-bold text-[#33506e] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingModel}
                className="px-5 py-2 rounded-xl bg-[#0a192f] hover:bg-[#112240] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingModel ? 'Saving...' : 'Save Model'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

