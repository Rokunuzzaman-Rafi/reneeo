import React, { useEffect, useMemo, useState } from 'react';
import {
  Wrench,
  RefreshCw,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Cpu,
  Package,
  Printer,
  UserCheck,
  Phone,
  Mail,
  MapPin,
  X,
  ShieldCheck,
  ArrowRight,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  AlertTriangle,
  Pencil,
} from 'lucide-react';
import { ServicingTicket, ServicingSummary, SparePartItem } from '../data';
import { AdminApi } from '../api';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';

interface Props {
  tickets: ServicingTicket[];
  summary: ServicingSummary | null;
  spareParts: SparePartItem[];
  lastSyncedAt: Date | null;
  isSyncing: boolean;
  onSyncNow: () => Promise<void> | void;
  onTicketUpdated: (updated: ServicingTicket) => void;
  onTicketCreated: (created: ServicingTicket) => void;
  showToast: (msg: string) => void;
}

const STAGES: { key: string; label: string; badge: string }[] = [
  { key: 'received', label: 'Received', badge: 'bg-sky-500/10 text-sky-700 border-sky-500/25' },
  { key: 'diagnosis', label: 'In Diagnosis', badge: 'bg-indigo-500/10 text-indigo-700 border-indigo-500/25' },
  { key: 'waiting_for_parts', label: 'Waiting Parts', badge: 'bg-amber-500/10 text-amber-700 border-amber-500/25' },
  { key: 'repair_in_progress', label: 'In Repair', badge: 'bg-orange-500/10 text-orange-700 border-orange-500/25' },
  { key: 'ready', label: 'Ready Pickup', badge: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25' },
  { key: 'handed_over', label: 'Handed Over', badge: 'bg-slate-500/10 text-slate-700 border-slate-500/25' },
  { key: 'cancelled', label: 'Cancelled', badge: 'bg-rose-500/10 text-rose-700 border-rose-500/25' },
];

const STAGE_ALIAS: Record<string, string> = {
  Pending: 'received',
  Diagnosing: 'diagnosis',
  'In-Repair': 'repair_in_progress',
  Ready: 'ready',
  Delivered: 'handed_over',
  Cancelled: 'cancelled',
};

function normalizeStage(status: string): string {
  return STAGE_ALIAS[status] || status || 'received';
}

function getStageMeta(status: string) {
  const norm = normalizeStage(status);
  return STAGES.find((s) => s.key === norm) || { key: norm, label: status, badge: 'bg-sky-500/10 text-sky-700 border-sky-500/25' };
}

function getNextStage(status: string): string | null {
  const order = ['received', 'diagnosis', 'repair_in_progress', 'ready', 'handed_over'];
  const norm = normalizeStage(status);
  if (norm === 'waiting_for_parts') return 'repair_in_progress';
  const idx = order.indexOf(norm);
  if (idx >= 0 && idx < order.length - 1) return order[idx + 1];
  return null;
}

function getTicketTotalBDT(t: ServicingTicket): number {
  if (typeof t.totalCostBDT === 'number') return t.totalCostBDT;
  if (typeof t.estimatedCost === 'number') return t.estimatedCost;
  if (typeof t.laborChargeBDT === 'number') return t.laborChargeBDT + (t.partsCostBDT || 0);
  return 0;
}

export function ServicingCareLabModule({
  tickets,
  summary,
  spareParts,
  lastSyncedAt,
  isSyncing,
  onSyncNow,
  onTicketUpdated,
  onTicketCreated,
  showToast,
}: Props) {
  const [subView, setSubView] = useState<'queue' | 'parts'>('queue');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Active ticket detail modal
  const [activeTicket, setActiveTicket] = useState<ServicingTicket | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [savingStage, setSavingStage] = useState(false);

  // Edit form fields inside detail modal
  const [editStatus, setEditStatus] = useState('received');
  const [editTech, setEditTech] = useState('');
  const [editBench, setEditBench] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editLabor, setEditLabor] = useState('0');
  const [editNotes, setEditNotes] = useState('');
  const [editPaid, setEditPaid] = useState(false);

  // Part allocation state
  const [selectedPartId, setSelectedPartId] = useState('');
  const [partQty, setPartQty] = useState(1);
  const [addingPart, setAddingPart] = useState(false);

  // Spare Parts Vault management state
  const [localSpareParts, setLocalSpareParts] = useState<SparePartItem[]>(spareParts);
  const [showAddPartModal, setShowAddPartModal] = useState(false);
  const [partToDelete, setPartToDelete] = useState<SparePartItem | null>(null);
  const [partsSearchQuery, setPartsSearchQuery] = useState('');
  const [partsCategoryFilter, setPartsCategoryFilter] = useState('all');
  const [creatingPart, setCreatingPart] = useState(false);
  const [deletingPart, setDeletingPart] = useState(false);
  const [editingPart, setEditingPart] = useState<SparePartItem | null>(null);
  const [updatingPart, setUpdatingPart] = useState(false);
  const [editPartForm, setEditPartForm] = useState({
    partNumber: '',
    name: '',
    category: 'battery',
    qualityGrade: 'OEM Original',
    compatibleModels: '',
    costPriceBDT: '0',
    sellingPriceBDT: '0',
    stockQuantity: '0',
    minStockAlert: '3',
  });

  useEffect(() => {
    setLocalSpareParts(spareParts);
  }, [spareParts]);

  const [newPartForm, setNewPartForm] = useState({
    partNumber: '',
    name: '',
    category: 'battery',
    qualityGrade: 'OEM Original',
    compatibleModels: '',
    costPriceBDT: '4500',
    sellingPriceBDT: '7000',
    stockQuantity: '10',
    minStockAlert: '3',
  });

  // New walk-in modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [newForm, setNewForm] = useState({
    deviceType: 'iphone',
    modelName: '',
    serialNumber: '',
    imei: '',
    issuesText: '',
    issueDescription: '',
    serviceMode: 'walkin',
    preferredSlot: 'Morning (10am - 1pm)',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    customerAddress: '',
    estimatedCost: '2500',
  });

  // Sync modal form whenever activeTicket changes
  useEffect(() => {
    if (!activeTicket) return;
    setEditStatus(normalizeStage(activeTicket.status));
    setEditTech(activeTicket.assignedTechnician || '');
    setEditBench(activeTicket.benchNumber || '');
    setEditAddress(activeTicket.customerAddress || '');
    setEditLabor(String(activeTicket.laborChargeBDT ?? activeTicket.estimatedCost ?? 0));
    setEditNotes(activeTicket.technicianNotes || activeTicket.notes || '');
    setEditPaid(Boolean(activeTicket.isPaid));
  }, [activeTicket]);

  const openTicketModal = async (ticket: ServicingTicket) => {
    setActiveTicket(ticket);
    setSelectedPartId(spareParts[0]?.id || '');
    setPartQty(1);
    setLoadingDetail(true);
    try {
      const full = await AdminApi.getServicingTicket(ticket.id);
      if (full) {
        setActiveTicket(full);
        onTicketUpdated(full);
      }
    } catch {
      // keep existing ticket data if offline
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleQuickAdvance = async (ticket: ServicingTicket) => {
    const next = getNextStage(ticket.status);
    if (!next) return;
    try {
      const updated = await AdminApi.updateServicingStatus(
        ticket.id,
        next,
        ticket.assignedTechnician || 'Tanvir Hasan',
      );
      onTicketUpdated(updated);
      showToast(`Ticket ${ticket.ticketNumber || ticket.id} moved to ${getStageMeta(next).label}`);
      onSyncNow();
    } catch (err: any) {
      showToast(err?.message || 'Failed to advance repair stage');
    }
  };

  const handleSaveTicketDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    setSavingStage(true);
    try {
      const laborNum = Number(editLabor);
      const updated = await AdminApi.updateServicingStatus(
        activeTicket.id,
        editStatus,
        editTech.trim() || undefined,
        {
          benchNumber: editBench.trim() || undefined,
          technicianNotes: editNotes.trim() || undefined,
          customerAddress: editAddress.trim() || undefined,
          laborChargeBDT: Number.isFinite(laborNum) ? Math.max(0, Math.round(laborNum)) : undefined,
          isPaid: editPaid,
        },
      );
      setActiveTicket(updated);
      onTicketUpdated(updated);
      showToast(`Updated ${updated.ticketNumber || updated.id} (${getStageMeta(updated.status).label})`);
      onSyncNow();
    } catch (err: any) {
      showToast(err?.message || 'Could not update repair ticket');
    } finally {
      setSavingStage(false);
    }
  };

  const handleInstallSparePart = async () => {
    if (!activeTicket || !selectedPartId) return;
    setAddingPart(true);
    try {
      const updated = await AdminApi.addPartToTicket(activeTicket.id, {
        sparePartId: selectedPartId,
        quantity: Math.max(1, partQty),
        installedByTechnician: editTech.trim() || activeTicket.assignedTechnician || 'Tanvir Hasan',
      });
      setActiveTicket(updated);
      onTicketUpdated(updated);
      showToast('Spare part allocated & stock synced with PostgreSQL');
      onSyncNow();
    } catch (err: any) {
      showToast(err?.message || 'Failed to allocate spare part');
    } finally {
      setAddingPart(false);
    }
  };

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.modelName.trim() || !newForm.customerName.trim() || !newForm.customerPhone.trim()) {
      showToast('Model, customer name, and phone are required');
      return;
    }
    setCreatingTicket(true);
    try {
      const issues = newForm.issuesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await AdminApi.createServicingTicket({
        deviceType: newForm.deviceType,
        modelName: newForm.modelName.trim(),
        serialNumber: newForm.serialNumber.trim() || undefined,
        imei: newForm.imei.trim() || undefined,
        issues: issues.length > 0 ? issues : ['Diagnostic Inspection'],
        issueDescription: newForm.issueDescription.trim() || undefined,
        serviceMode: newForm.serviceMode,
        preferredSlot: newForm.preferredSlot,
        customerName: newForm.customerName.trim(),
        customerPhone: newForm.customerPhone.trim(),
        customerEmail: newForm.customerEmail.trim() || undefined,
        customerAddress: newForm.customerAddress.trim() || undefined,
        estimatedCost: Number(newForm.estimatedCost) || 2500,
      });
      onTicketCreated(created);
      showToast(`Created live repair ticket ${created.ticketNumber || created.id}`);
      setShowCreateModal(false);
      setNewForm({
        deviceType: 'iphone',
        modelName: '',
        serialNumber: '',
        imei: '',
        issuesText: '',
        issueDescription: '',
        serviceMode: 'walkin',
        preferredSlot: 'Morning (10am - 1pm)',
        customerName: '',
        customerPhone: '',
        customerEmail: '',
        customerAddress: '',
        estimatedCost: '2500',
      });
      onSyncNow();
    } catch (err: any) {
      showToast(err?.message || 'Failed to create repair ticket');
    } finally {
      setCreatingTicket(false);
    }
  };

  const filteredSpareParts = useMemo(() => {
    return localSpareParts.filter((part) => {
      const q = partsSearchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        part.name.toLowerCase().includes(q) ||
        part.partNumber.toLowerCase().includes(q) ||
        (part.compatibleModels || []).some((m) => m.toLowerCase().includes(q));

      const matchesCat =
        partsCategoryFilter === 'all' || part.category.toLowerCase() === partsCategoryFilter.toLowerCase();
      return matchesSearch && matchesCat;
    });
  }, [localSpareParts, partsSearchQuery, partsCategoryFilter]);

  const handleCreateSparePartSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartForm.name.trim() || !newPartForm.partNumber.trim()) {
      showToast('Please enter component name and part number');
      return;
    }

    setCreatingPart(true);
    try {
      const models = newPartForm.compatibleModels
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);

      const created = await AdminApi.createSparePart({
        partNumber: newPartForm.partNumber.trim().toUpperCase(),
        name: newPartForm.name.trim(),
        category: newPartForm.category,
        compatibleModels: models.length > 0 ? models : ['Universal'],
        costPriceBDT: Number(newPartForm.costPriceBDT) || 0,
        sellingPriceBDT: Number(newPartForm.sellingPriceBDT) || 0,
        stockQuantity: Number(newPartForm.stockQuantity) || 10,
        minStockAlert: Number(newPartForm.minStockAlert) || 3,
      });

      setLocalSpareParts((prev) => [created, ...prev]);
      showToast(`Added "${created.name}" to Spare Parts Vault`);
      setShowAddPartModal(false);
      setNewPartForm({
        partNumber: '',
        name: '',
        category: 'battery',
        qualityGrade: 'OEM Original',
        compatibleModels: '',
        costPriceBDT: '4500',
        sellingPriceBDT: '7000',
        stockQuantity: '10',
        minStockAlert: '3',
      });
      await onSyncNow();
    } catch (err: any) {
      showToast(`Failed to add spare part: ${err.message || 'Unknown error'}`);
    } finally {
      setCreatingPart(false);
    }
  };

  const handleConfirmDeletePart = async () => {
    if (!partToDelete) return;
    setDeletingPart(true);
    try {
      await AdminApi.deleteSparePart(partToDelete.id);
      setLocalSpareParts((prev) => prev.filter((p) => p.id !== partToDelete.id));
      showToast(`Deleted spare part "${partToDelete.name}"`);
      setPartToDelete(null);
      await onSyncNow();
    } catch (err: any) {
      showToast(`Failed to delete spare part: ${err.message || 'Unknown error'}`);
    } finally {
      setDeletingPart(false);
    }
  };

  const openEditModal = (part: SparePartItem) => {
    setEditingPart(part);
    setEditPartForm({
      partNumber: part.partNumber || '',
      name: part.name || '',
      category: part.category || 'battery',
      qualityGrade: part.qualityGrade || 'OEM Original',
      compatibleModels: Array.isArray(part.compatibleModels) ? part.compatibleModels.join(', ') : '',
      costPriceBDT: String(part.costPriceBDT ?? 0),
      sellingPriceBDT: String(part.sellingPriceBDT ?? 0),
      stockQuantity: String(part.stockQuantity ?? 0),
      minStockAlert: String(part.minStockAlert ?? 3),
    });
  };

  const handleUpdateSparePartSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPart) return;
    if (!editPartForm.name.trim() || !editPartForm.partNumber.trim()) {
      showToast('Please enter component name and part number');
      return;
    }

    setUpdatingPart(true);
    try {
      const models = editPartForm.compatibleModels
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);

      const updated = await AdminApi.updateSparePart(editingPart.id, {
        partNumber: editPartForm.partNumber.trim().toUpperCase(),
        name: editPartForm.name.trim(),
        category: editPartForm.category,
        compatibleModels: models.length > 0 ? models : ['Universal'],
        costPriceBDT: Number(editPartForm.costPriceBDT) || 0,
        sellingPriceBDT: Number(editPartForm.sellingPriceBDT) || 0,
        stockQuantity: Number(editPartForm.stockQuantity) || 0,
        minStockAlert: Number(editPartForm.minStockAlert) || 0,
      });

      setLocalSpareParts((prev) =>
        prev.map((p) => (p.id === editingPart.id ? { ...p, ...updated, qualityGrade: editPartForm.qualityGrade } : p))
      );
      showToast(`Updated "${editPartForm.name.trim()}"`);
      setEditingPart(null);
      await onSyncNow();
    } catch (err: any) {
      showToast(`Failed to update spare part: ${err.message || 'Unknown error'}`);
    } finally {
      setUpdatingPart(false);
    }
  };

  const handlePrintJobSheet = (ticket: ServicingTicket) => {
    const total = getTicketTotalBDT(ticket);
    const partsTotal = ticket.partsCostBDT || 0;
    const labor = ticket.laborChargeBDT ?? total - partsTotal;
    const payable = ticket.customerPayableBDT ?? total;
    const stage = getStageMeta(ticket.status).label;
    const partsRows = (ticket.partsUsed || [])
      .map(
        (p) => `
        <tr>
          <td>${escapeHtmlText(p.sparePart?.name || p.ticketPart.sparePartId)}</td>
          <td>${escapeHtmlText(p.sparePart?.partNumber || '—')}</td>
          <td style="text-align:center;">${p.ticketPart.quantityUsed}</td>
          <td style="text-align:right;">৳${p.ticketPart.unitPriceBDT.toLocaleString()}</td>
        </tr>`,
      )
      .join('');

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Reneoo Care Job Sheet - ${escapeHtmlText(ticket.ticketNumber || ticket.id)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; padding: 32px; max-width: 820px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 18px; margin-bottom: 24px; }
    .brand-logo { height: 42px; width: auto; object-fit: contain; }
    .doc-badge { text-align: right; }
    .doc-badge h1 { margin: 0; font-size: 20px; color: #0369a1; }
    .doc-badge p { margin: 4px 0 0; font-size: 13px; color: #475569; font-weight: 600; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .box { border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; background: #f8fafc; }
    .box h3 { margin: 0 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #0369a1; }
    .row { font-size: 13px; margin: 4px 0; color: #334155; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 10px 8px; text-align: left; }
    th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #475569; }
    .totals { margin-top: 20px; margin-left: auto; width: 300px; font-size: 14px; }
    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #cbd5e1; }
    .totals-grand { font-size: 17px; font-weight: 800; color: #0c4a6e; border-bottom: none; padding-top: 10px; }
    .footer { margin-top: 36px; border-top: 1px solid #e2e8f0; padding-top: 14px; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo Logo" class="brand-logo" />
      <p style="margin:6px 0 0; font-size:12px; color:#64748b;">Reneoo Care Lab • House 18, Road 27, Dhanmondi, Dhaka 1209 • +880 1711-000000</p>
    </div>
    <div class="doc-badge">
      <h1>CARE LAB JOB SHEET</h1>
      <p>${escapeHtmlText(ticket.ticketNumber || ticket.id)}</p>
      <p>Stage: ${escapeHtmlText(stage)}</p>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <h3>Customer Information</h3>
      <div class="row"><strong>Name:</strong> ${escapeHtmlText(ticket.customerName)}</div>
      <div class="row"><strong>Phone:</strong> ${escapeHtmlText(ticket.customerPhone)}</div>
      ${ticket.customerEmail ? `<div class="row"><strong>Email:</strong> ${escapeHtmlText(ticket.customerEmail)}</div>` : ''}
      ${ticket.customerAddress ? `<div class="row"><strong>Address:</strong> ${escapeHtmlText(ticket.customerAddress)}</div>` : ''}
      <div class="row"><strong>Mode / Slot:</strong> ${escapeHtmlText(ticket.serviceMode || 'walkin')} ${ticket.preferredSlot ? `(${escapeHtmlText(ticket.preferredSlot)})` : ''}</div>
    </div>
    <div class="box">
      <h3>Device & Bench Assignment</h3>
      <div class="row"><strong>Model:</strong> ${escapeHtmlText(ticket.modelName)} (${escapeHtmlText(ticket.deviceType)})</div>
      <div class="row"><strong>Serial / IMEI:</strong> ${escapeHtmlText(ticket.serialNumber || 'Pending')} ${ticket.imei ? `/ ${escapeHtmlText(ticket.imei)}` : ''}</div>
      <div class="row"><strong>Warranty:</strong> ${escapeHtmlText((ticket.warrantyStatus || 'out_of_warranty').replace(/_/g, ' '))}</div>
      <div class="row"><strong>Technician:</strong> ${escapeHtmlText(ticket.assignedTechnician || 'Unassigned')} ${ticket.benchNumber ? `(${escapeHtmlText(ticket.benchNumber)})` : ''}</div>
      <div class="row"><strong>Logged:</strong> ${escapeHtmlText(new Date(ticket.createdAt).toLocaleString())}</div>
    </div>
  </div>

  <div class="box" style="margin-bottom:18px;">
    <h3>Reported Issues & Technician Notes</h3>
    <div class="row"><strong>Reported Symptoms:</strong> ${escapeHtmlText((ticket.issues || []).join(', ') || 'Diagnostic inspection')}</div>
    ${ticket.issueDescription ? `<div class="row"><strong>Intake Description:</strong> ${escapeHtmlText(ticket.issueDescription)}</div>` : ''}
    ${ticket.technicianNotes ? `<div class="row"><strong>Bench Findings:</strong> ${escapeHtmlText(ticket.technicianNotes)}</div>` : ''}
  </div>

  ${
    partsRows
      ? `<table>
          <thead><tr><th>Spare Part Installed</th><th>Part #</th><th style="text-align:center;">Qty</th><th style="text-align:right;">Unit Price</th></tr></thead>
          <tbody>${partsRows}</tbody>
        </table>`
      : ''
  }

  <div class="totals">
    <div class="totals-row"><span>Parts Cost:</span><span>৳${partsTotal.toLocaleString()}</span></div>
    <div class="totals-row"><span>Diagnostic & Labor:</span><span>৳${labor.toLocaleString()}</span></div>
    ${ticket.warrantyCoveredAmountBDT ? `<div class="totals-row"><span>Warranty Covered:</span><span>-৳${ticket.warrantyCoveredAmountBDT.toLocaleString()}</span></div>` : ''}
    <div class="totals-row totals-grand"><span>Customer Payable:</span><span>৳${payable.toLocaleString()}</span></div>
    <div class="totals-row"><span>Payment Status:</span><span>${ticket.isPaid ? 'PAID' : 'UNPAID'}</span></div>
  </div>

  <div class="footer">
    <span>Thank you for trusting Reneoo Care Lab</span>
    <span>90-Day Genuine Parts & Service Warranty Applies</span>
  </div>
</body>
</html>`;
    printHtmlDocument(html, showToast);
  };

  const liveCounts = useMemo(() => {
    if (summary?.tickets && summary?.spareParts) {
      return {
        active: summary.tickets.active,
        diagnosisQueue: summary.tickets.received + summary.tickets.inDiagnosis,
        onBench: summary.tickets.waitingForParts + summary.tickets.repairInProgress,
        readyOrDone: summary.tickets.readyForPickup + summary.tickets.completedHandedOver,
        lowStock: summary.spareParts.lowStockAlerts,
      };
    }
    const norms = tickets.map((t) => normalizeStage(t.status));
    return {
      active: norms.filter((s) => !['handed_over', 'cancelled'].includes(s)).length,
      diagnosisQueue: norms.filter((s) => s === 'received' || s === 'diagnosis').length,
      onBench: norms.filter((s) => s === 'waiting_for_parts' || s === 'repair_in_progress').length,
      readyOrDone: norms.filter((s) => s === 'ready' || s === 'handed_over').length,
      lowStock: spareParts.filter((p) => p.stockQuantity <= p.minStockAlert).length,
    };
  }, [summary, tickets, spareParts]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const norm = normalizeStage(t.status);
      if (stageFilter !== 'all' && norm !== stageFilter) return false;
      if (!q) return true;
      const haystack = [
        t.id,
        t.ticketNumber,
        t.modelName,
        t.customerName,
        t.customerPhone,
        t.customerAddress,
        t.serialNumber,
        t.imei,
        t.assignedTechnician,
        ...(t.issues || []),
        t.issueDescription,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [tickets, stageFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              Reneoo Care & Repairs Lab
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSyncNow()}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-white text-[#0c4a6e] border border-sky-200 hover:bg-sky-50 transition-all shadow-sm disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            Sync Live
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#0f172a] text-white hover:bg-slate-800 transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            Log Walk-in Repair
          </button>
        </div>
      </div>

      {/* Live Care Lab KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#64809c] uppercase tracking-wider">
            <span>Active Queue</span>
            <Wrench className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#0c4a6e]">{liveCounts.active}</span>
            <span className="text-xs font-semibold text-sky-600">Open Tickets</span>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#64809c] uppercase tracking-wider">
            <span>Intake & Triage</span>
            <Clock className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#0c4a6e]">{liveCounts.diagnosisQueue}</span>
            <span className="text-xs font-semibold text-indigo-600">Diagnosing</span>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#64809c] uppercase tracking-wider">
            <span>On Lab Bench</span>
            <Cpu className="w-4 h-4 text-orange-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#0c4a6e]">{liveCounts.onBench}</span>
            <span className="text-xs font-semibold text-orange-600">In Progress</span>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#64809c] uppercase tracking-wider">
            <span>Ready & Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#0c4a6e]">{liveCounts.readyOrDone}</span>
            <span className="text-xs font-semibold text-emerald-600">Cleared</span>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-bold text-[#64809c] uppercase tracking-wider">
            <span>Spare Parts Alert</span>
            <Package className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#0c4a6e]">{liveCounts.lowStock}</span>
            <span className="text-xs font-semibold text-amber-600">Low Stock SKUs</span>
          </div>
        </div>
      </div>

      {/* Sub-navigation & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/80 pb-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSubView('queue')}
            className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
              subView === 'queue'
                ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
                : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
            }`}
          >
            Repair Queue ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('parts')}
            className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
              subView === 'parts'
                ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
                : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
            }`}
          >
            Spare Parts Vault ({spareParts.length})
          </button>
        </div>

        {subView === 'queue' && (
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#64809c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search RN/SRV ticket, phone, model..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/80 border border-sky-200/70 text-sm text-[#0c4a6e] focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
        )}
      </div>

      {subView === 'queue' ? (
        <div className="space-y-4">
          {/* Stage Filter Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                stageFilter === 'all'
                  ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                  : 'bg-white/75 text-[#33506e] border-sky-200/70 hover:bg-white'
              }`}
            >
              All Stages ({tickets.length})
            </button>
            {STAGES.map((st) => {
              const count = tickets.filter((t) => normalizeStage(t.status) === st.key).length;
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setStageFilter(st.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    stageFilter === st.key
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : 'bg-white/75 text-[#33506e] border-sky-200/70 hover:bg-white'
                  }`}
                >
                  {st.label} ({count})
                </button>
              );
            })}
          </div>

          {filteredTickets.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center">
              <p className="text-base font-semibold text-[#33506e]">No repair tickets match the current filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {filteredTickets.map((t) => {
                const total = getTicketTotalBDT(t);
                const stageMeta = getStageMeta(t.status);
                const nextStage = getNextStage(t.status);
                return (
                  <div
                    key={t.id}
                    className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-lg font-extrabold text-[#0c4a6e]">{t.modelName}</span>
                            <span className="text-xs font-mono font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-lg border border-sky-200/70">
                              {t.ticketNumber || t.id}
                            </span>
                          </div>
                          <p className="text-xs text-[#64809c] mt-1 font-medium">
                            {t.deviceType?.toUpperCase()} • {t.serviceMode === 'pickup' ? 'Pickup & Drop' : t.serviceMode === 'express' ? 'Express Lab' : 'Walk-in'}
                            {t.preferredSlot ? ` • ${t.preferredSlot}` : ''}
                          </p>
                        </div>

                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${stageMeta.badge}`}>
                          {stageMeta.label}
                        </span>
                      </div>

                      {/* Issues */}
                      <div className="flex flex-wrap gap-1.5">
                        {(t.issues || ['Diagnostic Inspection']).map((issue, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#33506e] text-xs font-semibold"
                          >
                            {issue}
                          </span>
                        ))}
                      </div>

                      {t.issueDescription && (
                        <p className="text-sm text-[#33506e] bg-white/60 rounded-xl px-3 py-2 border border-sky-100/80">
                          {t.issueDescription}
                        </p>
                      )}

                      {/* Customer & Tech Info */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#33506e]">
                        <div className="flex items-center gap-2">
                          <UserCheck className="w-4 h-4 text-sky-600 shrink-0" />
                          <span className="font-semibold truncate">{t.customerName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-sky-600 shrink-0" />
                          <span>{t.customerPhone}</span>
                        </div>
                        <div className="flex items-start gap-2 sm:col-span-2 bg-sky-50/70 rounded-xl px-3 py-2 border border-sky-100">
                          <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                          <span className={t.customerAddress ? 'text-[#0c4a6e] font-medium' : 'text-amber-700 font-medium'}>
                            {t.customerAddress
                              ? t.customerAddress
                              : t.serviceMode === 'walkin'
                                ? 'Walk-in: Customer visiting Care Lab'
                                : 'Pickup address not received yet (click Bench & Parts to add)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Wrench className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span className="truncate">
                            Tech: <strong>{t.assignedTechnician || 'Unassigned'}</strong>
                            {t.benchNumber ? ` (${t.benchNumber})` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="capitalize">
                            {(t.warrantyStatus || 'out_of_warranty').replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="pt-4 border-t border-sky-100/80 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold text-[#64809c] block">Total / Payable</span>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-extrabold text-[#0c4a6e]">
                            ৳{total.toLocaleString()}
                          </span>
                          {(t.partsUsedCount ?? 0) > 0 && (
                            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                              {t.partsUsedCount} Part(s)
                            </span>
                          )}
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                              t.isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {t.isPaid ? 'Paid' : 'Unpaid'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {nextStage && (
                          <button
                            type="button"
                            onClick={() => handleQuickAdvance(t)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-700 transition-all shadow-sm"
                          >
                            <span>Move to {getStageMeta(nextStage).label}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openTicketModal(t)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white text-[#0c4a6e] border border-sky-200 hover:bg-sky-50 transition-all"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          Bench & Parts
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintJobSheet(t)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all"
                          title="Print Care Lab Job Sheet PDF"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* SPARE PARTS VAULT */
        <div className="glass-panel rounded-3xl p-5 sm:p-6 overflow-hidden space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0c4a6e]">
                Spare Parts Vault ({localSpareParts.length})
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddPartModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#0c4a6e] text-white rounded-2xl text-xs sm:text-sm font-bold shadow-md shadow-sky-600/20 flex items-center gap-2 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Spare Part</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search part name, part #, model..."
                value={partsSearchQuery}
                onChange={(e) => setPartsSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-sky-500 shadow-2xs"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              {['all', 'display', 'battery', 'camera', 'charging_port', 'back_glass'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPartsCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
                    partsCategoryFilter === cat
                      ? 'bg-[#0c4a6e] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-sky-100 text-xs font-bold uppercase text-[#64809c] bg-sky-50/40">
                  <th className="py-3 px-4">Part Number</th>
                  <th className="py-3 px-4">Component Name</th>
                  <th className="py-3 px-4">Category & Grade</th>
                  <th className="py-3 px-4">Stock Qty</th>
                  <th className="py-3 px-4">Unit Cost</th>
                  <th className="py-3 px-4">Customer Price</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/60 text-sm">
                {filteredSpareParts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      <Cpu className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-semibold text-slate-700">No spare parts found</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Click &quot;+ Add Spare Part&quot; to register a new component in the vault.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredSpareParts.map((part) => {
                    const isLow = part.stockQuantity <= part.minStockAlert;
                    return (
                      <tr key={part.id} className="hover:bg-sky-50/40 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-sky-700">
                          {part.partNumber}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#0c4a6e]">
                          <div>{part.name}</div>
                          <div className="text-xs font-normal text-[#64809c]">
                            Fits: {(part.compatibleModels || []).join(', ') || 'Universal'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold capitalize">
                            {part.category} • {part.qualityGrade || 'OEM Spec'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                              isLow ? 'bg-amber-500/15 text-amber-700' : 'bg-emerald-500/10 text-emerald-700'
                            }`}
                          >
                            {part.stockQuantity} in stock {isLow ? `(Min ${part.minStockAlert})` : ''}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#33506e]">
                          ৳{part.costPriceBDT.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-[#0c4a6e]">
                          ৳{part.sellingPriceBDT.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(part)}
                              className="p-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl border border-sky-200 transition-colors cursor-pointer"
                              title={`Edit ${part.name}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPartToDelete(part)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl border border-rose-200 transition-colors cursor-pointer"
                              title={`Delete ${part.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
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

      {/* BENCH & TICKET MANAGEMENT MODAL */}
      {activeTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto overflow-x-hidden">
          <div className="relative bg-white rounded-3xl shadow-2xl border border-sky-200 max-w-3xl w-full max-h-[92vh] overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:p-8 space-y-5 my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3 border-b border-sky-100 pb-3 sm:pb-4 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200">
                    {activeTicket.ticketNumber || activeTicket.id}
                  </span>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${getStageMeta(activeTicket.status).badge}`}>
                    {getStageMeta(activeTicket.status).label}
                  </span>
                  {loadingDetail && <span className="text-xs text-sky-600 font-semibold animate-pulse">Syncing detail...</span>}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0c4a6e] mt-1.5 break-words">
                  {activeTicket.modelName}
                </h2>
                <p className="text-xs sm:text-sm text-[#64809c] break-all">
                  Serial: {activeTicket.serialNumber || 'Pending'} {activeTicket.imei ? `• IMEI: ${activeTicket.imei}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTicket(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shrink-0"
                title="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Card */}
            <div className="bg-sky-50/60 p-3.5 sm:p-4 rounded-2xl border border-sky-100 text-xs sm:text-sm text-[#33506e] space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 items-center">
                <div className="flex items-center gap-2 min-w-0">
                  <UserCheck className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="font-bold text-[#0c4a6e] truncate">{activeTicket.customerName}</span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <Phone className="w-4 h-4 text-sky-600 shrink-0" />
                  <a href={`tel:${activeTicket.customerPhone}`} className="hover:text-sky-600 font-semibold transition-colors truncate">
                    {activeTicket.customerPhone}
                  </a>
                </div>
                {activeTicket.customerEmail && (
                  <div className="flex items-center gap-2 min-w-0 col-span-1 sm:col-span-2 md:col-span-1">
                    <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                    <a
                      href={`mailto:${activeTicket.customerEmail}`}
                      className="text-sky-700 hover:text-sky-900 font-semibold break-all underline decoration-sky-300 underline-offset-2 transition-colors min-w-0"
                      title={activeTicket.customerEmail}
                    >
                      {activeTicket.customerEmail}
                    </a>
                  </div>
                )}
              </div>
              {activeTicket.customerAddress && (
                <div className="flex items-start gap-2 pt-2 border-t border-sky-100 text-xs text-[#64809c]">
                  <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                  <span className="break-words">{activeTicket.customerAddress}</span>
                </div>
              )}
            </div>

            {/* Stage, Technician & Billing Form */}
            <form onSubmit={handleSaveTicketDetails} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Pipeline Stage</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-sky-200 text-xs sm:text-sm font-semibold text-[#0c4a6e] bg-white focus:outline-none focus:border-sky-500 shadow-2xs"
                  >
                    {STAGES.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Assigned Technician</label>
                  <input
                    type="text"
                    value={editTech}
                    onChange={(e) => setEditTech(e.target.value)}
                    placeholder="e.g. Tanvir Hasan"
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-sky-200 text-xs sm:text-sm text-[#0c4a6e] bg-white focus:outline-none focus:border-sky-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Lab Bench #</label>
                  <input
                    type="text"
                    value={editBench}
                    onChange={(e) => setEditBench(e.target.value)}
                    placeholder="e.g. BENCH-01"
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-sky-200 text-xs sm:text-sm text-[#0c4a6e] bg-white focus:outline-none focus:border-sky-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">
                    Diagnostic / Labor Fee (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editLabor}
                    onChange={(e) => setEditLabor(e.target.value)}
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-sky-200 text-xs sm:text-sm font-bold text-[#0c4a6e] bg-white focus:outline-none focus:border-sky-500 shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">
                  Pickup / Delivery Address
                </label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="House, Road, Area, Dhaka"
                  className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-sky-200 text-xs sm:text-sm text-[#0c4a6e] bg-white focus:outline-none focus:border-sky-500 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Technician Bench Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Diagnostic findings, TrueTone / FaceID calibration notes, QC status..."
                  className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-sky-200 text-xs sm:text-sm text-[#0c4a6e] bg-white focus:outline-none focus:border-sky-500 shadow-2xs"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0c4a6e] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={editPaid}
                    onChange={(e) => setEditPaid(e.target.checked)}
                    className="w-4 h-4 rounded border-sky-300 text-sky-600 focus:ring-sky-500 shrink-0"
                  />
                  <span>Mark Customer Invoice as Paid</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePrintJobSheet(activeTicket)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-100 text-[#0c4a6e] hover:bg-slate-200 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Job Sheet PDF</span>
                  </button>
                  <button
                    type="submit"
                    disabled={savingStage}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#0f172a] text-white hover:bg-slate-800 disabled:opacity-60 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{savingStage ? 'Saving...' : 'Save Bench Update'}</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Spare Parts Allocation */}
            <div className="pt-4 border-t border-sky-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-[#0c4a6e]">
                  Spare Parts Installed on Ticket
                </h3>
                <span className="text-xs sm:text-sm font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-xl border border-sky-200/60">
                  Parts: ৳{(activeTicket.partsCostBDT || 0).toLocaleString()} • Total: ৳{getTicketTotalBDT(activeTicket).toLocaleString()}
                </span>
              </div>

              {activeTicket.partsUsed && activeTicket.partsUsed.length > 0 ? (
                <div className="space-y-2">
                  {activeTicket.partsUsed.map((entry) => (
                    <div
                      key={entry.ticketPart.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs sm:text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-bold text-[#0c4a6e] block sm:inline break-words">
                          {entry.sparePart?.name || entry.ticketPart.sparePartId}
                        </span>
                        <span className="text-xs text-[#64809c] sm:ml-2 block sm:inline">
                          Qty: {entry.ticketPart.quantityUsed} • {entry.sparePart?.partNumber || ''}
                        </span>
                      </div>
                      <span className="font-bold text-[#0c4a6e] shrink-0 text-right">
                        ৳{(entry.ticketPart.unitPriceBDT * entry.ticketPart.quantityUsed).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-[#64809c]">No replacement parts allocated yet.</p>
              )}

              {spareParts.length > 0 && (
                <div className="pt-2">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full">
                    <div className="flex-1 min-w-0">
                      <select
                        value={selectedPartId}
                        onChange={(e) => setSelectedPartId(e.target.value)}
                        className="w-full max-w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-xs sm:text-sm text-[#0c4a6e] truncate bg-white focus:outline-none focus:border-sky-500 shadow-2xs"
                      >
                        {spareParts.map((sp) => (
                          <option key={sp.id} value={sp.id} disabled={sp.stockQuantity <= 0}>
                            {sp.name} ({sp.stockQuantity} in stock • ৳{sp.sellingPriceBDT.toLocaleString()})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-bold text-[#64809c]">Qty:</span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={partQty}
                          onChange={(e) => setPartQty(Math.max(1, Number(e.target.value) || 1))}
                          className="w-16 px-2.5 py-2.5 rounded-xl border border-sky-200 text-xs sm:text-sm font-bold text-center text-[#0c4a6e] bg-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleInstallSparePart}
                        disabled={addingPart || !selectedPartId}
                        className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-60 transition-colors whitespace-nowrap shadow-xs cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <span>{addingPart ? 'Adding...' : '+ Install Part'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LOG WALK-IN REPAIR MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-sky-200 max-w-2xl w-full max-h-[92vh] overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:p-8 space-y-5 my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <h2 className="text-2xl font-extrabold text-[#0c4a6e]">Log Walk-in / Phone Repair Ticket</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWalkIn} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Device Category</label>
                  <select
                    value={newForm.deviceType}
                    onChange={(e) => setNewForm((f) => ({ ...f, deviceType: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  >
                    <option value="iphone">iPhone</option>
                    <option value="macbook">MacBook</option>
                    <option value="ipad">iPad</option>
                    <option value="apple_watch">Apple Watch</option>
                    <option value="audio">AirPods / Audio</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Model Name *</label>
                  <input
                    required
                    type="text"
                    value={newForm.modelName}
                    onChange={(e) => setNewForm((f) => ({ ...f, modelName: e.target.value }))}
                    placeholder="e.g. iPhone 15 Pro Max"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Serial Number (Warranty Check)</label>
                  <input
                    type="text"
                    value={newForm.serialNumber}
                    onChange={(e) => setNewForm((f) => ({ ...f, serialNumber: e.target.value }))}
                    placeholder="Optional serial number"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Service Mode</label>
                  <select
                    value={newForm.serviceMode}
                    onChange={(e) => setNewForm((f) => ({ ...f, serviceMode: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  >
                    <option value="walkin">Walk-in (Dhanmondi Care Lab)</option>
                    <option value="pickup">Pickup & Drop</option>
                    <option value="express">Express 2-Hour Repair</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Customer Name *</label>
                  <input
                    required
                    type="text"
                    value={newForm.customerName}
                    onChange={(e) => setNewForm((f) => ({ ...f, customerName: e.target.value }))}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Customer Phone *</label>
                  <input
                    required
                    type="text"
                    value={newForm.customerPhone}
                    onChange={(e) => setNewForm((f) => ({ ...f, customerPhone: e.target.value }))}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Customer Email</label>
                  <input
                    type="email"
                    value={newForm.customerEmail}
                    onChange={(e) => setNewForm((f) => ({ ...f, customerEmail: e.target.value }))}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Estimated Diagnostic/Labor (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    value={newForm.estimatedCost}
                    onChange={(e) => setNewForm((f) => ({ ...f, estimatedCost: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm font-bold text-[#0c4a6e]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">
                  Customer / Pickup Address
                </label>
                <input
                  type="text"
                  value={newForm.customerAddress}
                  onChange={(e) => setNewForm((f) => ({ ...f, customerAddress: e.target.value }))}
                  placeholder="House, Road, Block, Dhaka (required for pickup/express)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">
                  Reported Issues (comma-separated)
                </label>
                <input
                  type="text"
                  value={newForm.issuesText}
                  onChange={(e) => setNewForm((f) => ({ ...f, issuesText: e.target.value }))}
                  placeholder="e.g. OLED Screen Replacement, Battery Drain"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#64809c] mb-1">Additional Intake Notes</label>
                <textarea
                  rows={2}
                  value={newForm.issueDescription}
                  onChange={(e) => setNewForm((f) => ({ ...f, issueDescription: e.target.value }))}
                  placeholder="Condition upon arrival, accessories left, passwords/passcode notice..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm text-[#0c4a6e]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingTicket}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#0f172a] text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {creatingTicket ? 'Creating...' : 'Create Live Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD SPARE PART MODAL */}
      {showAddPartModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-sky-200 max-w-xl w-full max-h-[92vh] overflow-y-auto overflow-x-hidden p-5 sm:p-7 space-y-5 my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-50 rounded-xl text-sky-600">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#0c4a6e]">
                  Register New Spare Part SKU
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPartModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSparePartSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Part Number (SKU) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PART-BAT-IP15P"
                    value={newPartForm.partNumber}
                    onChange={(e) => setNewPartForm({ ...newPartForm, partNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Component Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newPartForm.category}
                    onChange={(e) => setNewPartForm({ ...newPartForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                  >
                    <option value="battery">Battery Pack</option>
                    <option value="display">OLED / LCD Display</option>
                    <option value="camera">Camera Sensor Module</option>
                    <option value="charging_port">Charging Port Flex</option>
                    <option value="back_glass">Back Glass Cover</option>
                    <option value="logic_board">Logic Board IC / Chip</option>
                    <option value="speaker">Earpiece / Speaker</option>
                    <option value="housing">Chassis / Frame</option>
                    <option value="other">Other Component</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Component Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. OEM Certified High-Capacity Battery Pack 3274mAh for iPhone 15 Pro"
                  value={newPartForm.name}
                  onChange={(e) => setNewPartForm({ ...newPartForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Quality / Certification Grade
                  </label>
                  <select
                    value={newPartForm.qualityGrade}
                    onChange={(e) => setNewPartForm({ ...newPartForm, qualityGrade: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                  >
                    <option value="OEM Original">OEM Original Certified</option>
                    <option value="Grade A+ OEM Spec">Grade A+ OEM Spec</option>
                    <option value="Certified Refurbished">Certified Refurbished Part</option>
                    <option value="High Copy OEM">High Copy OEM Compatible</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Compatible Models (Comma Separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. iPhone 15 Pro, iPhone 15 Pro Max"
                    value={newPartForm.compatibleModels}
                    onChange={(e) => setNewPartForm({ ...newPartForm, compatibleModels: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Cost Price (BDT) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newPartForm.costPriceBDT}
                    onChange={(e) => setNewPartForm({ ...newPartForm, costPriceBDT: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Customer / Selling Price (BDT) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newPartForm.sellingPriceBDT}
                    onChange={(e) => setNewPartForm({ ...newPartForm, sellingPriceBDT: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Initial Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    value={newPartForm.stockQuantity}
                    onChange={(e) => setNewPartForm({ ...newPartForm, stockQuantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Min Stock Alert Threshold</label>
                  <input
                    type="number"
                    min="1"
                    value={newPartForm.minStockAlert}
                    onChange={(e) => setNewPartForm({ ...newPartForm, minStockAlert: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddPartModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingPart}
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{creatingPart ? 'Adding...' : 'Register Spare Part'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE SPARE PART CONFIRMATION MODAL */}
      {partToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-rose-100">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-extrabold text-slate-900 text-base">Delete Spare Part SKU</h3>
              </div>
              <button
                type="button"
                onClick={() => setPartToDelete(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-slate-600">
                Are you sure you want to permanently delete this component from the Spare Parts Vault?
              </p>
              <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl">
                <span className="font-bold text-slate-900 block">{partToDelete.name}</span>
                <span className="font-mono text-xs text-rose-700 block mt-0.5">
                  SKU: {partToDelete.partNumber} • Stock: {partToDelete.stockQuantity} units
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                This action cannot be undone. Technicians will no longer be able to allocate this SKU to bench repair tickets.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={() => setPartToDelete(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePart}
                disabled={deletingPart}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{deletingPart ? 'Deleting...' : 'Delete SKU'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT SPARE PART MODAL */}
      {editingPart && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-sky-200 space-y-4 my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2 text-[#0c4a6e]">
                <Pencil className="w-5 h-5 text-sky-600" />
                <h3 className="font-extrabold text-lg text-slate-900">Edit Spare Part SKU</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPart(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSparePartSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Component / Part Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. OEM OLED Display for iPhone 15 Pro"
                  value={editPartForm.name}
                  onChange={(e) => setEditPartForm({ ...editPartForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Part Number / SKU <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PART-SCR-IP15P"
                    value={editPartForm.partNumber}
                    onChange={(e) => setEditPartForm({ ...editPartForm, partNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-sky-500 uppercase"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={editPartForm.category}
                    onChange={(e) => setEditPartForm({ ...editPartForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500 capitalize"
                  >
                    <option value="display">Display & OLED</option>
                    <option value="battery">Battery & Power</option>
                    <option value="camera">Camera & Lenses</option>
                    <option value="housing">Back Glass & Housing</option>
                    <option value="motherboard">Logic Board & IC</option>
                    <option value="speaker">Speaker & Audio</option>
                    <option value="port">Port & Flex Cable</option>
                    <option value="other">Accessories & Tools</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Quality Grade</label>
                  <select
                    value={editPartForm.qualityGrade}
                    onChange={(e) => setEditPartForm({ ...editPartForm, qualityGrade: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                  >
                    <option value="OEM Original">OEM Original Certified</option>
                    <option value="Grade A+ OEM Spec">Grade A+ OEM Spec</option>
                    <option value="Certified Refurbished">Certified Refurbished Part</option>
                    <option value="High Copy OEM">High Copy OEM Compatible</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Compatible Models (Comma Separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. iPhone 15 Pro, iPhone 15 Pro Max"
                    value={editPartForm.compatibleModels}
                    onChange={(e) => setEditPartForm({ ...editPartForm, compatibleModels: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Cost Price (BDT) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editPartForm.costPriceBDT}
                    onChange={(e) => setEditPartForm({ ...editPartForm, costPriceBDT: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Customer / Selling Price (BDT) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editPartForm.sellingPriceBDT}
                    onChange={(e) => setEditPartForm({ ...editPartForm, sellingPriceBDT: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Current Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    value={editPartForm.stockQuantity}
                    onChange={(e) => setEditPartForm({ ...editPartForm, stockQuantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Min Stock Alert Threshold</label>
                  <input
                    type="number"
                    min="0"
                    value={editPartForm.minStockAlert}
                    onChange={(e) => setEditPartForm({ ...editPartForm, minStockAlert: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPart(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingPart}
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Pencil className="w-4 h-4" />
                  <span>{updatingPart ? 'Saving Changes...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
