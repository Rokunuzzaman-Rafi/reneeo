import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  RotateCcw,
  Bell,
  Search,
  CheckCircle2,
  Clock,
  Send,
  MessageSquare,
  Mail,
  Smartphone,
  TrendingUp,
  Plus,
  Printer,
  RefreshCw,
  FileText,
  Check,
  X,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Eye,
  Package,
  ShieldCheck,
  Truck,
  DollarSign,
  AlertCircle,
  Filter,
  Layers,
} from 'lucide-react';
import {
  RmaRecord,
  CustomerRmaRequest,
  SupplierRmaBatch,
  NotificationLog,
  DeviceIMEI,
  Supplier,
  ShippingAgent,
} from '../types';
import { AdminApi } from '../api';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';

interface Props {
  rmaRecords?: RmaRecord[];
  devices?: DeviceIMEI[];
  suppliers?: Supplier[];
  shippingAgents?: ShippingAgent[];
  showToast: (msg: string) => void;
  onRefreshRma?: () => Promise<void>;
}

export function RmaNotificationsModule({
  rmaRecords: initialRmaRecords = [],
  devices = [],
  suppliers = [],
  shippingAgents = [],
  showToast,
  onRefreshRma,
}: Props) {
  const [subTab, setSubTab] = useState<'customer_rma' | 'supplier_rma' | 'notifications' | 'forecasting'>('customer_rma');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [isSyncing, setIsSyncing] = useState(false);

  // Live state
  const [customerRmas, setCustomerRmas] = useState<CustomerRmaRequest[]>([]);
  const [supplierBatches, setSupplierBatches] = useState<SupplierRmaBatch[]>([]);
  const [notificationsHistory, setNotificationsHistory] = useState<NotificationLog[]>([]);

  // Modals
  const [showCreateRmaModal, setShowCreateRmaModal] = useState(false);
  const [inspectingRma, setInspectingRma] = useState<CustomerRmaRequest | null>(null);
  const [showCreateBatchModal, setShowCreateBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<SupplierRmaBatch | null>(null);
  const [showSendNotifModal, setShowSendNotifModal] = useState(false);

  // Form states - Create Customer RMA
  const [rmaForm, setRmaForm] = useState({
    serialNumber: '',
    customerName: '',
    customerPhone: '',
    orderId: '',
    reason: 'defective_screen',
    notes: '',
  });

  // Form states - Inspect RMA
  const [inspectForm, setInspectForm] = useState({
    conditionInspected: 'needs_repair',
    actionType: 'refund',
    refundAmountBDT: 0,
    replacementDeviceUnitId: '',
    notes: '',
    sendCustomerAlert: true,
  });

  // Form states - Create Supplier Batch
  const [batchForm, setBatchForm] = useState({
    supplierId: '',
    totalUnits: 1,
    totalClaimValueBDT: 85000,
    creditNoteReference: '',
    shippingAgentId: '',
    awbNumber: '',
  });

  // Form states - Send Notification
  const [notifForm, setNotifForm] = useState({
    recipient: '',
    channel: 'whatsapp' as 'sms' | 'whatsapp' | 'email',
    templateCode: 'custom',
    title: '',
    content: '',
    referenceType: 'rma',
    referenceId: '',
  });

  // Live data fetch
  const fetchLiveData = useCallback(async () => {
    setIsSyncing(true);
    try {
      const [reqRes, batchRes, notifRes] = await Promise.allSettled([
        AdminApi.getCustomerRmaRequests(),
        AdminApi.getSupplierRmaBatches(),
        AdminApi.getNotificationsHistory(),
      ]);

      if (reqRes.status === 'fulfilled' && Array.isArray(reqRes.value)) {
        setCustomerRmas(reqRes.value);
      } else if (initialRmaRecords.length > 0) {
        // Fallback mapping from initialRmaRecords
        setCustomerRmas(
          initialRmaRecords.map((r, idx) => ({
            id: r.id || `rma_${idx}`,
            rmaNumber: r.rmaNo || `RMA-2026-${1000 + idx}`,
            serialNumber: r.imei,
            customerName: r.customerName || 'Customer Client',
            customerPhone: '+880 1711 002233',
            reason: r.defectReason || 'Hardware defect',
            conditionInspected: 'needs_repair',
            status: r.status === 'Refund/Credit Settled' ? 'refunded' : 'received_in_lab',
            actionType: 'refund',
            refundAmountBDT: r.creditNoteBDT || 0,
            notes: `${r.model} - ${r.defectReason}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }))
        );
      }

      if (batchRes.status === 'fulfilled' && Array.isArray(batchRes.value)) {
        setSupplierBatches(batchRes.value);
      }

      if (notifRes.status === 'fulfilled' && Array.isArray(notifRes.value)) {
        setNotificationsHistory(notifRes.value);
      }
    } catch (err: any) {
      console.warn('RMA live sync notice:', err?.message);
    } finally {
      setIsSyncing(false);
    }
  }, [initialRmaRecords]);

  useEffect(() => {
    fetchLiveData();
  }, [fetchLiveData]);

  // Quick statistics
  const kpis = useMemo(() => {
    const activeRequests = customerRmas.filter(
      (r) => r.status === 'received_in_lab' || r.status === 'approved'
    ).length;

    const totalRefundsBDT = customerRmas
      .filter((r) => r.status === 'refunded')
      .reduce((sum, r) => sum + (Number(r.refundAmountBDT) || 0), 0);

    const activeSupplierBatches = supplierBatches.filter(
      (b) => b.status === 'preparing' || b.status === 'dispatched'
    ).length;

    const totalNotifications = notificationsHistory.length;

    return {
      activeRequests,
      totalRefundsBDT,
      activeSupplierBatches,
      totalNotifications,
    };
  }, [customerRmas, supplierBatches, notificationsHistory]);

  // Filtered customer RMAs
  const filteredCustomerRmas = useMemo(() => {
    return customerRmas.filter((r) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        r.rmaNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        r.serialNumber.toLowerCase().includes(q) ||
        (r.reason && r.reason.toLowerCase().includes(q));

      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [customerRmas, searchQuery, statusFilter]);

  // Filtered Notifications
  const filteredNotifications = useMemo(() => {
    return notificationsHistory.filter((n) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        n.recipient.toLowerCase().includes(q) ||
        (n.title && n.title.toLowerCase().includes(q)) ||
        (n.content && n.content.toLowerCase().includes(q)) ||
        (n.referenceId && n.referenceId.toLowerCase().includes(q));

      const matchesChannel = channelFilter === 'all' || n.channel.toLowerCase() === channelFilter.toLowerCase();
      return matchesSearch && matchesChannel;
    });
  }, [notificationsHistory, searchQuery, channelFilter]);

  // Handle Create Customer RMA
  const handleCreateCustomerRma = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmaForm.serialNumber || !rmaForm.customerName || !rmaForm.customerPhone) {
      showToast('Please enter Serial Number/IMEI, Customer Name and Phone Number');
      return;
    }

    try {
      const res = await AdminApi.createCustomerRma({
        serialNumber: rmaForm.serialNumber.trim(),
        customerName: rmaForm.customerName.trim(),
        customerPhone: rmaForm.customerPhone.trim(),
        orderId: rmaForm.orderId.trim() || undefined,
        reason: rmaForm.reason,
        notes: rmaForm.notes.trim() || undefined,
      });

      showToast(`RMA Return #${res.rmaNumber || 'Created'} successfully registered in Lab`);
      setShowCreateRmaModal(false);
      setRmaForm({
        serialNumber: '',
        customerName: '',
        customerPhone: '',
        orderId: '',
        reason: 'defective_screen',
        notes: '',
      });
      fetchLiveData();
    } catch (err: any) {
      showToast(`Failed to create RMA: ${err.message || 'Unknown error'}`);
    }
  };

  // Handle Inspect RMA
  const handleInspectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingRma) return;

    try {
      await AdminApi.inspectCustomerRma(inspectingRma.id, {
        conditionInspected: inspectForm.conditionInspected,
        actionType: inspectForm.actionType,
        refundAmountBDT: inspectForm.actionType === 'refund' ? Number(inspectForm.refundAmountBDT) : 0,
        replacementDeviceUnitId:
          inspectForm.actionType === 'replacement' ? inspectForm.replacementDeviceUnitId : undefined,
        notes: inspectForm.notes,
      });

      // Automated alert dispatch
      if (inspectForm.sendCustomerAlert && inspectingRma.customerPhone) {
        const actionLabel =
          inspectForm.actionType === 'refund'
            ? `approved for full refund of ৳${(Number(inspectForm.refundAmountBDT) || 0).toLocaleString('en-IN')}`
            : inspectForm.actionType === 'replacement'
            ? 'approved for 1-to-1 Device Replacement'
            : 'received for warranty repair';

        await AdminApi.sendNotification({
          recipient: inspectingRma.customerPhone,
          channel: 'whatsapp',
          templateCode: 'rma_status_update',
          title: `Reneoo RMA ${inspectingRma.rmaNumber} Lab Inspection Update`,
          content: `Hello ${inspectingRma.customerName}, your returned device (Serial: ${inspectingRma.serialNumber}) has been inspected and ${actionLabel}. Diagnostic: ${inspectForm.conditionInspected}. Thank you for choosing Reneoo.`,
          referenceType: 'rma',
          referenceId: inspectingRma.rmaNumber,
        }).catch(() => {});
      }

      showToast(`RMA #${inspectingRma.rmaNumber} inspection completed and resolved (${inspectForm.actionType})`);
      setInspectingRma(null);
      fetchLiveData();
    } catch (err: any) {
      showToast(`Failed to record RMA inspection: ${err.message || 'Unknown error'}`);
    }
  };

  // Handle Create Supplier Batch
  const handleCreateSupplierBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchForm.supplierId) {
      showToast('Please select a supplier destination');
      return;
    }

    try {
      const res = await AdminApi.createSupplierRmaBatch({
        supplierId: batchForm.supplierId,
        totalUnits: Number(batchForm.totalUnits) || 1,
        totalClaimValueBDT: Number(batchForm.totalClaimValueBDT) || 0,
        creditNoteReference: batchForm.creditNoteReference || undefined,
        shippingAgentId: batchForm.shippingAgentId || undefined,
        awbNumber: batchForm.awbNumber || undefined,
      });

      showToast(`Supplier Defective Batch #${res.batch?.batchNumber || 'Created'} prepared for dispatch`);
      setShowCreateBatchModal(false);
      setBatchForm({
        supplierId: '',
        totalUnits: 1,
        totalClaimValueBDT: 85000,
        creditNoteReference: '',
        shippingAgentId: '',
        awbNumber: '',
      });
      fetchLiveData();
    } catch (err: any) {
      showToast(`Failed to create supplier batch: ${err.message || 'Unknown error'}`);
    }
  };

  // Handle Update Supplier Batch
  const handleUpdateBatchStatus = async (batchId: string, newStatus: string, awb?: string, cn?: string) => {
    try {
      await AdminApi.updateSupplierRmaBatch(batchId, {
        status: newStatus,
        awbNumber: awb,
        creditNoteReference: cn,
      });
      showToast(`Supplier Batch updated to status: ${newStatus}`);
      setEditingBatch(null);
      fetchLiveData();
    } catch (err: any) {
      showToast(`Failed to update batch: ${err.message || 'Unknown error'}`);
    }
  };

  // Handle Send Direct Notification
  const handleSendNotificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifForm.recipient || !notifForm.content) {
      showToast('Please enter recipient and notification message');
      return;
    }

    try {
      await AdminApi.sendNotification({
        recipient: notifForm.recipient.trim(),
        channel: notifForm.channel,
        templateCode: notifForm.templateCode,
        title: notifForm.title.trim() || undefined,
        content: notifForm.content.trim(),
        referenceType: notifForm.referenceType || undefined,
        referenceId: notifForm.referenceId || undefined,
      });

      showToast(`Notification successfully sent via ${notifForm.channel.toUpperCase()}`);
      setShowSendNotifModal(false);
      setNotifForm({
        recipient: '',
        channel: 'whatsapp',
        templateCode: 'custom',
        title: '',
        content: '',
        referenceType: 'rma',
        referenceId: '',
      });
      fetchLiveData();
    } catch (err: any) {
      showToast(`Failed to send alert: ${err.message || 'Unknown error'}`);
    }
  };

  // Print Official RMA Job Sheet / Return Slip
  const handlePrintRmaSlip = (rma: CustomerRmaRequest) => {
    const formattedDate = new Date(rma.createdAt).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const slipHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>RMA Job Sheet - ${escapeHtmlText(rma.rmaNumber)}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; margin: 0; padding: 28px; color: #0f172a; line-height: 1.5; font-size: 13px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0284c7; padding-bottom: 18px; margin-bottom: 22px; }
          .logo { height: 42px; object-fit: contain; }
          .title-block { text-align: right; }
          .title-block h1 { margin: 0; font-size: 22px; color: #0c4a6e; font-weight: 800; letter-spacing: -0.5px; }
          .title-block p { margin: 3px 0 0; color: #64748b; font-size: 12px; }
          .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 11px; text-transform: uppercase; background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 22px; }
          .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; }
          .box-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
          .detail-row { display: flex; justify-content: space-between; margin-bottom: 6px; }
          .detail-label { color: #64748b; font-weight: 500; }
          .detail-value { font-weight: 700; color: #0f172a; text-align: right; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 22px; }
          th { background: #0c4a6e; color: #ffffff; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
          td { border: 1px solid #e2e8f0; padding: 10px 12px; font-size: 12px; }
          .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 40px; padding-top: 20px; }
          .sig-line { border-top: 1px dashed #94a3b8; text-align: center; padding-top: 6px; font-size: 11px; color: #475569; font-weight: 600; }
          .barcode { font-family: monospace; font-size: 14px; letter-spacing: 4px; font-weight: 800; text-align: center; padding: 8px; background: #f1f5f9; border: 1px dashed #cbd5e1; border-radius: 6px; margin: 16px 0; }
          .footer { font-size: 10px; color: #94a3b8; text-align: center; margin-top: 30px; border-top: 1px solid #f1f5f9; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <img src="${RENEOO_LOGO_DATA_URI}" class="logo" alt="Reneoo Care Lab" />
            <div style="margin-top: 6px; color: #475569; font-size: 11px;">
              <strong>Reneoo Care Lab & Diagnostic Center</strong><br />
              Level 4, Plot 18, Tejgaon I/A, Dhaka-1208<br />
              Hotline: +880 9610 882200 | care@reneoo.com
            </div>
          </div>
          <div class="title-block">
            <h1>RMA RETURN & JOB SHEET</h1>
            <p>RMA Reference: <strong>${escapeHtmlText(rma.rmaNumber)}</strong></p>
            <p>Date Received: ${formattedDate}</p>
            <div style="margin-top: 6px;">
              <span class="badge">${escapeHtmlText(rma.status.replace(/_/g, ' '))}</span>
            </div>
          </div>
        </div>

        <div class="barcode">
          * ${escapeHtmlText(rma.rmaNumber)} *
        </div>

        <div class="grid-2">
          <div class="box">
            <div class="box-title">Customer Contact Details</div>
            <div class="detail-row"><span class="detail-label">Client Name:</span> <span class="detail-value">${escapeHtmlText(rma.customerName)}</span></div>
            <div class="detail-row"><span class="detail-label">Contact Phone:</span> <span class="detail-value">${escapeHtmlText(rma.customerPhone)}</span></div>
            <div class="detail-row"><span class="detail-label">Original Order:</span> <span class="detail-value">${escapeHtmlText(rma.orderId || 'Retail / Walk-in')}</span></div>
            <div class="detail-row"><span class="detail-label">Service Type:</span> <span class="detail-value">Care Lab Hardware Warranty</span></div>
          </div>

          <div class="box">
            <div class="box-title">Inspected Device Specs</div>
            <div class="detail-row"><span class="detail-label">Device Serial / IMEI:</span> <span class="detail-value" style="font-family: monospace;">${escapeHtmlText(rma.serialNumber)}</span></div>
            <div class="detail-row"><span class="detail-label">Reported Issue:</span> <span class="detail-value">${escapeHtmlText(rma.reason.replace(/_/g, ' '))}</span></div>
            <div class="detail-row"><span class="detail-label">Lab Condition:</span> <span class="detail-value">${escapeHtmlText(rma.conditionInspected || 'Pending Diagnostic')}</span></div>
            <div class="detail-row"><span class="detail-label">Resolution Action:</span> <span class="detail-value">${escapeHtmlText(rma.actionType || 'Inspection')}</span></div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Diagnostic Assessment</th>
              <th>Resolution Determination</th>
              <th>Financial Settlement</th>
              <th>GL Auto-Posting Ref</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>${escapeHtmlText(rma.reason.replace(/_/g, ' '))}</strong><br />
                <span style="color: #64748b; font-size: 11px;">${escapeHtmlText(rma.notes || 'Lab diagnostic check performed under warranty inspection protocol.')}</span>
              </td>
              <td>
                <strong style="color: #0369a1; text-transform: uppercase;">${escapeHtmlText(rma.actionType || 'Pending')}</strong><br />
                <span style="color: #64748b; font-size: 11px;">Condition: ${escapeHtmlText(rma.conditionInspected || 'Standard inspection')}</span>
              </td>
              <td>
                <strong style="font-size: 14px; color: #0f172a;">৳${(Number(rma.refundAmountBDT) || 0).toLocaleString('en-IN')}</strong><br />
                <span style="color: #059669; font-size: 10px; font-weight: 700;">${rma.actionType === 'refund' ? 'Refund Approved' : 'Warranty Coverage'}</span>
              </td>
              <td style="font-family: monospace; font-size: 11px; color: #475569;">
                ${escapeHtmlText(rma.journalEntryId || 'JE-PENDING-POST')}
              </td>
            </tr>
          </tbody>
        </table>

        <div style="background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 12px; margin-bottom: 20px;">
          <strong style="color: #b45309; font-size: 11px; text-transform: uppercase;">Customer Warranty & Return Policy Terms:</strong>
          <p style="margin: 4px 0 0; color: #78350f; font-size: 11px;">
            1. All Reneoo certified returned units undergo 42-point hardware telemetry verification.<br />
            2. Replacements are provided with identical Grade A+ OEM certified hardware and warranty rollover.<br />
            3. Refunds are disbursed to original payment mode or store credit within standard banking turnaround.
          </p>
        </div>

        <div class="signatures">
          <div>
            <div class="sig-line">Customer Acceptance Signature</div>
          </div>
          <div>
            <div class="sig-line">Authorized Care Lab Engineer Signature</div>
          </div>
        </div>

        <div class="footer">
          Reneoo Care Lab RMA Portal • Generated on ${new Date().toLocaleString()} • Official ERP Verification Copy
        </div>
      </body>
      </html>
    `;

    printHtmlDocument(slipHtml, (err) => showToast(err));
  };

  // Print Supplier Batch Cargo Manifest
  const handlePrintSupplierManifest = (batch: SupplierRmaBatch) => {
    const formattedDate = new Date(batch.createdAt).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const manifestHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Overseas Defective Cargo Manifest - ${escapeHtmlText(batch.batchNumber)}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; margin: 0; padding: 28px; color: #0f172a; line-height: 1.5; font-size: 13px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0284c7; padding-bottom: 18px; margin-bottom: 22px; }
          .logo { height: 42px; object-fit: contain; }
          .title-block { text-align: right; }
          .title-block h1 { margin: 0; font-size: 20px; color: #0c4a6e; font-weight: 800; }
          .title-block p { margin: 3px 0 0; color: #64748b; font-size: 12px; }
          .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 11px; text-transform: uppercase; background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }
          .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 20px; }
          .box-title { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #475569; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
          .detail-row { display: flex; justify-content: space-between; margin-bottom: 6px; }
          .detail-label { color: #64748b; font-weight: 500; }
          .detail-value { font-weight: 700; color: #0f172a; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 22px; }
          th { background: #0c4a6e; color: #ffffff; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; }
          td { border: 1px solid #e2e8f0; padding: 10px 12px; font-size: 12px; }
          .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 40px; padding-top: 20px; }
          .sig-line { border-top: 1px dashed #94a3b8; text-align: center; padding-top: 6px; font-size: 11px; color: #475569; font-weight: 600; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <img src="${RENEOO_LOGO_DATA_URI}" class="logo" alt="Reneoo Logistics" />
            <div style="margin-top: 6px; color: #475569; font-size: 11px;">
              <strong>Reneoo Global Reverse Logistics Hub</strong><br />
              Plot 18, Tejgaon I/A, Dhaka-1208, Bangladesh<br />
              Bonded Cargo Clearance License: C-99120
            </div>
          </div>
          <div class="title-block">
            <h1>SUPPLIER REVERSE CARGO MANIFEST</h1>
            <p>Batch Ref: <strong>${escapeHtmlText(batch.batchNumber)}</strong></p>
            <p>Date Dispatched: ${formattedDate}</p>
            <div style="margin-top: 6px;">
              <span class="badge">${escapeHtmlText(batch.status.toUpperCase())}</span>
            </div>
          </div>
        </div>

        <div class="box">
          <div class="box-title">Reverse Consignment Details</div>
          <div class="grid-2">
            <div>
              <div class="detail-row"><span class="detail-label">Overseas Supplier:</span> <span class="detail-value">${escapeHtmlText(batch.supplierName || 'Global Supplier')}</span></div>
              <div class="detail-row"><span class="detail-label">Supplier ID:</span> <span class="detail-value">${escapeHtmlText(batch.supplierId)}</span></div>
              <div class="detail-row"><span class="detail-label">Debit Claim Value:</span> <span class="detail-value">৳${(Number(batch.totalClaimValueBDT) || 0).toLocaleString('en-IN')} BDT</span></div>
            </div>
            <div>
              <div class="detail-row"><span class="detail-label">Airway Bill (AWB):</span> <span class="detail-value" style="font-family: monospace;">${escapeHtmlText(batch.awbNumber || 'PENDING DISPATCH')}</span></div>
              <div class="detail-row"><span class="detail-label">Credit Note Ref:</span> <span class="detail-value">${escapeHtmlText(batch.creditNoteReference || 'PENDING SETTLEMENT')}</span></div>
              <div class="detail-row"><span class="detail-label">Total Defective Units:</span> <span class="detail-value">${batch.totalUnits} Units</span></div>
            </div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Manifest Item</th>
              <th>Consignment Breakdown</th>
              <th>Defect Category</th>
              <th>Customs Tariff Code</th>
              <th>Total Claim (BDT)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Defective Certified Hardware Batch</td>
              <td>${batch.totalUnits} Units (OEM Grade Returns)</td>
              <td>Display Flickering / Logic Board Faults</td>
              <td>8517.13.00 (Smartphones / Laptops)</td>
              <td><strong>৳${(Number(batch.totalClaimValueBDT) || 0).toLocaleString('en-IN')}</strong></td>
            </tr>
          </tbody>
        </table>

        <div class="signatures">
          <div>
            <div class="sig-line">Customs Clearing Agent / Freight Forwarder</div>
          </div>
          <div>
            <div class="sig-line">Reneoo Warehouse & Supply Chain Manager</div>
          </div>
        </div>
      </body>
      </html>
    `;

    printHtmlDocument(manifestHtml, (err) => showToast(err));
  };

  return (
    <div className="space-y-6">
      {/* HEADER: TITLE & GLOBAL ACTION BUTTONS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <RotateCcw className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              RMA Returns & Multi-Channel Notifications
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowCreateRmaModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#0c4a6e] text-white rounded-2xl text-xs sm:text-sm font-bold shadow-md shadow-sky-600/20 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Initiate Customer Return</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateBatchModal(true)}
            className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200/90 text-[#0c4a6e] rounded-2xl text-xs sm:text-sm font-bold shadow-xs flex items-center gap-2 transition-all cursor-pointer"
          >
            <Truck className="w-4 h-4 text-sky-600" />
            <span>Dispatch Supplier Batch</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNotifForm({
                recipient: '',
                channel: 'whatsapp',
                templateCode: 'custom',
                title: 'Reneoo Customer Notification',
                content: '',
                referenceType: 'general',
                referenceId: '',
              });
              setShowSendNotifModal(true);
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs sm:text-sm font-bold shadow-xs flex items-center gap-2 transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Send Alert</span>
          </button>

          <button
            type="button"
            onClick={fetchLiveData}
            disabled={isSyncing}
            className="p-2.5 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:text-sky-600 hover:bg-slate-50 transition-colors shadow-xs"
            title="Refresh Live RMA & Gateway"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-sky-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* 4 KPI METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* KPI 1 */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pending Returns
            </span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600 border border-amber-200/60">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block">
              {kpis.activeRequests} Units
            </span>
            <span className="text-xs text-amber-600 font-semibold mt-0.5 block">
              In Lab Diagnostics
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Settled Refunds
            </span>
            <div className="p-2 bg-sky-50 rounded-xl text-sky-600 border border-sky-200/60">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-[#0c4a6e] block">
              ৳{(kpis.totalRefundsBDT / 100000).toFixed(1)}L
            </span>
            <span className="text-xs text-slate-500 font-semibold mt-0.5 block">
              ৳{kpis.totalRefundsBDT.toLocaleString('en-IN')} Auto-Posted
            </span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Supplier Defective Batches
            </span>
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600 border border-indigo-200/60">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-indigo-950 block">
              {kpis.activeSupplierBatches} Batches
            </span>
            <span className="text-xs text-indigo-600 font-semibold mt-0.5 block">
              Dubai / HK Overseas Claims
            </span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Multi-Channel Alerts
            </span>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600 border border-emerald-200/60">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-emerald-600 block">
              {kpis.totalNotifications} Sent
            </span>
            <span className="text-xs text-emerald-600 font-semibold mt-0.5 block">
              WhatsApp & SMS Gateway
            </span>
          </div>
        </div>
      </div>

      {/* SUB-TABS NAVIGATION */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3.5">
        <button
          type="button"
          onClick={() => {
            setSubTab('customer_rma');
            setSearchQuery('');
          }}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'customer_rma'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Customer Return Claims ({customerRmas.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('supplier_rma');
            setSearchQuery('');
          }}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'supplier_rma'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Supplier Reverse Logistics ({supplierBatches.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('notifications');
            setSearchQuery('');
          }}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'notifications'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Notification Logs ({notificationsHistory.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('forecasting')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'forecasting'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Demand & Restock Forecast</span>
        </button>
      </div>

      {/* SUB-TAB 1: CUSTOMER RETURN CLAIMS (RMAS) */}
      {subTab === 'customer_rma' && (
        <div className="space-y-4">
          {/* SEARCH & STATUS FILTER */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search RMA #, customer, IMEI, defect..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:border-sky-500 shadow-xs"
              />
            </div>

            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              {['all', 'received_in_lab', 'approved', 'refunded', 'replaced', 'rejected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#0c4a6e] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* CUSTOMER RMA DATA TABLE */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                    <th className="py-3.5 px-4">RMA Number</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Device IMEI / Serial</th>
                    <th className="py-3.5 px-4">Defect Reason</th>
                    <th className="py-3.5 px-4">Resolution</th>
                    <th className="py-3.5 px-4">Settlement BDT</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCustomerRmas.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <RotateCcw className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-semibold text-slate-700">No RMA return claims found</p>
                        <p className="text-xs text-slate-400 mt-1">
                          Click &quot;+ Initiate Customer Return&quot; to log a new warranty claim.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredCustomerRmas.map((rma) => {
                      const formattedDate = new Date(rma.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      });

                      return (
                        <tr key={rma.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-[#0c4a6e]">
                            <div className="flex items-center gap-1.5">
                              <span>{rma.rmaNumber}</span>
                            </div>
                            <span className="block text-xs font-normal text-slate-500 mt-0.5">
                              {formattedDate}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-slate-900 block">{rma.customerName}</span>
                            <span className="text-xs text-slate-500">{rma.customerPhone}</span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              {rma.serialNumber}
                            </span>
                            {rma.orderId && (
                              <span className="block text-[11px] text-slate-500 mt-1">
                                Order: {rma.orderId}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 max-w-xs">
                            <span className="font-semibold text-slate-800 capitalize block">
                              {rma.reason.replace(/_/g, ' ')}
                            </span>
                            {rma.notes && (
                              <span className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                                {rma.notes}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-slate-900 capitalize block">
                              {rma.actionType || 'Pending'}
                            </span>
                            <span className="text-xs text-slate-500 capitalize">
                              {rma.conditionInspected ? rma.conditionInspected.replace(/_/g, ' ') : 'Uninspected'}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-extrabold text-[#0c4a6e] text-base">
                              ৳{(Number(rma.refundAmountBDT) || 0).toLocaleString('en-IN')}
                            </span>
                            {rma.journalEntryId && (
                              <span className="block text-[10px] text-emerald-600 font-mono font-bold">
                                GL #{rma.journalEntryId.slice(0, 10)}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold border capitalize inline-block ${
                                rma.status === 'refunded' || rma.status === 'replaced'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : rma.status === 'received_in_lab'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : rma.status === 'approved'
                                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {rma.status.replace(/_/g, ' ')}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectingRma(rma);
                                  setInspectForm({
                                    conditionInspected: rma.conditionInspected || 'needs_repair',
                                    actionType: rma.actionType || 'refund',
                                    refundAmountBDT: Number(rma.refundAmountBDT) || 0,
                                    replacementDeviceUnitId: rma.replacementDeviceUnitId || '',
                                    notes: rma.notes || '',
                                    sendCustomerAlert: true,
                                  });
                                }}
                                className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl text-xs font-bold border border-sky-200 transition-colors"
                                title="Inspect & Triage Device"
                              >
                                Inspect
                              </button>

                              <button
                                type="button"
                                onClick={() => handlePrintRmaSlip(rma)}
                                className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition-colors"
                                title="Print RMA Job Sheet Slip"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setNotifForm({
                                    recipient: rma.customerPhone,
                                    channel: 'whatsapp',
                                    templateCode: 'rma_status_update',
                                    title: `Reneoo RMA ${rma.rmaNumber} Status Update`,
                                    content: `Dear ${rma.customerName}, your RMA request ${rma.rmaNumber} for device ${rma.serialNumber} is currently ${rma.status.replace(/_/g, ' ')}. Thank you for choosing Reneoo.`,
                                    referenceType: 'rma',
                                    referenceId: rma.rmaNumber,
                                  });
                                  setShowSendNotifModal(true);
                                }}
                                className="p-1.5 bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 rounded-xl border border-slate-200 transition-colors"
                                title="Send WhatsApp/SMS Update"
                              >
                                <Send className="w-3.5 h-3.5" />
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
        </div>
      )}

      {/* SUB-TAB 2: SUPPLIER REVERSE LOGISTICS BATCHES */}
      {subTab === 'supplier_rma' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Batch #, supplier, AWB, credit note..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:border-sky-500 shadow-xs"
              />
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                    <th className="py-3.5 px-4">Batch Number</th>
                    <th className="py-3.5 px-4">Overseas Supplier</th>
                    <th className="py-3.5 px-4">Defective Units</th>
                    <th className="py-3.5 px-4">Total Claim Value</th>
                    <th className="py-3.5 px-4">Airway Bill (AWB)</th>
                    <th className="py-3.5 px-4">Credit Note Ref</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {supplierBatches.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <Truck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-semibold text-slate-700">No overseas supplier RMA batches found</p>
                        <p className="text-xs text-slate-400 mt-1">
                          Click &quot;+ Dispatch Supplier Batch&quot; to aggregate defective stock for overseas warranty claim.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    supplierBatches.map((batch) => {
                      const formattedDate = new Date(batch.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      });

                      return (
                        <tr key={batch.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-[#0c4a6e]">
                            <span>{batch.batchNumber}</span>
                            <span className="block text-xs font-normal text-slate-500 mt-0.5">
                              {formattedDate}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-semibold text-slate-900">
                            {batch.supplierName || 'Apex Overseas Dubai'}
                          </td>

                          <td className="py-3.5 px-4 font-bold text-slate-800">
                            {batch.totalUnits} Units
                          </td>

                          <td className="py-3.5 px-4 font-extrabold text-[#0c4a6e] text-base">
                            ৳{(Number(batch.totalClaimValueBDT) || 0).toLocaleString('en-IN')}
                          </td>

                          <td className="py-3.5 px-4">
                            {batch.awbNumber ? (
                              <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                {batch.awbNumber}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Pending Cargo Dispatch</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            {batch.creditNoteReference ? (
                              <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                {batch.creditNoteReference}
                              </span>
                            ) : (
                              <span className="text-xs text-amber-600 font-medium">Awaiting Credit Note</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold border capitalize inline-block ${
                                batch.status === 'resolved'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : batch.status === 'dispatched'
                                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {batch.status.replace(/_/g, ' ')}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingBatch(batch)}
                                className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl text-xs font-bold border border-sky-200 transition-colors"
                              >
                                Update Status
                              </button>

                              <button
                                type="button"
                                onClick={() => handlePrintSupplierManifest(batch)}
                                className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition-colors"
                                title="Print Cargo Export Manifest"
                              >
                                <Printer className="w-3.5 h-3.5" />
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
        </div>
      )}

      {/* SUB-TAB 3: MULTI-CHANNEL NOTIFICATIONS LOG */}
      {subTab === 'notifications' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search recipient, message, ref ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:border-sky-500 shadow-xs"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {['all', 'whatsapp', 'sms', 'email'].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannelFilter(ch)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                    channelFilter === ch
                      ? 'bg-[#0c4a6e] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                    <th className="py-3.5 px-4">Recipient</th>
                    <th className="py-3.5 px-4">Channel</th>
                    <th className="py-3.5 px-4">Title & Message Body</th>
                    <th className="py-3.5 px-4">Reference</th>
                    <th className="py-3.5 px-4">Sent Time</th>
                    <th className="py-3.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredNotifications.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-semibold text-slate-700">No notification dispatch records found</p>
                      </td>
                    </tr>
                  ) : (
                    filteredNotifications.map((n) => {
                      const formattedTime = new Date(n.sentAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      const formattedDate = new Date(n.sentAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      });

                      return (
                        <tr key={n.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-[#0c4a6e]">
                            {n.recipient}
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold border uppercase inline-flex items-center gap-1 ${
                                n.channel === 'whatsapp'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : n.channel === 'sms'
                                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              }`}
                            >
                              {n.channel === 'whatsapp' && <MessageSquare className="w-3 h-3" />}
                              {n.channel === 'sms' && <Smartphone className="w-3 h-3" />}
                              {n.channel === 'email' && <Mail className="w-3 h-3" />}
                              <span>{n.channel}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4 max-w-md">
                            {n.title && <span className="font-semibold text-slate-900 block">{n.title}</span>}
                            <span className="text-xs text-slate-600 font-medium block mt-0.5 line-clamp-2">
                              {n.content}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-xs font-mono text-slate-500">
                            {n.referenceId || 'N/A'}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-slate-500">
                            <span>{formattedDate}</span>
                            <span className="block text-[11px] text-slate-400">{formattedTime}</span>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              <span className="capitalize">{n.status}</span>
                            </span>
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
      )}

      {/* SUB-TAB 4: DEMAND FORECASTING & RE-ORDER */}
      {subTab === 'forecasting' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-base">
              Predictive Replacement & Restock Matrix
            </h3>
            <span className="text-xs font-bold text-sky-700 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
              Active Stock & RMA Telemetry
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <span className="font-extrabold text-slate-900 block text-sm">iPhone 15 Pro (128GB/256GB)</span>
              <p className="text-slate-600">Projected Monthly Sales Demand: <strong>65 units</strong></p>
              <p className="text-slate-600">Current In-Stock + RMA Replacements: <strong>44 units</strong></p>
              <div className="pt-2">
                <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  Recommended PO: 25 Units from Apex Dubai
                </span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <span className="font-extrabold text-slate-900 block text-sm">MacBook Air M2 (8/256)</span>
              <p className="text-slate-600">Projected Monthly Sales Demand: <strong>30 units</strong></p>
              <p className="text-slate-600">Current In-Stock + RMA Replacements: <strong>26 units</strong></p>
              <div className="pt-2">
                <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Stock Healthy (3.5 Weeks Run Rate)
                </span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <span className="font-extrabold text-slate-900 block text-sm">iPhone 13 (128GB)</span>
              <p className="text-slate-600">Projected Monthly Sales Demand: <strong>80 units</strong></p>
              <p className="text-slate-600">Current In-Stock + RMA Replacements: <strong>55 units</strong></p>
              <div className="pt-2">
                <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  Recommended PO: 30 Units from Manhattan
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: INITIATE CUSTOMER RMA */}
      {showCreateRmaModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-50 rounded-xl text-sky-600">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-lg">Initiate Customer RMA Return</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateRmaModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomerRma} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Device Serial Number or IMEI <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FK9X72LM441 or DK4920AM881"
                  value={rmaForm.serialNumber}
                  onChange={(e) => setRmaForm({ ...rmaForm, serialNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Customer Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tanvir Hasan"
                    value={rmaForm.customerName}
                    onChange={(e) => setRmaForm({ ...rmaForm, customerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Customer Mobile (+880) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="01711223344"
                    value={rmaForm.customerPhone}
                    onChange={(e) => setRmaForm({ ...rmaForm, customerPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Original Order ID (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. RN-1002"
                    value={rmaForm.orderId}
                    onChange={(e) => setRmaForm({ ...rmaForm, orderId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Defect Category</label>
                  <select
                    value={rmaForm.reason}
                    onChange={(e) => setRmaForm({ ...rmaForm, reason: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                  >
                    <option value="defective_screen">Defective Screen / Flickering</option>
                    <option value="battery_fault">Battery Cell Degradation</option>
                    <option value="dead_pixel">Dead Pixels / True Tone Fault</option>
                    <option value="buyer_remorse">Customer Satisfaction Policy (7-Day)</option>
                    <option value="wrong_item">Incorrect Configuration / Spec</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Diagnostic Notes & Customer Remarks</label>
                <textarea
                  rows={2}
                  placeholder="Describe observed physical condition, screen flicker frequency, or lab triage symptoms..."
                  value={rmaForm.notes}
                  onChange={(e) => setRmaForm({ ...rmaForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateRmaModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Register Return in Lab
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: INSPECT & TRIAGE CUSTOMER RMA */}
      {inspectingRma && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-50 rounded-xl text-sky-600">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">Care Lab Triage & Inspection</h3>
                  <span className="text-xs font-mono font-bold text-sky-600">
                    {inspectingRma.rmaNumber} • Serial: {inspectingRma.serialNumber}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingRma(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInspectSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-bold text-slate-900">{inspectingRma.customerName} ({inspectingRma.customerPhone})</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-500">Reported Issue:</span>
                  <span className="font-bold text-rose-600 capitalize">{inspectingRma.reason.replace(/_/g, ' ')}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Inspected Condition <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={inspectForm.conditionInspected}
                    onChange={(e) => setInspectForm({ ...inspectForm, conditionInspected: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                  >
                    <option value="needs_repair">Needs Lab Repair</option>
                    <option value="resellable">Resellable (Grade A Stock Return)</option>
                    <option value="supplier_return_only">Supplier Defective Return Only</option>
                    <option value="scrap">Scrap / Salvage Parts</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Resolution Action <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={inspectForm.actionType}
                    onChange={(e) => setInspectForm({ ...inspectForm, actionType: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                  >
                    <option value="refund">Issue Customer Refund (Auto-Post GL)</option>
                    <option value="replacement">1-to-1 Device Replacement</option>
                    <option value="repair">Warranty Lab Repair</option>
                  </select>
                </div>
              </div>

              {inspectForm.actionType === 'refund' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Refund Payout Amount (BDT) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={inspectForm.refundAmountBDT || ''}
                    onChange={(e) => setInspectForm({ ...inspectForm, refundAmountBDT: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                    placeholder="e.g. 112000"
                  />
                  <span className="text-[11px] text-emerald-600 font-medium block mt-1">
                    ✓ Automatically reverses sales revenue & credits commercial bank in double-entry GL ledger.
                  </span>
                </div>
              )}

              {inspectForm.actionType === 'replacement' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Assign Replacement Device Unit
                  </label>
                  <select
                    value={inspectForm.replacementDeviceUnitId}
                    onChange={(e) => setInspectForm({ ...inspectForm, replacementDeviceUnitId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:outline-none focus:border-sky-500"
                  >
                    <option value="">Select in-stock replacement unit...</option>
                    {devices
                      .filter((d) => d.status === 'in_stock')
                      .slice(0, 15)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.model} ({d.imei}) - Grade {d.grade}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Lab Engineer Findings</label>
                <textarea
                  rows={2}
                  placeholder="Record optical sensor readings, battery cycle count, or cosmetic verification..."
                  value={inspectForm.notes}
                  onChange={(e) => setInspectForm({ ...inspectForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="sendNotifCheck"
                  checked={inspectForm.sendCustomerAlert}
                  onChange={(e) => setInspectForm({ ...inspectForm, sendCustomerAlert: e.target.checked })}
                  className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                />
                <label htmlFor="sendNotifCheck" className="text-slate-700 font-semibold cursor-pointer">
                  Send automated WhatsApp alert to customer upon inspection sign-off
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setInspectingRma(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Sign Off Inspection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CREATE SUPPLIER REVERSE LOGISTICS BATCH */}
      {showCreateBatchModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-50 rounded-xl text-sky-600">
                  <Truck className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-lg">Prepare Supplier Defective Batch</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateBatchModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSupplierBatch} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Destination Overseas Supplier <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={batchForm.supplierId}
                  onChange={(e) => setBatchForm({ ...batchForm, supplierId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                >
                  <option value="">Select overseas supplier destination...</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.country})
                    </option>
                  ))}
                  {suppliers.length === 0 && (
                    <>
                      <option value="sup_apex_dxb">Global Apex Trading LLC (Dubai, UAE)</option>
                      <option value="sup_hk_distro">HK Refurbished Distro Ltd (Hong Kong)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Total Defective Units <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={batchForm.totalUnits}
                    onChange={(e) => setBatchForm({ ...batchForm, totalUnits: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Total Claim Value (BDT) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={batchForm.totalClaimValueBDT}
                    onChange={(e) => setBatchForm({ ...batchForm, totalClaimValueBDT: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Airway Bill / Tracking (AWB)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. EK-772910-DXB"
                    value={batchForm.awbNumber}
                    onChange={(e) => setBatchForm({ ...batchForm, awbNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Credit Note Reference
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CN-DXB-2026-009"
                    value={batchForm.creditNoteReference}
                    onChange={(e) => setBatchForm({ ...batchForm, creditNoteReference: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateBatchModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Prepare Consignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: UPDATE SUPPLIER BATCH STATUS */}
      {editingBatch && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-base">
                Update Batch: {editingBatch.batchNumber}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBatch(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-slate-600">Choose action for overseas reverse batch:</p>

              <button
                type="button"
                onClick={() =>
                  handleUpdateBatchStatus(
                    editingBatch.id,
                    'dispatched',
                    editingBatch.awbNumber || 'EK-DISPATCHED-DXB',
                    editingBatch.creditNoteReference || undefined
                  )
                }
                className="w-full py-2.5 px-4 bg-sky-50 hover:bg-sky-100 text-[#0c4a6e] font-bold rounded-xl border border-sky-200 text-left flex items-center justify-between"
              >
                <span>Mark as Dispatched via Air Cargo</span>
                <Truck className="w-4 h-4 text-sky-600" />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleUpdateBatchStatus(
                    editingBatch.id,
                    'resolved',
                    editingBatch.awbNumber || undefined,
                    editingBatch.creditNoteReference || `CN-SETTLED-${Date.now().toString().slice(-4)}`
                  )
                }
                className="w-full py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl border border-emerald-200 text-left flex items-center justify-between"
              >
                <span>Mark as Resolved & Credit Note Settled</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: SEND NOTIFICATION VIA GATEWAY */}
      {showSendNotifModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                  <Send className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-lg">Send Multi-Channel Alert</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSendNotifModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendNotificationSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Channel <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={notifForm.channel}
                    onChange={(e) => setNotifForm({ ...notifForm, channel: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
                  >
                    <option value="whatsapp">Official WhatsApp API</option>
                    <option value="sms">SMS Gateway (BD Masking)</option>
                    <option value="email">Corporate Email</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Recipient <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 01712345678 or client@corp.com"
                    value={notifForm.recipient}
                    onChange={(e) => setNotifForm({ ...notifForm, recipient: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Title (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Reneoo RMA Status Update"
                  value={notifForm.title}
                  onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Message Content <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Type official notification message to be dispatched to customer..."
                  value={notifForm.content}
                  onChange={(e) => setNotifForm({ ...notifForm, content: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSendNotifModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Dispatch Now</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
