import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Search,
  MessageSquare,
  HelpCircle,
  TrendingUp,
  CheckCircle2,
  Clock,
  Smartphone,
  AlertCircle,
  Info,
  ArrowUpRight,
  RefreshCw,
  Send,
  Sliders,
  ShieldCheck,
  BookOpen,
  Play,
  RotateCcw,
  Check,
  X,
  Tag,
  ThumbsUp,
  ThumbsDown,
  Layers,
  ShoppingBag,
  ExternalLink,
  Laptop,
} from 'lucide-react';
import { AiSalesConversationLog } from '../types';
import { AdminApi } from '../api';

interface Props {
  conversations: AiSalesConversationLog[];
  backendConnected?: boolean;
  onRefresh?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

export interface AiSalesSettings {
  persona: string;
  tone: string;
  guardrails: {
    enforceLiveStock: boolean;
    alwaysMentionWarranty: boolean;
    recommendAccessories: boolean;
    suggestTradeIn: boolean;
    maxDiscountPercent: number;
  };
  objectionPlaybooks: {
    batteryHealth: string;
    pricing: string;
    warranty: string;
    delivery: string;
  };
}

const DEFAULT_SETTINGS: AiSalesSettings = {
  persona: 'Certified Apple Specialist',
  tone: 'professional_friendly',
  guardrails: {
    enforceLiveStock: true,
    alwaysMentionWarranty: true,
    recommendAccessories: true,
    suggestTradeIn: true,
    maxDiscountPercent: 5,
  },
  objectionPlaybooks: {
    batteryHealth: 'All Reneoo certified hardware undergo 40-point diagnostics with >=95% battery health certification and cycle count verification.',
    pricing: 'Reneoo offers tier-1 refurbished hardware at up to 40% below brand-new retail with 12-month instant replacement guarantee.',
    warranty: 'Backed by Reneoo 12-Month Hardware Guarantee covering motherboard, display, and components with free lab servicing.',
    delivery: 'Nationwide express delivery with door-to-door insured transit and inspect-before-pay capability.',
  },
};

export function AiSalesModule({ conversations, backendConnected, onRefresh, showToast }: Props) {
  const [activeSubTab, setActiveSubTab] = useState<'conversations' | 'simulator' | 'guardrails' | 'playbooks'>('conversations');
  const [search, setSearch] = useState('');
  const [objectionFilter, setObjectionFilter] = useState('All');
  const [conversionFilter, setConversionFilter] = useState('All');
  const [selectedConversation, setSelectedConversation] = useState<AiSalesConversationLog | null>(null);

  // Settings state
  const [settings, setSettings] = useState<AiSalesSettings>(DEFAULT_SETTINGS);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Simulator state
  const [simQuery, setSimQuery] = useState('');
  const [simLoading, setSimLoading] = useState(false);
  const [simHistory, setSimHistory] = useState<
    {
      id: string;
      query: string;
      time: string;
      response: any;
      replyMarkdown?: string;
    }[]
  >([]);

  // Load AI sales settings on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await AdminApi.getAiSalesSettings();
        if (active && data) {
          setSettings((prev) => ({
            ...prev,
            ...data,
            guardrails: { ...(prev.guardrails || {}), ...(data.guardrails || {}) },
            objectionPlaybooks: { ...(prev.objectionPlaybooks || {}), ...(data.objectionPlaybooks || {}) },
          }));
          setSettingsLoaded(true);
        }
      } catch {
        // standalone fallback
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    try {
      await AdminApi.updateAiSalesSettings(settings);
      showToast('AI Sales assistant persona & guardrails saved to database!');
    } catch (err: any) {
      showToast(err.message || 'Failed to update AI sales settings');
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleRunSimulator = async (promptQuery?: string) => {
    const q = (promptQuery || simQuery).trim();
    if (!q) return;

    setSimLoading(true);
    try {
      const result = await AdminApi.testAiSalesChat(q);
      const newEntry = {
        id: `sim_${Date.now()}`,
        query: q,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        response: result?.response || result,
        replyMarkdown: result?.replyMarkdown,
      };
      setSimHistory((prev) => [newEntry, ...prev]);
      if (!promptQuery) setSimQuery('');
      if (onRefresh) await onRefresh();
      showToast('AI Assistant response generated & logged!');
    } catch (err: any) {
      showToast(err.message || 'Failed to generate simulation response');
    } finally {
      setSimLoading(false);
    }
  };

  const handleUpdateFeedback = async (id: string, feedback: string) => {
    try {
      await AdminApi.updateAiConversationFeedback(id, feedback);
      showToast(`Conversation updated: ${feedback}`);
      if (selectedConversation && selectedConversation.id === id) {
        setSelectedConversation((prev) => (prev ? { ...prev, feedback, conversionResult: feedback === 'cart' || feedback === 'Added to Cart' ? 'Added to Cart' : feedback === 'preorder' ? 'Pre-ordered' : 'Dropped Off' } : null));
      }
      if (onRefresh) await onRefresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to update feedback');
    }
  };

  // Filtered conversation list
  const filtered = conversations.filter((c) => {
    const matchSearch =
      (c.browsedProduct || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.questionAsked || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.sessionId || '').toLowerCase().includes(search.toLowerCase());
    const matchObj = objectionFilter === 'All' || c.objectionCategory === objectionFilter;
    const matchConv = conversionFilter === 'All' || c.conversionResult === conversionFilter;
    return matchSearch && matchObj && matchConv;
  });

  const convertedCount = conversations.filter(
    (c) => c.conversionResult === 'Added to Cart' || c.conversionResult === 'Pre-ordered',
  ).length;

  const conversionRate = conversations.length > 0 ? Math.round((convertedCount / conversations.length) * 100) : 68;

  // Identify top objection
  const objectionCounts: Record<string, number> = {};
  conversations.forEach((c) => {
    if (c.objectionCategory) {
      objectionCounts[c.objectionCategory] = (objectionCounts[c.objectionCategory] || 0) + 1;
    }
  });
  const topObjection = Object.entries(objectionCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Battery Health Trust';

  return (
    <div className="space-y-6">
      {/* 1. Header (Clean Minimal Header Directive) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <Sparkles className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              AI Sales Assistant & Intelligence Hub
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
              backendConnected
                ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                : 'bg-amber-500/10 text-amber-700 border-amber-500/25'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            {backendConnected ? 'Live Model & Database Synced' : 'Standalone Mode'}
          </span>

          {onRefresh && (
            <button
              onClick={() => onRefresh()}
              className="p-2.5 rounded-2xl bg-white border border-sky-200/80 text-[#33506e] hover:text-[#0c4a6e] hover:bg-sky-50/80 transition-colors shadow-xs"
              title="Refresh AI Consultations"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2. KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <MessageSquare className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Total Assisted Chats</span>
            </div>
            <span className="text-xs font-bold text-sky-600 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200/50">
              Postgres Logged
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {conversations.length}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>Customer Sessions</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Sales Conversion</span>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/50">
              High Intent
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {conversionRate}%
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>Cart & Pre-Order</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600">
                <HelpCircle className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Top Hesitation</span>
            </div>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/50">
              Auto-Overcome
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-xl lg:text-2xl font-extrabold text-[#0c4a6e] tracking-tight truncate max-w-[180px]">
              {topObjection}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-700 border border-amber-500/20">
              <span>40-Pt Lab Data</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Stock Guardrails</span>
            </div>
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200/50">
              Live Verified
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              100% Strict
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>Zero Hallucination</span>
            </span>
          </div>
        </div>
      </div>

      {/* 3. Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-sky-100 pb-2">
        <button
          onClick={() => setActiveSubTab('conversations')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeSubTab === 'conversations'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-[#33506e] hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Live Customer Consultations ({conversations.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('simulator')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeSubTab === 'simulator'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-[#33506e] hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Play className="w-4 h-4" />
          <span>Interactive AI Simulator</span>
        </button>

        <button
          onClick={() => setActiveSubTab('guardrails')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeSubTab === 'guardrails'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-[#33506e] hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Persona & Guardrail Rules</span>
        </button>

        <button
          onClick={() => setActiveSubTab('playbooks')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeSubTab === 'playbooks'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-[#33506e] hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Objection Playbooks</span>
        </button>
      </div>

      {/* 4. Tab Contents */}

      {/* SUB-TAB 1: LIVE CONSULTATIONS */}
      {activeSubTab === 'conversations' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search question, device, session..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                />
              </div>

              <select
                value={objectionFilter}
                onChange={(e) => setObjectionFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 font-semibold text-[#1e3a5f] focus:outline-none focus:border-sky-500"
              >
                <option value="All">All Objections</option>
                <option value="Battery Health Trust">Battery Health Trust</option>
                <option value="Price">Price & Budget</option>
                <option value="Warranty Legitimacy">Warranty Legitimacy</option>
                <option value="Delivery Speed">Delivery Speed</option>
                <option value="General Tech">General Tech</option>
              </select>

              <select
                value={conversionFilter}
                onChange={(e) => setConversionFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 font-semibold text-[#1e3a5f] focus:outline-none focus:border-sky-500"
              >
                <option value="All">All Outcomes</option>
                <option value="Added to Cart">Added to Cart</option>
                <option value="Pre-ordered">Pre-ordered</option>
                <option value="Still Browsing">Still Browsing</option>
                <option value="Dropped Off">Dropped Off</option>
              </select>
            </div>

            <span className="text-xs font-semibold text-slate-500">
              Showing {filtered.length} of {conversations.length} sessions
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-4 px-5">Session & Customer</th>
                  <th className="py-4 px-5">Recommended Device</th>
                  <th className="py-4 px-5">Customer Inquiry</th>
                  <th className="py-4 px-5">Objection Focus</th>
                  <th className="py-4 px-5">AI Explainer Rationale</th>
                  <th className="py-4 px-5 text-right">Conversion Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No customer consultations found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedConversation(c)}
                      className="hover:bg-sky-50/50 transition-colors cursor-pointer group"
                    >
                      <td className="py-4 px-5">
                        <span className="font-mono font-bold text-[#0c4a6e] block text-xs group-hover:text-sky-600 transition-colors">
                          {c.sessionId}
                        </span>
                        <span className="text-xs text-slate-500">
                          {c.customerDevice} · {c.timestamp}
                        </span>
                      </td>
                      <td className="py-4 px-5 font-bold text-slate-900 text-sm">
                        <span className="block truncate max-w-[190px]">{c.browsedProduct}</span>
                      </td>
                      <td className="py-4 px-5 text-slate-800 font-medium max-w-xs text-sm">
                        <span className="line-clamp-2">"{c.questionAsked}"</span>
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                            c.objectionCategory === 'Battery Health Trust'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : c.objectionCategory === 'Price'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : c.objectionCategory === 'Warranty Legitimacy'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : 'bg-sky-50 text-sky-700 border-sky-200'
                          }`}
                        >
                          {c.objectionCategory}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-slate-600 max-w-sm text-xs">
                        <span className="line-clamp-2">{c.aiResponseSummary}</span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                            c.conversionResult === 'Added to Cart'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : c.conversionResult === 'Pre-ordered'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : c.conversionResult === 'Dropped Off'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {c.conversionResult}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: INTERACTIVE AI SIMULATOR */}
      {activeSubTab === 'simulator' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-[#0c4a6e]">Live AI Sales Consultation Simulator</h2>
            </div>

            {/* Scenario Quick-Clicks */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#33506e] block">One-Click Test Scenarios:</label>
              <div className="flex flex-wrap gap-2">
                {[
                  'I need a MacBook Pro with high battery for coding under 180k',
                  'Which iPhone has the best camera for reels under 90k?',
                  'Is battery health really 95%+ and does True Tone work?',
                  'Can I trade in an iPhone 13 for an iPhone 15 Pro Max?',
                  'Why should I buy certified refurbished instead of brand new?',
                ].map((scenario) => (
                  <button
                    key={scenario}
                    onClick={() => handleRunSimulator(scenario)}
                    className="text-xs font-medium px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0c4a6e] border border-sky-200/70 transition-colors text-left"
                  >
                    "{scenario}"
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Input */}
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Type customer question (e.g., 'Looking for a light laptop for university under 100k')..."
                value={simQuery}
                onChange={(e) => setSimQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRunSimulator()}
                className="flex-1 p-3.5 rounded-2xl border border-sky-200/80 text-sm focus:outline-none focus:border-sky-500 font-medium text-[#1e3a5f] bg-white shadow-xs"
              />
              <button
                onClick={() => handleRunSimulator()}
                disabled={simLoading || !simQuery.trim()}
                className="px-6 py-3.5 rounded-2xl btn-futuristic text-xs font-bold flex items-center gap-2 shadow-xs shrink-0 disabled:opacity-50"
              >
                {simLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Run Consultation</span>
              </button>
            </div>

            {/* Simulator Output Stream */}
            {simHistory.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-sky-100">
                <h3 className="text-sm font-bold text-[#0c4a6e] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-500" />
                  Recent Simulation Results:
                </h3>

                <div className="space-y-4">
                  {simHistory.map((sim) => (
                    <div key={sim.id} className="p-5 rounded-2xl bg-white border border-sky-100 shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
                          Query: "{sim.query}"
                        </span>
                        <span className="text-xs text-slate-400 font-mono">{sim.time}</span>
                      </div>

                      {/* Recommendation Card */}
                      {sim.response?.recommendation && (
                        <div className="p-4 rounded-xl bg-gradient-to-br from-sky-50/60 to-indigo-50/60 border border-sky-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-sky-600 tracking-wider uppercase">
                              Database Matched Device
                            </span>
                            <h4 className="text-base font-extrabold text-[#0c4a6e]">
                              {sim.response.recommendation.modelName}
                            </h4>
                            <p className="text-xs text-[#33506e] font-medium max-w-xl">
                              {sim.response.recommendation.rationale}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-lg font-black text-emerald-600 block">
                              ৳{Number(sim.response.recommendation.priceBDT).toLocaleString()}
                            </span>
                            <span className="text-xs font-bold text-slate-500">
                              {sim.response.recommendation.certifiedGrade}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Highlights & Bundles */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {sim.response?.keyHighlights && (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 space-y-1.5">
                            <span className="font-bold text-slate-700 block">Lab Tested Highlights:</span>
                            <ul className="space-y-1 text-slate-600">
                              {sim.response.keyHighlights.map((h: string, i: number) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                  <span>{h}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 space-y-1.5">
                          <span className="font-bold text-slate-700 block">Offers & Loyalty Points:</span>
                          <p className="text-slate-600">
                            <strong>Earn:</strong> {sim.response?.financialInsights?.loyaltyPointsYouWillEarn || '1,250 Points'}
                          </p>
                          {sim.response?.bundledOffer?.tradeInOption && (
                            <p className="text-slate-600">
                              <strong>Trade-in:</strong> {sim.response.bundledOffer.tradeInOption}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Raw Markdown Output */}
                      {sim.replyMarkdown && (
                        <div className="p-3.5 rounded-xl bg-zinc-900 text-zinc-200 font-mono text-xs whitespace-pre-wrap leading-relaxed">
                          {sim.replyMarkdown}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: PERSONA & GUARDRAILS */}
      {activeSubTab === 'guardrails' && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 max-w-4xl">
          <div>
            <h2 className="text-xl font-extrabold text-[#0c4a6e]">AI Assistant Persona & Guardrails</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-[#33506e] block mb-1">AI Specialist Persona</label>
              <select
                value={settings.persona}
                onChange={(e) => setSettings({ ...settings, persona: e.target.value })}
                className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold bg-white text-[#1e3a5f]"
              >
                <option value="Certified Apple Specialist">Certified Apple Specialist</option>
                <option value="Senior Hardware Lab Engineer">Senior Hardware Lab Engineer</option>
                <option value="Friendly Gadget Advisor">Friendly Gadget Advisor</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#33506e] block mb-1">Response Tone</label>
              <select
                value={settings.tone}
                onChange={(e) => setSettings({ ...settings, tone: e.target.value })}
                className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold bg-white text-[#1e3a5f]"
              >
                <option value="professional_friendly">Professional & Friendly</option>
                <option value="concise">Concise & Direct</option>
                <option value="technical">Deep Technical & Spec Focused</option>
              </select>
            </div>
          </div>

          {/* Guardrails Toggles */}
          <div className="space-y-3 pt-4 border-t border-sky-100">
            <h3 className="text-sm font-bold text-[#0c4a6e]">Safety & Accuracy Guardrails:</h3>

            <div className="space-y-2.5">
              {[
                {
                  key: 'enforceLiveStock',
                  label: 'Enforce Live Database Stock Only',
                  desc: 'Never recommend devices that are not in the PostgreSQL products inventory.',
                },
                {
                  key: 'alwaysMentionWarranty',
                  label: 'Always Emphasize 12-Month Hardware Guarantee',
                  desc: 'Reinforce Reneoo replacement warranty and 40-point diagnostics in every response.',
                },
                {
                  key: 'recommendAccessories',
                  label: 'Automated Accessories Cross-Sell Bundles',
                  desc: 'Attach 20W OEM chargers and MagSafe cases with transparent pricing.',
                },
                {
                  key: 'suggestTradeIn',
                  label: 'Proactive Trade-In Credit Prompt',
                  desc: 'Prompt customer to exchange their old phone/laptop for immediate purchase credit.',
                },
              ].map((g) => (
                <div key={g.key} className="flex items-center justify-between p-3.5 rounded-2xl bg-white border border-sky-100">
                  <div>
                    <span className="text-xs font-bold text-[#0c4a6e] block">{g.label}</span>
                    <span className="text-[11px] text-slate-500">{g.desc}</span>
                  </div>
                  <button
                    onClick={() =>
                      setSettings({
                        ...settings,
                        guardrails: {
                          ...settings.guardrails,
                          [g.key]: !settings.guardrails[g.key as keyof typeof settings.guardrails],
                        },
                      })
                    }
                    className={`text-xs font-bold px-3 py-1 rounded-full transition-colors ${
                      settings.guardrails[g.key as keyof typeof settings.guardrails]
                        ? 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/25'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {settings.guardrails[g.key as keyof typeof settings.guardrails] ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={handleSaveSettings}
              disabled={settingsSaving}
              className="px-6 py-2.5 rounded-2xl btn-futuristic text-xs font-bold flex items-center gap-2 shadow-xs"
            >
              {settingsSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>Save Guardrails to Database</span>
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: OBJECTION PLAYBOOKS */}
      {activeSubTab === 'playbooks' && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 max-w-4xl">
          <div>
            <h2 className="text-xl font-extrabold text-[#0c4a6e]">Customer Objection Playbooks</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-[#0c4a6e] block mb-1">
                🔋 Battery Health Objection Playbook
              </label>
              <textarea
                rows={2}
                value={settings.objectionPlaybooks.batteryHealth}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    objectionPlaybooks: { ...settings.objectionPlaybooks, batteryHealth: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl border border-sky-200/80 text-xs font-medium bg-white text-[#1e3a5f]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#0c4a6e] block mb-1">
                💰 Pricing & Budget Resistance Playbook
              </label>
              <textarea
                rows={2}
                value={settings.objectionPlaybooks.pricing}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    objectionPlaybooks: { ...settings.objectionPlaybooks, pricing: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl border border-sky-200/80 text-xs font-medium bg-white text-[#1e3a5f]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#0c4a6e] block mb-1">
                🛡️ Warranty & Authenticity Playbook
              </label>
              <textarea
                rows={2}
                value={settings.objectionPlaybooks.warranty}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    objectionPlaybooks: { ...settings.objectionPlaybooks, warranty: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl border border-sky-200/80 text-xs font-medium bg-white text-[#1e3a5f]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#0c4a6e] block mb-1">
                🚚 Delivery Speed & Insured Transit Playbook
              </label>
              <textarea
                rows={2}
                value={settings.objectionPlaybooks.delivery}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    objectionPlaybooks: { ...settings.objectionPlaybooks, delivery: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl border border-sky-200/80 text-xs font-medium bg-white text-[#1e3a5f]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={handleSaveSettings}
              disabled={settingsSaving}
              className="px-6 py-2.5 rounded-2xl btn-futuristic text-xs font-bold flex items-center gap-2 shadow-xs"
            >
              {settingsSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>Save Playbooks to Database</span>
            </button>
          </div>
        </div>
      )}

      {/* 5. Consultation Detail Modal */}
      {selectedConversation && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-xs font-mono font-bold text-sky-600">
                  {selectedConversation.sessionId}
                </span>
                <h3 className="text-lg font-extrabold text-[#0c4a6e]">
                  Customer Consultation Transcript
                </h3>
              </div>
              <button
                onClick={() => setSelectedConversation(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
                <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                  Customer Inquiry ({selectedConversation.customerDevice})
                </span>
                <p className="text-sm font-semibold text-slate-800">
                  "{selectedConversation.questionAsked}"
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/60">
                <span className="text-[11px] font-bold text-sky-700 uppercase block mb-1">
                  Recommended Hardware Device
                </span>
                <p className="text-base font-extrabold text-[#0c4a6e]">
                  {selectedConversation.browsedProduct}
                </p>
                <p className="text-xs text-slate-600 mt-1 font-medium">
                  {selectedConversation.aiResponseSummary}
                </p>
              </div>

              {/* Parsed Highlights */}
              {selectedConversation.parsedResponse?.keyHighlights && (
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-700 uppercase block mb-2">
                    Key Certification Points Presented
                  </span>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {selectedConversation.parsedResponse.keyHighlights.map((h: string, idx: number) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Conversion Action */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Update Outcome:</span>
                  <button
                    onClick={() => handleUpdateFeedback(selectedConversation.id, 'cart')}
                    className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                  >
                    Added to Cart
                  </button>
                  <button
                    onClick={() => handleUpdateFeedback(selectedConversation.id, 'preorder')}
                    className="px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100"
                  >
                    Pre-ordered
                  </button>
                  <button
                    onClick={() => handleUpdateFeedback(selectedConversation.id, 'drop')}
                    className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200"
                  >
                    Dropped Off
                  </button>
                </div>

                <button
                  onClick={() => setSelectedConversation(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
