import React, { useState, useEffect, useCallback } from 'react';
import {
  Award,
  Users,
  Gift,
  Share2,
  Search,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Info,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Copy,
  Check,
  X,
  Sliders,
  History,
  UserPlus,
  ChevronRight,
  AlertCircle,
  Filter,
  Ticket,
} from 'lucide-react';
import { LoyaltyMember, LoyaltyTransaction, LoyaltyReferral } from '../types';
import { AdminApi } from '../api';

interface Props {
  members: LoyaltyMember[];
  backendConnected?: boolean;
  onRefresh?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

export function GrowthLoyaltyModule({
  members: propMembers,
  backendConnected = true,
  onRefresh,
  showToast,
}: Props) {
  // Live state
  const [members, setMembers] = useState<LoyaltyMember[]>(propMembers);
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [referrals, setReferrals] = useState<LoyaltyReferral[]>([]);
  const [settings, setSettings] = useState<any>({
    pointsPerBDT: 100,
    pointsValueBDT: 1.0,
    welcomeBonusPoints: 100,
    referralBonusPoints: 250,
    refereeBonusPoints: 100,
    tierThresholds: { silver: 0, gold: 100000, platinum: 250000 },
    tierMultipliers: { silver: 1.0, gold: 1.5, platinum: 2.0 },
  });

  // UI Navigation & Filters
  const [subTab, setSubTab] = useState<'members' | 'ledger' | 'referrals' | 'settings'>('members');
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('All');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('All');
  const [syncing, setSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // Modals state
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [adjustTargetMember, setAdjustTargetMember] = useState<LoyaltyMember | null>(null);
  const [voucherTargetMember, setVoucherTargetMember] = useState<LoyaltyMember | null>(null);

  // Copy referral code state
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Sync loyalty data from backend
  const loadData = useCallback(async () => {
    if (!backendConnected) return;
    try {
      const [membersData, txData, refData, settsData] = await Promise.allSettled([
        AdminApi.getLoyaltyMembers(),
        AdminApi.getLoyaltyTransactions(),
        AdminApi.getLoyaltyReferrals(),
        AdminApi.getLoyaltySettings(),
      ]);

      if (membersData.status === 'fulfilled' && membersData.value?.members) {
        setMembers(membersData.value.members);
      }
      if (txData.status === 'fulfilled' && Array.isArray(txData.value)) {
        setTransactions(txData.value);
      }
      if (refData.status === 'fulfilled' && refData.value?.referrals) {
        setReferrals(refData.value.referrals);
      }
      if (settsData.status === 'fulfilled' && settsData.value) {
        setSettings(settsData.value);
      }
      setLastSyncTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      console.warn('Failed to load loyalty data:', err);
    }
  }, [backendConnected]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sync button handler
  const handleRefresh = async () => {
    setSyncing(true);
    try {
      await onRefresh?.();
      await loadData();
      showToast('Loyalty profiles & transactions synchronized');
    } finally {
      setSyncing(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    showToast(`Copied referral code "${code}"`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Filtered members
  const filteredMembers = members.filter((m) => {
    const q = search.toLowerCase().trim();
    const matchSearch =
      !q ||
      m.customerName.toLowerCase().includes(q) ||
      m.phone.includes(q) ||
      (m.email && m.email.toLowerCase().includes(q)) ||
      m.referralCode.toLowerCase().includes(q);
    const matchTier = tierFilter === 'All' || m.tier.toLowerCase() === tierFilter.toLowerCase();
    return matchSearch && matchTier;
  });

  // Filtered transactions
  const filteredTransactions = transactions.filter((t) => {
    const q = ledgerSearch.toLowerCase().trim();
    const matchSearch =
      !q ||
      (t.customerName && t.customerName.toLowerCase().includes(q)) ||
      (t.customerPhone && t.customerPhone.includes(q)) ||
      t.description.toLowerCase().includes(q) ||
      (t.referenceId && t.referenceId.toLowerCase().includes(q));
    const matchType = ledgerTypeFilter === 'All' || t.type.toLowerCase() === ledgerTypeFilter.toLowerCase();
    return matchSearch && matchType;
  });

  // Aggregated KPIs
  const totalCirculatingPoints = members.reduce((acc, m) => acc + (m.availablePoints || 0), 0);
  const totalLifetimeSpend = members.reduce((acc, m) => acc + (m.lifetimePurchasesBDT || 0), 0);
  const totalReferralCount = members.reduce((acc, m) => acc + (m.successfulReferralsCount || 0), 0);
  const platinumCount = members.filter((m) => m.tier.toLowerCase() === 'platinum').length;
  const goldCount = members.filter((m) => m.tier.toLowerCase() === 'gold').length;
  const silverCount = members.filter((m) => m.tier.toLowerCase() === 'silver').length;

  return (
    <div className="space-y-6">
      {/* Title & Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <Award className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              Loyalty &amp; Referral Rewards
            </h1>
          </div>
        </div>

        {/* Toolbar Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {lastSyncTime && (
            <span className="text-[11px] font-bold text-slate-400 bg-white border border-slate-200/80 px-3 py-2 rounded-2xl shadow-xs">
              Live Sync: {lastSyncTime}
            </span>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-sky-600' : ''}`} />
            <span>Sync Live</span>
          </button>

          <button
            type="button"
            onClick={() => setAdjustTargetMember(null)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-sky-50 border border-sky-300 text-sky-800 hover:bg-sky-100 text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5 text-sky-600" />
            <span>Adjust Points</span>
          </button>

          <button
            type="button"
            onClick={() => setShowEnrollModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Enroll VIP Member</span>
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
              <span className="text-sm font-semibold text-[#33506e]">Enrolled VIP Members</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Registered repeat customers">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {members.length}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>{platinumCount} Plat · {goldCount} Gold · {silverCount} Silv</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600">
                <Gift className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Circulating Points</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="1 Point = ৳1 Store Credit Value">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {totalCirculatingPoints.toLocaleString('en-IN')}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>৳{totalCirculatingPoints.toLocaleString('en-IN')} Credit</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <Share2 className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Referral Orders</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Generated via friend referral codes">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {totalReferralCount} Sales
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>Active Network</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
                <Award className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Lifetime VIP Spend</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Gross customer purchases by loyalty members">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              ৳{Math.round(totalLifetimeSpend / 1000).toLocaleString('en-IN')}k
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>High Retention</span>
            </span>
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3.5">
        <button
          onClick={() => setSubTab('members')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer ${
            subTab === 'members'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          VIP Members Directory ({members.length})
        </button>
        <button
          onClick={() => setSubTab('ledger')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer ${
            subTab === 'ledger'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Points Ledger &amp; Audit Trail ({transactions.length})
        </button>
        <button
          onClick={() => setSubTab('referrals')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer ${
            subTab === 'referrals'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Referral Network ({referrals.length})
        </button>
        <button
          onClick={() => setSubTab('settings')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer ${
            subTab === 'settings'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Tier Rules &amp; Program Settings
        </button>
      </div>

      {/* SUB-TAB 1: VIP MEMBERS DIRECTORY */}
      {subTab === 'members' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search member, phone, referral code..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Customer Tiers ({members.length})</option>
                  <option value="Platinum">Platinum Tier (2.0x Points)</option>
                  <option value="Gold">Gold Tier (1.5x Points)</option>
                  <option value="Silver">Silver Tier (1.0x Points)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowEnrollModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Enroll VIP Member</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Member Name &amp; Contact
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    VIP Tier
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Points Balance
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Lifetime Spend
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Referral Code
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Friends Referred
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center">
                      <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-700">No VIP members found</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {search || tierFilter !== 'All'
                          ? 'Try adjusting your search criteria.'
                          : 'Enroll your first VIP customer to start awarding loyalty points and referral rewards.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => {
                    const normTier = m.tier.toLowerCase();
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-2xl bg-sky-50 border border-sky-200/80 flex items-center justify-center font-black text-sky-700 text-xs shrink-0">
                              {m.customerName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="font-extrabold text-[#0c4a6e] text-xs block truncate">
                                {m.customerName}
                              </span>
                              <span className="text-[11px] text-slate-500 font-medium block truncate">
                                {m.phone}
                              </span>
                              {m.email && (
                                <span className="text-[10px] text-slate-400 truncate block">
                                  {m.email}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold border ${
                              normTier === 'platinum'
                                ? 'bg-purple-50 text-purple-800 border-purple-200'
                                : normTier === 'gold'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>{m.tier}</span>
                          </span>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="font-extrabold text-sky-700 text-xs">
                            {m.availablePoints.toLocaleString('en-IN')} Pts
                          </div>
                          <div className="text-[10px] text-slate-400">
                            ≈ ৳{m.availablePoints.toLocaleString('en-IN')} Store Credit
                          </div>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="font-extrabold text-[#0c4a6e] text-xs">
                            ৳{m.lifetimePurchasesBDT.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {m.totalPointsEarned.toLocaleString('en-IN')} Pts Earned
                          </div>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-xl">
                            <span className="font-mono font-bold text-slate-800 text-xs">
                              {m.referralCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(m.referralCode)}
                              title="Copy Referral Link / Code"
                              className="text-slate-400 hover:text-sky-600 transition-colors cursor-pointer"
                            >
                              {copiedCode === m.referralCode ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <span className="font-bold text-slate-800 text-xs">
                            {m.successfulReferralsCount} {m.successfulReferralsCount === 1 ? 'Friend' : 'Friends'}
                          </span>
                        </td>

                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setAdjustTargetMember(m)}
                              className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold transition-colors cursor-pointer"
                              title="Credit or debit points with ledger audit reason"
                            >
                              Adjust Points
                            </button>
                            <button
                              type="button"
                              onClick={() => setVoucherTargetMember(m)}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200/80 transition-colors cursor-pointer"
                              title="Redeem points for an instant store credit discount code"
                            >
                              Redeem Voucher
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
      )}

      {/* SUB-TAB 2: POINTS LEDGER & AUDIT TRAIL */}
      {subTab === 'ledger' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search ledger by customer, reason, ref..."
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={ledgerTypeFilter}
                  onChange={(e) => setLedgerTypeFilter(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Transaction Types</option>
                  <option value="purchase_earn">Purchase Earn</option>
                  <option value="redemption">Redemption / Voucher</option>
                  <option value="referral_bonus">Referral Bonus</option>
                  <option value="adjustment">Manual Adjustment</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAdjustTargetMember(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold hover:bg-sky-100 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Adjustment</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Date &amp; Time
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Customer Member
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Type
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Points Delta
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Reference
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Audit Description
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-700">No transaction records match</p>
                      <p className="text-xs text-slate-400 mt-0.5">Transactions from purchase points, redemptions, and referral bonuses appear here.</p>
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isPositive = tx.points > 0;
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-5 whitespace-nowrap text-slate-500 font-medium">
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <span className="font-extrabold text-[#0c4a6e] block text-xs">
                            {tx.customerName || 'VIP Customer'}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            {tx.customerPhone || tx.customerEmail || '—'}
                          </span>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                              tx.type === 'purchase_earn'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : tx.type === 'redemption'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : tx.type === 'referral_bonus'
                                ? 'bg-purple-50 text-purple-800 border-purple-200'
                                : 'bg-sky-50 text-sky-800 border-sky-200'
                            }`}
                          >
                            {tx.type.replace(/_/g, ' ')}
                          </span>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap font-extrabold text-xs">
                          <span className={isPositive ? 'text-emerald-700' : 'text-rose-600'}>
                            {isPositive ? `+${tx.points.toLocaleString('en-IN')}` : tx.points.toLocaleString('en-IN')} Pts
                          </span>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap font-mono text-[11px] text-slate-600">
                          {tx.referenceId ? `${tx.referenceType || 'Ref'}: ${tx.referenceId}` : tx.referenceType || '—'}
                        </td>

                        <td className="py-4 px-5 text-slate-700 text-xs max-w-sm truncate">
                          {tx.description}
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

      {/* SUB-TAB 3: REFERRAL NETWORK */}
      {subTab === 'referrals' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm text-[#0c4a6e]">Customer Referral Network</h3>
            </div>
            <div className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl font-bold text-xs">
              {referrals.length} Active Conversions
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Referred Customer (Friend)
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Referrer (VIP Ambassador)
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Referral Code
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Referee Purchase Value
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Reward Disbursed
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {referrals.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Share2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-700">No referral conversions logged yet</p>
                      <p className="text-xs text-slate-400 mt-0.5">When customers share their referral link, successful signups and orders will appear here.</p>
                    </td>
                  </tr>
                ) : (
                  referrals.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <span className="font-extrabold text-[#0c4a6e] block text-xs">{r.refereeName}</span>
                        <span className="text-[11px] text-slate-500 font-mono">{r.refereePhone || r.refereeEmail}</span>
                      </td>

                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-800 block text-xs">{r.referrerName}</span>
                        <span className="text-[11px] text-slate-400">{r.referrerEmail || 'VIP Member'}</span>
                      </td>

                      <td className="py-4 px-5">
                        <span className="font-mono font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-xl text-xs">
                          {r.referralCode}
                        </span>
                      </td>

                      <td className="py-4 px-5 font-extrabold text-slate-900 text-xs">
                        ৳{r.refereeSpendBDT.toLocaleString('en-IN')}
                      </td>

                      <td className="py-4 px-5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>+৳{r.bonusAwardedBDT || 250} Credit</span>
                        </span>
                      </td>

                      <td className="py-4 px-5 text-slate-500 whitespace-nowrap">
                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: TIER RULES & PROGRAM SETTINGS */}
      {subTab === 'settings' && (
        <LoyaltySettingsPanel
          initialSettings={settings}
          onSaved={async (saved) => {
            setSettings(saved);
            showToast('Loyalty rules and tier thresholds updated successfully');
            await loadData();
          }}
          showToast={showToast}
        />
      )}

      {/* ENROLL MEMBER MODAL */}
      {showEnrollModal && (
        <EnrollMemberModal
          onClose={() => setShowEnrollModal(false)}
          onEnrolled={async (name) => {
            setShowEnrollModal(false);
            showToast(`Enrolled ${name} into VIP Loyalty Program`);
            await loadData();
            await onRefresh?.();
          }}
          showToast={showToast}
        />
      )}

      {/* ADJUST POINTS MODAL */}
      {adjustTargetMember !== null && (
        <AdjustPointsModal
          member={adjustTargetMember}
          members={members}
          onClose={() => setAdjustTargetMember(null)}
          onAdjusted={async (pts, name) => {
            setAdjustTargetMember(null);
            showToast(`Adjusted ${pts > 0 ? `+${pts}` : pts} points for ${name}`);
            await loadData();
            await onRefresh?.();
          }}
          showToast={showToast}
        />
      )}

      {/* REDEEM VOUCHER MODAL */}
      {voucherTargetMember && (
        <RedeemVoucherModal
          member={voucherTargetMember}
          onClose={() => setVoucherTargetMember(null)}
          onRedeemed={async (code, val) => {
            showToast(`Issued ৳${val} voucher: ${code}`);
            await loadData();
            await onRefresh?.();
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}

/* ============================================================================ */
/* ENROLL MEMBER MODAL                                                          */
/* ============================================================================ */

function EnrollMemberModal({
  onClose,
  onEnrolled,
  showToast,
}: {
  onClose: () => void;
  onEnrolled: (name: string) => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [tier, setTier] = useState('silver');
  const [initialPoints, setInitialPoints] = useState(100);
  const [referredByCode, setReferredByCode] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return showToast('Customer name is required');
    if (!phone.trim()) return showToast('Phone number is required');

    setSaving(true);
    try {
      await AdminApi.enrollLoyaltyMember({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        tier,
        initialPoints: Number(initialPoints) || 0,
        referredByCode: referredByCode.trim().toUpperCase() || undefined,
      });
      await onEnrolled(name.trim());
    } catch (err: any) {
      showToast(err?.message || 'Failed to enroll member');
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
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-sky-600" />
            <h3 className="font-extrabold text-lg text-[#0c4a6e]">Enroll New VIP Member</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Customer Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mahfuzur Rahman"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold focus:outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Phone Number *</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +880 1711 223344"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Email Address (Optional)</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. customer@gmail.com"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Initial VIP Tier</label>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-bold text-indigo-700 focus:outline-none"
            >
              <option value="silver">Silver Tier (Standard)</option>
              <option value="gold">Gold Tier (1.5x Multiplier)</option>
              <option value="platinum">Platinum VIP (2.0x Multiplier)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Welcome Starter Points</label>
            <input
              type="number"
              min={0}
              value={initialPoints}
              onChange={(e) => setInitialPoints(Number(e.target.value))}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-bold text-sky-700 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Referred By Friend Code (Optional)</label>
          <input
            type="text"
            value={referredByCode}
            onChange={(e) => setReferredByCode(e.target.value)}
            placeholder="e.g. REN-DEMO-GOLD"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono uppercase focus:outline-none"
          />
          <p className="text-[11px] text-slate-400 mt-1">If specified, +250 bonus points will be credited to the referring friend.</p>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>Enroll Member</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================ */
/* ADJUST POINTS MODAL                                                          */
/* ============================================================================ */

function AdjustPointsModal({
  member,
  members,
  onClose,
  onAdjusted,
  showToast,
}: {
  member: LoyaltyMember | null;
  members: LoyaltyMember[];
  onClose: () => void;
  onAdjusted: (pts: number, name: string) => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>(member?.id || members[0]?.id || '');
  const [deltaType, setDeltaType] = useState<'credit' | 'debit'>('credit');
  const [pointsAmount, setPointsAmount] = useState(200);
  const [reason, setReason] = useState('Customer loyalty reward credit');
  const [saving, setSaving] = useState(false);

  const activeMember = members.find((m) => m.id === selectedAccountId) || member;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId) return showToast('Please select a member');
    if (!pointsAmount || pointsAmount <= 0) return showToast('Enter valid points amount');
    if (!reason.trim()) return showToast('Audit reason is required');

    const signedPoints = deltaType === 'credit' ? Math.abs(pointsAmount) : -Math.abs(pointsAmount);

    setSaving(true);
    try {
      await AdminApi.adjustLoyaltyPoints({
        accountId: selectedAccountId,
        points: signedPoints,
        reason: reason.trim(),
        type: deltaType === 'credit' ? 'adjustment' : 'redemption',
      });
      await onAdjusted(signedPoints, activeMember?.customerName || 'Member');
    } catch (err: any) {
      showToast(err?.message || 'Failed to adjust points');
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
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-sky-600" />
            <h3 className="font-extrabold text-lg text-[#0c4a6e]">Adjust Customer Points</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Target Member</label>
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-800 focus:outline-none"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.customerName} ({m.phone}) — {m.availablePoints} Pts ({m.tier})
              </option>
            ))}
          </select>
        </div>

        {activeMember && (
          <div className="p-3 rounded-2xl bg-sky-50/60 border border-sky-200/70 flex items-center justify-between text-xs">
            <div>
              <span className="font-extrabold text-[#0c4a6e] block">{activeMember.customerName}</span>
              <span className="text-slate-500 text-[11px]">{activeMember.tier} VIP Member · {activeMember.referralCode}</span>
            </div>
            <div className="text-right">
              <span className="font-extrabold text-sky-700 text-sm">{activeMember.availablePoints.toLocaleString('en-IN')} Pts</span>
              <span className="text-[10px] text-slate-400 block">Current Balance</span>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 block">Adjustment Action</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDeltaType('credit')}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                deltaType === 'credit'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              + Credit Points (Add)
            </button>
            <button
              type="button"
              onClick={() => setDeltaType('debit')}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                deltaType === 'debit'
                  ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              - Debit Points (Deduct)
            </button>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Points Delta Amount *</label>
          <input
            type="number"
            min={1}
            required
            value={pointsAmount}
            onChange={(e) => setPointsAmount(Number(e.target.value))}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-extrabold text-slate-800 focus:outline-none"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            New balance will be:{' '}
            <strong className="text-slate-700">
              {activeMember
                ? Math.max(
                    0,
                    activeMember.availablePoints + (deltaType === 'credit' ? pointsAmount : -pointsAmount),
                  ).toLocaleString('en-IN')
                : '—'}{' '}
              Pts
            </strong>
          </p>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Audit Ledger Note / Reason *</label>
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. VIP goodwill points compensation for delivery delay"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>Commit Adjustment</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================ */
/* REDEEM VOUCHER MODAL                                                         */
/* ============================================================================ */

function RedeemVoucherModal({
  member,
  onClose,
  onRedeemed,
  showToast,
}: {
  member: LoyaltyMember;
  onClose: () => void;
  onRedeemed: (code: string, value: number) => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [pointsToRedeem, setPointsToRedeem] = useState(
    Math.min(500, Math.max(50, member.availablePoints)),
  );
  const [issuedCode, setIssuedCode] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pointsToRedeem > member.availablePoints) {
      return showToast(`Member only has ${member.availablePoints} points available`);
    }

    setSaving(true);
    try {
      const res = await AdminApi.redeemLoyaltyVoucher(member.id, pointsToRedeem);
      if (res?.voucherCode) {
        setIssuedCode(res.voucherCode);
        await onRedeemed(res.voucherCode, pointsToRedeem);
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to issue voucher');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5 text-emerald-600" />
            <h3 className="font-extrabold text-lg text-[#0c4a6e]">Issue Store Credit Voucher</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {!issuedCode ? (
          <form onSubmit={handleRedeem} className="space-y-4">
            <div className="p-3 bg-emerald-50/60 border border-emerald-200/80 rounded-2xl flex items-center justify-between text-xs">
              <div>
                <span className="font-extrabold text-emerald-950 block">{member.customerName}</span>
                <span className="text-emerald-700 text-[11px]">{member.phone} · {member.tier} VIP</span>
              </div>
              <div className="text-right">
                <span className="font-black text-emerald-800 text-sm">{member.availablePoints.toLocaleString('en-IN')} Pts</span>
                <span className="text-[10px] text-emerald-600 block">Available</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Points to Convert (1 Pt = ৳1 BDT)</label>
              <input
                type="number"
                min={50}
                max={member.availablePoints}
                value={pointsToRedeem}
                onChange={(e) => setPointsToRedeem(Number(e.target.value))}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-extrabold text-slate-800 focus:outline-none"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                <span>Voucher discount value:</span>
                <strong className="text-emerald-700 font-extrabold">৳{pointsToRedeem.toLocaleString('en-IN')} Cash Credit</strong>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || pointsToRedeem <= 0 || pointsToRedeem > member.availablePoints}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Ticket className="w-3.5 h-3.5" />}
                <span>Generate Voucher Code</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 py-2 text-center">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-base">Store Credit Voucher Generated!</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Redeemed {pointsToRedeem} points for ৳{pointsToRedeem} BDT discount credit.
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-base font-extrabold tracking-wider text-sky-800 flex items-center justify-center gap-2">
              <span>{issuedCode}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(issuedCode);
                  showToast(`Copied voucher code ${issuedCode}`);
                }}
                className="p-1.5 rounded-lg hover:bg-white text-slate-500 hover:text-sky-600 transition-colors"
                title="Copy code"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-slate-400">
              Valid for 90 days. Can be applied at POS counter or online storefront checkout.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================ */
/* LOYALTY SETTINGS PANEL                                                       */
/* ============================================================================ */

function LoyaltySettingsPanel({
  initialSettings,
  onSaved,
  showToast,
}: {
  initialSettings: any;
  onSaved: (s: any) => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [pointsPerBDT, setPointsPerBDT] = useState(initialSettings?.pointsPerBDT || 100);
  const [welcomeBonus, setWelcomeBonus] = useState(initialSettings?.welcomeBonusPoints || 100);
  const [referralBonus, setReferralBonus] = useState(initialSettings?.referralBonusPoints || 250);
  const [refereeBonus, setRefereeBonus] = useState(initialSettings?.refereeBonusPoints || 100);

  // Tiers
  const [goldThreshold, setGoldThreshold] = useState(initialSettings?.tierThresholds?.gold || 100000);
  const [platThreshold, setPlatThreshold] = useState(initialSettings?.tierThresholds?.platinum || 250000);
  const [goldMult, setGoldMult] = useState(initialSettings?.tierMultipliers?.gold || 1.5);
  const [platMult, setPlatMult] = useState(initialSettings?.tierMultipliers?.platinum || 2.0);

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        pointsPerBDT: Number(pointsPerBDT),
        pointsValueBDT: 1.0,
        welcomeBonusPoints: Number(welcomeBonus),
        referralBonusPoints: Number(referralBonus),
        refereeBonusPoints: Number(refereeBonus),
        tierThresholds: {
          silver: 0,
          gold: Number(goldThreshold),
          platinum: Number(platThreshold),
        },
        tierMultipliers: {
          silver: 1.0,
          gold: Number(goldMult),
          platinum: Number(platMult),
        },
      };

      const res = await AdminApi.updateLoyaltySettings(payload);
      await onSaved(res);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-extrabold text-base text-[#0c4a6e]">Loyalty &amp; Referral Program Configuration</h3>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          <span>Save Program Rules</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Core Point Rules */}
        <div className="space-y-4 p-5 rounded-2xl bg-slate-50/70 border border-slate-200/70">
          <span className="text-xs font-extrabold uppercase text-[#0c4a6e] tracking-wider block">
            Points Accumulation &amp; Welcome Gift
          </span>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Points Accumulation Ratio (Spend BDT per 1 Point)
            </label>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">1 Point earned for every</span>
              <input
                type="number"
                min={10}
                value={pointsPerBDT}
                onChange={(e) => setPointsPerBDT(Number(e.target.value))}
                className="w-28 text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              />
              <span className="text-xs font-bold text-slate-500">৳ BDT spent</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Default is ৳100 (e.g. ৳50,000 order = 500 base points).</p>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Welcome Starter Bonus (Points)</label>
            <input
              type="number"
              min={0}
              value={welcomeBonus}
              onChange={(e) => setWelcomeBonus(Number(e.target.value))}
              className="w-full text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
            />
            <p className="text-[11px] text-slate-400 mt-1">Awarded automatically when a new customer registers into loyalty.</p>
          </div>
        </div>

        {/* Referral Rules */}
        <div className="space-y-4 p-5 rounded-2xl bg-slate-50/70 border border-slate-200/70">
          <span className="text-xs font-extrabold uppercase text-[#0c4a6e] tracking-wider block">
            Friend Referral Incentive
          </span>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Referrer Reward (Points per conversion)</label>
            <input
              type="number"
              min={0}
              value={referralBonus}
              onChange={(e) => setReferralBonus(Number(e.target.value))}
              className="w-full text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
            />
            <p className="text-[11px] text-slate-400 mt-1">Awarded to the referring ambassador when their friend places an order.</p>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Referee Friend Reward (Points)</label>
            <input
              type="number"
              min={0}
              value={refereeBonus}
              onChange={(e) => setRefereeBonus(Number(e.target.value))}
              className="w-full text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
            />
            <p className="text-[11px] text-slate-400 mt-1">Extra bonus points awarded to the new friend on using a referral code.</p>
          </div>
        </div>
      </div>

      {/* Tier Progression Rules */}
      <div className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/70 space-y-4">
        <span className="text-xs font-extrabold uppercase text-[#0c4a6e] tracking-wider block">
          VIP Tier Progression &amp; Multipliers
        </span>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-xs text-slate-800">★ Silver Tier</span>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">Entry Level</span>
            </div>
            <div className="text-[11px] text-slate-500">Spend: ৳0 – ৳99,999</div>
            <div className="text-[11px] font-bold text-slate-700">Multiplier: 1.0x Base</div>
            <div className="text-[10px] text-slate-400">Standard 1-year replacement warranty and points accumulation.</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-amber-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-xs text-amber-800">★ Gold Tier</span>
              <span className="text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">Preferred</span>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Spend Threshold (BDT)</label>
              <input
                type="number"
                value={goldThreshold}
                onChange={(e) => setGoldThreshold(Number(e.target.value))}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Points Multiplier</label>
              <input
                type="number"
                step="0.1"
                value={goldMult}
                onChange={(e) => setGoldMult(Number(e.target.value))}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
              />
            </div>
            <div className="text-[10px] text-slate-400">Priority care lab queue &amp; express 48hr diagnostic turnaround.</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-purple-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-xs text-purple-800">★ Platinum VIP</span>
              <span className="text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full">Elite VIP</span>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Spend Threshold (BDT)</label>
              <input
                type="number"
                value={platThreshold}
                onChange={(e) => setPlatThreshold(Number(e.target.value))}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Points Multiplier</label>
              <input
                type="number"
                step="0.1"
                value={platMult}
                onChange={(e) => setPlatMult(Number(e.target.value))}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
              />
            </div>
            <div className="text-[10px] text-slate-400">Annual free tempered glass, dedicated hardware concierge, 2.0x points.</div>
          </div>
        </div>
      </div>
    </form>
  );
}
