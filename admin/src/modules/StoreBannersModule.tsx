import React, { useState, useEffect, useCallback } from 'react';
import {
  Megaphone,
  Sparkles,
  RefreshCw,
  Check,
  Eye,
  Sliders,
  Truck,
  MapPin,
  ExternalLink,
  Save,
  Clock,
  Layers,
  Tag,
  AlertCircle,
  Copy,
  Info,
  CheckCircle2,
  X,
  ArrowRight,
  Flame,
  ShieldCheck,
  Zap,
  Globe,
  Radio,
} from 'lucide-react';
import { AdminApi } from '../api';

interface Props {
  backendConnected?: boolean;
  onRefresh?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

export interface BannerAnnouncementSettings {
  enabled: boolean;
  text: string;
  badgeText?: string;
  highlight?: string;
  theme?: 'sky' | 'emerald' | 'amber' | 'purple' | 'stealth';
  ctaText?: string;
  ctaLink?: string;
  dismissible?: boolean;
}

export interface HeroBannerSettings {
  tag: string;
  title: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  primaryLink?: string;
  secondaryLink?: string;
}

export interface DeliverySettings {
  fee: number;
  expressFee: number;
  freeThreshold: number;
  cities: string[];
}

export interface ContactSettings {
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  openHours: string;
}

const THEME_PRESETS = [
  {
    id: 'sky',
    name: 'Sky Horizon',
    bg: 'from-sky-500/20 via-blue-500/15 to-indigo-500/20',
    border: 'border-sky-400/30',
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
    text: 'text-sky-100',
    cta: 'text-sky-300 hover:text-white',
  },
  {
    id: 'emerald',
    name: 'Emerald Lab',
    bg: 'from-emerald-500/20 via-teal-500/15 to-emerald-500/20',
    border: 'border-emerald-400/30',
    badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
    text: 'text-emerald-100',
    cta: 'text-emerald-300 hover:text-white',
  },
  {
    id: 'amber',
    name: 'Sunset Amber',
    bg: 'from-amber-500/20 via-orange-500/15 to-amber-500/20',
    border: 'border-amber-400/30',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
    text: 'text-amber-100',
    cta: 'text-amber-300 hover:text-white',
  },
  {
    id: 'purple',
    name: 'Radiant Violet',
    bg: 'from-purple-500/20 via-fuchsia-500/15 to-pink-500/20',
    border: 'border-purple-400/30',
    badge: 'bg-purple-500/20 text-purple-200 border-purple-400/30',
    text: 'text-purple-100',
    cta: 'text-purple-300 hover:text-white',
  },
  {
    id: 'stealth',
    name: 'Stealth Black Glass',
    bg: 'from-zinc-900/90 to-black/90',
    border: 'border-white/15',
    badge: 'bg-white/10 text-zinc-200 border-white/20',
    text: 'text-zinc-200',
    cta: 'text-sky-400 hover:text-white',
  },
];

const QUICK_CAMPAIGN_TEMPLATES = [
  {
    label: '⚡ Nationwide Free Shipping',
    text: 'Certified Refurbished. 40-Point Lab Overhaul. Free Delivery nationwide on orders over ৳20,000.',
    badge: 'FREE DELIVERY',
    highlight: 'Free Delivery',
    theme: 'sky' as const,
    ctaText: 'Browse Devices',
    ctaLink: '/products',
  },
  {
    label: '🔥 Weekend Gadget Drop',
    text: 'Fresh batch of iPhone 15 Pro & MacBook Air M2 units just certified in lab. Up to 40% below retail.',
    badge: 'FLASH DROP',
    highlight: '40% below retail',
    theme: 'amber' as const,
    ctaText: 'Shop Drop',
    ctaLink: '/products',
  },
  {
    label: '🛡️ 12-Month Hardware Guarantee',
    text: 'Every Reneoo phone and laptop includes our comprehensive 12-month motherboard and display warranty.',
    badge: 'LAB WARRANTY',
    highlight: '12-month',
    theme: 'emerald' as const,
    ctaText: 'Learn Policy',
    ctaLink: '/blog/is-refurbished-iphone-worth-it',
  },
  {
    label: '🔄 Instant Cash Trade-In',
    text: 'Sell your old phone or laptop for instant bKash or Bank transfer. Transparent diagnostic valuation in 60s.',
    badge: 'TRADE-IN DESK',
    highlight: 'instant bKash',
    theme: 'purple' as const,
    ctaText: 'Get Quote',
    ctaLink: '/exchange',
  },
];

export function StoreBannersModule({
  backendConnected = true,
  onRefresh,
  showToast,
}: Props) {
  // Navigation
  const [subTab, setSubTab] = useState<'announcement' | 'hero' | 'delivery' | 'contact'>('announcement');
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // 1. Top Announcement Ribbon State
  const [announcement, setAnnouncement] = useState<BannerAnnouncementSettings>({
    enabled: true,
    text: 'Certified Refurbished. 40-Point Inspection. 12-Month Warranty. Free Delivery nationwide on orders over ৳20,000.',
    badgeText: 'LAB CERTIFIED',
    highlight: 'Free Delivery',
    theme: 'sky',
    ctaText: 'Shop Certified',
    ctaLink: '/products',
    dismissible: true,
  });

  // 2. Hero Drop Settings
  const [hero, setHero] = useState<HeroBannerSettings>({
    tag: 'Certified Refurbished Hardware',
    title: 'Raw Prices. Zero Compromise.',
    subtitle:
      'Every device undergoes our 40-point diagnostic lab overhaul, 12-month replacement warranty, and nationwide door delivery.',
    ctaPrimary: 'Browse Devices',
    ctaSecondary: 'Sell or Trade-in',
    primaryLink: '/products',
    secondaryLink: '/exchange',
  });

  // 3. Delivery Rates
  const [delivery, setDelivery] = useState<DeliverySettings>({
    fee: 120,
    expressFee: 250,
    freeThreshold: 20000,
    cities: ['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh'],
  });

  // 4. Contact & Showroom
  const [contact, setContact] = useState<ContactSettings>({
    email: 'support@reneoo.com',
    phone: '+880 1711 000000',
    whatsapp: '+880 1711 000000',
    address: 'House 18, Road 27, Dhanmondi, Dhaka 1209',
    openHours: 'Everyday 10:00 AM – 8:30 PM',
  });

  // Load settings from backend
  const loadData = useCallback(async () => {
    if (!backendConnected) return;
    try {
      const data = await AdminApi.getSettings();
      if (data) {
        if (data.announcement) {
          setAnnouncement((prev) => ({
            ...prev,
            ...data.announcement,
            theme: data.announcement.theme || 'sky',
            ctaText: data.announcement.ctaText ?? 'Shop Certified',
            ctaLink: data.announcement.ctaLink ?? '/products',
            dismissible: data.announcement.dismissible ?? true,
          }));
        }
        if (data.hero) {
          setHero((prev) => ({ ...prev, ...data.hero }));
        }
        if (data.delivery) {
          setDelivery((prev) => ({ ...prev, ...data.delivery }));
        }
        if (data.contact) {
          setContact((prev) => ({ ...prev, ...data.contact }));
        }
        setLastSyncTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
      }
    } catch (err) {
      console.warn('Failed to load store banner settings:', err);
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
      showToast('Store banners & announcement ribbons synchronized with PostgreSQL');
    } finally {
      setSyncing(false);
    }
  };

  // Apply Quick Template
  const handleApplyTemplate = (tpl: typeof QUICK_CAMPAIGN_TEMPLATES[0]) => {
    setAnnouncement((prev) => ({
      ...prev,
      text: tpl.text,
      badgeText: tpl.badge,
      highlight: tpl.highlight,
      theme: tpl.theme,
      ctaText: tpl.ctaText,
      ctaLink: tpl.ctaLink,
      enabled: true,
    }));
    showToast(`Applied preset: ${tpl.badge}`);
  };

  // Save Announcement Ribbon
  const handleSaveAnnouncement = async () => {
    setSaving(true);
    try {
      await AdminApi.updateSetting('announcement', announcement);
      showToast('Announcement ribbon updated live on customer storefront!');
    } catch (err: any) {
      showToast(err.message || 'Failed to save announcement banner');
    } finally {
      setSaving(false);
    }
  };

  // Save Hero Banner
  const handleSaveHero = async () => {
    setSaving(true);
    try {
      await AdminApi.updateSetting('hero', hero);
      showToast('Hero headline & promotional drop updated live!');
    } catch (err: any) {
      showToast(err.message || 'Failed to save hero banner');
    } finally {
      setSaving(false);
    }
  };

  // Save Delivery Rates
  const handleSaveDelivery = async () => {
    setSaving(true);
    try {
      await AdminApi.updateSetting('delivery', delivery);
      showToast('Nationwide delivery rates & free shipping threshold saved!');
    } catch (err: any) {
      showToast(err.message || 'Failed to save delivery rates');
    } finally {
      setSaving(false);
    }
  };

  // Save Contact Coordinates
  const handleSaveContact = async () => {
    setSaving(true);
    try {
      await AdminApi.updateSetting('contact', contact);
      showToast('Showroom coordinates and customer support hotline saved!');
    } catch (err: any) {
      showToast(err.message || 'Failed to save contact settings');
    } finally {
      setSaving(false);
    }
  };

  // Save All Settings
  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await Promise.all([
        AdminApi.updateSetting('announcement', announcement),
        AdminApi.updateSetting('hero', hero),
        AdminApi.updateSetting('delivery', delivery),
        AdminApi.updateSetting('contact', contact),
      ]);
      showToast('All storefront banners and settings saved to database!');
    } catch (err: any) {
      showToast(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  // Active Theme styling for preview
  const activeTheme = THEME_PRESETS.find((t) => t.id === announcement.theme) || THEME_PRESETS[0];

  return (
    <div className="space-y-6">
      {/* Title & Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <Megaphone className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              Store Banners &amp; Announcements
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

          <a
            href={import.meta.env?.VITE_STORE_URL || '/'}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
            <span>View Live Store</span>
          </a>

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
            onClick={handleSaveAll}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all cursor-pointer"
          >
            {saving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save All Changes</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* Active Banner Status */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <Radio className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Top Ribbon Status</span>
            </div>
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                announcement.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'
              }`}
            />
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              {announcement.enabled ? 'Live on Store' : 'Disabled'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>{announcement.badgeText || 'Ribbon'}</span>
            </span>
          </div>
        </div>

        {/* Free Shipping Rule */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
                <Truck className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Free Delivery Rule</span>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              Active
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              ৳{(delivery.freeThreshold || 20000).toLocaleString('en-IN')}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>Base ৳{delivery.fee || 120}</span>
            </span>
          </div>
        </div>

        {/* Storefront Audience Reach */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600">
                <Globe className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Storefront Reach</span>
            </div>
            <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200">
              100%
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              All Viewports
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 border border-purple-500/20">
              <span>Mobile &amp; PC</span>
            </span>
          </div>
        </div>

        {/* Hero Drop Campaign */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
                <Flame className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Campaign Drops</span>
            </div>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
              Synced
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              Hero Section
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
              <span>PostgreSQL</span>
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3.5">
        <button
          onClick={() => setSubTab('announcement')}
          className={`text-sm font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'announcement'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>Top Announcement Ribbon</span>
          {announcement.enabled && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
        </button>

        <button
          onClick={() => setSubTab('hero')}
          className={`text-sm font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'hero'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>Hero Drop &amp; Headlines</span>
        </button>

        <button
          onClick={() => setSubTab('delivery')}
          className={`text-sm font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'delivery'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Delivery Rates &amp; Free Shipping</span>
        </button>

        <button
          onClick={() => setSubTab('contact')}
          className={`text-sm font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'contact'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Help Desk &amp; Coordinates</span>
        </button>
      </div>

      {/* =========================================================================
          SUB-TAB 1: TOP ANNOUNCEMENT RIBBON & LIVE STOREFRONT PREVIEW
          ========================================================================= */}
      {subTab === 'announcement' && (
        <div className="space-y-6">
          {/* Quick 1-Click Campaign Presets */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <span>1-Click Campaign Banners</span>
              </span>
              <span className="text-[11px] text-slate-400">Click to load pre-configured banner</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {QUICK_CAMPAIGN_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className="p-3 text-left rounded-2xl border border-slate-200/80 hover:border-sky-300 hover:bg-sky-50/50 transition-all cursor-pointer group shadow-2xs"
                >
                  <span className="text-xs font-bold text-slate-800 group-hover:text-sky-700 block mb-1">
                    {tpl.label}
                  </span>
                  <span className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed block">
                    {tpl.text}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Real-time Interactive Storefront Preview */}
          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-3 text-white overflow-hidden relative">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
              <span className="font-bold text-slate-300 flex items-center gap-2">
                <Eye className="w-4 h-4 text-sky-400" />
                <span>Customer Storefront Live Preview (Header View)</span>
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                {announcement.enabled ? '● Rendered on Storefront' : '○ Disabled in Admin'}
              </span>
            </div>

            {/* Preview Viewport */}
            <div className="pt-2 pb-1">
              {announcement.enabled ? (
                <div
                  className={`rounded-full px-5 py-2.5 flex items-center justify-between text-xs transition-all backdrop-blur-md shadow-lg border bg-gradient-to-r ${activeTheme.bg} ${activeTheme.border}`}
                >
                  <div className="flex items-center gap-2.5 flex-1 justify-center truncate">
                    {announcement.badgeText && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-xs ${activeTheme.badge}`}
                      >
                        {announcement.badgeText}
                      </span>
                    )}
                    <span className={`truncate font-medium ${activeTheme.text}`}>
                      {announcement.text || 'Announcement message...'}
                    </span>
                    {announcement.ctaText && (
                      <span className={`font-bold inline-flex items-center gap-1 cursor-pointer underline ml-1.5 shrink-0 ${activeTheme.cta}`}>
                        <span>{announcement.ctaText}</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  {announcement.dismissible && (
                    <button className="text-white/60 hover:text-white p-0.5 ml-2">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700 text-center text-xs text-slate-400 italic">
                  Top announcement banner is currently disabled. Toggle it below to activate.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>Theme: <strong className="text-white">{activeTheme.name}</strong></span>
              <span>Position: Top Global Banner</span>
            </div>
          </div>

          {/* Banner Settings Form */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-[#0c4a6e]">Banner Content &amp; Actions</h3>
              </div>

              {/* Live Switch */}
              <label className="flex items-center gap-2.5 cursor-pointer bg-slate-50 border border-slate-200 px-4 py-2 rounded-2xl">
                <button
                  type="button"
                  onClick={() =>
                    setAnnouncement((prev) => ({ ...prev, enabled: !prev.enabled }))
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    announcement.enabled ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      announcement.enabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
                <span className="text-xs font-bold text-slate-800">
                  {announcement.enabled ? 'Live on Store' : 'Disabled'}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              {/* Banner Headline Text */}
              <div className="space-y-1.5 md:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">Announcement Headline Message *</label>
                  <span className="text-[10px] text-slate-400">{announcement.text.length} chars</span>
                </div>
                <textarea
                  rows={2}
                  value={announcement.text}
                  onChange={(e) =>
                    setAnnouncement((prev) => ({ ...prev, text: e.target.value }))
                  }
                  placeholder="e.g. ⚡ Certified Refurbished. 40-Point Inspection. 12-Month Warranty. Free Delivery nationwide on orders over ৳20,000."
                  className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium text-slate-900 text-xs leading-relaxed"
                />
              </div>

              {/* Badge Text */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Badge Label (Pill Tag)</label>
                <input
                  type="text"
                  value={announcement.badgeText || ''}
                  onChange={(e) =>
                    setAnnouncement((prev) => ({ ...prev, badgeText: e.target.value }))
                  }
                  placeholder="e.g. LAB CERTIFIED, FREE DELIVERY, FLASH SALE"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-bold text-slate-800 text-xs uppercase"
                />
              </div>

              {/* Highlight Keyword */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Highlight Keyword</label>
                <input
                  type="text"
                  value={announcement.highlight || ''}
                  onChange={(e) =>
                    setAnnouncement((prev) => ({ ...prev, highlight: e.target.value }))
                  }
                  placeholder="e.g. Free Delivery, 40% Off"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-slate-800 text-xs font-semibold"
                />
              </div>

              {/* CTA Button Text */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Action Button Text</label>
                <input
                  type="text"
                  value={announcement.ctaText || ''}
                  onChange={(e) =>
                    setAnnouncement((prev) => ({ ...prev, ctaText: e.target.value }))
                  }
                  placeholder="e.g. Shop Certified, Explore Deals"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-slate-800 text-xs font-semibold"
                />
              </div>

              {/* CTA Target Link */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Action Destination Link</label>
                <input
                  type="text"
                  value={announcement.ctaLink || ''}
                  onChange={(e) =>
                    setAnnouncement((prev) => ({ ...prev, ctaLink: e.target.value }))
                  }
                  placeholder="/products, /exchange, /servicing, /blog"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-mono text-slate-800 text-xs"
                />
              </div>

              {/* Theme Color Presets */}
              <div className="space-y-2 md:col-span-2 pt-2">
                <label className="font-bold text-slate-700">Color Gradient Theme</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {THEME_PRESETS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setAnnouncement((prev) => ({ ...prev, theme: t.id as any }))
                      }
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                        announcement.theme === t.id
                          ? 'border-sky-600 ring-2 ring-sky-500/20 bg-sky-50/30'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div
                        className={`h-4 w-full rounded-lg bg-gradient-to-r ${t.bg} mb-2 border ${t.border}`}
                      />
                      <span className="font-bold text-slate-800 text-xs block">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dismissible Toggle */}
              <div className="md:col-span-2 flex items-center justify-between bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div>
                  <span className="font-bold text-slate-800 block">Allow Customers to Dismiss</span>
                  <span className="text-[11px] text-slate-500">
                    Shows an 'X' button so customers can hide the banner during their current session
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setAnnouncement((prev) => ({ ...prev, dismissible: !prev.dismissible }))
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    announcement.dismissible ? 'bg-sky-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      announcement.dismissible ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleSaveAnnouncement}
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                {saving ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>Save Announcement Ribbon</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-TAB 2: HERO CAMPAIGN & DROPS
          ========================================================================= */}
      {subTab === 'hero' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-[#0c4a6e]">Hero Headline &amp; Drop Promo</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {/* Tagline */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="font-bold text-slate-700">Hero Tagline</label>
              <input
                type="text"
                value={hero.tag}
                onChange={(e) => setHero((prev) => ({ ...prev, tag: e.target.value }))}
                placeholder="Certified Refurbished Hardware"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-semibold text-slate-800 text-xs"
              />
            </div>

            {/* Main Title */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="font-bold text-slate-700">Hero Main Title</label>
              <input
                type="text"
                value={hero.title}
                onChange={(e) => setHero((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Raw Prices. Zero Compromise."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-bold text-slate-900 text-sm"
              />
            </div>

            {/* Subtitle */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="font-bold text-slate-700">Hero Subtitle Description</label>
              <textarea
                rows={3}
                value={hero.subtitle}
                onChange={(e) => setHero((prev) => ({ ...prev, subtitle: e.target.value }))}
                placeholder="Every device undergoes our 40-point diagnostic lab overhaul..."
                className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium text-slate-800 text-xs leading-relaxed"
              />
            </div>

            {/* Primary Button */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Primary Button Label</label>
              <input
                type="text"
                value={hero.ctaPrimary}
                onChange={(e) => setHero((prev) => ({ ...prev, ctaPrimary: e.target.value }))}
                placeholder="Browse Devices"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-slate-800 text-xs font-semibold"
              />
            </div>

            {/* Secondary Button */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Secondary Button Label</label>
              <input
                type="text"
                value={hero.ctaSecondary}
                onChange={(e) => setHero((prev) => ({ ...prev, ctaSecondary: e.target.value }))}
                placeholder="Sell or Trade-in"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-slate-800 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleSaveHero}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              {saving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Save Hero Headlines</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-TAB 3: DELIVERY & FREE SHIPPING RULES
          ========================================================================= */}
      {subTab === 'delivery' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-[#0c4a6e]">Delivery Rates &amp; Free Shipping Threshold</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
            {/* Standard Fee */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Standard Delivery (BDT ৳)</label>
              <input
                type="number"
                min={0}
                value={delivery.fee}
                onChange={(e) =>
                  setDelivery((prev) => ({ ...prev, fee: Number(e.target.value) || 0 }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-bold text-[#0c4a6e] text-sm"
              />
              <span className="text-[10px] text-slate-400">Regular courier doorstep delivery</span>
            </div>

            {/* Express Fee */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Same-Day Express Delivery (BDT ৳)</label>
              <input
                type="number"
                min={0}
                value={delivery.expressFee || 250}
                onChange={(e) =>
                  setDelivery((prev) => ({ ...prev, expressFee: Number(e.target.value) || 0 }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-bold text-slate-800 text-sm"
              />
              <span className="text-[10px] text-slate-400">Dhaka city urgent courier dispatch</span>
            </div>

            {/* Free Threshold */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Free Shipping Minimum (BDT ৳)</label>
              <input
                type="number"
                min={0}
                value={delivery.freeThreshold}
                onChange={(e) =>
                  setDelivery((prev) => ({
                    ...prev,
                    freeThreshold: Number(e.target.value) || 0,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-bold text-emerald-600 text-sm"
              />
              <span className="text-[10px] text-slate-400">Orders above this qualify for ৳0 shipping</span>
            </div>
          </div>

          {/* Delivery Hubs */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="font-bold text-slate-700">Covered Delivery Hubs (Bangladesh)</label>
            <div className="flex flex-wrap gap-2">
              {delivery.cities.map((city, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {city}
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleSaveDelivery}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              {saving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Save Delivery Rates</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-TAB 4: HELP DESK & SHOWROOM COORDINATES
          ========================================================================= */}
      {subTab === 'contact' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-[#0c4a6e]">Customer Help Desk &amp; Showroom Coordinates</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
            {/* Support Email */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Official Support Email</label>
              <input
                type="email"
                value={contact.email}
                onChange={(e) => setContact((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="support@reneoo.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-slate-800 text-xs font-medium"
              />
            </div>

            {/* Support Phone */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Hotline Phone Number</label>
              <input
                type="text"
                value={contact.phone}
                onChange={(e) => setContact((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="+880 1711 000000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-slate-800 text-xs font-medium"
              />
            </div>

            {/* WhatsApp */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">WhatsApp Care Hotline</label>
              <input
                type="text"
                value={contact.whatsapp}
                onChange={(e) => setContact((prev) => ({ ...prev, whatsapp: e.target.value }))}
                placeholder="+880 1711 000000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-slate-800 text-xs font-medium"
              />
            </div>

            {/* Operating Hours */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Showroom Hours</label>
              <input
                type="text"
                value={contact.openHours}
                onChange={(e) => setContact((prev) => ({ ...prev, openHours: e.target.value }))}
                placeholder="Everyday 10:00 AM – 8:30 PM"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-slate-800 text-xs font-medium"
              />
            </div>

            {/* Physical Address */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-bold text-slate-700">Showroom &amp; Lab Address</label>
              <textarea
                rows={2}
                value={contact.address}
                onChange={(e) => setContact((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="House 18, Road 27, Dhanmondi, Dhaka 1209"
                className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium text-slate-800 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleSaveContact}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              {saving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Save Contact Desk</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
