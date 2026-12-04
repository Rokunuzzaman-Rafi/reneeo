import React, { useState, useEffect, useMemo } from 'react';
import {
  Truck,
  Package,
  CheckCircle2,
  Clock,
  Plane,
  RefreshCw,
  Copy,
  Check,
  MapPin,
  LogOut,
  Sliders,
  CheckSquare,
  X,
  Smartphone,
  ShieldCheck,
  ArrowRight,
  Lock,
  Key,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  Search,
} from 'lucide-react';
import { ShippingAgent } from '../types';
import { AdminApi } from '../api';
import {
  isPartnerAuthenticated,
  setPartnerAuthenticated,
  verifyPartnerPassword,
} from '../utils/partnerAuth';

interface Props {
  agentId?: string;
  allAgents: ShippingAgent[];
  onExitPortal: () => void;
  showToast: (msg: string) => void;
}

// Product image mapping helper
function getProductInfo(shp: any) {
  // If shipment has direct product details from supplier dispatch, prioritize them
  if (shp.productModel || shp.productImage) {
    return {
      name: shp.productModel || 'Refurbished Handset Batch',
      image: shp.productImage || 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80',
      grade: shp.productGrade || 'Pristine A+',
      specs: shp.productSpecs || 'Inspected & Certified Refurbished',
    };
  }

  const note = (shp.notes || shp.targetModel || shp.shipmentNumber || '').toLowerCase();
  if (note.includes('14') || note.includes('purple')) {
    return {
      name: 'iPhone 14 Pro (128GB Space Black)',
      image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=400&q=80',
      grade: 'Excellent A',
      specs: '128GB • Space Black • Clean IMEI',
    };
  }
  if (note.includes('s24') || note.includes('samsung')) {
    return {
      name: 'Samsung Galaxy S24 Ultra (512GB)',
      image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=400&q=80',
      grade: 'Pristine A+',
      specs: '512GB • Titanium Gray • Factory Unlocked',
    };
  }
  if (note.includes('macbook') || note.includes('laptop')) {
    return {
      name: 'MacBook Pro 14" M3 (512GB)',
      image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&q=80',
      grade: 'Pristine A+',
      specs: '512GB SSD • Space Gray • Cycle Count < 15',
    };
  }
  // Default flagship
  return {
    name: 'iPhone 15 Pro Max (256GB Natural Titanium)',
    image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80',
    grade: 'Pristine A+',
    specs: '256GB • Natural Titanium • 100% Genuine',
  };
}

export function ShippingAgentPortalModule({
  agentId,
  allAgents,
  onExitPortal,
  showToast,
}: Props) {
  const [activeAgentId, setActiveAgentId] = useState<string>(
    agentId || allAgents[0]?.id || ''
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [portalData, setPortalData] = useState<any>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Partner Access Password Authentication
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    isPartnerAuthenticated(activeAgentId)
  );
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');
  const [showPasswordText, setShowPasswordText] = useState<boolean>(false);

  useEffect(() => {
    setIsAuthenticated(isPartnerAuthenticated(activeAgentId));
    setPasswordInput('');
    setPasswordError('');
  }, [activeAgentId]);

  const handlePartnerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim()) {
      setPasswordError('Please enter your portal password');
      return;
    }
    const agt = portalData?.agent || allAgents.find((a) => a.id === activeAgentId);
    const valid = verifyPartnerPassword('agent', activeAgentId, passwordInput, agt?.name);
    if (valid) {
      setPartnerAuthenticated(activeAgentId, true);
      setIsAuthenticated(true);
      setPasswordError('');
      showToast(`Welcome! Authenticated for ${agt?.name || 'Shipping Agent Portal'}.`);
    } else {
      setPasswordError('Incorrect portal password. Please contact Reneoo HQ to retrieve your access key.');
    }
  };

  const handlePartnerLogout = () => {
    setPartnerAuthenticated(activeAgentId, false);
    setIsAuthenticated(false);
    setPasswordInput('');
    showToast('Logged out of Shipping Agent Portal.');
  };

  // Local clearance tracker for dynamic updates
  const [shipmentClearances, setShipmentClearances] = useState<Record<string, number>>({});

  // Customs Clearance & Dispatch Modal
  const [selectedShipmentForClearance, setSelectedShipmentForClearance] = useState<any>(null);
  const [clearedUnits, setClearedUnits] = useState<number>(30);
  const [customsDutyBDT, setCustomsDutyBDT] = useState<number>(75000);
  const [clearingFeeBDT, setClearingFeeBDT] = useState<number>(15000);
  const [freightBDT, setFreightBDT] = useState<number>(35000);
  const [clearanceStatus, setClearanceStatus] = useState<string>('on_going_warehouse');
  const [clearanceNotes, setClearanceNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fetchPortal = async (agId: string) => {
    if (!agId) return;
    setLoading(true);
    try {
      const data = await AdminApi.getAgentPortalData(agId);

      // Merge locally synced partner consignments
      let localShipments: any[] = [];
      if (typeof window !== 'undefined') {
        const currentAgent =
          allAgents.find((a) => a.id === agId || (a as any).code === agId) || data?.agent;

        const keysToCheck = [
          `reneoo_agent_shipments_${agId}`,
          currentAgent?.code ? `reneoo_agent_shipments_${currentAgent.code}` : null,
          currentAgent?.id ? `reneoo_agent_shipments_${currentAgent.id}` : null,
        ].filter(Boolean) as string[];

        const seenShipmentIds = new Set<string>();

        keysToCheck.forEach((k) => {
          const saved = localStorage.getItem(k);
          if (saved) {
            try {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed)) {
                parsed.forEach((s) => {
                  if (s && s.id && !seenShipmentIds.has(s.id)) {
                    seenShipmentIds.add(s.id);
                    localShipments.push(s);
                  }
                });
              }
            } catch {
              /* ignore */
            }
          }
        });

        // Also check reneoo_hq_inbound_shipments for any consignment assigned to this agent
        const hqSaved = localStorage.getItem('reneoo_hq_inbound_shipments');
        if (hqSaved) {
          try {
            const hqList = JSON.parse(hqSaved);
            if (Array.isArray(hqList)) {
              hqList.forEach((s) => {
                const matchesAgent =
                  s.shippingAgentId === agId ||
                  (currentAgent?.id && s.shippingAgentId === currentAgent.id) ||
                  (currentAgent?.code && s.shippingAgentId === currentAgent.code) ||
                  (currentAgent?.name && s.shippingAgentName && s.shippingAgentName.toLowerCase().includes(currentAgent.name.toLowerCase()));
                if (matchesAgent && s && s.id && !seenShipmentIds.has(s.id)) {
                  seenShipmentIds.add(s.id);
                  localShipments.push(s);
                }
              });
            }
          } catch {
            /* ignore */
          }
        }
      }

      const backendShipments = data.shipments || [];
      const backendIds = new Set(backendShipments.map((s: any) => s.id));
      const backendAwbs = new Set(
        backendShipments.map((s: any) => s.trackingAirwayBill).filter(Boolean)
      );
      const filteredLocal = localShipments.filter(
        (s: any) => !backendIds.has(s.id) && !backendAwbs.has(s.trackingAirwayBill)
      );

      setPortalData({
        ...data,
        shipments: [...filteredLocal, ...backendShipments],
      });
    } catch (err: any) {
      showToast(err.message || 'Failed to load agent portal data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeAgentId) {
      fetchPortal(activeAgentId);
    }

    // Listen to cross-tab / supplier dispatch storage events
    const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key?.startsWith('reneoo_agent_shipments_') ||
        e.key === 'reneoo_sync_dispatch_trigger' ||
        e.key === 'reneoo_hq_inbound_shipments'
      ) {
        fetchPortal(activeAgentId);
      }
    };

    // Listen to same-window dispatch custom event
    const handleCustomSync = (e: any) => {
      const detail = e.detail;
      const currentAgent =
        allAgents.find((a) => a.id === activeAgentId || (a as any).code === activeAgentId) ||
        portalData?.agent;
      const isTarget =
        !detail?.agentId ||
        detail.agentId === activeAgentId ||
        detail.agentId === currentAgent?.id ||
        detail.agentId === currentAgent?.code;
      if (isTarget) {
        fetchPortal(activeAgentId);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('reneoo_portal_sync', handleCustomSync);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('reneoo_portal_sync', handleCustomSync);
    };
  }, [activeAgentId, allAgents]);

  const handleCopyPortalLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?portal=agent&id=${activeAgentId}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    showToast('Direct Shipping Agent Portal link copied to clipboard!');
  };

  // Step 1: Confirm Receipt
  const handleMarkCargoReceived = async (shipment: any) => {
    setIsSubmitting(true);
    const targetShipment = shipment;
    const shipmentId = shipment.id;
    const newStatus = 'agent_received';
    const noteText = `Cargo received at ${agent?.clearingPort || 'Dhaka Station'}. Verified packaging.`;

    // 1. Immediately update local state
    setPortalData((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        shipments: (prev.shipments || []).map((s: any) =>
          s.id === shipmentId
            ? { ...s, status: newStatus, notes: s.notes ? `${s.notes} | ${noteText}` : noteText }
            : s
        ),
      };
    });

    // 2. Persist update in localStorage
    if (typeof window !== 'undefined') {
      try {
        const agentKey = `reneoo_agent_shipments_${activeAgentId}`;
        const savedAgent = JSON.parse(localStorage.getItem(agentKey) || '[]');
        const updatedAgent = savedAgent.map((s: any) =>
          s.id === shipmentId
            ? { ...s, status: newStatus, notes: s.notes ? `${s.notes} | ${noteText}` : noteText }
            : s
        );
        localStorage.setItem(agentKey, JSON.stringify(updatedAgent));

        if (shipment.supplierId) {
          const supKey = `reneoo_supplier_shipments_${shipment.supplierId}`;
          const savedSup = JSON.parse(localStorage.getItem(supKey) || '[]');
          const updatedSup = savedSup.map((s: any) =>
            s.id === shipmentId ? { ...s, status: newStatus } : s
          );
          localStorage.setItem(supKey, JSON.stringify(updatedSup));
        }

        // 4. Update Main HQ Inbound Pipeline
        const hqKey = 'reneoo_hq_inbound_shipments';
        const savedHq = JSON.parse(localStorage.getItem(hqKey) || '[]');
        const updatedHqItem = {
          ...targetShipment,
          status: newStatus,
          customsDutyChargeBDT: Number(customsDutyBDT),
          clearingChargeBDT: Number(clearingFeeBDT),
          freightChargeBDT: Number(freightBDT),
          notes: targetShipment.notes ? `${targetShipment.notes} | ${noteText}` : noteText,
          clearedAt: new Date().toISOString(),
          destination: 'Reneoo Central Hub (House 18, Road 27, Dhanmondi)',
        };
        const hqIdx = savedHq.findIndex(
          (s: any) =>
            s.id === shipmentId ||
            (s.trackingAirwayBill && targetShipment.trackingAirwayBill && s.trackingAirwayBill === targetShipment.trackingAirwayBill)
        );
        if (hqIdx >= 0) {
          savedHq[hqIdx] = { ...savedHq[hqIdx], ...updatedHqItem };
        } else {
          savedHq.unshift(updatedHqItem);
        }
        localStorage.setItem(hqKey, JSON.stringify(savedHq));

        localStorage.setItem('reneoo_sync_dispatch_trigger', Date.now().toString());
      } catch (err) {
        console.warn('Storage sync note:', err);
      }
    }

    showToast('Cargo received at station! Ready for customs clearance.');

    // 3. Sync to backend API
    try {
      await AdminApi.agentMarkConsignmentReceived(shipmentId, noteText);
    } catch (err: any) {
      console.warn('Backend mark received note:', err?.message || err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: Customs Clearance & Dispatch to Hub
  const handleConfirmCustomsBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipmentForClearance) return;
    const targetShipment = selectedShipmentForClearance;
    const shipmentId = targetShipment.id;
    const total = targetShipment.totalUnitsInShipment || 10;
    const unitsToSend = Number(clearedUnits) || total;

    if (unitsToSend <= 0 || unitsToSend > total) {
      showToast(`Please enter between 1 and ${total} cleared units`);
      return;
    }

    const newStatus = clearanceStatus || 'on_going_warehouse';
    const noteText =
      clearanceNotes.trim() ||
      `Customs cleared: ${unitsToSend} units dispatched via secure van to Reneoo Dhanmondi Central Hub.`;

    // 1. DISAPPEAR THE POPUP IMMEDIATELY!
    setSelectedShipmentForClearance(null);

    // 2. Immediately update local state so UI is instantly responsive
    setShipmentClearances((prev) => ({
      ...prev,
      [shipmentId]: unitsToSend,
    }));

    setPortalData((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        shipments: (prev.shipments || []).map((s: any) =>
          s.id === shipmentId
            ? {
                ...s,
                status: newStatus,
                customsDutyChargeBDT: Number(customsDutyBDT),
                clearingChargeBDT: Number(clearingFeeBDT),
                freightChargeBDT: Number(freightBDT),
                notes: s.notes ? `${s.notes} | ${noteText}` : noteText,
              }
            : s
        ),
      };
    });

    // 3. Persist update in localStorage for private agent session & cross-portal sync
    if (typeof window !== 'undefined') {
      try {
        const agentKey = `reneoo_agent_shipments_${activeAgentId}`;
        const savedAgent = JSON.parse(localStorage.getItem(agentKey) || '[]');
        const updatedAgent = savedAgent.map((s: any) =>
          s.id === shipmentId
            ? {
                ...s,
                status: newStatus,
                customsDutyChargeBDT: Number(customsDutyBDT),
                clearingChargeBDT: Number(clearingFeeBDT),
                freightChargeBDT: Number(freightBDT),
                notes: s.notes ? `${s.notes} | ${noteText}` : noteText,
              }
            : s
        );
        localStorage.setItem(agentKey, JSON.stringify(updatedAgent));

        if (targetShipment.supplierId) {
          const supKey = `reneoo_supplier_shipments_${targetShipment.supplierId}`;
          const savedSup = JSON.parse(localStorage.getItem(supKey) || '[]');
          const updatedSup = savedSup.map((s: any) =>
            s.id === shipmentId
              ? {
                  ...s,
                  status: newStatus,
                  customsDutyChargeBDT: Number(customsDutyBDT),
                  clearingChargeBDT: Number(clearingFeeBDT),
                  freightChargeBDT: Number(freightBDT),
                }
              : s
          );
          localStorage.setItem(supKey, JSON.stringify(updatedSup));
        }

        // 4. Update Main HQ Inbound Pipeline
        const hqKey = 'reneoo_hq_inbound_shipments';
        const savedHq = JSON.parse(localStorage.getItem(hqKey) || '[]');
        const updatedHqItem = {
          ...targetShipment,
          status: newStatus,
          customsDutyChargeBDT: Number(customsDutyBDT),
          clearingChargeBDT: Number(clearingFeeBDT),
          freightChargeBDT: Number(freightBDT),
          notes: targetShipment.notes ? `${targetShipment.notes} | ${noteText}` : noteText,
          clearedAt: new Date().toISOString(),
          destination: 'Reneoo Central Hub (House 18, Road 27, Dhanmondi)',
        };
        const hqIdx = savedHq.findIndex(
          (s: any) =>
            s.id === shipmentId ||
            (s.trackingAirwayBill && targetShipment.trackingAirwayBill && s.trackingAirwayBill === targetShipment.trackingAirwayBill)
        );
        if (hqIdx >= 0) {
          savedHq[hqIdx] = { ...savedHq[hqIdx], ...updatedHqItem };
        } else {
          savedHq.unshift(updatedHqItem);
        }
        localStorage.setItem(hqKey, JSON.stringify(savedHq));

        localStorage.setItem('reneoo_sync_dispatch_trigger', Date.now().toString());
      } catch (err) {
        console.warn('Storage sync note:', err);
      }
    }

    showToast(
      `Customs cleared for ${unitsToSend} products! Dispatched to Reneoo Dhanmondi Central Hub.`
    );

    // 4. Background sync with backend
    try {
      await AdminApi.agentUpdateCustomsBatch({
        shipmentId,
        clearedUnits: unitsToSend,
        totalUnits: total,
        customsDutyBDT: Number(customsDutyBDT),
        clearingChargeBDT: Number(clearingFeeBDT),
        freightChargeBDT: Number(freightBDT),
        status: newStatus,
        notes: noteText,
      });
    } catch (err: any) {
      console.warn('Backend customs update note:', err?.message || err);
    }
  };

  const agent = portalData?.agent || allAgents.find((a) => a.id === activeAgentId);
  const shipments = portalData?.shipments || [];

  // Sorting & Filtering State
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [sortBy, setSortBy] = useState<'date' | 'units' | 'shipmentNumber' | 'status'>('date');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Metric counts
  const totalShipmentsCount = shipments.length;
  const atStationCount = shipments.filter(
    (s: any) => s.status === 'agent_received' || s.status === 'dispatched_by_supplier'
  ).length;
  const enRouteCount = shipments.filter((s: any) => s.status === 'on_going_warehouse').length;
  const stockedCount = shipments.filter((s: any) => s.status === 'verified_and_stocked').length;

  // Filtered & Sorted Shipments
  const filteredAndSortedShipments = useMemo(() => {
    let list = [...shipments];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((s: any) => {
        const prod = getProductInfo(s);
        return (
          (s.shipmentNumber || '').toLowerCase().includes(q) ||
          (s.trackingAirwayBill || '').toLowerCase().includes(q) ||
          (s.poNumber || '').toLowerCase().includes(q) ||
          (s.supplierName || '').toLowerCase().includes(q) ||
          (s.productModel || '').toLowerCase().includes(q) ||
          prod.name.toLowerCase().includes(q) ||
          (s.notes || '').toLowerCase().includes(q)
        );
      });
    }

    if (statusFilter !== 'All') {
      list = list.filter((s: any) => s.status === statusFilter);
    }

    list.sort((a: any, b: any) => {
      let comparison = 0;
      if (sortBy === 'date') {
        const timeA = new Date(a.dispatchDate || a.createdAt || a.dispatchedAt || 0).getTime();
        const timeB = new Date(b.dispatchDate || b.createdAt || b.dispatchedAt || 0).getTime();
        comparison = timeA - timeB;
      } else if (sortBy === 'units') {
        const unitsA = Number(a.totalUnitsInShipment) || 0;
        const unitsB = Number(b.totalUnitsInShipment) || 0;
        comparison = unitsA - unitsB;
      } else if (sortBy === 'shipmentNumber') {
        comparison = (a.shipmentNumber || '').localeCompare(b.shipmentNumber || '');
      } else if (sortBy === 'status') {
        comparison = (a.status || '').localeCompare(b.status || '');
      }

      return sortOrder === 'desc' ? -comparison : comparison;
    });

    return list;
  }, [shipments, searchQuery, statusFilter, sortBy, sortOrder]);

  if (!isAuthenticated) {
    const currentAgent = portalData?.agent || allAgents.find((a) => a.id === activeAgentId) || allAgents[0];
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-emerald-100 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="bg-gradient-to-r from-emerald-950 via-[#064e3b] to-[#047857] text-white p-7 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 mx-auto mb-3 shadow-inner">
              <Lock className="w-7 h-7 text-emerald-300" />
            </div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-200 bg-white/15 px-3 py-1 rounded-full border border-white/20">
              Private Shipping Agent Portal
            </span>
            <h2 className="text-xl font-black text-white mt-2">
              {currentAgent?.name || 'FastWing Express Logistics BD'}
            </h2>
            <p className="text-xs text-emerald-200/90 mt-1">
              Station: {currentAgent?.clearingPort || 'Dhaka Airport Cargo (DAC)'} • Code: {currentAgent?.code || 'AGT-FASTWING'}
            </p>
          </div>

          <form onSubmit={handlePartnerLogin} className="p-7 space-y-4">
            {passwordError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{passwordError}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Portal Access Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Key className="w-4 h-4 text-emerald-600" />
                </div>
                <input
                  type={showPasswordText ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="e.g. RN-AGT-FAST-XXXX"
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-sm font-mono tracking-wider transition-all outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordText(!showPasswordText)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                  tabIndex={-1}
                >
                  {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-sm shadow-md shadow-emerald-500/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
            >
              <Lock className="w-4 h-4" />
              <span>Unlock Agent Terminal</span>
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  const url = new URL(window.location.origin);
                  window.location.href = url.toString();
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                &larr; Return to Reneoo Cyber Console
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-[#064e3b] to-[#047857] text-white rounded-3xl p-6 sm:p-7 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-xs shrink-0">
              <Truck className="w-7 h-7 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                  Shipping Agent Portal
                </span>
                <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/15 border border-white/20 font-bold">
                  {agent?.code || 'AGT-FASTWING'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {agent?.name || 'FastWing Express Logistics BD'}
              </h1>
              <p className="text-sm text-emerald-200/90 font-medium flex items-center gap-2 mt-1.5 flex-wrap">
                <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Station: <strong>{agent?.clearingPort || 'Dhaka Airport Cargo (DAC)'}</strong></span>
                <span>•</span>
                <span>Contact: {agent?.contactPerson || 'Customs Lead'} ({agent?.phone || '+880 1711 908877'})</span>
              </p>
            </div>
          </div>

          {/* Locked Identity & Live HQ Sync Status */}
          <div className="flex flex-wrap items-center gap-3 pt-2 lg:pt-0">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/20 shadow-2xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-white font-bold tracking-wide">
                Live Synced with Reneoo HQ (Dhanmondi Hub)
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-emerald-200 font-semibold">
              <Lock className="w-3.5 h-3.5 text-emerald-300" />
              <span>Private Agent Session</span>
            </div>

            <button
              type="button"
              onClick={handleCopyPortalLink}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold border border-white/20 transition-all cursor-pointer shadow-xs"
              title="Copy direct shareable login URL"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? 'Link copied' : 'Share link'}</span>
            </button>

            <button
              type="button"
              onClick={handlePartnerLogout}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/20 transition-all cursor-pointer shadow-xs"
              title="End portal session"
            >
              <LogOut className="w-4 h-4 text-rose-300" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Product Logistics Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wide">
              Total Inbound
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <span className="text-3xl font-extrabold text-slate-900 block">
            {totalShipmentsCount}
          </span>
          <span className="text-xs text-slate-500 font-medium mt-1 block">
            Cargo shipments assigned
          </span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wide">
              At Station
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <span className="text-3xl font-extrabold text-amber-600 block">
            {atStationCount}
          </span>
          <span className="text-xs text-slate-500 font-medium mt-1 block">
            Under customs inspection
          </span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wide">
              En Route to Hub
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <span className="text-3xl font-extrabold text-blue-600 block">
            {enRouteCount}
          </span>
          <span className="text-xs text-slate-500 font-medium mt-1 block">
            Dispatched via secure van
          </span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wide">
              Delivered to HQ
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <span className="text-3xl font-extrabold text-emerald-600 block">
            {stockedCount}
          </span>
          <span className="text-xs text-slate-500 font-medium mt-1 block">
            Verified in Dhanmondi Hub
          </span>
        </div>
      </div>

      {/* Main Working Desk: Inbound Products & Shipments */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/70">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Truck className="w-6 h-6 text-emerald-600" />
              <span>Inbound Cargo Shipments &amp; Product Clearance</span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => fetchPortal(activeAgentId)}
              className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
              title="Refresh consignments"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
              <span>Refresh</span>
            </button>
            <span className="text-sm font-bold text-emerald-700 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-200">
              {shipments.length} Active Shipments
            </span>
          </div>
        </div>

        {/* Dynamic Filter, Search & Ascending/Descending Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-white space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by AWB, PO#, consignment, product model, or supplier..."
                className="w-full pl-9 pr-8 py-2.5 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Sort Controls: Field + Ascending/Descending Toggle */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="text-xs text-slate-500 font-semibold">Sort By:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="text-xs font-bold text-slate-800 bg-transparent border-none focus:outline-none cursor-pointer"
                >
                  <option value="date">Dispatch Date</option>
                  <option value="units">Quantity (Units)</option>
                  <option value="shipmentNumber">Shipment #</option>
                  <option value="status">Pipeline Status</option>
                </select>
              </div>

              {/* Ascending / Descending Toggle Button */}
              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl border flex items-center gap-2 transition-all cursor-pointer shadow-2xs ${
                  sortOrder === 'desc'
                    ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                    : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50'
                }`}
                title={`Currently ${sortOrder === 'desc' ? 'Descending (Newest First)' : 'Ascending (Oldest First)'}. Click to toggle.`}
              >
                {sortOrder === 'desc' ? (
                  <>
                    <ArrowDownWideNarrow className="w-4 h-4 text-emerald-100" />
                    <span>Descending (Newest First)</span>
                  </>
                ) : (
                  <>
                    <ArrowUpWideNarrow className="w-4 h-4 text-emerald-600" />
                    <span>Ascending (Oldest First)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Status Quick Filters Row */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-slate-400 font-semibold mr-1">Status:</span>
              {[
                { id: 'All', label: 'All', count: shipments.length },
                {
                  id: 'dispatched_by_supplier',
                  label: 'In Transit',
                  count: shipments.filter((s: any) => s.status === 'dispatched_by_supplier').length,
                },
                {
                  id: 'agent_received',
                  label: 'At Station Desk',
                  count: shipments.filter((s: any) => s.status === 'agent_received').length,
                },
                {
                  id: 'on_going_warehouse',
                  label: 'En Route to Hub',
                  count: shipments.filter((s: any) => s.status === 'on_going_warehouse').length,
                },
                {
                  id: 'verified_and_stocked',
                  label: 'Stocked at HQ',
                  count: shipments.filter((s: any) => s.status === 'verified_and_stocked').length,
                },
              ].map((tab) => {
                const isActive = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-slate-400 font-medium">
              Showing <strong className="text-slate-700">{filteredAndSortedShipments.length}</strong> of {shipments.length} consignments
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {shipments.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
              <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-base font-bold text-slate-700">No shipments assigned to your agency</p>
              <p className="text-sm text-slate-500 mt-1">
                When suppliers dispatch product consignments, they will appear here.
              </p>
            </div>
          ) : filteredAndSortedShipments.length === 0 ? (
            <div className="p-10 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
              <Search className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No shipments match your search/filter criteria</p>
              <p className="text-xs text-slate-500 mt-1">Try searching for a different keyword or resetting filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('All');
                }}
                className="mt-3 px-3.5 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredAndSortedShipments.map((shp: any) => {
                const isSupplierDispatched = shp.status === 'dispatched_by_supplier';
                const isAgentReceived = shp.status === 'agent_received';
                const isOnGoingWarehouse = shp.status === 'on_going_warehouse';
                const isFullyStocked = shp.status === 'verified_and_stocked';

                const product = getProductInfo(shp);
                const totalUnits = Number(shp.totalUnitsInShipment) || 50;

                // How many sent to warehouse vs how many left on agent side
                const trackedCleared = shipmentClearances[shp.id];
                const sentUnits =
                  trackedCleared !== undefined
                    ? trackedCleared
                    : isFullyStocked
                    ? totalUnits
                    : isOnGoingWarehouse
                    ? Math.min(30, totalUnits)
                    : 0;

                const leftUnits = Math.max(0, totalUnits - sentUnits);
                const sentPercentage = Math.round((sentUnits / totalUnits) * 100);
                const leftPercentage = Math.round((leftUnits / totalUnits) * 100);

                return (
                  <div
                    key={shp.id}
                    className="p-6 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md transition-all space-y-5"
                  >
                    {/* Consignment Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                          AWB
                        </div>
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-extrabold text-[#0c4a6e] text-lg">
                              {shp.shipmentNumber}
                            </span>
                            <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-sky-50 text-sky-800 border border-sky-200">
                              {shp.trackingAirwayBill || 'AWB-PENDING'}
                            </span>
                            <span className="text-xs text-slate-500 font-semibold">
                              PO: {shp.poNumber}
                            </span>
                          </div>
                          <span className="text-sm text-slate-600 block mt-1 font-medium">
                            Supplier: <strong>{shp.supplierName}</strong> ({shp.supplierCity || 'Dubai'}, {shp.supplierCountry || 'UAE'})
                          </span>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div>
                        {isSupplierDispatched && (
                          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-300">
                            <Plane className="w-4 h-4 animate-pulse" />
                            <span>In Transit (Flight Dispatched)</span>
                          </span>
                        )}
                        {isAgentReceived && (
                          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-300">
                            <Clock className="w-4 h-4" />
                            <span>At Station (Under Customs Check)</span>
                          </span>
                        )}
                        {isOnGoingWarehouse && (
                          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300">
                            <Truck className="w-4 h-4 text-emerald-600" />
                            <span>On Going to Warehouse</span>
                          </span>
                        )}
                        {isFullyStocked && (
                          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-300">
                            <CheckCircle2 className="w-4 h-4 text-purple-600" />
                            <span>Delivered &amp; Stocked in Dhanmondi Hub</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* PRODUCT IMAGE & WAREHOUSE DISPATCH vs LEFT ON AGENT SIDE CARD */}
                    <div className="bg-slate-50/90 p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center gap-5 justify-between">
                      {/* Product Image & Details */}
                      <div className="flex items-center gap-4">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-slate-200 shadow-xs shrink-0 bg-white"
                        />
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {product.grade}
                            </span>
                            <span className="text-xs text-slate-500 font-medium">
                              Manifest Total: <strong>{totalUnits} Units</strong>
                            </span>
                          </div>
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                            {product.name}
                          </h3>
                          <p className="text-xs text-slate-500 font-medium mt-0.5">
                            {product.specs}
                          </p>
                        </div>
                      </div>

                      {/* Sent to Warehouse vs Left on Agent Side Breakdown */}
                      <div className="flex-1 max-w-lg bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                            <div>
                              <span className="text-xs text-slate-500 font-bold uppercase block">Sent to Warehouse</span>
                              <strong className="text-base sm:text-lg font-extrabold text-emerald-700">
                                {sentUnits} Units
                              </strong>
                            </div>
                          </div>

                          <div className="text-right flex items-center gap-2">
                            <div>
                              <span className="text-xs text-slate-500 font-bold uppercase block">Left on Agent Side</span>
                              <strong className="text-base sm:text-lg font-extrabold text-amber-700">
                                {leftUnits} Units
                              </strong>
                            </div>
                            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                          </div>
                        </div>

                        {/* Split Progress Meter */}
                        <div className="w-full h-3 rounded-full bg-slate-100 flex overflow-hidden border border-slate-200">
                          <div
                            style={{ width: `${sentPercentage}%` }}
                            className="bg-emerald-500 transition-all duration-500"
                            title={`${sentUnits} Units sent to warehouse`}
                          />
                          <div
                            style={{ width: `${leftPercentage}%` }}
                            className="bg-amber-400 transition-all duration-500"
                            title={`${leftUnits} Units left on agent side`}
                          />
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-600 font-semibold pt-0.5">
                          <span className="text-emerald-700 font-bold">
                            ✓ {sentUnits} Sent ({sentPercentage}%)
                          </span>
                          <span className="text-amber-700 font-bold">
                            ⏳ {leftUnits} Remaining ({leftPercentage}%)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Logistics Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-slate-50/70 p-3.5 rounded-xl border border-slate-200">
                      <div>
                        <span className="text-xs text-slate-400 font-bold uppercase block">
                          Total Manifest
                        </span>
                        <span className="text-base font-extrabold text-slate-900">
                          {totalUnits} Handsets
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 font-bold uppercase block">
                          Freight Mode
                        </span>
                        <span className="text-base font-bold text-sky-700">
                          {shp.mode === 'air' ? 'Air Cargo' : 'Sea Freight'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 font-bold uppercase block">
                          Customs Duty
                        </span>
                        <span className="text-base font-bold text-[#0c4a6e]">
                          ৳{Number(shp.customsDutyChargeBDT || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 font-bold uppercase block">
                          {shp.totalValueUSD ? 'Manifest Value' : 'Handling Fee'}
                        </span>
                        <span className="text-base font-bold text-emerald-700">
                          {shp.totalValueUSD
                            ? `$${Number(shp.totalValueUSD).toLocaleString()} USD`
                            : `৳${Number(shp.clearingChargeBDT || 24000).toLocaleString('en-IN')}`}
                        </span>
                      </div>
                    </div>

                    {/* Destination Banner & Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <div className="text-sm text-slate-600 font-medium">
                        Destination: <strong className="text-slate-900">Reneoo Central Hub (House 18, Road 27, Dhanmondi, Dhaka 1209)</strong>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {isSupplierDispatched && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleMarkCargoReceived(shp)}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-sm font-bold shadow-xs cursor-pointer transition-all"
                          >
                            <CheckSquare className="w-4 h-4" />
                            <span>Confirm Receipt at Station</span>
                          </button>
                        )}

                        {isOnGoingWarehouse && leftUnits === 0 ? (
                          <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                            <Truck className="w-4 h-4 text-emerald-600" />
                            <span>En Route to Dhanmondi Central Hub</span>
                          </span>
                        ) : !isFullyStocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedShipmentForClearance(shp);
                              setClearedUnits(leftUnits > 0 ? leftUnits : totalUnits);
                              setCustomsDutyBDT(shp.customsDutyChargeBDT || 75000);
                              setClearingFeeBDT(shp.clearingChargeBDT || 15000);
                              setFreightBDT(shp.freightChargeBDT || 35000);
                              setClearanceStatus('on_going_warehouse');
                            }}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm cursor-pointer transition-all"
                          >
                            <Sliders className="w-4 h-4" />
                            <span>
                              {leftUnits < totalUnits && leftUnits > 0
                                ? `Clear Remaining ${leftUnits} Units`
                                : 'Customs Clearance & Dispatch to Hub'}
                            </span>
                          </button>
                        ) : null}

                        {isFullyStocked && (
                          <span className="text-sm font-bold text-emerald-700 flex items-center gap-1.5">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            <span>Delivered to Dhanmondi Hub</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* CUSTOMS CLEARANCE MODAL */}
      {selectedShipmentForClearance && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedShipmentForClearance(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-emerald-50 to-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#0c4a6e] text-xl">Customs Clearance &amp; Warehouse Dispatch</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Consignment: {selectedShipmentForClearance.shipmentNumber} (AWB: {selectedShipmentForClearance.trackingAirwayBill})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShipmentForClearance(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCustomsBatch} className="p-5 sm:p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    Units to Send to Warehouse
                  </label>
                  <span className="text-base font-extrabold text-emerald-700 bg-white px-3 py-1 rounded-xl border border-emerald-200">
                    {clearedUnits} of {selectedShipmentForClearance.totalUnitsInShipment} Units
                  </span>
                </div>

                <input
                  type="range"
                  min="1"
                  max={selectedShipmentForClearance.totalUnitsInShipment}
                  value={clearedUnits}
                  onChange={(e) => setClearedUnits(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                />

                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-emerald-700">Dispatching: {clearedUnits} Units to Warehouse</span>
                  <span className="text-amber-700">
                    Remaining on Agent Side: {selectedShipmentForClearance.totalUnitsInShipment - clearedUnits} Units
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Status
                </label>
                <select
                  value={clearanceStatus}
                  onChange={(e) => setClearanceStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-emerald-900 bg-emerald-50/50 border border-emerald-300 rounded-xl focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="on_going_warehouse">On Going to Warehouse</option>
                  <option value="customs_cleared">Customs Cleared</option>
                  <option value="customs_hold">Customs Hold</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Customs Duty (BDT ৳)
                  </label>
                  <input
                    type="number"
                    value={customsDutyBDT}
                    onChange={(e) => setCustomsDutyBDT(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-bold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Handling Fee (BDT ৳)
                  </label>
                  <input
                    type="number"
                    value={clearingFeeBDT}
                    onChange={(e) => setClearingFeeBDT(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-bold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Notes</label>
                  <input
                    type="text"
                    placeholder={`e.g. Cleared ${clearedUnits} units. Dispatched via secure van to Reneoo Dhanmondi Hub.`}
                    value={clearanceNotes}
                    onChange={(e) => setClearanceNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedShipmentForClearance(null)}
                  className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Dispatch {clearedUnits} Units to Warehouse</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
