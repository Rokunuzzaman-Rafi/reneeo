import React, { useState, useMemo } from 'react';
import {
  Coffee,
  Printer,
  Truck,
  Wrench,
  Flame,
  Globe,
  Users,
  HeartHandshake,
  Receipt,
  DollarSign,
  Plus,
  Search,
  Calendar,
  Filter,
  ArrowUpRight,
  Eye,
  RotateCcw,
  FileText,
  CheckCircle2,
  Building2,
  Sparkles,
  Clock,
  Download,
  AlertTriangle,
  X,
  CreditCard,
  Landmark,
} from 'lucide-react';
import { ChartAccountNode, GeneralJournalEntry, BankAccountRecord } from '../types';
import { AdminApi } from '../api';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';

export interface DailyOpExProps {
  accounts: ChartAccountNode[];
  journal: GeneralJournalEntry[];
  bankAccounts: BankAccountRecord[];
  backendConnected?: boolean;
  onRefreshAccounting?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

export const OPEX_CATEGORIES = [
  {
    id: 'pantry',
    label: 'Refreshments & Pantry',
    glCode: '6070',
    icon: Coffee,
    color: 'amber',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    suggestions: [
      'Morning staff tea, sugar & Marie biscuits',
      'Afternoon snacks & Nescafe coffee for staff',
      '4x 20L Kinley mineral water jar refills',
      'Pantry monthly tea leaves, milk & snacks restock',
    ],
  },
  {
    id: 'stationery',
    label: 'Stationery & Supplies',
    glCode: '6080',
    icon: FileText,
    color: 'sky',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    suggestions: [
      '2x A4 80GSM paper reams & box of ballpoint pens',
      'HP 85A LaserJet toner refill & roller service',
      'Box of thermal POS receipt sticker rolls',
      'Carton packaging tapes, scissors & bubble wraps',
    ],
  },
  {
    id: 'logistics',
    label: 'Conveyance & Courier',
    glCode: '6090',
    icon: Truck,
    color: 'indigo',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    suggestions: [
      'Pathao courier urgent parcel dispatch to client',
      'Staff errand rickshaw/bike fare to bank & post office',
      'Steadfast Courier COD return pickup fee',
      'Airport cargo clearing errand transport conveyance',
    ],
  },
  {
    id: 'utilities',
    label: 'Utilities & Internet',
    glCode: '6040',
    icon: Globe,
    color: 'emerald',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    suggestions: [
      'DESCO commercial electricity prepaid card recharge',
      'AmberIT 100Mbps dedicated fiber broadband bill',
      'WASA building water & sewerage surcharge',
    ],
  },
  {
    id: 'maintenance',
    label: 'Repairs & Maintenance',
    glCode: '6100',
    icon: Wrench,
    color: 'rose',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    suggestions: [
      'Inverter AC jet wash cleaning & gas top-up',
      'Electrician wiring & LED light tube fixture',
      'Office floor cleaning liquids, Harpic & mop set',
      'Plumbing washer & basin trap repair',
    ],
  },
  {
    id: 'fuel',
    label: 'Generator Fuel & Power',
    glCode: '6110',
    icon: Flame,
    color: 'orange',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    suggestions: [
      '30 Litres Diesel fuel from Padma Oil station',
      'Hub diesel generator oil filter & lube servicing',
      'Emergency UPS battery distilled water top-up',
    ],
  },
  {
    id: 'saas',
    label: 'Software SaaS & IT Tools',
    glCode: '6120',
    icon: Globe,
    color: 'purple',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    suggestions: [
      'Google Workspace 15-seat monthly email subscription',
      'AWS cloud backup & database snapshot fee',
      'Store domain renewal & SSL wildcard certificate',
    ],
  },
  {
    id: 'hospitality',
    label: 'Client Entertainment',
    glCode: '6140',
    icon: Users,
    color: 'cyan',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    suggestions: [
      'VIP Wholesale Buyer meeting executive lunch',
      'Client refreshments during bulk device inspection',
      'Corporate procurement partner hospitality',
    ],
  },
  {
    id: 'welfare',
    label: 'Staff Welfare & Medical',
    glCode: '6150',
    icon: HeartHandshake,
    color: 'pink',
    badgeClass: 'bg-pink-50 text-pink-800 border-pink-200',
    suggestions: [
      'Office first aid kit restock (Saline, Paracetamol, Bandages)',
      'Staff emergency medical assistance allowance',
      'Late-evening team inventory audit dinner',
    ],
  },
  {
    id: 'bank_fees',
    label: 'Bank & Gateway Fees',
    glCode: '6130',
    icon: CreditCard,
    color: 'slate',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
    suggestions: [
      'bKash merchant cash-out 1.5% commission fee',
      'POS Card swipe terminal monthly transaction charges',
      'Bank corporate statement & cheque book charge',
    ],
  },
  {
    id: 'misc',
    label: 'Miscellaneous Petty Cash',
    glCode: '6160',
    icon: Receipt,
    color: 'zinc',
    badgeClass: 'bg-zinc-100 text-zinc-800 border-zinc-200',
    suggestions: [
      'Municipal trash collection monthly fee',
      'Courier packing wooden crate repair',
      'Incidental showroom miscellaneous expense',
    ],
  },
];

function numberToWordsBDT(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  if (rounded === 0) return 'Zero Taka Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertChunk(n: number): string {
    let s = '';
    if (n >= 100) {
      s += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      s += tens[Math.floor(n / 20)] + ' ';
      n %= 20;
    }
    if (n > 0) {
      s += ones[n] + ' ';
    }
    return s.trim();
  }

  let crore = Math.floor(rounded / 10000000);
  let rem = rounded % 10000000;
  let lakh = Math.floor(rem / 100000);
  rem %= 100000;
  let thousand = Math.floor(rem / 1000);
  rem %= 1000;

  let words = '';
  if (crore > 0) words += convertChunk(crore) + ' Crore ';
  if (lakh > 0) words += convertChunk(lakh) + ' Lakh ';
  if (thousand > 0) words += convertChunk(thousand) + ' Thousand ';
  if (rem > 0) words += convertChunk(rem) + ' ';

  return `Taka ${words.trim()} Only`;
}

export function DailyOpExSection({
  accounts,
  journal,
  bankAccounts,
  backendConnected = true,
  onRefreshAccounting,
  showToast,
}: DailyOpExProps) {
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | '7d' | 'mtd' | 'custom'>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showLogModal, setShowLogModal] = useState(false);
  const [selectedVoucherForView, setSelectedVoucherForView] = useState<GeneralJournalEntry | null>(null);
  const [reversingId, setReversingId] = useState<string | null>(null);

  // Filter raw journal entries to detect OpEx / Daily Office expenses
  const allOpExEntries = useMemo(() => {
    return journal.filter((j) => {
      const ref = String(j.referenceType || '').toLowerCase();
      const src = String(j.sourceModule || '').toLowerCase();
      const num = String(j.entryNo || '').toUpperCase();
      if (
        ref === 'daily_opex' ||
        ref === 'office_expense' ||
        src === 'daily opex' ||
        num.startsWith('OPEX')
      ) {
        return true;
      }
      // Check if any debit line is linked to 6000-6199 Operating Expense accounts
      if (j.lines && j.lines.some((l) => l.accountCode.startsWith('6') && l.debitBDT > 0)) {
        return true;
      }
      return false;
    });
  }, [journal]);

  // Apply filters
  const filteredEntries = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const yesterdayDate = new Date(now.getTime() - 24 * 3600 * 1000);
    const yesterdayStr = yesterdayDate.toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    const mtdStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const q = searchQuery.trim().toLowerCase();

    return allOpExEntries.filter((item) => {
      // Date filter
      const itemDateStr = item.isoDate ? item.isoDate.slice(0, 10) : '';
      const itemDateObj = item.isoDate ? new Date(item.isoDate) : null;

      if (dateFilter === 'today' && itemDateStr !== todayStr) return false;
      if (dateFilter === 'yesterday' && itemDateStr !== yesterdayStr) return false;
      if (dateFilter === '7d' && itemDateObj && itemDateObj < sevenDaysAgo) return false;
      if (dateFilter === 'mtd' && itemDateObj && itemDateObj < mtdStart) return false;
      if (dateFilter === 'custom') {
        if (customFrom && itemDateStr < customFrom) return false;
        if (customTo && itemDateStr > customTo) return false;
      }

      // Category filter
      if (categoryFilter !== 'all') {
        const catConfig = OPEX_CATEGORIES.find((c) => c.id === categoryFilter);
        if (catConfig) {
          const hasMatchingLine = item.lines?.some(
            (l) => l.accountCode === catConfig.glCode || l.accountName.toLowerCase().includes(catConfig.label.toLowerCase())
          );
          const hasMatchingNarration = item.narration.toLowerCase().includes(catConfig.label.toLowerCase());
          if (!hasMatchingLine && !hasMatchingNarration) return false;
        }
      }

      // Search query
      if (q) {
        const matchNo = item.entryNo.toLowerCase().includes(q);
        const matchNarr = item.narration.toLowerCase().includes(q);
        const matchRef = (item.referenceId || '').toLowerCase().includes(q);
        const matchUser = (item.postedBy || '').toLowerCase().includes(q);
        const matchAcc = (item.debitAccount || '').toLowerCase().includes(q) || (item.creditAccount || '').toLowerCase().includes(q);
        if (!matchNo && !matchNarr && !matchRef && !matchUser && !matchAcc) return false;
      }

      return true;
    });
  }, [allOpExEntries, dateFilter, customFrom, customTo, categoryFilter, searchQuery]);

  // Operational metrics
  const metrics = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const mtdStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let todayTotal = 0;
    let todayCount = 0;
    let mtdTotal = 0;
    let mtdCount = 0;

    allOpExEntries.forEach((entry) => {
      const dateStr = entry.isoDate ? entry.isoDate.slice(0, 10) : '';
      const dateObj = entry.isoDate ? new Date(entry.isoDate) : null;

      if (dateStr === todayStr) {
        todayTotal += entry.amountBDT;
        todayCount += 1;
      }
      if (dateObj && dateObj >= mtdStart) {
        mtdTotal += entry.amountBDT;
        mtdCount += 1;
      }
    });

    // Available liquid petty cash in hand (GL 1010)
    const pettyCashAcc = accounts.find((a) => a.code === '1010');
    const pettyCashVault = pettyCashAcc ? pettyCashAcc.balanceBDT : 0;

    // Filtered total
    const filteredTotal = filteredEntries.reduce((s, e) => s + e.amountBDT, 0);

    return {
      todayTotal,
      todayCount,
      mtdTotal,
      mtdCount,
      pettyCashVault,
      filteredTotal,
      filteredCount: filteredEntries.length,
    };
  }, [allOpExEntries, filteredEntries, accounts]);

  // Category breakdown for filtered entries
  const categoryStats = useMemo(() => {
    const stats: Record<string, { label: string; count: number; total: number; color: string; badge: string }> = {};

    OPEX_CATEGORIES.forEach((c) => {
      stats[c.id] = { label: c.label, count: 0, total: 0, color: c.color, badge: c.badgeClass };
    });

    filteredEntries.forEach((e) => {
      let matchedCat = OPEX_CATEGORIES.find((c) =>
        e.lines?.some((l) => l.accountCode === c.glCode)
      );
      if (!matchedCat) {
        matchedCat = OPEX_CATEGORIES.find((c) =>
          e.narration.toLowerCase().includes(c.label.toLowerCase())
        );
      }
      const catKey = matchedCat ? matchedCat.id : 'misc';
      stats[catKey].count += 1;
      stats[catKey].total += e.amountBDT;
    });

    return Object.entries(stats)
      .map(([id, val]) => ({ id, ...val }))
      .filter((s) => s.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [filteredEntries]);

  // Reverse / Void Voucher
  const handleReverseVoucher = async (entry: GeneralJournalEntry) => {
    if (!window.confirm(`Are you sure you want to VOID voucher ${entry.entryNo} (৳${entry.amountBDT.toLocaleString('en-IN')})?\nThis will post an offsetting reversal journal entry and restore the funds.`)) {
      return;
    }
    setReversingId(entry.id);
    try {
      await AdminApi.reverseJournalEntry(entry.id, 'Tanvir Hasan (Store Operations)');
      showToast(`Voucher ${entry.entryNo} voided & funds reversed`);
      await onRefreshAccounting?.();
    } catch (err: any) {
      showToast(err?.message || 'Failed to void voucher');
    } finally {
      setReversingId(null);
    }
  };

  // 1-Click Print Daily Voucher Register (Office Formatted)
  const handlePrintDailyRegister = () => {
    const now = new Date();
    const rowsHtml = filteredEntries
      .map((e, idx) => {
        const cat = OPEX_CATEGORIES.find((c) =>
          e.lines?.some((l) => l.accountCode === c.glCode)
        )?.label || 'General OpEx';

        return `
          <tr>
            <td style="padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-size: 11px;">${idx + 1}</td>
            <td style="padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-size: 11px; font-weight: bold;">${escapeHtmlText(e.entryNo)}</td>
            <td style="padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${escapeHtmlText(e.date || '')}</td>
            <td style="padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">
              <span style="display: inline-block; padding: 2px 7px; background: #f1f5f9; border-radius: 4px; font-weight: 600; font-size: 10px;">${escapeHtmlText(cat)}</span>
            </td>
            <td style="padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; max-width: 250px;">${escapeHtmlText(e.narration)}</td>
            <td style="padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${escapeHtmlText(e.creditAccount || 'Cash Vault')}</td>
            <td style="padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px;">${escapeHtmlText(e.postedBy || 'Staff')}</td>
            <td style="padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; text-align: right; font-weight: bold; font-family: monospace;">৳${e.amountBDT.toLocaleString('en-IN')}</td>
          </tr>
        `;
      })
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Daily Office Operations & Petty Cash Register - Reneoo HQ</title>
          <meta charset="utf-8" />
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; }
            .header-table { width: 100%; border-bottom: 2px solid #0284c7; padding-bottom: 14px; margin-bottom: 16px; }
            .title { font-size: 18px; font-weight: 800; color: #0c4a6e; text-transform: uppercase; letter-spacing: 0.5px; }
            .subtitle { font-size: 11px; color: #64748b; margin-top: 2px; }
            .meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; margin-bottom: 16px; display: flex; justify-content: space-between; font-size: 11px; }
            table.data { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
            table.data th { background: #f1f5f9; padding: 8px 10px; text-align: left; font-size: 10px; font-weight: 700; color: #334155; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; }
            .summary-box { float: right; width: 280px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; margin-bottom: 30px; font-size: 12px; }
            .summary-line { display: flex; justify-content: space-between; padding: 3px 0; }
            .summary-total { font-weight: 800; border-top: 1px solid #cbd5e1; margin-top: 6px; padding-top: 6px; font-size: 14px; color: #0c4a6e; }
            .signatures { clear: both; width: 100%; display: flex; justify-content: space-between; margin-top: 60px; padding-top: 15px; }
            .sig-col { width: 22%; text-align: center; border-top: 1px solid #94a3b8; padding-top: 6px; font-size: 11px; color: #475569; font-weight: 600; }
          </style>
        </head>
        <body>
          <table class="header-table">
            <tr>
              <td>
                <div class="title">Reneoo Tech Ltd &bull; Central Operations Hub</div>
                <div class="subtitle">Daily Operational Costs & Petty Cash Expense Register (House 18, Road 27, Dhanmondi, Dhaka 1209)</div>
              </td>
              <td style="text-align: right; vertical-align: top;">
                <div style="font-size: 11px; font-weight: bold; color: #0284c7;">GENERAL LEDGER OPEX REPORT</div>
                <div style="font-size: 10px; color: #64748b;">Printed: ${now.toLocaleString('en-GB')}</div>
              </td>
            </tr>
          </table>

          <div class="meta-box">
            <div>
              <strong>Filter Period:</strong> ${dateFilter.toUpperCase()} ${customFrom ? `(${customFrom} to ${customTo || 'Now'})` : ''}<br />
              <strong>Category:</strong> ${categoryFilter === 'all' ? 'All Operating Expense Categories' : categoryFilter.toUpperCase()}
            </div>
            <div style="text-align: right;">
              <strong>Total Vouchers:</strong> ${filteredEntries.length} entries<br />
              <strong>Available Petty Cash Vault:</strong> ৳${metrics.pettyCashVault.toLocaleString('en-IN')}
            </div>
          </div>

          <table class="data">
            <thead>
              <tr>
                <th style="width: 30px;">#</th>
                <th style="width: 120px;">Voucher No</th>
                <th style="width: 110px;">Date & Time</th>
                <th style="width: 120px;">Category</th>
                <th>Particulars / Narration</th>
                <th style="width: 120px;">Paid From</th>
                <th style="width: 100px;">Spent By</th>
                <th style="width: 90px; text-align: right;">Amount (BDT)</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || '<tr><td colspan="8" style="text-align: center; padding: 20px; color: #94a3b8;">No operational expenses recorded for this filter</td></tr>'}
            </tbody>
          </table>

          <div class="summary-box">
            <div class="summary-line">
              <span>Total Vouchers Audited:</span>
              <span><strong>${filteredEntries.length}</strong></span>
            </div>
            <div class="summary-line">
              <span>Liquid Cash Disbursed:</span>
              <span>৳${filteredEntries.filter(e => e.creditAccount.toLowerCase().includes('cash')).reduce((s, e) => s + e.amountBDT, 0).toLocaleString('en-IN')}</span>
            </div>
            <div class="summary-line">
              <span>Bank / MFS Disbursed:</span>
              <span>৳${filteredEntries.filter(e => !e.creditAccount.toLowerCase().includes('cash')).reduce((s, e) => s + e.amountBDT, 0).toLocaleString('en-IN')}</span>
            </div>
            <div class="summary-line summary-total">
              <span>Grand Total OpEx:</span>
              <span>৳${metrics.filteredTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div style="clear: both;"></div>

          <div class="signatures">
            <div class="sig-col">Prepared By<br /><span style="font-size: 9px; font-weight: normal; color: #94a3b8;">Office Administrator</span></div>
            <div class="sig-col">Audited & Verified<br /><span style="font-size: 9px; font-weight: normal; color: #94a3b8;">Accounts Officer</span></div>
            <div class="sig-col">Approved By<br /><span style="font-size: 9px; font-weight: normal; color: #94a3b8;">Operations Director</span></div>
            <div class="sig-col">Cashier / Disbursed By<br /><span style="font-size: 9px; font-weight: normal; color: #94a3b8;">Petty Cash Vault Officer</span></div>
          </div>
        </body>
      </html>
    `;

    printHtmlDocument(html, showToast);
  };

  // 1-Click Print Single Voucher Receipt Slip
  const handlePrintSingleSlip = (voucher: GeneralJournalEntry) => {
    const debitLine = voucher.lines?.find((l) => l.debitBDT > 0);
    const cat = OPEX_CATEGORIES.find((c) =>
      voucher.lines?.some((l) => l.accountCode === c.glCode)
    )?.label || debitLine?.accountName || 'Operating Expense';

    const words = numberToWordsBDT(voucher.amountBDT);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Petty Cash Expense Voucher - ${voucher.entryNo}</title>
          <meta charset="utf-8" />
          <style>
            @page { size: A5 landscape; margin: 10mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 15px; }
            .voucher-card { border: 2px solid #0c4a6e; border-radius: 8px; padding: 16px; position: relative; }
            .header-row { display: flex; justify-content: space-between; border-bottom: 2px solid #0284c7; padding-bottom: 10px; margin-bottom: 12px; }
            .co-name { font-size: 16px; font-weight: 800; color: #0c4a6e; text-transform: uppercase; }
            .co-sub { font-size: 10px; color: #64748b; }
            .v-title { font-size: 13px; font-weight: 800; color: #0284c7; text-align: right; text-transform: uppercase; }
            .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 11px; margin-bottom: 14px; background: #f8fafc; padding: 10px; border-radius: 6px; }
            .particulars-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; margin-bottom: 14px; }
            .amount-row { display: flex; justify-content: space-between; align-items: center; background: #f0fdf4; border: 1px solid #86efac; border-radius: 6px; padding: 10px 14px; margin-bottom: 20px; }
            .amount-figure { font-size: 18px; font-weight: 900; color: #15803d; font-family: monospace; }
            .amount-words { font-size: 11px; font-style: italic; color: #166534; font-weight: 600; }
            .sig-row { display: flex; justify-content: space-between; margin-top: 40px; }
            .sig-block { width: 22%; text-align: center; border-top: 1px solid #94a3b8; padding-top: 5px; font-size: 10px; font-weight: 700; color: #334155; }
          </style>
        </head>
        <body>
          <div class="voucher-card">
            <div class="header-row">
              <div>
                <div class="co-name">Reneoo Tech Ltd &bull; Central Operations Hub</div>
                <div class="co-sub">House 18, Road 27, Dhanmondi, Dhaka 1209 &bull; BIN: 004819201-0101</div>
              </div>
              <div>
                <div class="v-title">PETTY CASH DEBIT VOUCHER</div>
                <div style="font-size: 10px; font-family: monospace; text-align: right;">${escapeHtmlText(voucher.entryNo)}</div>
              </div>
            </div>

            <div class="meta-grid">
              <div>
                <strong>Posting Date:</strong> ${escapeHtmlText(voucher.date || '')}<br />
                <strong>Expense Head (GL):</strong> ${escapeHtmlText(debitLine?.accountCode || '6000')} &mdash; ${escapeHtmlText(cat)}<br />
                <strong>Disbursed From:</strong> ${escapeHtmlText(voucher.creditAccount || 'Cash Vault (GL 1010)')}
              </div>
              <div style="text-align: right;">
                <strong>Voucher Ref ID:</strong> ${escapeHtmlText(voucher.referenceId || 'N/A')}<br />
                <strong>Incurred / Handled By:</strong> ${escapeHtmlText(voucher.postedBy || 'Store Staff')}<br />
                <strong>Status:</strong> POSTED TO GENERAL LEDGER
              </div>
            </div>

            <div class="particulars-box">
              <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Particulars / Description of Expenditure:</div>
              <div style="font-size: 12px; color: #0f172a; line-height: 1.4;">${escapeHtmlText(voucher.narration)}</div>
            </div>

            <div class="amount-row">
              <div>
                <div style="font-size: 10px; text-transform: uppercase; color: #166534; font-weight: 700;">Disbursed Amount (BDT):</div>
                <div class="amount-figure">৳${voucher.amountBDT.toLocaleString('en-IN')}</div>
              </div>
              <div style="text-align: right;">
                <div class="amount-words">${escapeHtmlText(words)}</div>
              </div>
            </div>

            <div class="sig-row">
              <div class="sig-block">Prepared By</div>
              <div class="sig-block">Checked By</div>
              <div class="sig-block">Approved By</div>
              <div class="sig-block">Receiver's Signature</div>
            </div>
          </div>
        </body>
      </html>
    `;

    printHtmlDocument(html, showToast);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Metrics */}
      <div className="bg-gradient-to-r from-sky-900 via-[#0369a1] to-[#0c4a6e] rounded-3xl p-6 sm:p-7 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-sky-200 border border-white/15 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>Full Office Functional &bull; Petty Cash & OpEx Desk</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Daily Operations & Office Expenses
            </h2>
            <p className="text-sky-100 text-xs sm:text-sm mt-1 max-w-2xl font-normal leading-relaxed">
              Track daily staff refreshments, pantry supplies, stationery, conveyance, utilities, IT subscriptions,
              and emergency maintenance with 1-click double-entry posting to the General Ledger.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePrintDailyRegister}
              className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              title="Print formatted Daily Petty Cash & OpEx voucher register"
            >
              <Printer className="w-4 h-4" />
              <span>Print Daily Register</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLogModal(true)}
              className="px-5 py-2.5 rounded-2xl bg-white text-[#0c4a6e] hover:bg-sky-50 font-extrabold text-xs flex items-center gap-2 shadow-lg transition-all hover:scale-105 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>+ Log Daily Office Cost</span>
            </button>
          </div>
        </div>

        {/* 4 Micro KPI Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-5 border-t border-white/15">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15">
            <div className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">Today's Operating Spend</div>
            <div className="text-xl sm:text-2xl font-black mt-1 text-white">
              ৳{metrics.todayTotal.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-sky-200 mt-0.5">{metrics.todayCount} vouchers posted today</div>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15">
            <div className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">This Month (MTD OpEx)</div>
            <div className="text-xl sm:text-2xl font-black mt-1 text-white">
              ৳{metrics.mtdTotal.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-sky-200 mt-0.5">{metrics.mtdCount} vouchers in current month</div>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15">
            <div className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">Petty Cash Vault Balance</div>
            <div className="text-xl sm:text-2xl font-black mt-1 text-emerald-300">
              ৳{metrics.pettyCashVault.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-sky-200 mt-0.5">Physical Cash in Hand (GL 1010)</div>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15">
            <div className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">Filtered Selection</div>
            <div className="text-xl sm:text-2xl font-black mt-1 text-cyan-200">
              ৳{metrics.filteredTotal.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-sky-200 mt-0.5">{metrics.filteredCount} entries in current view</div>
          </div>
        </div>
      </div>

      {/* Category Spend Distribution Bar */}
      {categoryStats.length > 0 && (
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-600" />
              <span>OpEx Category Breakdown (Active View)</span>
            </span>
            <span className="text-slate-400 font-normal">{categoryStats.length} active spending heads</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {categoryStats.map((cat) => (
              <div
                key={cat.id}
                onClick={() => setCategoryFilter(categoryFilter === cat.id ? 'all' : cat.id)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all flex items-center gap-2 ${
                  categoryFilter === cat.id
                    ? 'ring-2 ring-sky-500 shadow-xs'
                    : 'hover:bg-slate-50'
                } ${cat.badge}`}
              >
                <span>{cat.label}</span>
                <span className="font-mono font-bold text-[11px]">৳{cat.total.toLocaleString('en-IN')}</span>
                <span className="text-[10px] opacity-75">({cat.count})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Controls & Filter Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by voucher #, item, staff or payment source..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:border-sky-400 font-medium"
          />
        </div>

        {/* Date Filter & Category Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Period selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl text-xs font-bold">
            {[
              { id: 'all', label: 'All' },
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: '7d', label: '7 Days' },
              { id: 'mtd', label: 'This Month' },
              { id: 'custom', label: 'Custom' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDateFilter(p.id as any)}
                className={`px-2.5 py-1.5 rounded-xl transition-all cursor-pointer ${
                  dateFilter === p.id
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {dateFilter === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium"
              />
            </div>
          )}

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 focus:outline-none focus:border-sky-400"
          >
            <option value="all">All OpEx Heads</option>
            {OPEX_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label} (GL {cat.glCode})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main OpEx Voucher Ledger Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-sky-600" />
            <h3 className="font-extrabold text-slate-900 text-base">
              Office Operational Expense Vouchers ({filteredEntries.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Total in view: <strong className="text-slate-900 font-mono">৳{metrics.filteredTotal.toLocaleString('en-IN')}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Voucher No & Date</th>
                <th className="py-3 px-4">Category Head</th>
                <th className="py-3 px-4">Particulars / Description</th>
                <th className="py-3 px-4">Disbursed From</th>
                <th className="py-3 px-4">Incurred / Staff</th>
                <th className="py-3 px-4 text-right">Amount (BDT)</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <Receipt className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                    <p className="font-semibold text-sm text-slate-500">No operational expenses found</p>
                    <p className="text-xs mt-1">Change your filters or click "+ Log Daily Office Cost" to record an expense voucher.</p>
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => {
                  const matchedCat = OPEX_CATEGORIES.find((c) =>
                    entry.lines?.some((l) => l.accountCode === c.glCode)
                  ) || OPEX_CATEGORIES.find((c) =>
                    entry.narration.toLowerCase().includes(c.label.toLowerCase())
                  );

                  const CatIcon = matchedCat?.icon || Receipt;
                  const isVoid = entry.status === 'void';

                  return (
                    <tr
                      key={entry.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isVoid ? 'opacity-40 bg-slate-50/50' : ''
                      }`}
                    >
                      {/* Voucher No & Date */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-sky-900 flex items-center gap-1.5">
                          <span>{entry.entryNo}</span>
                          {isVoid && (
                            <span className="text-[9px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded font-sans uppercase">
                              VOID
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{entry.date}</div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                            matchedCat?.badgeClass || 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <CatIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{matchedCat?.label || 'General OpEx'}</span>
                        </span>
                      </td>

                      {/* Particulars */}
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="text-slate-900 font-semibold leading-snug line-clamp-2">
                          {entry.narration}
                        </div>
                        {entry.referenceId && (
                          <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                            Ref: {entry.referenceId}
                          </div>
                        )}
                      </td>

                      {/* Disbursed From */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          {entry.creditAccount.toLowerCase().includes('cash') ? (
                            <Landmark className="w-3.5 h-3.5 text-amber-600" />
                          ) : entry.creditAccount.toLowerCase().includes('bkash') ? (
                            <CreditCard className="w-3.5 h-3.5 text-rose-500" />
                          ) : (
                            <Building2 className="w-3.5 h-3.5 text-sky-600" />
                          )}
                          <span className="text-xs truncate max-w-[150px]">{entry.creditAccount}</span>
                        </div>
                      </td>

                      {/* Staff */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-slate-800 font-medium text-xs">
                          {entry.postedBy || 'Tanvir Hasan'}
                        </div>
                        <div className="text-[10px] text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          <span>Posted & Synced</span>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="font-mono font-black text-sm text-slate-900">
                          ৳{entry.amountBDT.toLocaleString('en-IN')}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedVoucherForView(entry)}
                            className="p-1.5 rounded-lg hover:bg-sky-50 text-sky-700 transition-colors"
                            title="View Voucher Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePrintSingleSlip(entry)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
                            title="Print Voucher Receipt Slip"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {!isVoid && (
                            <button
                              type="button"
                              onClick={() => handleReverseVoucher(entry)}
                              disabled={reversingId === entry.id}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                              title="Void and Reverse Voucher"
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
      </div>

      {/* MODAL 1: LOG DAILY OFFICE EXPENSE */}
      {showLogModal && (
        <LogOfficeExpenseModal
          accounts={accounts}
          bankAccounts={bankAccounts}
          onClose={() => setShowLogModal(false)}
          onSuccess={async () => {
            setShowLogModal(false);
            showToast('Daily Office Expense logged & General Ledger updated!');
            await onRefreshAccounting?.();
          }}
          showToast={showToast}
        />
      )}

      {/* MODAL 2: VIEW SINGLE VOUCHER DETAILS */}
      {selectedVoucherForView && (
        <ViewVoucherModal
          voucher={selectedVoucherForView}
          onClose={() => setSelectedVoucherForView(null)}
          onPrint={() => handlePrintSingleSlip(selectedVoucherForView)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------
// MODAL: LOG NEW OFFICE EXPENSE / OPEX VOUCHER
// ---------------------------------------------------------------------------------
function LogOfficeExpenseModal({
  accounts,
  bankAccounts,
  onClose,
  onSuccess,
  showToast,
}: {
  accounts: ChartAccountNode[];
  bankAccounts: BankAccountRecord[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [selectedCatId, setSelectedCatId] = useState<string>('pantry');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [particulars, setParticulars] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [spentBy, setSpentBy] = useState<string>('Tanvir Hasan (Store Operations)');
  const [approvedBy, setApprovedBy] = useState<string>('Finance & Operations Controller');
  const [receiptType, setReceiptType] = useState<string>('cash_memo');
  const [memoRef, setMemoRef] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Default payment source: Cash Drawer (acc_1010) or first bank
  const cashVaultAcc = accounts.find((a) => a.code === '1010');
  const paymentOptions = useMemo(() => {
    return accounts.filter(
      (a) => a.category === 'Asset' && (a.code.startsWith('10') || a.code === '1300')
    );
  }, [accounts]);

  const [creditAccId, setCreditAccId] = useState<string>(
    cashVaultAcc?.id || paymentOptions[0]?.id || ''
  );

  const selectedCategory = OPEX_CATEGORIES.find((c) => c.id === selectedCatId) || OPEX_CATEGORIES[0];

  // Resolve debit GL account
  const debitAcc = accounts.find((a) => a.code === selectedCategory.glCode) || accounts.find((a) => a.code === '6070') || accounts[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(amount));
    if (!amt || amt <= 0) {
      showToast('Please enter a valid expense amount in BDT');
      return;
    }
    if (!particulars.trim()) {
      showToast('Please enter description/particulars of the expense');
      return;
    }
    if (!creditAccId) {
      showToast('Please select payment account');
      return;
    }

    setSubmitting(true);
    try {
      const todayFormatted = date.replace(/-/g, '');
      const randomSuffix = Math.floor(100 + Math.random() * 900);
      const autoVoucherNo = `OPEX-${todayFormatted}-${randomSuffix}`;

      const memoText = memoRef.trim() ? ` [Memo Ref: ${memoRef.trim()}]` : '';
      const fullNarration = `${selectedCategory.label}: ${particulars.trim()}${memoText} (Incurred by: ${spentBy.trim()})`;

      await AdminApi.createJournalEntry({
        referenceType: 'daily_opex',
        referenceId: memoRef.trim() || autoVoucherNo,
        narration: fullNarration,
        postedBy: spentBy.trim() || 'Store Operations',
        lines: [
          {
            accountId: debitAcc.id || '',
            debitBDT: amt,
            creditBDT: 0,
            description: particulars.trim(),
          },
          {
            accountId: creditAccId,
            debitBDT: 0,
            creditBDT: amt,
            description: `Payment for ${selectedCategory.label}`,
          },
        ],
      });

      await onSuccess();
    } catch (err: any) {
      showToast(err?.message || 'Failed to post daily expense voucher');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-900">Log Daily Office Expense</h3>
              <p className="text-xs text-slate-500">Post immediate petty cash or bank disbursement to General Ledger</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Selector Grid */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">
            Select Expense Head / Category:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {OPEX_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCatId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCatId(cat.id);
                  }}
                  className={`p-2.5 rounded-2xl text-left border transition-all flex items-center gap-2.5 cursor-pointer ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/80 text-sky-950 ring-2 ring-sky-400/20 shadow-xs'
                      : 'border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{cat.label}</div>
                    <div className="text-[10px] text-slate-400 font-mono">GL {cat.glCode}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Suggestion Pills */}
        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/60">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Common {selectedCategory.label} Items (Click to autofill):</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedCategory.suggestions.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setParticulars(item)}
                className="text-[11px] px-2.5 py-1 rounded-xl bg-white border border-slate-200 hover:border-sky-400 hover:text-sky-700 text-slate-700 transition-colors cursor-pointer"
              >
                + {item}
              </button>
            ))}
          </div>
        </div>

        {/* Date & Amount */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Date of Expense</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-medium focus:outline-none focus:border-sky-400"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Amount Spent (BDT ৳) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">৳</span>
              <input
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 850"
                className="w-full pl-8 pr-3.5 py-2.5 text-sm font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 focus:bg-white text-slate-900"
                required
              />
            </div>
            {amount && Number(amount) > 0 && (
              <div className="text-[10px] text-emerald-600 font-medium mt-1">
                {numberToWordsBDT(Number(amount))}
              </div>
            )}
          </div>
        </div>

        {/* Particulars Description */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Particulars / Purpose of Expenditure <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={particulars}
            onChange={(e) => setParticulars(e.target.value)}
            placeholder="e.g. Morning staff tea, sugar & biscuits for Central Hub team..."
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-medium focus:outline-none focus:border-sky-500 focus:bg-white text-slate-900"
            required
          />
        </div>

        {/* Paid From (Cash Drawer or Bank) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Paid From (Disbursing Wallet / Vault)
          </label>
          <select
            value={creditAccId}
            onChange={(e) => setCreditAccId(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-semibold text-slate-800 focus:outline-none focus:border-sky-400"
            required
          >
            {paymentOptions.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} &mdash; Available: ৳{acc.balanceBDT.toLocaleString('en-IN')} (GL {acc.code})
              </option>
            ))}
          </select>
        </div>

        {/* Staff & Memo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Incurred / Handled By</label>
            <input
              type="text"
              value={spentBy}
              onChange={(e) => setSpentBy(e.target.value)}
              placeholder="Staff member name..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Bill / Memo Ref # (Optional)</label>
            <input
              type="text"
              value={memoRef}
              onChange={(e) => setMemoRef(e.target.value)}
              placeholder="e.g. CASH-MEMO-4819"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium"
            />
          </div>
        </div>

        {/* GL Preview Notice */}
        <div className="p-3 bg-sky-50/70 border border-sky-100 rounded-2xl flex items-center justify-between text-xs text-sky-900">
          <div>
            <span className="font-bold">Double-Entry Impact:</span> Debit {debitAcc.name} (GL {debitAcc.code}) &bull; Credit {accounts.find((a) => a.id === creditAccId)?.name}
          </div>
          <span className="font-mono font-bold">Auto-balanced</span>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-extrabold shadow-md shadow-sky-600/25 hover:from-[#0369a1] hover:to-[#0c4a6e] transition-all cursor-pointer flex items-center gap-2"
          >
            {submitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Posting to GL...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Post & Disburse Funds</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------------
// MODAL: VIEW SINGLE VOUCHER DETAILS & AUDIT TRAIL
// ---------------------------------------------------------------------------------
function ViewVoucherModal({
  voucher,
  onClose,
  onPrint,
}: {
  voucher: GeneralJournalEntry;
  onClose: () => void;
  onPrint: () => void;
}) {
  const debitLine = voucher.lines?.find((l) => l.debitBDT > 0);
  const creditLine = voucher.lines?.find((l) => l.creditBDT > 0);

  const matchedCat = OPEX_CATEGORIES.find((c) =>
    voucher.lines?.some((l) => l.accountCode === c.glCode)
  ) || OPEX_CATEGORIES.find((c) =>
    voucher.narration.toLowerCase().includes(c.label.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-sky-600" />
            <h3 className="font-extrabold text-lg text-slate-900">Petty Cash Voucher Details</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Voucher Header Card */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <div className="flex justify-between items-start">
            <div>
              <div className="font-mono text-sm font-black text-sky-900">{voucher.entryNo}</div>
              <div className="text-xs text-slate-500 mt-0.5">{voucher.date}</div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
              Posted &bull; Verified
            </span>
          </div>

          <div className="text-xs text-slate-800 font-semibold bg-white p-3 rounded-xl border border-slate-200">
            {voucher.narration}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400 text-[11px]">Expense Category:</span>
              <div className="font-bold text-slate-800">{matchedCat?.label || 'General Operating Expense'}</div>
            </div>
            <div>
              <span className="text-slate-400 text-[11px]">Incurred By:</span>
              <div className="font-bold text-slate-800">{voucher.postedBy || 'Tanvir Hasan'}</div>
            </div>
          </div>
        </div>

        {/* Ledger Impact Table */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-600 uppercase">
            General Ledger Double-Entry Distribution
          </div>
          <div className="divide-y divide-slate-100 text-xs p-1">
            <div className="p-2.5 flex justify-between items-center">
              <div>
                <span className="font-bold text-sky-800">DEBIT:</span>{' '}
                <span className="font-medium text-slate-900">{debitLine?.accountName || voucher.debitAccount}</span>
                <span className="text-[10px] text-slate-400 font-mono ml-1.5">(GL {debitLine?.accountCode})</span>
              </div>
              <span className="font-mono font-bold text-slate-900">৳{voucher.amountBDT.toLocaleString('en-IN')}</span>
            </div>
            <div className="p-2.5 flex justify-between items-center">
              <div>
                <span className="font-bold text-emerald-700">CREDIT:</span>{' '}
                <span className="font-medium text-slate-900">{creditLine?.accountName || voucher.creditAccount}</span>
                <span className="text-[10px] text-slate-400 font-mono ml-1.5">(GL {creditLine?.accountCode})</span>
              </div>
              <span className="font-mono font-bold text-slate-900">৳{voucher.amountBDT.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Modal Buttons */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onPrint}
            className="px-4 py-2 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Official Slip</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
