import React, { useState, useMemo, useCallback } from 'react';
import {
  DollarSign,
  Coffee,
  Truck,
  Zap,
  Wrench,
  Flame,
  Globe,
  Users,
  HeartHandshake,
  FileText,
  Receipt,
  Plus,
  Search,
  Printer,
  Eye,
  RotateCcw,
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  X,
  CreditCard,
  Building2,
  Layers,
} from 'lucide-react';
import {
  ChartAccountNode,
  GeneralJournalEntry,
  BankAccountRecord,
  FinancialSummaryReport,
} from '../types';
import { AdminApi } from '../api';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';

interface Props {
  accounts: ChartAccountNode[];
  journal: GeneralJournalEntry[];
  bankAccounts?: BankAccountRecord[];
  summary: FinancialSummaryReport;
  backendConnected?: boolean;
  onRefreshAccounting?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

export interface OpExCategoryDef {
  id: string;
  name: string;
  glCode: string;
  glName: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  badgeBg: string;
  badgeText: string;
  quickSuggestions: string[];
}

export const OPEX_CATEGORIES: OpExCategoryDef[] = [
  {
    id: 'pantry',
    name: 'Refreshment & Pantry',
    glCode: '6070',
    glName: 'Daily Office Refreshment & Pantry',
    icon: Coffee,
    color: '#d97706',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-700',
    quickSuggestions: [
      'Morning milk tea, Nescafe coffee & Marie biscuits for team',
      '4x 20L Kinley Mineral Water Jars for water dispensers',
      'Afternoon snacks, bakery cookies & bananas for staff',
      'Sugar, condensed milk, tea leaves & instant coffee refill',
    ],
  },
  {
    id: 'stationery',
    name: 'Stationeries & Printing',
    glCode: '6080',
    glName: 'Office Stationeries, Printing & Admin Supplies',
    icon: FileText,
    color: '#0284c7',
    badgeBg: 'bg-sky-50 border-sky-200',
    badgeText: 'text-sky-700',
    quickSuggestions: [
      '2x Reams A4 Double-A printing paper & file folders',
      'HP LaserJet 85A black toner cartridge refill',
      'Box of 80mm POS thermal receipt paper rolls',
      'Barcode thermal sticker rolls & packaging clear tape',
    ],
  },
  {
    id: 'logistics',
    name: 'Conveyance & Courier',
    glCode: '6090',
    glName: 'Daily Conveyance, Errand Fares & Local Logistics',
    icon: Truck,
    color: '#6366f1',
    badgeBg: 'bg-indigo-50 border-indigo-200',
    badgeText: 'text-indigo-700',
    quickSuggestions: [
      'Pathao Parcel delivery for 3 warranty replacement handsets',
      'Staff errand rickshaw & CNG fare for bank cash deposit',
      'Steadfast Courier urgent parcel dispatch to Chittagong Hub',
      'Rider bike fuel allowance for urgent client home delivery',
    ],
  },
  {
    id: 'utilities',
    name: 'Utilities & Internet',
    glCode: '6040',
    glName: 'Utilities, Electricity & Fiber Internet',
    icon: Zap,
    color: '#eab308',
    badgeBg: 'bg-yellow-50 border-yellow-200',
    badgeText: 'text-yellow-800',
    quickSuggestions: [
      'DESCO commercial electricity prepaid meter recharge - Hub',
      'AmberIT dedicated 100Mbps optical fiber broadband bill',
      'Dhaka WASA commercial water & sewerage monthly bill',
      'Prepaid emergency power card token recharge',
    ],
  },
  {
    id: 'maintenance',
    name: 'Repairs & Maintenance',
    glCode: '6100',
    glName: 'Office Repairs, Maintenance & Housekeeping',
    icon: Wrench,
    color: '#059669',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-emerald-700',
    quickSuggestions: [
      'Central Hub inverter AC coil cleaning, jet wash & gas top-up',
      'Monthly office housekeeping supplies, floor mops & Harpic',
      'Electrical switchboard wiring repair & LED tube lights replace',
      'Door lock replacement & glass door hydraulic closer adjustment',
    ],
  },
  {
    id: 'fuel',
    name: 'Generator & Backup Power',
    glCode: '6110',
    glName: 'Generator Fuel & Emergency Power',
    icon: Flame,
    color: '#ea580c',
    badgeBg: 'bg-orange-50 border-orange-200',
    badgeText: 'text-orange-700',
    quickSuggestions: [
      '35 Litres Diesel fuel for Central Hub backup generator',
      'Generator engine oil change, fuel filter & service charge',
      'Emergency UPS backup battery maintenance & terminal cleaning',
    ],
  },
  {
    id: 'saas',
    name: 'SaaS & Subscriptions',
    glCode: '6120',
    glName: 'Software Subscriptions, Cloud SaaS & IT Tools',
    icon: Globe,
    color: '#2563eb',
    badgeBg: 'bg-blue-50 border-blue-200',
    badgeText: 'text-blue-700',
    quickSuggestions: [
      'Google Workspace Enterprise 15-seat email license monthly',
      'AWS Cloud servers & PostgreSQL automated backup subscription',
      'Reneoo.com domain renewal & Cloudflare SSL security package',
      'Cyber Console POS & SMS gateway balance recharge',
    ],
  },
  {
    id: 'bank_fees',
    name: 'Bank & Gateway Charges',
    glCode: '6130',
    glName: 'Bank Charges, MFS Commission & Gateway Fees',
    icon: CreditCard,
    color: '#7c3aed',
    badgeBg: 'bg-purple-50 border-purple-200',
    badgeText: 'text-purple-700',
    quickSuggestions: [
      'bKash Merchant gateway 1.5% cash-out commission deduction',
      'City Bank POS card swipe machine monthly rental & settlement',
      'EBL corporate checking account ledger fee & excise stamp duty',
    ],
  },
  {
    id: 'hospitality',
    name: 'Client Hospitality',
    glCode: '6140',
    glName: 'Entertainment, Hospitality & Client Meetings',
    icon: Users,
    color: '#db2777',
    badgeBg: 'bg-pink-50 border-pink-200',
    badgeText: 'text-pink-700',
    quickSuggestions: [
      'Corporate wholesale buyer meeting lunch & executive refreshments',
      'VIP walk-in customer premium mineral water & espresso coffee',
      'Supplier delegation meeting fruit basket & refreshment platter',
    ],
  },
  {
    id: 'welfare',
    name: 'Staff Welfare & Medical',
    glCode: '6150',
    glName: 'Staff Welfare, Medical & Emergency Petty Cash',
    icon: HeartHandshake,
    color: '#dc2626',
    badgeBg: 'bg-rose-50 border-rose-200',
    badgeText: 'text-rose-700',
    quickSuggestions: [
      'First aid emergency refill (Savlon, bandages, Paracetamol, ORSaline)',
      'Staff emergency transit medical allowance',
      'Overtime late-night dinner for inventory verification crew',
    ],
  },
  {
    id: 'misc',
    name: 'Miscellaneous OpEx',
    glCode: '6160',
    glName: 'Miscellaneous Office & Incidental Expenses',
    icon: Receipt,
    color: '#475569',
    badgeBg: 'bg-slate-100 border-slate-300',
    badgeText: 'text-slate-700',
    quickSuggestions: [
      'City Corporation municipal trade license fee & stamp duty',
      'Postal courier stamp charges & notarization document fee',
      'Office key duplication & incidental hardware supplies',
    ],
  },
];

function amountInWordsBDT(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  if (rounded === 0) return 'Zero Taka Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertChunk(n: number): string {
    let str = '';
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      str += ones[n] + ' ';
    }
    return str.trim();
  }

  let crore = Math.floor(rounded / 10000000);
  let remainder = rounded % 10000000;
  let lakh = Math.floor(remainder / 100000);
  remainder = remainder % 100000;
  let thousand = Math.floor(remainder / 1000);
  remainder = remainder % 1000;

  let parts: string[] = [];
  if (crore > 0) parts.push(convertChunk(crore) + ' Crore');
  if (lakh > 0) parts.push(convertChunk(lakh) + ' Lakh');
  if (thousand > 0) parts.push(convertChunk(thousand) + ' Thousand');
  if (remainder > 0) parts.push(convertChunk(remainder));

  return parts.join(' ').trim() + ' Taka Only';
}

export function DailyOpExManager({
  accounts,
  journal,
  bankAccounts = [],
  summary,
  backendConnected = true,
  onRefreshAccounting,
  showToast,
}: Props) {
  const [dateFilter, setDateFilter] = useState<'today' | 'yesterday' | '7d' | 'mtd' | 'all' | 'custom'>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showLogModal, setShowLogModal] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<GeneralJournalEntry | null>(null);
  const [reversingId, setReversingId] = useState<string | null>(null);

  // Identify all OpEx entries
  const allOpExEntries = useMemo(() => {
    return journal.filter((j) => {
      const ref = String(j.referenceType || '').toLowerCase();
      const src = String(j.sourceModule || '').toLowerCase();
      const num = String(j.entryNo || '').toUpperCase();
      if (ref === 'daily_opex' || ref === 'office_expense' || src === 'daily opex' || num.startsWith('OPEX')) {
        return true;
      }
      if (j.lines && j.lines.some((l) => l.accountCode.startsWith('6') && l.debitBDT > 0)) {
        return true;
      }
      return false;
    });
  }, [journal]);

  // Filtered entries based on active controls
  const filteredEntries = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const yesterdayStr = new Date(now.getTime() - 24 * 3600 * 1000).toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    const mtdStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const q = searchQuery.trim().toLowerCase();

    return allOpExEntries.filter((entry) => {
      // Date filter
      const entryIso = entry.isoDate || entry.date;
      const entryDate = entryIso ? new Date(entryIso) : null;
      const entryDayStr = entryIso ? entryIso.slice(0, 10) : '';

      if (dateFilter === 'today' && entryDayStr !== todayStr) return false;
      if (dateFilter === 'yesterday' && entryDayStr !== yesterdayStr) return false;
      if (dateFilter === '7d' && entryDate && entryDate < sevenDaysAgo) return false;
      if (dateFilter === 'mtd' && entryDate && entryDate < mtdStart) return false;
      if (dateFilter === 'custom') {
        if (customFrom && entryDayStr < customFrom) return false;
        if (customTo && entryDayStr > customTo) return false;
      }

      // Category filter
      if (categoryFilter !== 'all') {
        const catDef = OPEX_CATEGORIES.find((c) => c.id === categoryFilter);
        if (catDef) {
          const hasMatchingLine = entry.lines?.some((l) => l.accountCode === catDef.glCode);
          const hasMatchingNarration = entry.narration.toLowerCase().includes(catDef.name.toLowerCase());
          if (!hasMatchingLine && !hasMatchingNarration) return false;
        }
      }

      // Search Query
      if (q) {
        const matchNo = entry.entryNo.toLowerCase().includes(q);
        const matchNar = entry.narration.toLowerCase().includes(q);
        const matchRef = (entry.referenceId || '').toLowerCase().includes(q);
        const matchBy = (entry.postedBy || '').toLowerCase().includes(q);
        const matchAcc = (entry.debitAccount || '').toLowerCase().includes(q) || (entry.creditAccount || '').toLowerCase().includes(q);
        if (!matchNo && !matchNar && !matchRef && !matchBy && !matchAcc) return false;
      }

      return true;
    });
  }, [allOpExEntries, dateFilter, customFrom, customTo, categoryFilter, searchQuery]);

  // OpEx KPI Metrics
  const metrics = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const mtdStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let todaySpend = 0;
    let todayCount = 0;
    let mtdSpend = 0;
    let mtdCount = 0;
    let totalFilteredSpend = 0;

    const catSpendMap: Record<string, number> = {};

    allOpExEntries.forEach((entry) => {
      const entryIso = entry.isoDate || entry.date;
      const entryDayStr = entryIso ? entryIso.slice(0, 10) : '';
      const entryDate = entryIso ? new Date(entryIso) : null;
      const amt = Number(entry.amountBDT) || 0;

      if (entryDayStr === todayStr) {
        todaySpend += amt;
        todayCount++;
      }

      if (entryDate && entryDate >= mtdStart) {
        mtdSpend += amt;
        mtdCount++;
      }

      // Check category
      OPEX_CATEGORIES.forEach((cat) => {
        const match = entry.lines?.some((l) => l.accountCode === cat.glCode);
        if (match) {
          catSpendMap[cat.name] = (catSpendMap[cat.name] || 0) + amt;
        }
      });
    });

    filteredEntries.forEach((e) => {
      totalFilteredSpend += Number(e.amountBDT) || 0;
    });

    // Liquid Petty Cash Vault balance
    const cashAcc = accounts.find((a) => a.code === '1010');
    const pettyCashVaultBDT = cashAcc?.balanceBDT ?? bankAccounts.find((b) => b.accountType === 'cash_drawer')?.currentBalanceBDT ?? 41000;

    // Average daily run-rate this month
    const dayOfMonth = Math.max(1, now.getDate());
    const dailyRunRateBDT = Math.round(mtdSpend / dayOfMonth);

    // Top Category
    let topCategory = 'Office Pantry & Logistics';
    let maxSpend = 0;
    Object.entries(catSpendMap).forEach(([name, spend]) => {
      if (spend > maxSpend) {
        maxSpend = spend;
        topCategory = name;
      }
    });

    return {
      todaySpend,
      todayCount,
      mtdSpend,
      mtdCount,
      totalFilteredSpend,
      pettyCashVaultBDT,
      dailyRunRateBDT,
      topCategory,
      catSpendMap,
    };
  }, [allOpExEntries, filteredEntries, accounts, bankAccounts]);

  // Helper to determine entry category badge
  const getEntryCategoryBadge = (entry: GeneralJournalEntry) => {
    let matchedCat = OPEX_CATEGORIES.find((cat) =>
      entry.lines?.some((l) => l.accountCode === cat.glCode)
    );
    if (!matchedCat) {
      matchedCat = OPEX_CATEGORIES.find((cat) =>
        entry.narration.toLowerCase().includes(cat.name.toLowerCase())
      );
    }
    if (!matchedCat) {
      matchedCat = OPEX_CATEGORIES[OPEX_CATEGORIES.length - 1]; // misc
    }

    const Icon = matchedCat.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${matchedCat.badgeBg} ${matchedCat.badgeText}`}>
        <Icon className="w-3.5 h-3.5" />
        <span>{matchedCat.name}</span>
      </span>
    );
  };

  // Helper to print all filtered vouchers in an executive daily register sheet
  const handlePrintDailyRegister = useCallback(() => {
    const now = new Date();
    const rowsHtml = filteredEntries
      .map((e, idx) => {
        return `
          <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
            <td style="padding: 8px 6px; font-family: monospace; font-weight: bold; color: #0f172a;">${idx + 1}</td>
            <td style="padding: 8px 6px; font-family: monospace; color: #0284c7; font-weight: bold;">${escapeHtmlText(e.entryNo)}</td>
            <td style="padding: 8px 6px; white-space: nowrap;">${escapeHtmlText(e.date || '')}</td>
            <td style="padding: 8px 6px; font-weight: 600; color: #334155;">${escapeHtmlText(e.debitAccount)}</td>
            <td style="padding: 8px 6px; color: #1e293b; max-width: 280px;">${escapeHtmlText(e.narration)}</td>
            <td style="padding: 8px 6px; color: #64748b;">${escapeHtmlText(e.creditAccount)}</td>
            <td style="padding: 8px 6px; color: #475569;">${escapeHtmlText(e.postedBy || 'Admin')}</td>
            <td style="padding: 8px 6px; text-align: right; font-weight: bold; color: #0f172a; font-family: monospace;">৳${e.amountBDT.toLocaleString('en-IN')}</td>
          </tr>
        `;
      })
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Reneoo Daily OpEx Register - ${now.toISOString().slice(0, 10)}</title>
        <style>
          @page { size: A4 landscape; margin: 15mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 15px; }
          .header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: flex-end; }
          .title { font-size: 18px; font-weight: 800; color: #0c4a6e; text-transform: uppercase; letter-spacing: 0.5px; }
          .subtitle { font-size: 11px; color: #64748b; margin-top: 3px; }
          .meta-box { font-size: 11px; color: #475569; text-align: right; line-height: 1.4; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th { background: #f8fafc; border-bottom: 2px solid #cbd5e1; padding: 8px 6px; text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; }
          .summary-card { background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 10px 15px; margin-top: 15px; display: flex; justify-content: space-between; align-items: center; }
          .signatures { margin-top: 45px; display: flex; justify-content: space-between; font-size: 11px; color: #334155; }
          .sig-line { width: 180px; border-top: 1px dashed #64748b; text-align: center; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">Reneoo Tech Ltd &bull; Daily Operations Cost Register</div>
            <div class="subtitle">Central Operations Hub (Dhanmondi HQ) &bull; Official Petty Cash & Operational Expense Audit</div>
          </div>
          <div class="meta-box">
            <div><strong>Generated:</strong> ${now.toLocaleString('en-GB')}</div>
            <div><strong>Filter Period:</strong> ${dateFilter.toUpperCase()} (${filteredEntries.length} Vouchers)</div>
            <div><strong>Liquid Cash Drawer:</strong> ৳${metrics.pettyCashVaultBDT.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 30px;">#</th>
              <th>Voucher No</th>
              <th>Date & Time</th>
              <th>GL Account</th>
              <th>Expense Particulars</th>
              <th>Paid Via</th>
              <th>Disbursed To / Handled By</th>
              <th style="text-align: right;">Amount (BDT)</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="8" style="text-align: center; padding: 20px; color: #94a3b8;">No expense vouchers match the selected filter.</td></tr>'}
          </tbody>
        </table>

        <div class="summary-card">
          <div style="font-size: 12px; font-weight: bold; color: #0369a1;">
            TOTAL VOUCHERS: ${filteredEntries.length} &bull; TOTAL DISBURSED:
          </div>
          <div style="font-size: 16px; font-weight: 800; color: #0c4a6e; font-family: monospace;">
            ৳${metrics.totalFilteredSpend.toLocaleString('en-IN')}
          </div>
        </div>

        <div class="signatures">
          <div class="sig-line">
            <strong>Prepared By</strong><br>
            <span style="font-size: 10px; color: #64748b;">Office Admin / Accounts</span>
          </div>
          <div class="sig-line">
            <strong>Checked & Verified</strong><br>
            <span style="font-size: 10px; color: #64748b;">Internal Audit Executive</span>
          </div>
          <div class="sig-line">
            <strong>Approved By</strong><br>
            <span style="font-size: 10px; color: #64748b;">Operations Director</span>
          </div>
          <div class="sig-line">
            <strong>Cashier / Drawer Sign</strong><br>
            <span style="font-size: 10px; color: #64748b;">Vault Custodian</span>
          </div>
        </div>
      </body>
      </html>
    `;

    printHtmlDocument(html, (err) => showToast(err));
  }, [filteredEntries, dateFilter, metrics, showToast]);

  // Handle Void / Reverse Voucher
  const handleReverseVoucher = async (entry: GeneralJournalEntry) => {
    if (!backendConnected) {
      showToast('Backend offline - cannot reverse journal entry');
      return;
    }
    const confirmRev = window.confirm(
      `Are you sure you want to VOID voucher ${entry.entryNo} for ৳${entry.amountBDT.toLocaleString('en-IN')}?\nThis will post an offsetting reversal journal entry and restore the payment balance.`
    );
    if (!confirmRev) return;

    setReversingId(entry.id);
    try {
      await AdminApi.reverseJournalEntry(entry.id, 'Tanvir Hasan (Store Operations)');
      showToast(`Voucher ${entry.entryNo} voided and reversal posted to General Ledger!`);
      await onRefreshAccounting?.();
    } catch (err: any) {
      showToast(err?.message || 'Failed to void voucher');
    } finally {
      setReversingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 LIVE OPEX KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Card 1: Today's OpEx */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
                <Coffee className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Today's Operating Spend</span>
                <span className="text-[11px] text-slate-400 font-medium">Daily Hub OpEx</span>
              </div>
            </div>
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              {metrics.todayCount} Vouchers
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] font-mono tracking-tight">
              ৳{metrics.todaySpend.toLocaleString('en-IN')}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {metrics.todaySpend > 0 ? 'Logged Today' : 'No spend yet'}
            </span>
          </div>
        </div>

        {/* Card 2: Month to Date (MTD) OpEx */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Month-to-Date (MTD)</span>
                <span className="text-[11px] text-slate-400 font-medium">Total November OpEx</span>
              </div>
            </div>
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
              {metrics.mtdCount} Entries
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] font-mono tracking-tight">
              ৳{metrics.mtdSpend.toLocaleString('en-IN')}
            </span>
            <span className="text-xs font-medium text-slate-500">
              ~৳{metrics.dailyRunRateBDT.toLocaleString('en-IN')}/day
            </span>
          </div>
        </div>

        {/* Card 3: Petty Cash Drawer Balance */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Petty Cash Vault</span>
                <span className="text-[11px] text-slate-400 font-medium">GL 1010 Cash Drawer</span>
              </div>
            </div>
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Liquid Cash
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono tracking-tight">
              ৳{metrics.pettyCashVaultBDT.toLocaleString('en-IN')}
            </span>
            <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Ready for Disbursal
            </span>
          </div>
        </div>

        {/* Card 4: Most Active Cost Driver */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Primary Cost Category</span>
                <span className="text-[11px] text-slate-400 font-medium">Office Operations Driver</span>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-base font-extrabold text-[#0c4a6e] truncate max-w-[200px]" title={metrics.topCategory}>
              {metrics.topCategory}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
              Active
            </span>
          </div>
        </div>
      </div>

      {/* QUICK CATEGORY PILL FILTER BAR */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Filter className="w-4 h-4 text-sky-600" />
            <span>Filter by Office Cost Stream:</span>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            Showing {filteredEntries.length} of {allOpExEntries.length} vouchers
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Streams ({allOpExEntries.length})
          </button>
          {OPEX_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const count = allOpExEntries.filter((e) =>
              e.lines?.some((l) => l.accountCode === cat.glCode) ||
              e.narration.toLowerCase().includes(cat.name.toLowerCase())
            ).length;
            const isSelected = categoryFilter === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(isSelected ? 'all' : cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  isSelected
                    ? `${cat.badgeBg} ${cat.badgeText} ring-2 ring-sky-500/30 font-bold`
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.name}</span>
                {count > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-mono">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* CONTROLS HEADER & ACTIONS */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Date Range Selector */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl">
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: '7d', label: 'Last 7 Days' },
                { id: 'mtd', label: 'This Month' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDateFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  dateFilter === f.id
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {dateFilter === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-slate-700"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-slate-700"
              />
            </div>
          )}

          {/* Search Box */}
          <div className="relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search voucher #, particulars, staff..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrintDailyRegister}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-2xs"
            title="Print printable A4 daily expense summary register"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Print Expense Sheet</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLogModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white hover:brightness-105 transition-all shadow-md shadow-sky-600/25"
          >
            <Plus className="w-4 h-4" />
            <span>Log Daily Office Expense</span>
          </button>
        </div>
      </div>

      {/* DAILY OPEX VOUCHERS TABLE */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Voucher Ref #</th>
                <th className="py-3.5 px-4">Cost Stream</th>
                <th className="py-3.5 px-4">Item Particulars & Purpose</th>
                <th className="py-3.5 px-4">Paid From / Wallet</th>
                <th className="py-3.5 px-4">Disbursed By</th>
                <th className="py-3.5 px-5 text-right">Amount (BDT)</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Receipt className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                    <p className="font-semibold text-slate-600">No operational expenses found for this criteria.</p>
                    <p className="text-[11px] text-slate-400 mt-1">Click "+ Log Daily Office Expense" to record a new voucher.</p>
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => {
                  const isVoid = entry.status === 'void';
                  return (
                    <tr
                      key={entry.id}
                      className={`hover:bg-slate-50/70 transition-colors ${isVoid ? 'opacity-50 bg-slate-50/40 line-through' : ''}`}
                    >
                      {/* Voucher No & Date */}
                      <td className="py-3.5 px-5">
                        <div className="font-mono font-bold text-[#0c4a6e]">{entry.entryNo}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>{entry.date || entry.isoDate?.slice(0, 10)}</span>
                        </div>
                      </td>

                      {/* Cost Stream Badge */}
                      <td className="py-3.5 px-4">
                        {getEntryCategoryBadge(entry)}
                      </td>

                      {/* Particulars */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                          {entry.narration}
                        </div>
                        {entry.referenceId && (
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            Ref: {entry.referenceId}
                          </div>
                        )}
                      </td>

                      {/* Paid From */}
                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80 font-medium text-slate-700">
                          <Building2 className="w-3.5 h-3.5 text-slate-500" />
                          <span>{entry.creditAccount}</span>
                        </div>
                      </td>

                      {/* Disbursed By */}
                      <td className="py-3.5 px-4">
                        <div className="text-slate-700 font-semibold">{entry.postedBy || 'Admin'}</div>
                        <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider block">
                          Verified & Posted
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="py-3.5 px-5 text-right font-mono font-black text-sm text-[#0c4a6e]">
                        ৳{entry.amountBDT.toLocaleString('en-IN')}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedVoucher(entry)}
                            className="p-1.5 rounded-lg hover:bg-sky-50 text-slate-500 hover:text-sky-700 transition-colors"
                            title="View / Print Official Voucher Slip"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {!isVoid && (
                            <button
                              type="button"
                              onClick={() => handleReverseVoucher(entry)}
                              disabled={reversingId === entry.id}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                              title="Void / Reverse Voucher"
                            >
                              <RotateCcw className={`w-3.5 h-3.5 ${reversingId === entry.id ? 'animate-spin' : ''}`} />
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

        {/* Footer Subtotal */}
        <div className="p-4 bg-slate-50 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between text-xs font-semibold text-slate-600">
          <div>
            Showing <span className="font-bold text-slate-900">{filteredEntries.length}</span> recorded operational expenditures
          </div>
          <div className="flex items-center gap-3">
            <span>Filtered Total:</span>
            <span className="font-mono font-black text-base text-[#0c4a6e]">
              ৳{metrics.totalFilteredSpend.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* MODAL 1: LOG DAILY OFFICE EXPENSE */}
      {showLogModal && (
        <LogDailyOfficeExpenseModal
          accounts={accounts}
          bankAccounts={bankAccounts}
          onClose={() => setShowLogModal(false)}
          onCreated={async () => {
            setShowLogModal(false);
            showToast('Daily office expense logged & General Ledger updated!');
            await onRefreshAccounting?.();
          }}
          showToast={showToast}
        />
      )}

      {/* MODAL 2: VIEW & PRINT VOUCHER SLIP */}
      {selectedVoucher && (
        <ViewOpExVoucherModal
          entry={selectedVoucher}
          onClose={() => setSelectedVoucher(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}

/**
 * MODAL: Log Daily Office Expense (Fast, Office-Functional, Double-Entry GL Synced)
 */
function LogDailyOfficeExpenseModal({
  accounts,
  bankAccounts,
  onClose,
  onCreated,
  showToast,
}: {
  accounts: ChartAccountNode[];
  bankAccounts: BankAccountRecord[];
  onClose: () => void;
  onCreated: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [selectedCatId, setSelectedCatId] = useState<string>('pantry');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [narration, setNarration] = useState('');
  const [amount, setAmount] = useState('');
  const [spentBy, setSpentBy] = useState('Tanvir Hasan (Store Operations)');
  const [voucherRef, setVoucherRef] = useState(`OPEX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`);
  const [memoRef, setMemoRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Available Cash / Bank / MFS Accounts for Payment
  const paymentSources = useMemo(() => {
    // Collect from bankAccounts or accounts
    const sources: { id: string; name: string; balanceBDT: number; glAccountId: string; type: string }[] = [];

    // Cash Drawer
    const cashDrawer = bankAccounts.find((b) => b.accountType === 'cash_drawer');
    const cashGl = accounts.find((a) => a.code === '1010');
    sources.push({
      id: cashDrawer?.id || 'cash_drawer',
      name: 'Showroom Cash Drawer & Petty Cash Vault (GL 1010)',
      balanceBDT: cashDrawer?.currentBalanceBDT ?? cashGl?.balanceBDT ?? 41000,
      glAccountId: cashGl?.id || 'acc_1010',
      type: 'cash',
    });

    // Bank Current (EBL)
    const eblBank = bankAccounts.find((b) => b.accountType === 'bank_account');
    const eblGl = accounts.find((a) => a.code === '1020');
    sources.push({
      id: eblBank?.id || 'ebl_bank',
      name: 'Eastern Bank Ltd (EBL Current Corporate - GL 1020)',
      balanceBDT: eblBank?.currentBalanceBDT ?? eblGl?.balanceBDT ?? 1429850,
      glAccountId: eblGl?.id || 'acc_1020',
      type: 'bank',
    });

    // bKash Merchant
    const bkashWallet = bankAccounts.find((b) => b.accountType === 'bkash_merchant');
    const bkashGl = accounts.find((a) => a.code === '1030');
    sources.push({
      id: bkashWallet?.id || 'bkash_wallet',
      name: 'bKash Merchant Gateway Wallet (GL 1030)',
      balanceBDT: bkashWallet?.currentBalanceBDT ?? bkashGl?.balanceBDT ?? 532000,
      glAccountId: bkashGl?.id || 'acc_1030',
      type: 'mfs',
    });

    return sources;
  }, [bankAccounts, accounts]);

  const [selectedSourceGlId, setSelectedSourceGlId] = useState<string>(paymentSources[0]?.glAccountId || 'acc_1010');

  // Currently selected category definition
  const currentCat = useMemo(() => {
    return OPEX_CATEGORIES.find((c) => c.id === selectedCatId) || OPEX_CATEGORIES[0];
  }, [selectedCatId]);

  // Target debit account in chart of accounts
  const targetDebitGl = useMemo(() => {
    return (
      accounts.find((a) => a.code === currentCat.glCode) ||
      accounts.find((a) => a.name.toLowerCase().includes(currentCat.name.toLowerCase())) ||
      accounts.find((a) => a.category === 'Expense')
    );
  }, [accounts, currentCat]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!narration.trim()) {
      showToast('Please enter expense particulars / description');
      return;
    }
    const amt = Math.round(Number(amount));
    if (!amt || amt <= 0) {
      showToast('Amount must be greater than 0 BDT');
      return;
    }

    if (!targetDebitGl?.id) {
      showToast(`Cannot find General Ledger account for ${currentCat.glName}`);
      return;
    }

    setSubmitting(true);
    try {
      const fullNarration = `[${currentCat.name}] ${narration.trim()}${memoRef ? ` (Memo: ${memoRef})` : ''}`;

      await AdminApi.createJournalEntry({
        referenceType: 'daily_opex',
        referenceId: voucherRef.trim() || undefined,
        narration: fullNarration,
        postedBy: spentBy.trim() || 'Store Operations',
        lines: [
          {
            accountId: targetDebitGl.id,
            debitBDT: amt,
            creditBDT: 0,
            description: fullNarration,
          },
          {
            accountId: selectedSourceGlId,
            debitBDT: 0,
            creditBDT: amt,
            description: `OpEx Disbursement: ${fullNarration}`,
          },
        ],
      });

      await onCreated();
    } catch (err: any) {
      showToast(err?.message || 'Failed to post daily expense voucher');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#0c4a6e]">Log Daily Office Operational Expense</h3>
              <p className="text-[11px] text-slate-400">Posts balanced double-entry voucher to PostgreSQL General Ledger</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Selector Grid */}
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-2">
            Select Expense Category:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {OPEX_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCatId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCatId(cat.id)}
                  className={`flex items-center gap-2 p-2 rounded-xl text-left border transition-all text-xs ${
                    isSelected
                      ? `${cat.badgeBg} ${cat.badgeText} font-bold ring-2 ring-sky-500/40 shadow-xs`
                      : 'bg-white border-slate-200/80 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400 flex items-center gap-1">
            <span>Linked GL Account:</span>
            <span className="font-mono font-bold text-sky-700">{currentCat.glCode} - {currentCat.glName}</span>
          </div>
        </div>

        {/* Quick Suggestion Pills */}
        <div>
          <label className="text-[11px] font-bold text-slate-500 block mb-1.5">
            Quick Particulars (Click to fill):
          </label>
          <div className="flex flex-wrap gap-1.5">
            {currentCat.quickSuggestions.map((sug, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setNarration(sug)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-600 border border-slate-200/60 transition-colors text-left"
              >
                + {sug}
              </button>
            ))}
          </div>
        </div>

        {/* Particulars Input */}
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">
            Expense Particulars / Description <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={narration}
            onChange={(e) => setNarration(e.target.value)}
            placeholder={`e.g. Afternoon tea & biscuits for Dhanmondi Hub staff`}
            className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:bg-white focus:outline-none focus:border-sky-400 text-slate-900"
          />
        </div>

        {/* Amount & Date in 2-Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Amount (৳ BDT) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">৳</span>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 850"
                className="w-full text-sm font-mono font-bold pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-400 text-[#0c4a6e]"
              />
            </div>
            {amount && Number(amount) > 0 && (
              <p className="text-[10px] text-slate-400 mt-1 italic">
                {amountInWordsBDT(Number(amount))}
              </p>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Disbursal Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold focus:bg-white focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* Paid From Payment Source */}
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            Paid From (Credit Account):
          </label>
          <div className="space-y-1.5">
            {paymentSources.map((source) => {
              const isSelected = selectedSourceGlId === source.glAccountId;
              return (
                <label
                  key={source.id}
                  className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all text-xs ${
                    isSelected
                      ? 'border-sky-400 bg-sky-50/70 text-[#0c4a6e] font-bold'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="paymentSource"
                      checked={isSelected}
                      onChange={() => setSelectedSourceGlId(source.glAccountId)}
                      className="text-sky-600 focus:ring-sky-500"
                    />
                    <span>{source.name}</span>
                  </div>
                  <span className="font-mono text-xs font-extrabold text-slate-800">
                    ৳{source.balanceBDT.toLocaleString('en-IN')}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Handled By & Voucher # in 2-Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              Handled / Spent By:
            </label>
            <input
              type="text"
              value={spentBy}
              onChange={(e) => setSpentBy(e.target.value)}
              className="w-full text-xs px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              Cash Memo / Receipt Ref #:
            </label>
            <input
              type="text"
              placeholder="e.g. CM-4891 or Bill # 09"
              value={memoRef}
              onChange={(e) => setMemoRef(e.target.value)}
              className="w-full text-xs px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
            />
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white hover:brightness-105 transition-all shadow-md shadow-sky-600/25 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Posting Voucher...' : 'Post OpEx Voucher to Ledger'}
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * MODAL: View and Print Official Office Voucher Slip
 */
function ViewOpExVoucherModal({
  entry,
  onClose,
  showToast,
}: {
  entry: GeneralJournalEntry;
  onClose: () => void;
  showToast: (m: string) => void;
}) {
  const handlePrintSlip = () => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Petty Cash Payment Voucher - ${escapeHtmlText(entry.entryNo)}</title>
        <style>
          @page { size: A5 landscape; margin: 10mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 20px; }
          .voucher-box { border: 2px solid #0284c7; border-radius: 8px; padding: 20px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 15px; }
          .company-name { font-size: 18px; font-weight: 800; color: #0c4a6e; }
          .hub-name { font-size: 11px; color: #64748b; margin-top: 2px; }
          .voucher-title { font-size: 14px; font-weight: 800; color: #0284c7; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px; }
          .meta-row { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 10px; color: #475569; }
          .meta-pill { background: #f8fafc; border: 1px solid #cbd5e1; padding: 4px 8px; border-radius: 4px; font-family: monospace; font-weight: bold; color: #0f172a; }
          .particulars-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; margin: 15px 0; }
          .amount-row { display: flex; justify-content: space-between; align-items: center; border-top: 2px solid #cbd5e1; border-bottom: 2px solid #cbd5e1; padding: 10px 0; margin: 15px 0; }
          .amount-words { font-size: 12px; font-style: italic; color: #475569; }
          .amount-figure { font-size: 20px; font-weight: 900; color: #0c4a6e; font-family: monospace; }
          .signatures { display: flex; justify-content: space-between; margin-top: 40px; font-size: 10px; color: #334155; }
          .sig-box { width: 120px; border-top: 1px dashed #64748b; text-align: center; padding-top: 4px; }
        </style>
      </head>
      <body>
        <div class="voucher-box">
          <div class="header">
            <div>
              <div class="company-name">Reneoo Tech Ltd</div>
              <div class="hub-name">Central Operations Hub &bull; House 18, Road 27, Dhanmondi, Dhaka</div>
              <div class="voucher-title">Petty Cash Payment Voucher</div>
            </div>
            <div style="text-align: right;">
              <div class="meta-pill">${escapeHtmlText(entry.entryNo)}</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 5px;">Date: ${escapeHtmlText(entry.date || '')}</div>
            </div>
          </div>

          <div class="meta-row">
            <div><strong>Debit (OpEx GL):</strong> ${escapeHtmlText(entry.debitAccount)}</div>
            <div><strong>Credit (Paid From):</strong> ${escapeHtmlText(entry.creditAccount)}</div>
          </div>

          <div class="particulars-box">
            <div style="font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase;">Expense Particulars:</div>
            <div style="font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 4px;">
              ${escapeHtmlText(entry.narration)}
            </div>
            ${entry.referenceId ? `<div style="font-size: 11px; color: #64748b; margin-top: 6px;">Ref Memo: <strong>${escapeHtmlText(entry.referenceId)}</strong></div>` : ''}
          </div>

          <div class="amount-row">
            <div class="amount-words">
              In Words: <strong>${amountInWordsBDT(entry.amountBDT)}</strong>
            </div>
            <div class="amount-figure">
              ৳${entry.amountBDT.toLocaleString('en-IN')}
            </div>
          </div>

          <div class="signatures">
            <div class="sig-box">
              <strong>Prepared By</strong><br>
              ${escapeHtmlText(entry.postedBy || 'Admin')}
            </div>
            <div class="sig-box">
              <strong>Checked By</strong><br>
              Audit Desk
            </div>
            <div class="sig-box">
              <strong>Approved By</strong><br>
              Operations Lead
            </div>
            <div class="sig-box">
              <strong>Received By</strong><br>
              Payee Signature
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    printHtmlDocument(html, (err) => showToast(err));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-sky-600" />
            <h3 className="font-extrabold text-base text-[#0c4a6e]">Office Petty Cash Voucher Slip</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Voucher Preview Card */}
        <div className="p-5 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono font-bold text-sm text-[#0c4a6e]">{entry.entryNo}</span>
            <span className="text-xs text-slate-500 font-semibold">{entry.date}</span>
          </div>

          <div className="text-sm font-bold text-slate-900 bg-white p-3.5 rounded-xl border border-slate-200/80">
            {entry.narration}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200/60">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Debit Account:</span>
              <span className="font-semibold text-slate-800">{entry.debitAccount}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200/60">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Paid From:</span>
              <span className="font-semibold text-slate-800">{entry.creditAccount}</span>
            </div>
          </div>

          <div className="flex items-baseline justify-between p-3.5 rounded-xl bg-white border border-slate-200/80">
            <div>
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Disbursed:</span>
              <span className="text-xs italic text-slate-500">{amountInWordsBDT(entry.amountBDT)}</span>
            </div>
            <span className="font-mono font-black text-xl text-[#0c4a6e]">
              ৳{entry.amountBDT.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
            <span>Posted By: <strong>{entry.postedBy || 'Admin'}</strong></span>
            <span>Status: <strong className="text-emerald-600 uppercase">General Ledger Synced</strong></span>
          </div>
        </div>

        {/* Modal Buttons */}
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrintSlip}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white hover:brightness-105 transition-all shadow-md shadow-sky-600/25 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Official Slip</span>
          </button>
        </div>
      </div>
    </div>
  );
}
