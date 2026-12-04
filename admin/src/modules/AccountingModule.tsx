import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  DollarSign,
  BarChart2,
  Download,
  CheckCircle2,
  CreditCard,
  Layers,
  Info,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Search,
  ArrowLeftRight,
  ShieldCheck,
  AlertTriangle,
  Eye,
  RotateCcw,
  Edit3,
  Trash2,
  FileText,
  X,
  Receipt,
  Landmark,
  Coffee,
} from 'lucide-react';
import {
  ChartAccountNode,
  GeneralJournalEntry,
  FinancialSummaryReport,
  BankAccountRecord,
  TaxRuleRecord,
} from '../types';
import { AdminApi } from '../api';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';
import { DailyOpExManager } from './DailyOpExManager';

interface Props {
  accounts: ChartAccountNode[];
  journal: GeneralJournalEntry[];
  summary: FinancialSummaryReport;
  bankAccounts?: BankAccountRecord[];
  backendConnected?: boolean;
  onRefreshAccounting?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

type AccountingSubTab = 'pl' | 'opex' | 'journal' | 'chart' | 'reconciliation' | 'statements';
type StatementView = 'balance_sheet' | 'trial_balance' | 'cash_flow' | 'tax_vat';

function formatCompactBDT(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}৳${(abs / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `${sign}৳${(abs / 100000).toFixed(2)}L`;
  return `${sign}৳${abs.toLocaleString('en-IN')}`;
}

export function AccountingModule({
  accounts,
  journal,
  summary,
  bankAccounts = [],
  backendConnected = true,
  onRefreshAccounting,
  showToast,
}: Props) {
  const [subTab, setSubTab] = useState<AccountingSubTab>('pl');
  const [syncing, setSyncing] = useState(false);

  // P&L Period state
  const [pnlPeriod, setPnlPeriod] = useState<'all' | 'mtd' | '30d' | 'custom'>('all');
  const [pnlFrom, setPnlFrom] = useState('');
  const [pnlTo, setPnlTo] = useState('');
  const [livePnl, setLivePnl] = useState<any>(null);
  const [pnlLoading, setPnlLoading] = useState(false);

  // Journal filtering & inspection
  const [journalSearch, setJournalSearch] = useState('');
  const [journalSourceFilter, setJournalSourceFilter] = useState<string>('all');
  const [selectedJournal, setSelectedJournal] = useState<GeneralJournalEntry | null>(null);
  const [reversingId, setReversingId] = useState<string | null>(null);

  // Chart of Accounts filtering & modals
  const [coaCategoryFilter, setCoaCategoryFilter] = useState<string>('All');
  const [coaSearch, setCoaSearch] = useState('');
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ChartAccountNode | null>(null);

  // Journal / Expense Voucher Composer modal
  const [showJournalModal, setShowJournalModal] = useState(false);
  const [composerMode, setComposerMode] = useState<'voucher' | 'double_entry'>('voucher');

  // Bank Account, Transfer & Reconciliation modals
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [reconcileTarget, setReconcileTarget] = useState<BankAccountRecord | null>(null);

  // Financial Statements & Tax Rules state
  const [statementView, setStatementView] = useState<StatementView>('balance_sheet');
  const [balanceSheet, setBalanceSheet] = useState<any>(null);
  const [trialBalance, setTrialBalance] = useState<any>(null);
  const [cashFlow, setCashFlow] = useState<any>(null);
  const [taxVatReport, setTaxVatReport] = useState<any>(null);
  const [statementsLoading, setStatementsLoading] = useState(false);
  const [showAddTaxModal, setShowAddTaxModal] = useState(false);

  const handleRefresh = useCallback(async () => {
    setSyncing(true);
    try {
      await onRefreshAccounting?.();
    } finally {
      setSyncing(false);
    }
  }, [onRefreshAccounting]);

  // Fetch P&L report whenever period changes or accounts update
  const loadPnlReport = useCallback(async () => {
    if (!backendConnected) return;
    setPnlLoading(true);
    try {
      let fromDate: string | undefined;
      let toDate: string | undefined;
      let label = 'Cumulative Live General Ledger (FY 2026)';
      const now = new Date();
      if (pnlPeriod === 'mtd') {
        fromDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
        toDate = now.toISOString().slice(0, 10);
        label = `${now.toLocaleString('en-US', { month: 'long', year: 'numeric' })} (MTD)`;
      } else if (pnlPeriod === '30d') {
        const d = new Date(now);
        d.setDate(d.getDate() - 30);
        fromDate = d.toISOString().slice(0, 10);
        toDate = now.toISOString().slice(0, 10);
        label = 'Rolling Last 30 Days';
      } else if (pnlPeriod === 'custom') {
        fromDate = pnlFrom || undefined;
        toDate = pnlTo || undefined;
        label = `Custom Range (${fromDate || '...'} to ${toDate || 'Now'})`;
      }
      const data = await AdminApi.getProfitAndLossReport(fromDate, toDate, label);
      if (data) setLivePnl(data);
    } finally {
      setPnlLoading(false);
    }
  }, [backendConnected, pnlPeriod, pnlFrom, pnlTo]);

  useEffect(() => {
    loadPnlReport();
  }, [loadPnlReport, accounts.length, journal.length]);

  const loadStatements = useCallback(async () => {
    if (!backendConnected) return;
    setStatementsLoading(true);
    try {
      const [bs, tb, cf, tv] = await Promise.all([
        AdminApi.getBalanceSheetReport(),
        AdminApi.getTrialBalanceReport(),
        AdminApi.getCashFlowReport(),
        AdminApi.getTaxVatReport(),
      ]);
      if (bs) setBalanceSheet(bs);
      if (tb) setTrialBalance(tb);
      if (cf) setCashFlow(cf);
      if (tv) setTaxVatReport(tv);
    } finally {
      setStatementsLoading(false);
    }
  }, [backendConnected]);

  useEffect(() => {
    if (subTab === 'statements') {
      loadStatements();
    }
  }, [subTab, loadStatements]);

  // Derived P&L fallback from accounts prop when offline or before initial load
  const fallbackPnl = useMemo(() => {
    const revItems = accounts
      .filter((a) => a.category === 'Revenue')
      .map((a) => ({ code: a.code, name: a.name, amountBDT: a.balanceBDT }));
    const cogsItems = accounts
      .filter((a) => a.category === 'Expense' && a.code.startsWith('5'))
      .map((a) => ({ code: a.code, name: a.name, amountBDT: a.balanceBDT }));
    const opExItems = accounts
      .filter((a) => a.category === 'Expense' && !a.code.startsWith('5'))
      .map((a) => ({ code: a.code, name: a.name, amountBDT: a.balanceBDT }));

    const totalRevenueBDT = revItems.reduce((s, r) => s + r.amountBDT, 0);
    const totalCogsBDT = cogsItems.reduce((s, r) => s + r.amountBDT, 0);
    const grossProfitBDT = totalRevenueBDT - totalCogsBDT;
    const totalOperatingExpensesBDT = opExItems.reduce((s, r) => s + r.amountBDT, 0);
    const netProfitBDT = grossProfitBDT - totalOperatingExpensesBDT;

    return {
      period: 'Cumulative Live General Ledger',
      revenue: { items: revItems, totalRevenueBDT },
      costOfGoodsSold: { items: cogsItems, totalCogsBDT },
      grossProfit: {
        grossProfitBDT,
        grossMarginPercent: totalRevenueBDT > 0 ? Number(((grossProfitBDT / totalRevenueBDT) * 100).toFixed(1)) : 0,
      },
      operatingExpenses: { items: opExItems, totalOperatingExpensesBDT },
      netProfit: {
        operatingIncomeBDT: netProfitBDT,
        netProfitBDT,
        netMarginPercent: totalRevenueBDT > 0 ? Number(((netProfitBDT / totalRevenueBDT) * 100).toFixed(1)) : 0,
      },
    };
  }, [accounts]);

  const activePnl = livePnl || fallbackPnl;

  const totalAssets = useMemo(
    () =>
      summary.totalAssetsBDT ??
      accounts.filter((a) => a.category === 'Asset').reduce((acc, a) => acc + a.balanceBDT, 0),
    [summary.totalAssetsBDT, accounts],
  );

  const totalLiquidityBDT = useMemo(() => {
    if (bankAccounts.length > 0) {
      return bankAccounts.reduce((s, b) => s + (Number(b.currentBalanceBDT) || 0), 0);
    }
    return (
      (summary.bankBalancesTotalBDT || 0) +
      (summary.mfsBalancesTotalBDT || 0) +
      (summary.cashDrawerTotalBDT || 0)
    );
  }, [bankAccounts, summary]);

  const filteredJournal = useMemo(() => {
    const q = journalSearch.trim().toLowerCase();
    return journal.filter((j) => {
      if (journalSourceFilter !== 'all' && (j.referenceType || 'manual') !== journalSourceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        j.entryNo.toLowerCase().includes(q) ||
        j.narration.toLowerCase().includes(q) ||
        (j.referenceId || '').toLowerCase().includes(q) ||
        j.debitAccount.toLowerCase().includes(q) ||
        j.creditAccount.toLowerCase().includes(q)
      );
    });
  }, [journal, journalSearch, journalSourceFilter]);

  const filteredAccounts = useMemo(() => {
    const q = coaSearch.trim().toLowerCase();
    return accounts.filter((a) => {
      if (coaCategoryFilter !== 'All' && a.category !== coaCategoryFilter) return false;
      if (!q) return true;
      return (
        a.code.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        (a.description || '').toLowerCase().includes(q)
      );
    });
  }, [accounts, coaCategoryFilter, coaSearch]);

  const handleReverseEntry = async (entry: GeneralJournalEntry) => {
    if (entry.status === 'void') return;
    if (!window.confirm(`Reverse journal entry ${entry.entryNo} (৳${entry.amountBDT.toLocaleString('en-IN')})? This posts an equal offsetting entry and voids ${entry.entryNo}.`)) {
      return;
    }
    setReversingId(entry.id);
    try {
      await AdminApi.reverseJournalEntry(entry.id, 'Super Admin');
      showToast(`Reversed ${entry.entryNo} with balanced offsetting journal entry`);
      setSelectedJournal(null);
      await handleRefresh();
    } catch (err: any) {
      showToast(err?.message || 'Failed to reverse journal entry');
    } finally {
      setReversingId(null);
    }
  };

  const handleToggleTaxActive = async (rule: TaxRuleRecord) => {
    try {
      await AdminApi.updateTaxSetting(rule.id, { isActive: !rule.isActive });
      showToast(`Tax rule "${rule.taxName}" ${rule.isActive ? 'paused' : 'activated'}`);
      await loadStatements();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update tax rule');
    }
  };

  const exportBrandedFinancialPdf = () => {
    const revRows = (activePnl.revenue?.items || [])
      .map(
        (r: any) =>
          `<tr><td style="padding:7px 12px;border-bottom:1px solid #f1f5f9;">${escapeHtmlText(r.code)} — ${escapeHtmlText(r.name)}</td><td style="padding:7px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;">BDT ${Number(r.amountBDT).toLocaleString('en-IN')}</td></tr>`,
      )
      .join('');
    const cogsRows = (activePnl.costOfGoodsSold?.items || [])
      .map(
        (r: any) =>
          `<tr><td style="padding:7px 12px;border-bottom:1px solid #f1f5f9;">${escapeHtmlText(r.code)} — ${escapeHtmlText(r.name)}</td><td style="padding:7px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:#be123c;">-BDT ${Number(r.amountBDT).toLocaleString('en-IN')}</td></tr>`,
      )
      .join('');
    const opExRows = (activePnl.operatingExpenses?.items || [])
      .map(
        (r: any) =>
          `<tr><td style="padding:7px 12px;border-bottom:1px solid #f1f5f9;">${escapeHtmlText(r.code)} — ${escapeHtmlText(r.name)}</td><td style="padding:7px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:#be123c;">-BDT ${Number(r.amountBDT).toLocaleString('en-IN')}</td></tr>`,
      )
      .join('');
    const accountRows = accounts
      .map(
        (a) => `<tr>
          <td style="padding:7px 12px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${escapeHtmlText(a.code)}</td>
          <td style="padding:7px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtmlText(a.name)}</td>
          <td style="padding:7px 12px;border-bottom:1px solid #e2e8f0;">${escapeHtmlText(a.category)}</td>
          <td style="padding:7px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#0c4a6e;">BDT ${a.balanceBDT.toLocaleString('en-IN')}</td>
        </tr>`,
      )
      .join('');

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Reneoo Financial Report</title>
      <style>
        @page{size:A4;margin:14mm;}
        body{font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;margin:0;padding:28px;background:#fff;}
        .wrap{max-width:800px;margin:0 auto;}
        .hdr{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0284c7;padding-bottom:16px;margin-bottom:20px;}
        .kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px;}
        .card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;}
        h3{font-size:13px;text-transform:uppercase;color:#0c4a6e;margin:18px 0 8px;letter-spacing:0.5px;}
        table{width:100%;border-collapse:collapse;font-size:12px;}
        th{background:#0c4a6e;color:#fff;padding:8px 12px;text-align:left;font-size:11px;text-transform:uppercase;}
      </style></head><body><div class="wrap">
      <div class="hdr">
        <div>
          <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height:34px;width:auto;display:block;" />
          <div style="font-size:11px;font-weight:700;color:#0284c7;text-transform:uppercase;letter-spacing:1px;margin-top:4px;">Double-Entry General Ledger &amp; Audit Desk</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:17px;font-weight:800;color:#0284c7;text-transform:uppercase;">Financial &amp; P&amp;L Statement</div>
          <div style="font-size:11px;color:#475569;margin-top:4px;">Period: ${escapeHtmlText(activePnl.period || 'FY 2026')}</div>
          <div style="font-size:11px;color:#64748b;">Generated: ${new Date().toLocaleString()}</div>
        </div>
      </div>
      <div class="kpi">
        <div class="card"><div style="font-size:10px;color:#64748b;font-weight:700;">OPERATING REVENUE</div><div style="font-size:15px;font-weight:800;color:#0c4a6e;margin-top:4px;">BDT ${(activePnl.revenue?.totalRevenueBDT || 0).toLocaleString('en-IN')}</div></div>
        <div class="card"><div style="font-size:10px;color:#64748b;font-weight:700;">GROSS PROFIT (${activePnl.grossProfit?.grossMarginPercent ?? 0}%)</div><div style="font-size:15px;font-weight:800;color:#0284c7;margin-top:4px;">BDT ${(activePnl.grossProfit?.grossProfitBDT || 0).toLocaleString('en-IN')}</div></div>
        <div class="card"><div style="font-size:10px;color:#64748b;font-weight:700;">NET PROFIT</div><div style="font-size:15px;font-weight:800;color:#059669;margin-top:4px;">BDT ${(activePnl.netProfit?.netProfitBDT || 0).toLocaleString('en-IN')}</div></div>
        <div class="card"><div style="font-size:10px;color:#64748b;font-weight:700;">LIQUID CASH &amp; BANK</div><div style="font-size:15px;font-weight:800;color:#0c4a6e;margin-top:4px;">BDT ${totalLiquidityBDT.toLocaleString('en-IN')}</div></div>
      </div>
      <h3>Profit &amp; Loss Breakdown</h3>
      <table><thead><tr><th>Ledger Line Item</th><th style="text-align:right;">Amount</th></tr></thead>
      <tbody>
        ${revRows}
        ${cogsRows}
        <tr style="background:#f0f9ff;font-weight:800;"><td style="padding:8px 12px;">Gross Profit</td><td style="padding:8px 12px;text-align:right;color:#0284c7;">BDT ${(activePnl.grossProfit?.grossProfitBDT || 0).toLocaleString('en-IN')}</td></tr>
        ${opExRows}
        <tr style="background:#0c4a6e;color:#fff;font-weight:800;"><td style="padding:9px 12px;">Net Profit</td><td style="padding:9px 12px;text-align:right;">BDT ${(activePnl.netProfit?.netProfitBDT || 0).toLocaleString('en-IN')}</td></tr>
      </tbody></table>
      <h3>General Ledger Trial Balances (${accounts.length} Accounts · Total Assets: BDT ${totalAssets.toLocaleString('en-IN')})</h3>
      <table><thead><tr><th>Code</th><th>Account Name</th><th>Category</th><th style="text-align:right;">Current Balance</th></tr></thead><tbody>${accountRows}</tbody></table>
      <div style="margin-top:20px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px;">Prepared by Reneoo ERP Double-Entry Accounting · PostgreSQL Live Ledger</div>
      </div></body></html>`;
    printHtmlDocument(html, showToast);
    showToast('Generated branded PDF financial report!');
  };

  const printJournalVoucherPdf = (j: GeneralJournalEntry) => {
    const lineRows = (j.lines && j.lines.length > 0
      ? j.lines
      : [
          { accountCode: '', accountName: j.debitAccount, debitBDT: j.amountBDT, creditBDT: 0, description: j.narration },
          { accountCode: '', accountName: j.creditAccount, debitBDT: 0, creditBDT: j.amountBDT, description: j.narration },
        ]
    )
      .map(
        (l) => `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${escapeHtmlText(l.accountCode || '-')}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtmlText(l.accountName)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;">${escapeHtmlText(l.description || '')}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#047857;">${l.debitBDT > 0 ? 'BDT ' + l.debitBDT.toLocaleString('en-IN') : '-'}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#4338ca;">${l.creditBDT > 0 ? 'BDT ' + l.creditBDT.toLocaleString('en-IN') : '-'}</td>
        </tr>`,
      )
      .join('');

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Journal Voucher ${escapeHtmlText(j.entryNo)}</title>
      <style>
        @page{size:A4;margin:16mm;}
        body{font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;margin:0;padding:30px;}
        .hdr{display:flex;justify-content:space-between;border-bottom:3px solid #0284c7;padding-bottom:16px;margin-bottom:20px;}
        table{width:100%;border-collapse:collapse;font-size:12px;margin-top:16px;}
        th{background:#0c4a6e;color:#fff;padding:8px 12px;text-align:left;font-size:11px;text-transform:uppercase;}
      </style></head><body>
      <div class="hdr">
        <div>
          <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height:34px;width:auto;display:block;" />
          <div style="font-size:11px;font-weight:700;color:#0284c7;margin-top:4px;">DOUBLE-ENTRY ACCOUNTING VOUCHER</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:18px;font-weight:800;color:#0c4a6e;">${escapeHtmlText(j.entryNo)}</div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">Date: ${escapeHtmlText(j.date)}</div>
          <div style="font-size:11px;color:#64748b;">Source: ${escapeHtmlText(j.sourceModule)} · Status: ${escapeHtmlText((j.status || 'posted').toUpperCase())}</div>
        </div>
      </div>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;font-size:13px;">
        <strong>Narration:</strong> ${escapeHtmlText(j.narration)}
      </div>
      <table><thead><tr><th>GL Code</th><th>Account</th><th>Line Memo</th><th style="text-align:right;">Debit</th><th style="text-align:right;">Credit</th></tr></thead><tbody>${lineRows}</tbody></table>
      <div style="margin-top:16px;text-align:right;font-size:15px;font-weight:800;color:#0c4a6e;">Total Balanced Amount: BDT ${j.amountBDT.toLocaleString('en-IN')}</div>
      <div style="margin-top:40px;display:flex;justify-content:space-between;font-size:11px;color:#64748b;border-top:1px solid #cbd5e1;padding-top:10px;">
        <span>Posted by: ${escapeHtmlText(j.postedBy || 'system')}</span>
        <span>Authorized Finance Signatory: _______________________</span>
      </div>
      </body></html>`;
    printHtmlDocument(html, showToast);
  };

  const exportTrialBalanceCsv = () => {
    if (!trialBalance?.rows) return;
    const header = 'Code,Account Name,Category,Debit (BDT),Credit (BDT)';
    const rows = trialBalance.rows.map(
      (r: any) => `"${r.code}","${String(r.name).replace(/"/g, '""')}","${r.category}",${r.debitBDT},${r.creditBDT}`,
    );
    rows.push(`"TOTAL","","",${trialBalance.totals.totalDebitBDT},${trialBalance.totals.totalCreditBDT}`);
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reneoo-trial-balance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Trial Balance CSV');
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              Accounting &amp; P&amp;L
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSubTab('opex')}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs font-bold text-amber-700 hover:bg-amber-100 transition-all shadow-xs"
            title="Open Daily Operations & Office Cost Manager"
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>Daily Office OpEx</span>
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-sky-600' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Live'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('opex')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition-all shadow-xs ${
              subTab === 'opex'
                ? 'bg-amber-500 text-white border-amber-600 shadow-md shadow-amber-500/20'
                : 'bg-amber-50 border-amber-200/80 text-amber-700 hover:bg-amber-100'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>Daily Office OpEx</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setComposerMode('voucher');
              setShowJournalModal(true);
            }}
            className="flex items-center gap-2 bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:opacity-95 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-md shadow-sky-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Post Journal / Expense</span>
          </button>
          <button
            type="button"
            onClick={exportBrandedFinancialPdf}
            className="flex items-center gap-2 btn-futuristic text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
          >
            <Download className="w-4 h-4 text-emerald-300" />
            <span>Export 1-Click PDF</span>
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
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Operating Revenue</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Retail + Wholesale + Care Lab + Care Plus">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              {formatCompactBDT(summary.grossRevenueBDT)}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>{accounts.filter((a) => a.category === 'Revenue').length} Streams</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600">
                <BarChart2 className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Net Profit</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Revenue minus COGS & Operating Expenses">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-2">
            <span className={`text-3xl font-extrabold tracking-tight ${summary.netProfitBDT >= 0 ? 'text-[#0c4a6e]' : 'text-rose-600'}`}>
              {formatCompactBDT(summary.netProfitBDT)}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                summary.netProfitBDT >= 0
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-600 border-rose-500/20'
              }`}
            >
              <span>{summary.netMarginPct ?? activePnl.netProfit?.netMarginPercent ?? 0}% Margin</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600">
                <CreditCard className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Bank, MFS & Cash</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Live Cleared Cash, Bank & Merchant Wallets">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              {formatCompactBDT(totalLiquidityBDT)}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>{bankAccounts.length || 3} Wallets</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <Layers className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Inventory Assets</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="GL 1200 Merchandise + GL 1210 Spare Parts">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              {formatCompactBDT(summary.inventoryAssetValueBDT)}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
              <span>A/R: {formatCompactBDT(summary.accountsReceivableBDT || 0)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-3.5">
        {(
          [
            { id: 'pl', label: 'Profit & Loss Statement' },
            { id: 'opex', label: 'Daily OpEx & Office Costs' },
            { id: 'journal', label: `General Journal (${journal.length})` },
            { id: 'chart', label: `Chart of Accounts (${accounts.length})` },
            { id: 'reconciliation', label: `Bank & MFS (${bankAccounts.length || 3})` },
            { id: 'statements', label: 'Balance Sheet, Trial Balance & VAT' },
          ] as { id: AccountingSubTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all ${
              subTab === tab.id
                ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
                : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: PROFIT & LOSS (LIVE POSTGRESQL) */}
      {subTab === 'pl' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">
                Profit & Loss Statement
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={pnlPeriod}
                onChange={(e) => setPnlPeriod(e.target.value as any)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold focus:outline-none focus:border-sky-400"
              >
                <option value="all">Cumulative General Ledger (FY 2026)</option>
                <option value="mtd">This Month (Month to Date)</option>
                <option value="30d">Last 30 Days</option>
                <option value="custom">Custom Date Range</option>
              </select>
              {pnlPeriod === 'custom' && (
                <>
                  <input
                    type="date"
                    value={pnlFrom}
                    onChange={(e) => setPnlFrom(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 font-semibold"
                  />
                  <input
                    type="date"
                    value={pnlTo}
                    onChange={(e) => setPnlTo(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 font-semibold"
                  />
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setComposerMode('voucher');
                  setShowJournalModal(true);
                }}
                className="text-xs font-bold px-3.5 py-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition-colors"
              >
                + Record Expense / Revenue
              </button>
            </div>
          </div>

          <div className="space-y-4 text-xs sm:text-sm font-medium">
            {/* Revenue */}
            <div className="space-y-2">
              <div className="flex justify-between font-extrabold text-slate-900 bg-slate-50 p-3.5 rounded-2xl">
                <span>1. Operating Revenue</span>
                <span className="text-[#0c4a6e]">
                  ৳{(activePnl.revenue?.totalRevenueBDT || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="pl-4 pr-3 space-y-1.5 text-slate-600">
                {(activePnl.revenue?.items || []).map((item: any) => (
                  <div key={item.code} className="flex justify-between">
                    <span>
                      <span className="font-mono text-xs text-slate-400 mr-2">{item.code}</span>
                      {item.name}
                    </span>
                    <span className="font-semibold text-slate-800">
                      ৳{Number(item.amountBDT || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* COGS */}
            <div className="space-y-2">
              <div className="flex justify-between font-extrabold text-slate-900 bg-slate-50 p-3.5 rounded-2xl">
                <span>2. Cost of Goods Sold (COGS)</span>
                <span className="text-rose-600">
                  -৳{(activePnl.costOfGoodsSold?.totalCogsBDT || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="pl-4 pr-3 space-y-1.5 text-slate-600">
                {(activePnl.costOfGoodsSold?.items || []).map((item: any) => (
                  <div key={item.code} className="flex justify-between">
                    <span>
                      <span className="font-mono text-xs text-slate-400 mr-2">{item.code}</span>
                      {item.name}
                    </span>
                    <span className="font-semibold text-slate-800">
                      ৳{Number(item.amountBDT || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Gross Profit */}
            <div className="flex justify-between font-black text-slate-900 p-3.5 bg-indigo-50/70 rounded-2xl border border-indigo-100">
              <span>Gross Profit ({activePnl.grossProfit?.grossMarginPercent ?? 0}% Margin)</span>
              <span className="text-indigo-700">
                ৳{(activePnl.grossProfit?.grossProfitBDT || 0).toLocaleString('en-IN')}
              </span>
            </div>

            {/* Operating Expenses */}
            <div className="space-y-2">
              <div className="flex justify-between font-extrabold text-slate-900 bg-slate-50 p-3.5 rounded-2xl">
                <span>3. Operating Expenses</span>
                <span className="text-rose-600">
                  -৳{(activePnl.operatingExpenses?.totalOperatingExpensesBDT || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="pl-4 pr-3 space-y-1.5 text-slate-600">
                {(activePnl.operatingExpenses?.items || []).map((item: any) => (
                  <div key={item.code} className="flex justify-between">
                    <span>
                      <span className="font-mono text-xs text-slate-400 mr-2">{item.code}</span>
                      {item.name}
                    </span>
                    <span className="font-semibold text-slate-800">
                      ৳{Number(item.amountBDT || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Net Profit */}
            <div className="flex justify-between font-black text-white text-base p-4 bg-slate-900 rounded-2xl shadow-sm">
              <span>
                Net Operating Profit ({activePnl.netProfit?.netMarginPercent ?? 0}% Net Margin)
              </span>
              <span className={(activePnl.netProfit?.netProfitBDT || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {(activePnl.netProfit?.netProfitBDT || 0) < 0 ? '-' : ''}৳
                {Math.abs(activePnl.netProfit?.netProfitBDT || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB: DAILY OPEX & OFFICE COSTS */}
      {subTab === 'opex' && (
        <DailyOpExManager
          accounts={accounts}
          journal={journal}
          bankAccounts={bankAccounts}
          summary={summary}
          backendConnected={backendConnected}
          onRefreshAccounting={handleRefresh}
          showToast={showToast}
        />
      )}

      {/* SUB-TAB: DAILY OPEX & OFFICE COSTS */}
      {subTab === 'opex' && (
        <DailyOpExManager
          accounts={accounts}
          journal={journal}
          bankAccounts={bankAccounts}
          summary={summary}
          backendConnected={backendConnected}
          onRefreshAccounting={handleRefresh}
          showToast={showToast}
        />
      )}

      {/* SUB-TAB 2: GENERAL JOURNAL */}
      {subTab === 'journal' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">
                General Journal ({filteredJournal.length} Entries)
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={journalSearch}
                  onChange={(e) => setJournalSearch(e.target.value)}
                  placeholder="Search entry #, narration..."
                  className="pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-400 w-52"
                />
              </div>
              <select
                value={journalSourceFilter}
                onChange={(e) => setJournalSourceFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold focus:outline-none"
              >
                <option value="all">All Modules</option>
                <option value="sale_retail">Retail Sales</option>
                <option value="sale_wholesale">Wholesale B2B</option>
                <option value="procurement">Procurement</option>
                <option value="payroll">Payroll & HR</option>
                <option value="service">Care Lab Servicing</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="manual">Manual / Vouchers</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  setComposerMode('double_entry');
                  setShowJournalModal(true);
                }}
                className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Journal Entry</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-3.5 px-5">Entry & Date</th>
                  <th className="py-3.5 px-5">Narration & Reference</th>
                  <th className="py-3.5 px-5">Module</th>
                  <th className="py-3.5 px-5">Debit</th>
                  <th className="py-3.5 px-5">Credit</th>
                  <th className="py-3.5 px-5 text-right">Amount (BDT)</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredJournal.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 font-medium">
                      No matching journal entries found.
                    </td>
                  </tr>
                ) : (
                  filteredJournal.map((j) => {
                    const isVoid = j.status === 'void';
                    return (
                      <tr
                        key={j.id}
                        onClick={() => setSelectedJournal(j)}
                        className={`cursor-pointer transition-colors ${
                          isVoid ? 'bg-slate-50/60 opacity-65 hover:opacity-90' : 'hover:bg-sky-50/40'
                        }`}
                      >
                        <td className="py-3.5 px-5 font-bold text-[#0c4a6e] whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span>{j.entryNo}</span>
                            {isVoid && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold uppercase">
                                Void
                              </span>
                            )}
                          </div>
                          <span className="block text-xs font-normal text-slate-500 mt-0.5">{j.date}</span>
                        </td>
                        <td className="py-3.5 px-5 text-slate-800 font-medium max-w-sm">
                          <div className={isVoid ? 'line-through' : ''}>{j.narration}</div>
                          {j.referenceId && (
                            <span className="text-[11px] font-mono text-slate-400">Ref: {j.referenceId}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-bold text-slate-700 border border-slate-200 whitespace-nowrap">
                            {j.sourceModule}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-emerald-700 text-xs sm:text-sm">
                          {j.debitAccount}
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-indigo-700 text-xs sm:text-sm">
                          {j.creditAccount}
                        </td>
                        <td className="py-3.5 px-5 font-extrabold text-[#0c4a6e] text-sm sm:text-base text-right whitespace-nowrap">
                          ৳{j.amountBDT.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedJournal(j)}
                              className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700"
                              title="Inspect ledger lines"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => printJournalVoucherPdf(j)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                              title="Print PDF voucher"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            {!isVoid && (
                              <button
                                type="button"
                                disabled={reversingId === j.id}
                                onClick={() => handleReverseEntry(j)}
                                className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 disabled:opacity-40"
                                title="Reverse / Void entry"
                              >
                                <RotateCcw className="w-4 h-4" />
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
      )}

      {/* SUB-TAB 3: CHART OF ACCOUNTS */}
      {subTab === 'chart' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {['All', 'Asset', 'Liability', 'Equity', 'Revenue', 'Expense'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCoaCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    coaCategoryFilter === cat
                      ? 'bg-[#0284c7] text-white border-[#0284c7]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-sky-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={coaSearch}
                  onChange={(e) => setCoaSearch(e.target.value)}
                  placeholder="Search GL code or name..."
                  className="pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-400 w-48"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddAccountModal(true)}
                className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add GL Account</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-3.5 px-5">Code</th>
                  <th className="py-3.5 px-5">Account Name & Description</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Normal Balance</th>
                  <th className="py-3.5 px-5 text-right">Current Balance (BDT)</th>
                  <th className="py-3.5 px-4 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAccounts.map((a) => (
                  <tr key={a.code} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-900">{a.code}</td>
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-900">{a.name}</div>
                      {a.description && <div className="text-xs text-slate-500 mt-0.5">{a.description}</div>}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          a.category === 'Asset'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : a.category === 'Revenue'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : a.category === 'Expense'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : a.category === 'Liability'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-purple-50 text-purple-700 border-purple-200'
                        }`}
                      >
                        {a.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 font-medium">{a.type}</td>
                    <td className="py-3.5 px-5 font-extrabold text-[#0c4a6e] text-right whitespace-nowrap">
                      ৳{a.balanceBDT.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingAccount(a)}
                        className="p-1.5 rounded-lg hover:bg-sky-50 text-slate-500 hover:text-sky-700 transition-colors"
                        title="Edit GL account"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: BANK, MFS & RECONCILIATION (LIVE POSTGRESQL) */}
      {subTab === 'reconciliation' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
            <div>
              <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">
                Corporate Bank Accounts, MFS Gateways & Showroom Vaults
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowTransferModal(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 text-xs font-bold transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>Transfer Funds</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddBankModal(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-sky-600 text-white hover:bg-sky-700 text-xs font-bold transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add Bank / MFS Account</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {bankAccounts.map((b) => {
              const typeLabel =
                b.accountType === 'bkash_merchant'
                  ? 'bKash MFS Merchant'
                  : b.accountType === 'nagad_merchant'
                  ? 'Nagad MFS Merchant'
                  : b.accountType === 'cash_drawer'
                  ? 'Physical Cash Vault'
                  : 'Corporate Bank Account';
              const reconText = b.lastReconciledAt
                ? `Reconciled ${new Date(b.lastReconciledAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
                : 'Ready to Reconcile';
              return (
                <div
                  key={b.id}
                  className="glass-panel glass-card-hover rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Landmark className="w-4 h-4 text-sky-600 shrink-0" />
                        <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">{b.accountName}</h3>
                      </div>
                      <p className="text-xs font-semibold text-slate-500 mt-1">
                        {typeLabel} · {b.bankName} · A/C #{b.accountNumber}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {b.branch ? `${b.branch} · ` : ''}
                        {b.routingNumber ? `Routing: ${b.routingNumber} · ` : ''}
                        GL: <span className="font-mono font-bold text-slate-600">{b.glAccountId || 'Unlinked'}</span>
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border shrink-0 ${
                        b.lastReconciledAt
                          ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                          : 'text-amber-700 bg-amber-50 border-amber-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {reconText}
                    </span>
                  </div>

                  <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200/60 flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Live Book Balance
                      </span>
                      <span className="text-2xl font-extrabold text-[#0c4a6e]">
                        ৳{Number(b.currentBalanceBDT || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReconcileTarget(b)}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-sky-300 text-xs font-bold text-slate-700 hover:text-sky-700 transition-colors"
                      >
                        Reconcile Statement
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: BALANCE SHEET, TRIAL BALANCE, CASH FLOW & BD VAT */}
      {subTab === 'statements' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'balance_sheet', label: 'Balance Sheet' },
                  { id: 'trial_balance', label: 'Trial Balance (DR = CR)' },
                  { id: 'cash_flow', label: 'Cash Flow Statement' },
                  { id: 'tax_vat', label: 'Bangladesh NBR VAT & Tax Rules' },
                ] as { id: StatementView; label: string }[]
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setStatementView(v.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    statementView === v.id
                      ? 'bg-[#0c4a6e] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-sky-50'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={loadStatements}
              disabled={statementsLoading}
              className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${statementsLoading ? 'animate-spin' : ''}`} />
              <span>Recalculate</span>
            </button>
          </div>

          {statementView === 'balance_sheet' && balanceSheet && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-extrabold text-gradient-sky text-lg">{balanceSheet.reportName}</h3>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                    balanceSheet.auditVerification?.isBalanced
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {balanceSheet.auditVerification?.isBalanced ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  {balanceSheet.auditVerification?.isBalanced
                    ? 'Accounting Equation Balanced ✓'
                    : `Variance: ৳${Math.abs(balanceSheet.auditVerification?.differenceBDT || 0).toLocaleString('en-IN')}`}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs sm:text-sm">
                {/* Assets Column */}
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-100">
                    <div className="flex justify-between font-extrabold text-[#0c4a6e] mb-2">
                      <span>Current Assets</span>
                      <span>৳{(balanceSheet.assets?.currentAssets?.totalBDT || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="space-y-1.5 text-slate-600">
                      {(balanceSheet.assets?.currentAssets?.items || []).map((a: any) => (
                        <div key={a.code} className="flex justify-between">
                          <span>
                            <span className="font-mono text-xs text-slate-400 mr-1.5">{a.code}</span>
                            {a.name}
                          </span>
                          <span className="font-semibold text-slate-800">৳{Number(a.amountBDT).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                    <div className="flex justify-between font-extrabold text-indigo-900 mb-2">
                      <span>Fixed Assets</span>
                      <span>৳{(balanceSheet.assets?.fixedAssets?.totalBDT || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="space-y-1.5 text-slate-600">
                      {(balanceSheet.assets?.fixedAssets?.items || []).map((a: any) => (
                        <div key={a.code} className="flex justify-between">
                          <span>
                            <span className="font-mono text-xs text-slate-400 mr-1.5">{a.code}</span>
                            {a.name}
                          </span>
                          <span className="font-semibold text-slate-800">৳{Number(a.amountBDT).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-900 text-white flex justify-between font-black">
                    <span>TOTAL ASSETS</span>
                    <span className="text-sky-300">৳{(balanceSheet.assets?.totalAssetsBDT || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Liabilities & Equity Column */}
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100">
                    <div className="flex justify-between font-extrabold text-amber-900 mb-2">
                      <span>Current Liabilities</span>
                      <span>৳{(balanceSheet.liabilities?.totalLiabilitiesBDT || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="space-y-1.5 text-slate-600">
                      {(balanceSheet.liabilities?.currentLiabilities?.items || []).map((a: any) => (
                        <div key={a.code} className="flex justify-between">
                          <span>
                            <span className="font-mono text-xs text-slate-400 mr-1.5">{a.code}</span>
                            {a.name}
                          </span>
                          <span className="font-semibold text-slate-800">৳{Number(a.amountBDT).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                    <div className="flex justify-between font-extrabold text-emerald-900 mb-2">
                      <span>Owner Equity &amp; Retained Net Profit</span>
                      <span>৳{(balanceSheet.equity?.totalEquityBDT || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="space-y-1.5 text-slate-600">
                      {(balanceSheet.equity?.items || []).map((a: any) => (
                        <div key={a.code} className="flex justify-between">
                          <span>
                            <span className="font-mono text-xs text-slate-400 mr-1.5">{a.code}</span>
                            {a.name}
                          </span>
                          <span className="font-semibold text-slate-800">৳{Number(a.amountBDT).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-1.5 border-t border-emerald-200/70 font-bold text-emerald-800">
                        <span>Current Period Net Profit (P&amp;L)</span>
                        <span>৳{(balanceSheet.equity?.currentPeriodNetProfitBDT || 0).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900 text-white flex justify-between font-black">
                    <span>TOTAL LIABILITIES + EQUITY</span>
                    <span className="text-emerald-400">
                      ৳{(balanceSheet.auditVerification?.totalLiabilitiesAndEquityBDT || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {statementView === 'trial_balance' && trialBalance && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-gradient-sky text-lg">{trialBalance.reportName}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      trialBalance.totals?.isBalanced
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {trialBalance.totals?.isBalanced
                      ? 'Debits = Credits ✓'
                      : `Diff: ৳${Number(trialBalance.totals?.differenceBDT || 0).toLocaleString('en-IN')}`}
                  </span>
                  <button
                    type="button"
                    onClick={exportTrialBalanceCsv}
                    className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs">
                      <th className="py-3 px-5">Code</th>
                      <th className="py-3 px-5">Account Name</th>
                      <th className="py-3 px-5">Category</th>
                      <th className="py-3 px-5 text-right">Debit (BDT)</th>
                      <th className="py-3 px-5 text-right">Credit (BDT)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(trialBalance.rows || []).map((r: any) => (
                      <tr key={r.code} className="hover:bg-slate-50/80">
                        <td className="py-3 px-5 font-mono font-bold text-slate-800">{r.code}</td>
                        <td className="py-3 px-5 font-medium text-slate-800">{r.name}</td>
                        <td className="py-3 px-5 capitalize text-xs text-slate-500">{r.category}</td>
                        <td className="py-3 px-5 text-right font-bold text-emerald-700">
                          {r.debitBDT > 0 ? `৳${Number(r.debitBDT).toLocaleString('en-IN')}` : '-'}
                        </td>
                        <td className="py-3 px-5 text-right font-bold text-indigo-700">
                          {r.creditBDT > 0 ? `৳${Number(r.creditBDT).toLocaleString('en-IN')}` : '-'}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-900 text-white font-black">
                      <td colSpan={3} className="py-3.5 px-5">TOTALS</td>
                      <td className="py-3.5 px-5 text-right text-emerald-300">
                        ৳{(trialBalance.totals?.totalDebitBDT || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-5 text-right text-sky-300">
                        ৳{(trialBalance.totals?.totalCreditBDT || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {statementView === 'cash_flow' && cashFlow && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4 text-xs sm:text-sm">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="font-extrabold text-gradient-sky text-lg">{cashFlow.reportName}</h3>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 space-y-2">
                <div className="flex justify-between font-extrabold text-slate-900">
                  <span>Cash Flow from Operating Activities</span>
                  <span>৳{(cashFlow.operatingActivities?.netCashFromOperationsBDT || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600 pl-3">
                  <span>Net Operating Profit</span>
                  <span>৳{(cashFlow.operatingActivities?.netProfitBDT || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600 pl-3">
                  <span>Net Working Capital Change (A/R, Inventory &amp; Payables)</span>
                  <span>৳{(cashFlow.operatingActivities?.workingCapitalChangeBDT || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 flex justify-between font-extrabold text-slate-900">
                <span>Cash Flow from Investing Activities (Fixed Assets / Lab CapEx)</span>
                <span className="text-rose-600">৳{(cashFlow.investingActivities?.netCashFromInvestingBDT || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 flex justify-between font-extrabold text-slate-900">
                <span>Cash Flow from Financing Activities (Owner Capital &amp; Reserves)</span>
                <span className="text-emerald-700">৳{(cashFlow.financingActivities?.netCashFromFinancingBDT || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Opening Cash Balance</span>
                  <span>৳{(cashFlow.cashSummary?.beginningCashAndBankBDT || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Net Change in Cash</span>
                  <span>৳{(cashFlow.cashSummary?.netChangeInCashBDT || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-black text-base pt-1.5 border-t border-slate-700">
                  <span>Ending Live Bank, MFS &amp; Cash Balance</span>
                  <span className="text-emerald-400">৳{(cashFlow.cashSummary?.endingCashAndBankBDT || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          )}

          {statementView === 'tax_vat' && taxVatReport && (
            <div className="space-y-5">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold text-gradient-sky text-lg">{taxVatReport.reportName}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddTaxModal(true)}
                    className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-sky-600 text-white hover:bg-sky-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Tax / VAT Rule</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-500 font-bold uppercase block">Taxable Supplies</span>
                    <span className="text-xl font-extrabold text-[#0c4a6e] mt-1 block">
                      ৳{(taxVatReport.vatSummary?.taxableSuppliesBDT || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-500 font-bold uppercase block">
                      Calculated Output VAT ({taxVatReport.vatSummary?.standardVatRate})
                    </span>
                    <span className="text-xl font-extrabold text-amber-700 mt-1 block">
                      ৳{(taxVatReport.vatSummary?.outputVatPayableBDT || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-500 font-bold uppercase block">Input AIT Rebate Allowance</span>
                    <span className="text-xl font-extrabold text-emerald-700 mt-1 block">
                      ৳{(taxVatReport.vatSummary?.allowableInputTaxRebateBDT || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200">
                    <span className="text-sky-700 font-bold uppercase block">GL 2040 VAT Payable</span>
                    <span className="text-xl font-extrabold text-[#0c4a6e] mt-1 block">
                      ৳{(taxVatReport.vatSummary?.netVatPayableToNBR_BDT || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs">
                        <th className="py-3 px-4">Tax / Duty Name</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Rate %</th>
                        <th className="py-3 px-4">Scope</th>
                        <th className="py-3 px-4">Recoverable</th>
                        <th className="py-3 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(taxVatReport.applicableTaxRules || []).map((t: TaxRuleRecord) => (
                        <tr key={t.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 font-bold text-slate-800">{t.taxName}</td>
                          <td className="py-3 px-4 uppercase text-xs font-mono text-slate-600">{t.taxType}</td>
                          <td className="py-3 px-4 font-extrabold text-[#0c4a6e]">{Number(t.ratePercent).toFixed(2)}%</td>
                          <td className="py-3 px-4 capitalize text-xs text-slate-600">{t.appliesTo}</td>
                          <td className="py-3 px-4 text-xs">{t.isRecoverable ? 'Yes (Rebatable)' : 'No'}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleTaxActive(t)}
                              className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                                t.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                              }`}
                            >
                              {t.isActive ? 'Active' : 'Paused'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      {selectedJournal && (
        <JournalDetailModal
          entry={selectedJournal}
          reversing={reversingId === selectedJournal.id}
          onClose={() => setSelectedJournal(null)}
          onPrint={() => printJournalVoucherPdf(selectedJournal)}
          onReverse={() => handleReverseEntry(selectedJournal)}
        />
      )}

      {showJournalModal && (
        <PostJournalModal
          accounts={accounts}
          initialMode={composerMode}
          onClose={() => setShowJournalModal(false)}
          onCreated={async () => {
            setShowJournalModal(false);
            showToast('Double-entry journal posted & General Ledger synced!');
            await handleRefresh();
          }}
          showToast={showToast}
        />
      )}

      {showAddAccountModal && (
        <GlAccountModal
          onClose={() => setShowAddAccountModal(false)}
          onSaved={async () => {
            setShowAddAccountModal(false);
            showToast('New GL account added to Chart of Accounts');
            await handleRefresh();
          }}
          showToast={showToast}
        />
      )}

      {editingAccount && (
        <GlAccountModal
          account={editingAccount}
          onClose={() => setEditingAccount(null)}
          onSaved={async () => {
            setEditingAccount(null);
            showToast('GL account updated in PostgreSQL');
            await handleRefresh();
          }}
          showToast={showToast}
        />
      )}

      {showAddBankModal && (
        <AddBankAccountModal
          accounts={accounts}
          onClose={() => setShowAddBankModal(false)}
          onSaved={async () => {
            setShowAddBankModal(false);
            showToast('Bank / MFS wallet registered & linked to GL!');
            await handleRefresh();
          }}
          showToast={showToast}
        />
      )}

      {showTransferModal && (
        <BankTransferModal
          bankAccounts={bankAccounts}
          onClose={() => setShowTransferModal(false)}
          onTransferred={async () => {
            setShowTransferModal(false);
            showToast('Inter-account transfer completed & journal entry posted!');
            await handleRefresh();
          }}
          showToast={showToast}
        />
      )}

      {reconcileTarget && (
        <ReconcileBankModal
          bank={reconcileTarget}
          accounts={accounts}
          onClose={() => setReconcileTarget(null)}
          onReconciled={async () => {
            setReconcileTarget(null);
            showToast('Bank statement reconciled & timestamp recorded!');
            await handleRefresh();
          }}
          showToast={showToast}
        />
      )}

      {showAddTaxModal && (
        <AddTaxRuleModal
          onClose={() => setShowAddTaxModal(false)}
          onSaved={async () => {
            setShowAddTaxModal(false);
            showToast('Tax & VAT rule added to NBR settings');
            await loadStatements();
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}

/* ============================================================================ */
/* SUB-COMPONENTS / MODALS                                                      */
/* ============================================================================ */

function JournalDetailModal({
  entry,
  reversing,
  onClose,
  onPrint,
  onReverse,
}: {
  entry: GeneralJournalEntry;
  reversing: boolean;
  onClose: () => void;
  onPrint: () => void;
  onReverse: () => void;
}) {
  const isVoid = entry.status === 'void';
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl text-[#0c4a6e]">{entry.entryNo}</span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  isVoid ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {(entry.status || 'posted').toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {entry.date} · Module: {entry.sourceModule} · Posted by: {entry.postedBy || 'system'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-sm text-slate-800">
          <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Narration</span>
          {entry.narration}
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="py-2.5 px-4">GL Code</th>
                <th className="py-2.5 px-4">Account Name</th>
                <th className="py-2.5 px-4 text-right">Debit</th>
                <th className="py-2.5 px-4 text-right">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(entry.lines || []).map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-700">{l.accountCode || '-'}</td>
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-slate-800">{l.accountName}</div>
                    {l.description && <div className="text-[11px] text-slate-500">{l.description}</div>}
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-emerald-700">
                    {l.debitBDT > 0 ? `৳${l.debitBDT.toLocaleString('en-IN')}` : '-'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-indigo-700">
                    {l.creditBDT > 0 ? `৳${l.creditBDT.toLocaleString('en-IN')}` : '-'}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-900 text-white font-bold">
                <td colSpan={2} className="py-2.5 px-4">Balanced Totals</td>
                <td className="py-2.5 px-4 text-right text-emerald-300">৳{entry.amountBDT.toLocaleString('en-IN')}</td>
                <td className="py-2.5 px-4 text-right text-sky-300">৳{entry.amountBDT.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onPrint}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
          >
            <FileText className="w-4 h-4" />
            <span>Print Voucher PDF</span>
          </button>
          {!isVoid && (
            <button
              type="button"
              disabled={reversing}
              onClick={onReverse}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{reversing ? 'Reversing...' : 'Reverse & Void Entry'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PostJournalModal({
  accounts,
  initialMode,
  onClose,
  onCreated,
  showToast,
}: {
  accounts: ChartAccountNode[];
  initialMode: 'voucher' | 'double_entry';
  onClose: () => void;
  onCreated: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [mode, setMode] = useState<'voucher' | 'double_entry'>(initialMode);
  const [referenceType, setReferenceType] = useState('manual');
  const [referenceId, setReferenceId] = useState('');
  const [narration, setNarration] = useState('');
  const [postedBy, setPostedBy] = useState('Finance Controller');
  const [submitting, setSubmitting] = useState(false);

  // Quick voucher fields
  const expenseOrAssetAccs = useMemo(
    () => accounts.filter((a) => a.category === 'Expense' || a.category === 'Liability' || a.category === 'Asset'),
    [accounts],
  );
  const paymentWalletAccs = useMemo(
    () => accounts.filter((a) => a.category === 'Asset' && (a.code.startsWith('10') || a.code === '1300')),
    [accounts],
  );
  const [voucherDebitAcc, setVoucherDebitAcc] = useState(
    expenseOrAssetAccs.find((a) => a.code === '6030')?.id || expenseOrAssetAccs[0]?.id || '',
  );
  const [voucherCreditAcc, setVoucherCreditAcc] = useState(
    paymentWalletAccs.find((a) => a.code === '1020')?.id || paymentWalletAccs[0]?.id || '',
  );
  const [voucherAmount, setVoucherAmount] = useState('');

  // Full double-entry lines
  const [lines, setLines] = useState<{ accountId: string; debitBDT: string; creditBDT: string; description: string }[]>([
    { accountId: accounts.find((a) => a.code === '6040')?.id || accounts[0]?.id || '', debitBDT: '', creditBDT: '', description: '' },
    { accountId: accounts.find((a) => a.code === '1020')?.id || accounts[1]?.id || '', debitBDT: '', creditBDT: '', description: '' },
  ]);

  const totalDebit = lines.reduce((s, l) => s + (Math.round(Number(l.debitBDT)) || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (Math.round(Number(l.creditBDT)) || 0), 0);
  const isBalanced = totalDebit > 0 && totalDebit === totalCredit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!narration.trim()) {
      showToast('Please enter narration/description');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'voucher') {
        const amt = Math.round(Number(voucherAmount));
        if (!amt || amt <= 0) {
          showToast('Amount must be greater than 0 BDT');
          setSubmitting(false);
          return;
        }
        await AdminApi.createJournalEntry({
          referenceType,
          referenceId: referenceId.trim() || undefined,
          narration: narration.trim(),
          postedBy: postedBy.trim() || 'Finance Controller',
          lines: [
            { accountId: voucherDebitAcc, debitBDT: amt, creditBDT: 0, description: narration.trim() },
            { accountId: voucherCreditAcc, debitBDT: 0, creditBDT: amt, description: narration.trim() },
          ],
        });
      } else {
        if (!isBalanced) {
          showToast('Total Debits must equal Total Credits before posting');
          setSubmitting(false);
          return;
        }
        await AdminApi.createJournalEntry({
          referenceType,
          referenceId: referenceId.trim() || undefined,
          narration: narration.trim(),
          postedBy: postedBy.trim() || 'Finance Controller',
          lines: lines.map((l) => ({
            accountId: l.accountId,
            debitBDT: Math.round(Number(l.debitBDT)) || 0,
            creditBDT: Math.round(Number(l.creditBDT)) || 0,
            description: l.description.trim() || undefined,
          })),
        });
      }
      await onCreated();
    } catch (err: any) {
      showToast(err?.message || 'Failed to post journal entry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-sky-600" />
            <h3 className="font-extrabold text-lg text-[#0c4a6e]">Post Double-Entry Journal / Voucher</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2 bg-slate-100 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setMode('voucher')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'voucher' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            Quick Expense / Payment Voucher
          </button>
          <button
            type="button"
            onClick={() => setMode('double_entry')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'double_entry' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            Custom Multi-Line Journal (DR / CR)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Source Module</label>
            <select
              value={referenceType}
              onChange={(e) => setReferenceType(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold"
            >
              <option value="manual">Manual / Operating Expense</option>
              <option value="sale_retail">Retail Sales</option>
              <option value="sale_wholesale">Wholesale B2B</option>
              <option value="procurement">Procurement / Customs</option>
              <option value="service">Care Lab Servicing</option>
              <option value="payroll">Payroll Adjustment</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Reference / Invoice #</label>
            <input
              type="text"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              placeholder="e.g. EXP-2026-104"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Posted By</label>
            <input
              type="text"
              value={postedBy}
              onChange={(e) => setPostedBy(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Narration / Description *</label>
          <input
            type="text"
            required
            value={narration}
            onChange={(e) => setNarration(e.target.value)}
            placeholder="e.g. Monthly Dhanmondi Central Hub Rent & Utilities Payment"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
          />
        </div>

        {mode === 'voucher' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-sky-50/70 border border-sky-100">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Debit Account (Expense / Liability / Asset)</label>
              <select
                value={voucherDebitAcc}
                onChange={(e) => setVoucherDebitAcc(e.target.value)}
                className="w-full text-xs bg-white border border-slate-200 rounded-xl px-2.5 py-2 font-semibold"
              >
                {accounts.map((a) => (
                  <option key={a.id || a.code} value={a.id || `acc_${a.code}`}>
                    {a.code} — {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Paid From (Credit Bank / MFS / Cash)</label>
              <select
                value={voucherCreditAcc}
                onChange={(e) => setVoucherCreditAcc(e.target.value)}
                className="w-full text-xs bg-white border border-slate-200 rounded-xl px-2.5 py-2 font-semibold"
              >
                {accounts.map((a) => (
                  <option key={a.id || a.code} value={a.id || `acc_${a.code}`}>
                    {a.code} — {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Amount (BDT) *</label>
              <input
                type="number"
                min={1}
                required
                value={voucherAmount}
                onChange={(e) => setVoucherAmount(e.target.value)}
                placeholder="e.g. 25000"
                className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-600">Ledger Split Lines</span>
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    { accountId: accounts[0]?.id || '', debitBDT: '', creditBDT: '', description: '' },
                  ])
                }
                className="text-xs font-bold text-sky-700 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line
              </button>
            </div>
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
                <select
                  value={line.accountId}
                  onChange={(e) =>
                    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, accountId: e.target.value } : l)))
                  }
                  className="col-span-5 text-xs bg-white border border-slate-200 rounded-lg px-2 py-2 font-semibold"
                >
                  {accounts.map((a) => (
                    <option key={a.id || a.code} value={a.id || `acc_${a.code}`}>
                      {a.code} — {a.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  placeholder="Debit"
                  value={line.debitBDT}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, i) => (i === idx ? { ...l, debitBDT: e.target.value, creditBDT: '' } : l)),
                    )
                  }
                  className="col-span-3 text-xs bg-white border border-slate-200 rounded-lg px-2 py-2 text-right font-bold text-emerald-700"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Credit"
                  value={line.creditBDT}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, i) => (i === idx ? { ...l, creditBDT: e.target.value, debitBDT: '' } : l)),
                    )
                  }
                  className="col-span-3 text-xs bg-white border border-slate-200 rounded-lg px-2 py-2 text-right font-bold text-indigo-700"
                />
                <button
                  type="button"
                  disabled={lines.length <= 2}
                  onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg disabled:opacity-30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900 text-white text-xs font-bold">
              <span>
                DR: ৳{totalDebit.toLocaleString('en-IN')} | CR: ৳{totalCredit.toLocaleString('en-IN')}
              </span>
              <span className={isBalanced ? 'text-emerald-400' : 'text-amber-400'}>
                {isBalanced
                  ? 'Balanced ✓'
                  : `Out of balance by ৳${Math.abs(totalDebit - totalCredit).toLocaleString('en-IN')}`}
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || (mode === 'double_entry' && !isBalanced)}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50"
          >
            {submitting ? 'Posting...' : 'Post to General Ledger'}
          </button>
        </div>
      </form>
    </div>
  );
}

function GlAccountModal({
  account,
  onClose,
  onSaved,
  showToast,
}: {
  account?: ChartAccountNode;
  onClose: () => void;
  onSaved: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const isEdit = Boolean(account);
  const [code, setCode] = useState(account?.code || '');
  const [name, setName] = useState(account?.name || '');
  const [category, setCategory] = useState<string>(account?.category.toLowerCase() || 'expense');
  const [subCategory, setSubCategory] = useState(account?.subCategory || 'operating_expense');
  const [normalBalance, setNormalBalance] = useState<string>(account?.type.toLowerCase() || 'debit');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [description, setDescription] = useState(account?.description || '');
  const [saving, setSaving] = useState(false);

  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    if (cat === 'asset') {
      setSubCategory('current_asset');
      setNormalBalance('debit');
    } else if (cat === 'expense') {
      setSubCategory('operating_expense');
      setNormalBalance('debit');
    } else if (cat === 'liability') {
      setSubCategory('current_liability');
      setNormalBalance('credit');
    } else if (cat === 'equity') {
      setSubCategory('equity');
      setNormalBalance('credit');
    } else if (cat === 'revenue') {
      setSubCategory('operating_revenue');
      setNormalBalance('credit');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEdit && account) {
        await AdminApi.updateAccountingAccount(account.id || `acc_${account.code}`, {
          name: name.trim(),
          subCategory,
          description: description.trim() || undefined,
        });
      } else {
        await AdminApi.createAccountingAccount({
          code: code.trim(),
          name: name.trim(),
          category,
          subCategory,
          normalBalance,
          currentBalanceBDT: Math.max(0, Math.round(Number(openingBalance) || 0)),
          description: description.trim() || undefined,
        });
      }
      await onSaved();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save GL account');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-extrabold text-lg text-[#0c4a6e]">
            {isEdit ? `Edit GL Account (${account?.code})` : 'Create New General Ledger Account'}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">GL Code *</label>
            <input
              type="text"
              required
              disabled={isEdit}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6070"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono disabled:opacity-60"
            />
          </div>
          <div className="col-span-2">
            <label className="text-xs font-bold text-slate-600 block mb-1">Account Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Office Stationery & Printing"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            />
          </div>
        </div>

        {!isEdit && (
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 font-semibold"
              >
                <option value="asset">Asset</option>
                <option value="liability">Liability</option>
                <option value="equity">Equity</option>
                <option value="revenue">Revenue</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Normal Balance</label>
              <select
                value={normalBalance}
                onChange={(e) => setNormalBalance(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 font-semibold"
              >
                <option value="debit">Debit</option>
                <option value="credit">Credit</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Opening BDT</label>
              <input
                type="number"
                min={0}
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-bold"
              />
            </div>
          </div>
        )}

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Sub-Category</label>
          <select
            value={subCategory}
            onChange={(e) => setSubCategory(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold"
          >
            <option value="current_asset">Current Asset</option>
            <option value="fixed_asset">Fixed Asset</option>
            <option value="current_liability">Current Liability</option>
            <option value="long_term_liability">Long-Term Liability</option>
            <option value="equity">Owner Equity</option>
            <option value="operating_revenue">Operating Revenue</option>
            <option value="operating_expense">Operating Expense / COGS</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional ledger notes"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Account'}
          </button>
        </div>
      </form>
    </div>
  );
}

function AddBankAccountModal({
  accounts,
  onClose,
  onSaved,
  showToast,
}: {
  accounts: ChartAccountNode[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [branch, setBranch] = useState('');
  const [accountType, setAccountType] = useState('bank_account');
  const [glAccountId, setGlAccountId] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [routingNumber, setRoutingNumber] = useState('');
  const [saving, setSaving] = useState(false);

  const assetAccounts = accounts.filter((a) => a.category === 'Asset');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await AdminApi.createBankAccount({
        accountName: accountName.trim(),
        accountNumber: accountNumber.trim(),
        bankName: bankName.trim(),
        branch: branch.trim() || undefined,
        accountType,
        glAccountId: glAccountId || undefined,
        currentBalanceBDT: Math.max(0, Math.round(Number(openingBalance) || 0)),
        routingNumber: routingNumber.trim() || undefined,
      });
      await onSaved();
    } catch (err: any) {
      showToast(err?.message || 'Failed to register bank account');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-extrabold text-lg text-[#0c4a6e]">Add Bank / MFS / Cash Account</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-bold text-slate-600 block mb-1">Display Account Name *</label>
            <input
              type="text"
              required
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="e.g. City Bank Ltd - Dhanmondi Hub"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Bank / Provider Name *</label>
            <input
              type="text"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="City Bank PLC / Nagad"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Account / Merchant # *</label>
            <input
              type="text"
              required
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="15029831100"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Account Type</label>
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 font-semibold"
            >
              <option value="bank_account">Corporate Bank Account</option>
              <option value="bkash_merchant">bKash Merchant Wallet</option>
              <option value="nagad_merchant">Nagad Merchant Wallet</option>
              <option value="cash_drawer">Showroom Cash Register</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Opening Balance (BDT)</label>
            <input
              type="number"
              min={0}
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Branch (Optional)</label>
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="Dhanmondi Branch"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Routing # (Optional)</label>
            <input
              type="text"
              value={routingNumber}
              onChange={(e) => setRoutingNumber(e.target.value)}
              placeholder="095261358"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono"
            />
          </div>
          <div className="col-span-2">
            <label className="text-xs font-bold text-slate-600 block mb-1">Linked GL Asset Account</label>
            <select
              value={glAccountId}
              onChange={(e) => setGlAccountId(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold"
            >
              <option value="">Auto-Create Dedicated 10xx GL Asset Account (Recommended)</option>
              {assetAccounts.map((a) => (
                <option key={a.id || a.code} value={a.id || `acc_${a.code}`}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? 'Registering...' : 'Register Account'}
          </button>
        </div>
      </form>
    </div>
  );
}

function BankTransferModal({
  bankAccounts,
  onClose,
  onTransferred,
  showToast,
}: {
  bankAccounts: BankAccountRecord[];
  onClose: () => void;
  onTransferred: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [fromId, setFromId] = useState(bankAccounts[0]?.id || '');
  const [toId, setToId] = useState(bankAccounts[1]?.id || bankAccounts[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(amount));
    if (!amt || amt <= 0) {
      showToast('Enter a valid transfer amount');
      return;
    }
    setSubmitting(true);
    try {
      await AdminApi.createBankTransfer({
        fromBankAccountId: fromId,
        toBankAccountId: toId,
        amountBDT: amt,
        narration: narration.trim() || undefined,
      });
      await onTransferred();
    } catch (err: any) {
      showToast(err?.message || 'Fund transfer failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-sky-600" />
            <h3 className="font-extrabold text-lg text-[#0c4a6e]">Inter-Account Fund Transfer</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">From Source Wallet</label>
          <select
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold"
          >
            {bankAccounts.map((b) => (
              <option key={b.id} value={b.id}>
                {b.accountName} (৳{b.currentBalanceBDT.toLocaleString('en-IN')})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">To Destination Wallet</label>
          <select
            value={toId}
            onChange={(e) => setToId(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold"
          >
            {bankAccounts.map((b) => (
              <option key={b.id} value={b.id}>
                {b.accountName} (৳{b.currentBalanceBDT.toLocaleString('en-IN')})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Amount (BDT) *</label>
          <input
            type="number"
            min={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 20000"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-bold"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Narration (Optional)</label>
          <input
            type="text"
            value={narration}
            onChange={(e) => setNarration(e.target.value)}
            placeholder="e.g. Deposit Showroom Cash into EBL Current"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || fromId === toId}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50"
          >
            {submitting ? 'Transferring...' : 'Execute & Post Journal'}
          </button>
        </div>
      </form>
    </div>
  );
}

function ReconcileBankModal({
  bank,
  accounts,
  onClose,
  onReconciled,
  showToast,
}: {
  bank: BankAccountRecord;
  accounts: ChartAccountNode[];
  onClose: () => void;
  onReconciled: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [statementBal, setStatementBal] = useState(String(bank.currentBalanceBDT));
  const [postAdj, setPostAdj] = useState(false);
  const [adjAccId, setAdjAccId] = useState(accounts.find((a) => a.code === '6040')?.id || 'acc_6040');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const parsedStmt = Math.max(0, Math.round(Number(statementBal) || 0));
  const diff = parsedStmt - bank.currentBalanceBDT;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await AdminApi.reconcileBankAccount(bank.id, {
        statementBalanceBDT: parsedStmt,
        notes: notes.trim() || undefined,
        postAdjustmentEntry: diff !== 0 ? postAdj : false,
        adjustmentAccountId: adjAccId,
      });
      await onReconciled();
    } catch (err: any) {
      showToast(err?.message || 'Reconciliation failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-extrabold text-lg text-[#0c4a6e]">Reconcile {bank.accountName}</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 flex justify-between text-xs font-bold text-slate-600">
          <span>Book Balance ({bank.glAccountId || 'GL'}):</span>
          <span className="text-[#0c4a6e] text-sm">৳{bank.currentBalanceBDT.toLocaleString('en-IN')}</span>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Bank / Merchant Statement Balance (BDT) *</label>
          <input
            type="number"
            min={0}
            required
            value={statementBal}
            onChange={(e) => setStatementBal(e.target.value)}
            className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-bold"
          />
        </div>

        {diff !== 0 && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2.5 text-xs">
            <div className="font-bold text-amber-800">
              Difference Detected: {diff > 0 ? `+৳${diff.toLocaleString('en-IN')}` : `-৳${Math.abs(diff).toLocaleString('en-IN')}`}
            </div>
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={postAdj}
                onChange={(e) => setPostAdj(e.target.checked)}
                className="rounded"
              />
              <span>Auto-post balanced GL adjustment entry</span>
            </label>
            {postAdj && (
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Offsetting GL Account (Bank Fee / Interest)</label>
                <select
                  value={adjAccId}
                  onChange={(e) => setAdjAccId(e.target.value)}
                  className="w-full text-xs bg-white border border-amber-200 rounded-xl px-2.5 py-2 font-semibold"
                >
                  {accounts.map((a) => (
                    <option key={a.id || a.code} value={a.id || `acc_${a.code}`}>
                      {a.code} — {a.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Audit Notes (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Monthly bank charge / merchant settlement verified"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || (diff !== 0 && !postAdj)}
            className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? 'Confirming...' : 'Confirm Reconciliation'}
          </button>
        </div>
      </form>
    </div>
  );
}

function AddTaxRuleModal({
  onClose,
  onSaved,
  showToast,
}: {
  onClose: () => void;
  onSaved: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [taxName, setTaxName] = useState('');
  const [ratePercent, setRatePercent] = useState('5');
  const [taxType, setTaxType] = useState('vat');
  const [appliesTo, setAppliesTo] = useState('all');
  const [isRecoverable, setIsRecoverable] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await AdminApi.createTaxSetting({
        taxName: taxName.trim(),
        ratePercent: Number(ratePercent) || 0,
        taxType,
        appliesTo,
        isRecoverable,
      });
      await onSaved();
    } catch (err: any) {
      showToast(err?.message || 'Failed to add tax rule');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-extrabold text-lg text-[#0c4a6e]">Add NBR Tax / VAT Rule</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Rule Name *</label>
          <input
            type="text"
            required
            value={taxName}
            onChange={(e) => setTaxName(e.target.value)}
            placeholder="e.g. Service Center Labor VAT (5%)"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Type</label>
            <select
              value={taxType}
              onChange={(e) => setTaxType(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 font-semibold"
            >
              <option value="vat">VAT</option>
              <option value="ait">AIT</option>
              <option value="custom_duty">Custom Duty</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Rate (%)</label>
            <input
              type="number"
              step="0.01"
              min={0}
              required
              value={ratePercent}
              onChange={(e) => setRatePercent(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Applies To</label>
            <select
              value={appliesTo}
              onChange={(e) => setAppliesTo(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 font-semibold"
            >
              <option value="all">All</option>
              <option value="sales">Sales</option>
              <option value="procurement">Procurement</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={isRecoverable}
            onChange={(e) => setIsRecoverable(e.target.checked)}
            className="rounded"
          />
          <span>Recoverable / Eligible for NBR Input Rebate</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Tax Rule'}
          </button>
        </div>
      </form>
    </div>
  );
}
