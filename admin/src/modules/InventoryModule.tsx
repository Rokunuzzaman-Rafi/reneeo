import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Package,
  Search,
  ArrowLeftRight,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Plus,
  Info,
  ArrowUpRight,
  ArrowRight,
  DollarSign,
  Barcode,
  QrCode,
  Printer,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Sliders,
  Wrench,
  Battery,
  Cpu,
  Layers,
  Eye,
  X,
  Filter,
  Clock,
  Send,
  Calendar,
  Smartphone,
  Sparkles,
  Download,
  AlertTriangle,
  FileText,
  User,
  Hash,
} from 'lucide-react';
import { DeviceIMEI, StockTransfer } from '../types';
import { AdminApi } from '../api';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';

interface Props {
  devices?: DeviceIMEI[];
  transfers?: StockTransfer[];
  onRefreshInventory?: () => Promise<void>;
  onInitiateTransfer?: (t: Partial<StockTransfer>) => void;
  showToast: (msg: string) => void;
}

export function InventoryModule({
  devices: initialDevices = [],
  transfers: initialTransfers = [],
  onRefreshInventory,
  onInitiateTransfer,
  showToast,
}: Props) {
  // Navigation & Sub-Tabs
  const [subTab, setSubTab] = useState<'imei' | 'transfers' | 'locations' | 'audits'>('imei');

  // Ledger & Local State
  const [devicesList, setDevicesList] = useState<DeviceIMEI[]>(initialDevices);
  const [transfersList, setTransfersList] = useState<StockTransfer[]>(initialTransfers);
  const [locationsList, setLocationsList] = useState<any[]>([
    { id: 'loc_hub_dhanmondi', name: 'Reneoo Central Hub & Lab (Dhanmondi)', code: 'HUB-DHANMONDI', type: 'hub', manager: 'Kamrul Ahsan (Operations Lead)', phone: '+880 1711 002233', address: 'House 18, Road 27, Dhanmondi, Dhaka 1209' },
  ]);
  const [summaryData, setSummaryData] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  // Filters & Search
  const [search, setSearch] = useState<string>('');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [gradeFilter, setGradeFilter] = useState<string>('All');

  // Modals
  const [selectedDeviceForInspection, setSelectedDeviceForInspection] = useState<DeviceIMEI | null>(null);
  const [showAddDeviceModal, setShowAddDeviceModal] = useState<boolean>(false);
  const [showTransferModal, setShowTransferModal] = useState<boolean>(false);
  const [showScannerModal, setShowScannerModal] = useState<boolean>(false);
  const [scannerInput, setScannerInput] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusChangingDevice, setStatusChangingDevice] = useState<DeviceIMEI | null>(null);
  const [newStatusValue, setNewStatusValue] = useState<string>('In Service');
  const [statusNotes, setStatusNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form: Single Device Intake
  const [intakeForm, setIntakeForm] = useState({
    productId: 'ip15p',
    modelName: 'iPhone 15 Pro',
    serialNumber: `RN-SN-${Math.floor(1000000 + Math.random() * 9000000)}`,
    imei1: `3589${Math.floor(10000000000 + Math.random() * 90000000000)}`,
    imei2: `3589${Math.floor(10000000000 + Math.random() * 90000000000)}`,
    storage: '256 GB',
    color: 'Natural Titanium',
    grade: 'Pristine A+',
    batteryHealth: 98,
    batteryCycles: 42,
    currentLocationId: 'loc_hub_dhanmondi',
    purchaseCost: 92000,
    freightCost: 2500,
    customsCost: 6500,
    retailPrice: 114000,
    supplierName: 'Global Apex Trading LLC (Dubai)',
    batchNumber: 'SHP-DXB-2026-08',
    qcPassed: true,
    qcNotes: 'Display & chassis pristine OEM. 100% Biometrics & TrueTone passed.',
  });

  // Form: Stock Transfer
  const [transferForm, setTransferForm] = useState({
    fromLocationId: 'loc_hub_dhanmondi',
    toLocationId: 'loc_hub_dhanmondi',
    selectedDeviceIds: [] as string[],
    transferQuantity: 2,
    initiatedBy: 'Tanvir Hasan (Operations Lead)',
    notes: 'Replenishment transfer for flagship display and customer reserve.',
  });

  // Form: Physical Stock Audit
  const [auditLocationId, setAuditLocationId] = useState<string>('loc_hub_dhanmondi');
  const [auditScannedText, setAuditScannedText] = useState<string>('');
  const [auditResult, setAuditResult] = useState<any>(null);

  // Fetch Live Inventory from Backend
  const fetchLiveInventory = useCallback(async () => {
    setIsSyncing(true);
    try {
      const [devicesRes, transfersRes, locationsRes, summaryRes] = await Promise.allSettled([
        AdminApi.getInventoryDevices(),
        AdminApi.getInventoryTransfers(),
        AdminApi.getInventoryLocations(),
        AdminApi.getInventorySummary(),
      ]);

      if (devicesRes.status === 'fulfilled' && Array.isArray(devicesRes.value) && devicesRes.value.length > 0) {
        const mapped: DeviceIMEI[] = devicesRes.value.map((d: any) => ({
          id: d.id,
          imei: d.imei1 || d.imei || d.serialNumber,
          imei2: d.imei2 || null,
          serial: d.serialNumber || d.serial || 'RN-SN-PENDING',
          model: d.modelName || d.model || 'Certified Smartphone',
          productId: d.productId,
          color: d.color || 'Titanium',
          storage: d.storage || '128 GB',
          grade: d.grade || 'Certified Excellent',
          batteryHealth: Number(d.batteryHealth) || 95,
          cycleCount: Number(d.batteryCycles) || 45,
          status: (d.status === 'in_stock' ? 'In Stock' : d.status === 'sold' ? 'Sold' : d.status === 'in_service' ? 'In Service' : d.status === 'in_transit' ? 'In Transit' : d.status),
          currentLocation: d.location?.name || 'Central Warehouse & Logistics Hub',
          currentLocationId: d.currentLocationId,
          supplierId: d.batchNumber || 'SUP-01',
          supplierName: d.supplierName || 'Global Apex Trading LLC',
          purchaseCostBDT: Number(d.purchaseCost) || 90000,
          freightCostBDT: Number(d.freightCost) || 2500,
          customsCostBDT: Number(d.customsCost) || 5000,
          landedCostBDT: Number(d.landedCost) || (Number(d.purchaseCost) || 90000) + 7500,
          sellingPriceBDT: Number(d.retailPrice) || 112000,
          marginBDT: (Number(d.retailPrice) || 112000) - (Number(d.landedCost) || 97500),
          soldToCustomer: d.soldToCustomerId || undefined,
          soldInvoiceNo: d.soldOrderId || undefined,
          soldDate: d.soldAt ? new Date(d.soldAt).toLocaleDateString() : undefined,
          warrantyMonths: d.warrantyMonths || 12,
          warrantyExpiry: d.warrantyExpiry || null,
          qcPassed: d.qcPassed !== false,
          qcNotes: d.qcNotes || null,
          batchNumber: d.batchNumber || null,
          createdAt: d.createdAt,
        }));
        setDevicesList(mapped);
      } else if (initialDevices.length > 0) {
        setDevicesList(initialDevices);
      }

      if (transfersRes.status === 'fulfilled' && Array.isArray(transfersRes.value) && transfersRes.value.length > 0) {
        const mappedTrf: StockTransfer[] = transfersRes.value.map((t: any) => ({
          id: t.id,
          transferNo: t.transferNumber || t.transferNo,
          sourceLocation: t.fromLocation?.name || t.sourceLocation || 'Central Warehouse',
          destLocation: t.toLocation?.name || t.destLocation || 'Dhaka Flagship Hub',
          itemsCount: t.itemsCount || 1,
          initiatedBy: t.initiatedBy || 'Operations Lead',
          initiatedDate: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'Just now',
          status: t.status === 'received' ? 'Received & Verified' : t.status === 'in_transit' ? 'In Transit' : 'Pending Dispatch',
        }));
        setTransfersList(mappedTrf);
      } else if (initialTransfers.length > 0) {
        setTransfersList(initialTransfers);
      }

      if (locationsRes.status === 'fulfilled' && Array.isArray(locationsRes.value) && locationsRes.value.length > 0) {
        setLocationsList(locationsRes.value);
      }

      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        setSummaryData(summaryRes.value);
      }

      setLastSyncedAt(new Date());
    } catch (err: any) {
      console.warn('Live inventory sync error:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [initialDevices, initialTransfers]);

  useEffect(() => {
    fetchLiveInventory();
  }, [fetchLiveInventory]);

  // Copy helper
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast(`Copied to clipboard: ${text}`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Filtered Devices
  const filteredDevices = useMemo(() => {
    return devicesList.filter((d) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        d.imei.toLowerCase().includes(q) ||
        (d.imei2 && d.imei2.toLowerCase().includes(q)) ||
        d.serial.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q) ||
        (d.batchNumber && d.batchNumber.toLowerCase().includes(q)) ||
        (d.supplierName && d.supplierName.toLowerCase().includes(q));

      const matchLoc =
        locationFilter === 'All' ||
        d.currentLocation.toLowerCase().includes(locationFilter.toLowerCase());

      const matchStatus =
        statusFilter === 'All' ||
        d.status.toLowerCase() === statusFilter.toLowerCase();

      const matchGrade =
        gradeFilter === 'All' ||
        d.grade.toLowerCase().includes(gradeFilter.toLowerCase());

      return matchSearch && matchLoc && matchStatus && matchGrade;
    });
  }, [devicesList, search, locationFilter, statusFilter, gradeFilter]);

  // Derived KPI calculations
  const totalInStockCount = useMemo(() => {
    if (summaryData?.inStockUnits !== undefined) return summaryData.inStockUnits;
    return devicesList.filter((d) => d.status === 'In Stock').length;
  }, [devicesList, summaryData]);

  const totalAssetValuationBDT = useMemo(() => {
    if (summaryData?.totalAssetCostBDT) return summaryData.totalAssetCostBDT;
    return devicesList
      .filter((d) => d.status === 'In Stock')
      .reduce((acc, d) => acc + (d.landedCostBDT || 90000), 0);
  }, [devicesList, summaryData]);

  const totalInTransitCount = useMemo(() => {
    if (summaryData?.inTransitUnits !== undefined) return summaryData.inTransitUnits;
    return devicesList.filter((d) => d.status === 'In Transit').length;
  }, [devicesList, summaryData]);

  // Handle Manual Device Intake Submission
  const handleIntakeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeForm.imei1 || !intakeForm.serialNumber) {
      showToast('IMEI 1 and Serial Number are strictly required');
      return;
    }

    setIsSubmitting(true);
    try {
      await AdminApi.intakeDeviceUnit({
        productId: intakeForm.productId,
        modelName: intakeForm.modelName,
        serialNumber: intakeForm.serialNumber.trim(),
        imei1: intakeForm.imei1.trim(),
        imei2: intakeForm.imei2?.trim() || undefined,
        storage: intakeForm.storage,
        color: intakeForm.color,
        grade: intakeForm.grade,
        batteryHealth: Number(intakeForm.batteryHealth),
        batteryCycles: Number(intakeForm.batteryCycles),
        purchaseCost: Number(intakeForm.purchaseCost),
        freightCost: Number(intakeForm.freightCost),
        customsCost: Number(intakeForm.customsCost),
        retailPrice: Number(intakeForm.retailPrice),
        currentLocationId: intakeForm.currentLocationId,
        supplierName: intakeForm.supplierName,
        batchNumber: intakeForm.batchNumber,
        qcPassed: intakeForm.qcPassed,
        qcNotes: intakeForm.qcNotes,
      });

      showToast(`Device Unit registered with IMEI ${intakeForm.imei1}! Landed cost calculated.`);
      setShowAddDeviceModal(false);
      await fetchLiveInventory();
      if (onRefreshInventory) await onRefreshInventory();
    } catch (err: any) {
      showToast(err.message || 'Failed to intake device unit');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Quick Barcode Scanner Lookup
  const handleBarcodeScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!scannerInput.trim()) return;

    try {
      const res = await AdminApi.scanDeviceLookup(scannerInput.trim());
      const raw = res.device;
      if (raw) {
        const profile: DeviceIMEI = {
          id: raw.id,
          imei: raw.imei1 || raw.serialNumber,
          imei2: raw.imei2 || null,
          serial: raw.serialNumber || raw.serial,
          model: raw.modelName || 'Certified Device',
          productId: raw.productId,
          color: raw.color || 'Titanium',
          storage: raw.storage || '256 GB',
          grade: raw.grade || 'Pristine A+',
          batteryHealth: Number(raw.batteryHealth) || 98,
          cycleCount: Number(raw.batteryCycles) || 45,
          status: raw.status === 'in_stock' ? 'In Stock' : raw.status === 'sold' ? 'Sold' : raw.status === 'in_service' ? 'In Service' : 'In Transit',
          currentLocation: raw.location?.name || 'Reneoo Central Hub (Dhanmondi)',
          currentLocationId: raw.currentLocationId,
          supplierId: raw.batchNumber || 'SUP-01',
          supplierName: raw.supplierName || 'Global Apex Trading LLC',
          purchaseCostBDT: Number(raw.purchaseCost) || 90000,
          freightCostBDT: Number(raw.freightCost) || 2500,
          customsCostBDT: Number(raw.customsCost) || 5000,
          landedCostBDT: Number(raw.landedCost) || 97500,
          sellingPriceBDT: Number(raw.retailPrice) || 112000,
          marginBDT: (Number(raw.retailPrice) || 112000) - (Number(raw.landedCost) || 97500),
          soldToCustomer: raw.soldToCustomerId || undefined,
          soldInvoiceNo: raw.soldOrderId || undefined,
          soldDate: raw.soldAt ? new Date(raw.soldAt).toLocaleDateString() : undefined,
          warrantyMonths: raw.warrantyMonths || 12,
          warrantyExpiry: raw.warrantyExpiry || null,
          qcPassed: raw.qcPassed !== false,
          qcNotes: raw.qcNotes || null,
          batchNumber: raw.batchNumber || null,
          createdAt: raw.createdAt,
        };
        setSelectedDeviceForInspection(profile);
        setShowScannerModal(false);
        setScannerInput('');
        showToast(`Match found for scanned barcode: ${raw.modelName} (SN: ${raw.serialNumber})`);
      }
    } catch (err: any) {
      showToast(err.message || 'No matching device found for scanned barcode/IMEI');
    }
  };

  // Handle Status Update
  const handleUpdateStatusSubmit = async () => {
    if (!statusChangingDevice?.id) return;
    setIsSubmitting(true);
    try {
      const backendStatus =
        newStatusValue === 'In Stock'
          ? 'in_stock'
          : newStatusValue === 'In Service'
          ? 'in_service'
          : newStatusValue === 'Sold'
          ? 'sold'
          : 'in_transit';

      await AdminApi.updateDeviceStatus(
        statusChangingDevice.id,
        backendStatus,
        statusNotes || `Status updated via IMEI Command Center to ${newStatusValue}`,
        'Operations Officer'
      );

      showToast(`Device ${statusChangingDevice.serial} status changed to '${newStatusValue}'`);
      setStatusChangingDevice(null);
      setStatusNotes('');
      await fetchLiveInventory();
      if (onRefreshInventory) await onRefreshInventory();
    } catch (err: any) {
      showToast(err.message || 'Failed to update device status');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Stock Transfer Dispatch
  const handleInitiateTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (transferForm.fromLocationId === transferForm.toLocationId) {
      showToast('Source and Destination hubs must be different');
      return;
    }

    // Determine device IDs to transfer
    const eligibleSourceDevices = devicesList.filter(
      (d) =>
        (d.currentLocationId === transferForm.fromLocationId ||
          d.currentLocation.toLowerCase().includes(transferForm.fromLocationId.replace('loc_', '').toLowerCase())) &&
        d.status === 'In Stock'
    );

    let deviceIdsToTransfer = transferForm.selectedDeviceIds;
    if (deviceIdsToTransfer.length === 0) {
      // Pick top N eligible devices
      deviceIdsToTransfer = eligibleSourceDevices
        .slice(0, Math.max(1, transferForm.transferQuantity))
        .map((d) => d.id || d.imei);
    }

    if (deviceIdsToTransfer.length === 0) {
      showToast('No eligible "In Stock" devices found at the origin hub to transfer');
      return;
    }

    setIsSubmitting(true);
    try {
      await AdminApi.createStockTransfer({
        fromLocationId: transferForm.fromLocationId,
        toLocationId: transferForm.toLocationId,
        deviceUnitIds: deviceIdsToTransfer,
        initiatedBy: transferForm.initiatedBy,
        notes: transferForm.notes,
      });

      showToast(`Stock Transfer dispatched: ${deviceIdsToTransfer.length} units are now en-route!`);
      setShowTransferModal(false);
      setTransferForm({
        fromLocationId: 'loc_wh_central',
        toLocationId: 'loc_sh_gulshan',
        selectedDeviceIds: [],
        transferQuantity: 2,
        initiatedBy: 'Tanvir Hasan (Operations Lead)',
        notes: 'Replenishment transfer for flagship display and customer reserve.',
      });
      await fetchLiveInventory();
      if (onRefreshInventory) await onRefreshInventory();
    } catch (err: any) {
      showToast(err.message || 'Failed to dispatch stock transfer');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Receive Stock Transfer
  const handleReceiveTransfer = async (transferId: string, transferNo: string) => {
    try {
      await AdminApi.receiveStockTransfer(transferId, {
        receivedBy: 'Tanvir Hasan (Destination Hub Receiving Officer)',
        notes: `Transfer ${transferNo} physically verified and stocked into destination inventory`,
      });
      showToast(`Transfer ${transferNo} accepted! Units stocked at destination.`);
      await fetchLiveInventory();
      if (onRefreshInventory) await onRefreshInventory();
    } catch (err: any) {
      showToast(err.message || 'Failed to receive stock transfer');
    }
  };

  // Handle Physical Stock Audit
  const handleAuditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = auditScannedText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      showToast('Please enter or scan at least one Serial Number or IMEI');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await AdminApi.performStockAudit({
        locationId: auditLocationId,
        auditedBy: 'Kamrul Ahsan (Lead Audit Inspector)',
        scannedSerialsOrImeis: lines,
        notes: `Physical reconciliation count completed with ${lines.length} handheld laser scans.`,
      });

      setAuditResult(res.reconciliation);
      showToast(`Physical audit completed! ${res.reconciliation.discrepancyCount === 0 ? 'Zero Variance - 100% matched!' : `${res.reconciliation.discrepancyCount} discrepancies detected.`}`);
      await fetchLiveInventory();
    } catch (err: any) {
      showToast(err.message || 'Failed to perform stock audit');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Export CSV Manifest for Regulatory & Audit Compliance
  const handleExportCSV = () => {
    const headers = [
      'IMEI1',
      'IMEI2',
      'SerialNumber',
      'Model',
      'Storage',
      'Color',
      'ConditionGrade',
      'BatteryHealthPercent',
      'CycleCount',
      'HubLocation',
      'Status',
      'PurchaseCostBDT',
      'FreightCostBDT',
      'CustomsCostBDT',
      'TotalLandedCostBDT',
      'RetailPriceBDT',
      'GrossMarginBDT',
      'Supplier',
      'BatchNumber',
      'WarrantyMonths',
    ];

    const rows = filteredDevices.map((d) => [
      `"${d.imei}"`,
      `"${d.imei2 || ''}"`,
      `"${d.serial}"`,
      `"${d.model}"`,
      `"${d.storage}"`,
      `"${d.color}"`,
      `"${d.grade}"`,
      d.batteryHealth,
      d.cycleCount,
      `"${d.currentLocation}"`,
      `"${d.status}"`,
      d.purchaseCostBDT || 90000,
      d.freightCostBDT || 2500,
      d.customsCostBDT || 5000,
      d.landedCostBDT,
      d.sellingPriceBDT,
      d.marginBDT,
      `"${d.supplierName}"`,
      `"${d.batchNumber || ''}"`,
      d.warrantyMonths || 12,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Reneoo_IMEI_Inventory_Manifest_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('IMEI Inventory CSV manifest exported successfully');
  };

  // Print Asset Tag / Label
  const handlePrintAssetTag = (device: DeviceIMEI) => {
    const qrText = `https://reneoo.com/verify?sn=${encodeURIComponent(device.serial)}&imei=${encodeURIComponent(device.imei)}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(qrText)}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Reneoo Certified IMEI Asset Tag - ${escapeHtmlText(device.serial)}</title>
  <style>
    @page { size: 80mm 55mm; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #fff;
      color: #0f172a;
      width: 80mm;
      height: 55mm;
      padding: 3mm 4mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #0284c7;
      padding-bottom: 2mm;
    }
    .brand {
      font-size: 11pt;
      font-weight: 900;
      color: #0369a1;
      letter-spacing: 0.5px;
    }
    .grade-badge {
      font-size: 7pt;
      font-weight: 800;
      color: #047857;
      background: #ecfdf5;
      border: 1px solid #10b981;
      padding: 1px 4px;
      border-radius: 3px;
      text-transform: uppercase;
    }
    .model-info {
      margin-top: 1.5mm;
    }
    .model-name {
      font-size: 10pt;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.1;
    }
    .specs {
      font-size: 7.5pt;
      color: #475569;
      margin-top: 1mm;
      font-weight: 600;
    }
    .identifiers {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 2mm;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      padding: 2mm;
      border-radius: 4px;
    }
    .barcodes {
      display: flex;
      flex-direction: column;
      gap: 1.5mm;
    }
    .id-row {
      font-size: 7pt;
      font-family: "Courier New", monospace;
      color: #0f172a;
      line-height: 1.2;
    }
    .id-label {
      font-weight: 700;
      color: #64748b;
      font-size: 6.5pt;
    }
    .id-val {
      font-weight: 800;
      letter-spacing: 0.3px;
    }
    .qr-box {
      width: 14mm;
      height: 14mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qr-box img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .footer {
      border-top: 1px solid #e2e8f0;
      padding-top: 1mm;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 6pt;
      color: #64748b;
    }
    .cert-stamp {
      font-weight: 800;
      color: #0284c7;
    }
  </style>
</head>
<body>
  <div>
    <div class="header">
      <div class="brand">RENEOO CERTIFIED</div>
      <div class="grade-badge">${escapeHtmlText(device.grade)}</div>
    </div>

    <div class="model-info">
      <div class="model-name">${escapeHtmlText(device.model)}</div>
      <div class="specs">${escapeHtmlText(device.storage)} · ${escapeHtmlText(device.color)} · Battery: ${device.batteryHealth}% OEM</div>
    </div>

    <div class="identifiers">
      <div class="barcodes">
        <div class="id-row">
          <span class="id-label">SERIAL:</span>
          <span class="id-val">${escapeHtmlText(device.serial)}</span>
        </div>
        <div class="id-row">
          <span class="id-label">IMEI 1:</span>
          <span class="id-val">${escapeHtmlText(device.imei)}</span>
        </div>
        ${device.imei2 ? `
        <div class="id-row">
          <span class="id-label">IMEI 2:</span>
          <span class="id-val">${escapeHtmlText(device.imei2)}</span>
        </div>` : ''}
      </div>
      <div class="qr-box">
        <img src="${qrUrl}" alt="QR" />
      </div>
    </div>
  </div>

  <div class="footer">
    <span>${escapeHtmlText(device.currentLocation)}</span>
    <span class="cert-stamp">✓ 12-MO LAB WARRANTY</span>
    <span>TAG: ${new Date().toLocaleDateString()}</span>
  </div>
</body>
</html>
    `;

    printHtmlDocument(html, (err) => showToast(err));
    showToast(`Thermal barcode tag generated for IMEI: ${device.imei}`);
  };

  return (
    <div className="space-y-6">
      {/* HEADER: TITLE, LIVE DB STATUS & PRODUCTION ACTION BUTTONS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-sky-500/15 to-blue-600/15 text-[#0284c7] border border-sky-400/30 rounded-2xl shadow-xs">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
                IMEI Ledger & Multi-Hub Warehouses
              </h1>
            </div>
          </div>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Scanner */}
          <button
            type="button"
            onClick={() => setShowScannerModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-sky-200/90 text-slate-700 hover:text-[#0c4a6e] hover:border-sky-400 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            title="Scan Barcode / QR / IMEI with Laser Scanner"
          >
            <Barcode className="w-4 h-4 text-sky-600" />
            <span>Scan Barcode</span>
          </button>

          {/* Export CSV */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            title="Download CSV Inventory Manifest for Telecommunications & Customs Compliance"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>

          {/* Initiate Transfer */}
          <button
            type="button"
            onClick={() => setShowTransferModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 text-xs font-bold transition-all cursor-pointer"
            title="Transfer Units between Showrooms and Warehouses"
          >
            <ArrowLeftRight className="w-4 h-4 text-sky-600" />
            <span>Initiate Hub Transfer</span>
          </button>

          {/* Register Single Device Intake */}
          <button
            type="button"
            onClick={() => setShowAddDeviceModal(true)}
            className="flex items-center gap-2 btn-futuristic text-xs font-bold px-4 py-2.5 rounded-2xl shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register Device Unit</span>
          </button>

          {/* Refresh */}
          <button
            type="button"
            onClick={() => fetchLiveInventory()}
            disabled={isSyncing}
            className="p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 transition-colors shadow-2xs cursor-pointer"
            title="Refresh Live Ledger"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-sky-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* TOP KPI METRICS: LIVE INVENTORY VALUATION & EN-ROUTE UNITS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Metric 1 */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <Package className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#33506e]">Active Stock</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
              Verified OEM
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
                {totalInStockCount}
              </span>
              <span className="text-xs text-slate-500 font-medium ml-2">Units in Hubs</span>
            </div>
            <span className="text-xs font-bold text-slate-500">
              {devicesList.length} Total Registered
            </span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#33506e]">Landed Asset Value</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
              Cost Basis
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
                ৳{(totalAssetValuationBDT / 100000).toFixed(1)}L
              </span>
              <span className="text-xs text-slate-500 font-medium ml-2">BDT</span>
            </div>
            <span className="text-xs font-bold text-emerald-600">
              ৳{totalAssetValuationBDT.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600">
                <MapPin className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#33506e]">Multi-Hub Network</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
              {locationsList.length} Connected
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
                {locationsList.length} Hubs
              </span>
              <span className="text-xs text-slate-500 font-medium ml-2">Online</span>
            </div>
            <span className="text-xs text-slate-500 font-medium">Reneoo Central Hub (Dhanmondi)</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <ArrowLeftRight className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#33506e]">En-Route Transfers</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
              Inter-Hub
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
                {totalInTransitCount}
              </span>
              <span className="text-xs text-slate-500 font-medium ml-2">Units in Transit</span>
            </div>
            <span className="text-xs font-bold text-indigo-600">
              {transfersList.filter((t) => t.status === 'In Transit').length} Active Dispatches
            </span>
          </div>
        </div>
      </div>

      {/* SUB-TABS NAVIGATION */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('imei')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'imei'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Barcode className="w-4 h-4" />
          <span>Device IMEI Ledger ({filteredDevices.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('transfers')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'transfers'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>Stock Transfers ({transfersList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('locations')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'locations'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Multi-Hub Breakdown ({locationsList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('audits')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'audits'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Physical Stock Audits</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: DEVICE IMEI LEDGER (WORKABLE PRODUCTION TABLE)                 */}
      {/* ========================================================================= */}
      {subTab === 'imei' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden space-y-0">
          {/* Filter & Search Bar */}
          <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              {/* Search */}
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search IMEI 1, IMEI 2, Serial Number, Model, Batch..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-sky-500 font-medium text-slate-900 shadow-2xs"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Location Filter */}
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-700 focus:outline-none shadow-2xs cursor-pointer"
              >
                <option value="All">All Hub Facilities</option>
                <option value="Gulshan">Dhaka Flagship Hub (Gulshan 2)</option>
                <option value="Banani">Banani Express Showroom</option>
                <option value="Dhanmondi">Dhanmondi Lab & Care Center</option>
                <option value="Warehouse">Central Warehouse (Tejgaon)</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-700 focus:outline-none shadow-2xs cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="In Stock">In Stock</option>
                <option value="Sold">Sold</option>
                <option value="In Transit">In Transit</option>
                <option value="In Service">In Service (Care Lab)</option>
              </select>

              {/* Grade Filter */}
              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-700 focus:outline-none shadow-2xs cursor-pointer"
              >
                <option value="All">All Condition Grades</option>
                <option value="Pristine">Pristine A+</option>
                <option value="Excellent">Certified Excellent</option>
                <option value="Grade A">Grade A</option>
                <option value="Grade B">Grade B</option>
              </select>

              {(search || locationFilter !== 'All' || statusFilter !== 'All' || gradeFilter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setLocationFilter('All');
                    setStatusFilter('All');
                    setGradeFilter('All');
                  }}
                  className="text-xs text-sky-600 hover:underline font-bold px-2 py-1"
                >
                  Reset Filters
                </button>
              )}
            </div>

            <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
              <span>Showing <strong>{filteredDevices.length}</strong> of {devicesList.length} tracked devices</span>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-4 px-5">IMEI & Serial Number</th>
                  <th className="py-4 px-5">Device Model & Grade</th>
                  <th className="py-4 px-5">Battery Diagnostics</th>
                  <th className="py-4 px-5">Hub Location</th>
                  <th className="py-4 px-5">Landed Cost Basis</th>
                  <th className="py-4 px-5">Retail Price / Margin</th>
                  <th className="py-4 px-5">Status & Order</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDevices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <Package className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-bold text-sm text-slate-600">No matching devices found</p>
                      <p className="text-xs text-slate-400 mt-1">Try resetting your search query or location/status filters.</p>
                    </td>
                  </tr>
                ) : (
                  filteredDevices.map((d) => (
                    <tr
                      key={d.id || d.imei}
                      className="hover:bg-sky-50/40 transition-colors group cursor-pointer"
                      onClick={() => setSelectedDeviceForInspection(d)}
                    >
                      {/* IMEI & Serial */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 block text-xs sm:text-sm">
                            {d.imei}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(d.imei, `imei-${d.imei}`);
                            }}
                            title="Copy Primary IMEI"
                            className="text-slate-400 hover:text-sky-600 transition-colors p-1"
                          >
                            {copiedKey === `imei-${d.imei}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] font-mono text-slate-500">
                            S/N: {d.serial}
                          </span>
                          {d.imei2 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-mono">
                              Dual SIM
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Device Model & Grade */}
                      <td className="py-4 px-5">
                        <span className="font-extrabold text-[#0c4a6e] block text-sm">
                          {d.model}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="text-xs text-slate-600 font-medium">
                            {d.storage} · {d.color}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider border ${
                              d.grade.includes('Pristine')
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : d.grade.includes('Good') || d.grade.includes('Grade B')
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            {d.grade}
                          </span>
                        </div>
                      </td>

                      {/* Battery Diagnostics */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 font-bold text-xs px-2 py-0.5 rounded-lg border ${
                              d.batteryHealth >= 90
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : d.batteryHealth >= 80
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            <Battery className="w-3.5 h-3.5" />
                            <span>{d.batteryHealth}%</span>
                          </span>
                          <span className="text-xs text-slate-500 font-medium">
                            {d.cycleCount} cyc
                          </span>
                        </div>
                        {d.qcPassed && (
                          <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>QC Certified</span>
                          </span>
                        )}
                      </td>

                      {/* Hub Location */}
                      <td className="py-4 px-5 font-semibold text-slate-700 text-xs sm:text-sm">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                          <span className="truncate max-w-[170px]">{d.currentLocation}</span>
                        </div>
                      </td>

                      {/* Landed Cost Basis */}
                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-900 block text-xs sm:text-sm font-mono">
                          ৳{d.landedCostBDT.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-slate-400 block" title="Purchase + Freight + Customs">
                          incl. customs & freight
                        </span>
                      </td>

                      {/* Retail Price / Margin */}
                      <td className="py-4 px-5">
                        <span className="font-bold text-[#0c4a6e] block text-xs sm:text-sm font-mono">
                          ৳{d.sellingPriceBDT.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-600">
                          +৳{d.marginBDT.toLocaleString('en-IN')} Margin
                        </span>
                      </td>

                      {/* Status & Customer */}
                      <td className="py-4 px-5">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-1 border ${
                            d.status === 'In Stock'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : d.status === 'Sold'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : d.status === 'In Service'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {d.status}
                        </span>
                        {d.soldToCustomer && (
                          <span className="block text-xs text-slate-600 font-medium truncate max-w-[140px]">
                            {d.soldInvoiceNo || d.soldToCustomer}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          {/* View 360 */}
                          <button
                            type="button"
                            onClick={() => setSelectedDeviceForInspection(d)}
                            title="Inspect Device 360 Profile & History"
                            className="p-2 rounded-xl bg-slate-100 hover:bg-sky-100 text-slate-600 hover:text-sky-700 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Print Barcode Label */}
                          <button
                            type="button"
                            onClick={() => handlePrintAssetTag(d)}
                            title="Print Thermal Asset Barcode Label"
                            className="p-2 rounded-xl bg-slate-100 hover:bg-sky-100 text-slate-600 hover:text-sky-700 transition-colors cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {/* Change Status */}
                          <button
                            type="button"
                            onClick={() => {
                              setStatusChangingDevice(d);
                              setNewStatusValue(d.status === 'In Service' ? 'In Stock' : 'In Service');
                            }}
                            title="Change Status (e.g. Move to Care Lab / Return to Stock)"
                            className="p-2 rounded-xl bg-slate-100 hover:bg-purple-100 text-slate-600 hover:text-purple-700 transition-colors cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: MULTI-HUB STOCK TRANSFERS                                      */}
      {/* ========================================================================= */}
      {subTab === 'transfers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 px-1">
            <span className="text-xs font-bold text-[#64809c] uppercase tracking-wider">
              Inter-Branch Logistics & Stock Replenishment ({transfersList.length})
            </span>
            <button
              type="button"
              onClick={() => setShowTransferModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-2xs hover:shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Initiate Stock Transfer</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {transfersList.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3.5 hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200 block w-fit mb-1">
                      {t.transferNo}
                    </span>
                    <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                      <span>{t.sourceLocation}</span>
                      <ArrowRight className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>{t.destLocation}</span>
                    </h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                      t.status === 'Received & Verified'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>

                <div className="flex justify-between text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <span>Manifested: <strong>{t.itemsCount} Handset Units</strong></span>
                  <span>Dispatched: <strong>{t.initiatedDate}</strong></span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">Officer: <strong>{t.initiatedBy}</strong></span>
                  {t.status === 'In Transit' && (
                    <button
                      type="button"
                      onClick={() => handleReceiveTransfer(t.id, t.transferNo)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verify & Receive at Destination</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: MULTI-HUB BREAKDOWN                                            */}
      {/* ========================================================================= */}
      {subTab === 'locations' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {locationsList.map((loc) => {
            const locDevices = devicesList.filter(
              (d) =>
                d.currentLocationId === loc.id ||
                d.currentLocation.toLowerCase().includes((loc.code || loc.name).toLowerCase())
            );
            const inStock = locDevices.filter((d) => d.status === 'In Stock').length;
            const valuation = locDevices
              .filter((d) => d.status === 'In Stock')
              .reduce((acc, d) => acc + d.landedCostBDT, 0);

            return (
              <div
                key={loc.id}
                className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3 flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                      {loc.code || 'HUB'}
                    </span>
                    <span className="text-xs font-bold text-slate-400 capitalize">
                      {loc.type || 'Hub Facility'}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base">{loc.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>{loc.address || 'Dhaka, Bangladesh'}</span>
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Facility In-Charge:</span>
                    <strong>{loc.manager || loc.managerName || 'Operations Officer'}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Valuation:</span>
                    <strong className="text-emerald-600">৳{(valuation / 100000).toFixed(1)}L BDT</strong>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-dashed border-slate-200">
                    <span className="text-slate-500">Available Stock:</span>
                    <span className="text-2xl font-black text-[#0284c7]">{inStock} units</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: PHYSICAL STOCK AUDITS & RECONCILIATION                         */}
      {/* ========================================================================= */}
      {subTab === 'audits' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div>
              <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">
                Monthly Physical Stock Reconciliation & Laser Audit
              </h3>
            </div>

            <form onSubmit={handleAuditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Audit Facility Location</label>
                  <select
                    value={auditLocationId}
                    onChange={(e) => setAuditLocationId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="loc_hub_dhanmondi">Reneoo Central Hub & Lab (Dhanmondi)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Lead Audit Inspector</label>
                  <input
                    type="text"
                    disabled
                    value="Kamrul Ahsan (Lead Audit Inspector)"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-100 border border-slate-200 font-semibold text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Scanned Serial Numbers or IMEIs (one per line or comma-separated)
                </label>
                <textarea
                  rows={4}
                  value={auditScannedText}
                  onChange={(e) => setAuditScannedText(e.target.value)}
                  placeholder="e.g.&#10;358912119988772&#10;RN-SN-TEST-88911&#10;358912119988773"
                  className="w-full p-3 text-xs font-mono rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isSubmitting ? 'Verifying Discrepancies...' : 'Execute Physical Audit'}</span>
                </button>
              </div>
            </form>

            {/* Audit Results */}
            {auditResult && (
              <div className="mt-4 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {auditResult.discrepancyCount === 0 ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-500" />
                    )}
                    <h4 className="font-extrabold text-slate-900 text-sm">
                      Audit Reconciliation Report: {auditResult.discrepancyCount === 0 ? 'Zero Variance (100% Reconciled)' : `${auditResult.discrepancyCount} Variance Detected`}
                    </h4>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                      auditResult.discrepancyCount === 0
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {auditResult.discrepancyCount === 0 ? 'Passed Audit' : 'Discrepancy Action Required'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-500 block">System Count</span>
                    <strong className="text-base text-slate-900">{auditResult.systemCount} units</strong>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-500 block">Scanned Count</span>
                    <strong className="text-base text-slate-900">{auditResult.scannedCount} units</strong>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-500 block">Matched Units</span>
                    <strong className="text-base text-emerald-600">{auditResult.matchedCount} units</strong>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-500 block">Discrepancies</span>
                    <strong className={`text-base ${auditResult.discrepancyCount === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {auditResult.discrepancyCount} units
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: DEVICE 360 INSPECTION & AUDIT TIMELINE MODAL                     */}
      {/* ========================================================================= */}
      {selectedDeviceForInspection && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedDeviceForInspection(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-100 overflow-hidden my-8 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-sky-500/10 text-sky-600 rounded-2xl border border-sky-500/20">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-slate-900 text-lg">
                      {selectedDeviceForInspection.model}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        selectedDeviceForInspection.status === 'In Stock'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : selectedDeviceForInspection.status === 'Sold'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-purple-50 text-purple-700 border border-purple-200'
                      }`}
                    >
                      {selectedDeviceForInspection.status}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">
                    {selectedDeviceForInspection.storage} · {selectedDeviceForInspection.color} · Condition: {selectedDeviceForInspection.grade}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintAssetTag(selectedDeviceForInspection)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-sky-700 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Tag</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDeviceForInspection(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
              {/* Identity & Barcode Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50 to-blue-50/50 border border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Primary IMEI:</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {selectedDeviceForInspection.imei}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedDeviceForInspection.imei, 'm-imei1')}
                      className="text-slate-400 hover:text-sky-600"
                    >
                      {copiedKey === 'm-imei1' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {selectedDeviceForInspection.imei2 && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Secondary IMEI (eSIM):</span>
                      <span className="font-mono font-bold text-slate-900 text-xs">
                        {selectedDeviceForInspection.imei2}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Serial Number:</span>
                    <span className="font-mono font-bold text-sky-700 text-xs">
                      {selectedDeviceForInspection.serial}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedDeviceForInspection.serial, 'm-sn')}
                      className="text-slate-400 hover:text-sky-600"
                    >
                      {copiedKey === 'm-sn' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-sky-200/80 shadow-2xs self-start sm:self-auto">
                  <MapPin className="w-4 h-4 text-sky-600" />
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Current Hub</span>
                    <span className="text-xs font-bold text-slate-900">{selectedDeviceForInspection.currentLocation}</span>
                  </div>
                </div>
              </div>

              {/* Grid: Diagnostics & Financial Landed Cost Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Diagnostics */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Battery className="w-4 h-4 text-emerald-600" />
                    <span>Battery & Device Diagnostics</span>
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">Battery Health</span>
                      <strong className="text-base text-emerald-600 font-extrabold">
                        {selectedDeviceForInspection.batteryHealth}% OEM
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Cycle Count</span>
                      <strong className="text-base text-slate-900 font-extrabold">
                        {selectedDeviceForInspection.cycleCount} Cycles
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">QC Diagnostics</span>
                      <strong className="text-emerald-600 font-bold flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>100% Passed</span>
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Warranty</span>
                      <strong className="text-sky-700 font-bold">12-Mo Care Lab</strong>
                    </div>
                  </div>
                  {selectedDeviceForInspection.qcNotes && (
                    <p className="text-[11px] text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200 mt-2">
                      <strong>QC Notes:</strong> {selectedDeviceForInspection.qcNotes}
                    </p>
                  )}
                </div>

                {/* Financial Landed Cost Breakdown */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-[#0284c7]" />
                    <span>Cost Ledger & Valuation</span>
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Supplier Purchase Cost:</span>
                      <span className="font-mono font-bold text-slate-900">
                        ৳{(selectedDeviceForInspection.purchaseCostBDT || 90000).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Freight & Transit Charge:</span>
                      <span className="font-mono font-bold text-slate-900">
                        ৳{(selectedDeviceForInspection.freightCostBDT || 2500).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Customs Assessment Duty:</span>
                      <span className="font-mono font-bold text-slate-900">
                        ৳{(selectedDeviceForInspection.customsCostBDT || 5000).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                      <span>Total Landed Unit Cost:</span>
                      <span className="font-mono text-sky-700 text-sm">
                        ৳{selectedDeviceForInspection.landedCostBDT.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs pt-1">
                      <span className="text-slate-500">Retail Target Price:</span>
                      <strong className="font-mono text-slate-900">
                        ৳{selectedDeviceForInspection.sellingPriceBDT.toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div className="flex justify-between text-xs pt-1 text-emerald-600 font-bold">
                      <span>Gross Profit Margin:</span>
                      <span className="font-mono">
                        +৳{selectedDeviceForInspection.marginBDT.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sourcing & Lineage */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-2">
                <span className="text-slate-400 font-bold uppercase tracking-wider block">Sourcing Lineage</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 block">Supplier Partner:</span>
                    <strong className="text-slate-800">{selectedDeviceForInspection.supplierName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Consignment Batch:</span>
                    <strong className="font-mono text-slate-800">{selectedDeviceForInspection.batchNumber || 'DXB-BATCH-04'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Registration Date:</span>
                    <strong className="text-slate-800">
                      {selectedDeviceForInspection.createdAt
                        ? new Date(selectedDeviceForInspection.createdAt).toLocaleDateString()
                        : 'Certified Stock'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* If Sold: Order & Customer Details */}
              {selectedDeviceForInspection.status === 'Sold' && (
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs space-y-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-blue-600" />
                    <span className="font-extrabold text-blue-900 uppercase tracking-wider">Sold Customer Record</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <span className="text-blue-600 block">Customer / Invoice:</span>
                      <strong className="text-slate-900">{selectedDeviceForInspection.soldInvoiceNo || 'RN-INV-POS-104'}</strong>
                    </div>
                    <div>
                      <span className="text-blue-600 block">Date of Sale:</span>
                      <strong className="text-slate-900">{selectedDeviceForInspection.soldDate || 'Recent'}</strong>
                    </div>
                    <div>
                      <span className="text-blue-600 block">Lab Warranty Status:</span>
                      <strong className="text-emerald-700 font-bold">✓ Active (12-Mo)</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50/90 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const dev = selectedDeviceForInspection;
                    setSelectedDeviceForInspection(null);
                    setStatusChangingDevice(dev);
                    setNewStatusValue(dev.status === 'In Service' ? 'In Stock' : 'In Service');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-purple-700 text-xs font-bold shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Wrench className="w-3.5 h-3.5 text-purple-600" />
                  <span>{selectedDeviceForInspection.status === 'In Service' ? 'Return to Stock' : 'Send to Care Lab'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDeviceForInspection(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintAssetTag(selectedDeviceForInspection)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Certified Asset Label</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: REGISTER SINGLE DEVICE INTAKE (WITH AUTO LANDED COST)            */}
      {/* ========================================================================= */}
      {showAddDeviceModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowAddDeviceModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden my-8 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-sky-500/10 text-sky-600 rounded-2xl border border-sky-500/20">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">Register Certified Device Unit</h3>
                  <span className="text-xs text-slate-500">Intake device into inventory with unique IMEI, serial, and landed cost</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDeviceModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleIntakeSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              {/* Row 1: Model & Product */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Device Model *</label>
                  <select
                    value={intakeForm.modelName}
                    onChange={(e) => {
                      const m = e.target.value;
                      setIntakeForm({
                        ...intakeForm,
                        modelName: m,
                        productId: m.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8),
                      });
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="iPhone 15 Pro Max">iPhone 15 Pro Max</option>
                    <option value="iPhone 15 Pro">iPhone 15 Pro</option>
                    <option value="iPhone 15">iPhone 15</option>
                    <option value="iPhone 14 Pro Max">iPhone 14 Pro Max</option>
                    <option value="iPhone 14 Pro">iPhone 14 Pro</option>
                    <option value="iPhone 13 Pro">iPhone 13 Pro</option>
                    <option value="Samsung Galaxy S24 Ultra">Samsung Galaxy S24 Ultra</option>
                    <option value="Google Pixel 8 Pro">Google Pixel 8 Pro</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Storage & Tone/Color *</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={intakeForm.storage}
                      onChange={(e) => setIntakeForm({ ...intakeForm, storage: e.target.value })}
                      className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                    >
                      <option value="128 GB">128 GB</option>
                      <option value="256 GB">256 GB</option>
                      <option value="512 GB">512 GB</option>
                      <option value="1 TB">1 TB</option>
                    </select>
                    <input
                      type="text"
                      value={intakeForm.color}
                      onChange={(e) => setIntakeForm({ ...intakeForm, color: e.target.value })}
                      placeholder="e.g. Natural Titanium"
                      className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Serial Number & IMEI 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">Serial Number (S/N) *</label>
                    <button
                      type="button"
                      onClick={() =>
                        setIntakeForm({
                          ...intakeForm,
                          serialNumber: `RN-SN-${Math.floor(1000000 + Math.random() * 9000000)}`,
                        })
                      }
                      className="text-[10px] text-sky-600 font-bold hover:underline"
                    >
                      Auto-Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={intakeForm.serialNumber}
                    onChange={(e) => setIntakeForm({ ...intakeForm, serialNumber: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">Primary IMEI 1 (15 digits) *</label>
                    <button
                      type="button"
                      onClick={() =>
                        setIntakeForm({
                          ...intakeForm,
                          imei1: `3589${Math.floor(10000000000 + Math.random() * 90000000000)}`,
                        })
                      }
                      className="text-[10px] text-sky-600 font-bold hover:underline"
                    >
                      Generate Valid
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={intakeForm.imei1}
                    onChange={(e) => setIntakeForm({ ...intakeForm, imei1: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* Row 3: IMEI 2 & Condition Grade */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Secondary IMEI 2 (eSIM / Optional)</label>
                  <input
                    type="text"
                    value={intakeForm.imei2}
                    onChange={(e) => setIntakeForm({ ...intakeForm, imei2: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Condition Grade</label>
                  <select
                    value={intakeForm.grade}
                    onChange={(e) => setIntakeForm({ ...intakeForm, grade: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="Pristine A+">Pristine A+ (100% Zero Blemishes)</option>
                    <option value="Certified Excellent">Certified Excellent (Minor Wear)</option>
                    <option value="Grade A">Grade A (Certified OEM)</option>
                    <option value="Grade B">Grade B (Value Tier)</option>
                  </select>
                </div>
              </div>

              {/* Row 4: Battery & Hub Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Battery Health (%) & Cycles</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={70}
                      max={100}
                      value={intakeForm.batteryHealth}
                      onChange={(e) => setIntakeForm({ ...intakeForm, batteryHealth: Number(e.target.value) })}
                      className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                    />
                    <input
                      type="number"
                      min={0}
                      value={intakeForm.batteryCycles}
                      onChange={(e) => setIntakeForm({ ...intakeForm, batteryCycles: Number(e.target.value) })}
                      placeholder="Cycles"
                      className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Receiving Hub Location *</label>
                  <select
                    value={intakeForm.currentLocationId}
                    onChange={(e) => setIntakeForm({ ...intakeForm, currentLocationId: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="loc_wh_central">Central Warehouse (Tejgaon)</option>
                    <option value="loc_sh_gulshan">Dhaka Flagship Hub (Gulshan 2)</option>
                    <option value="loc_sh_banani">Banani Express Showroom</option>
                    <option value="loc_sc_dhanmondi">Dhanmondi Lab & Care Center</option>
                  </select>
                </div>
              </div>

              {/* Row 5: Cost Accounting (Landed Cost Live Calculator) */}
              <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-100 space-y-3">
                <span className="text-xs font-extrabold text-sky-900 block">Unit Cost Accounting & Landed Calculation</span>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Purchase (BDT)</label>
                    <input
                      type="number"
                      value={intakeForm.purchaseCost}
                      onChange={(e) => setIntakeForm({ ...intakeForm, purchaseCost: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg bg-white border border-sky-200"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Freight (BDT)</label>
                    <input
                      type="number"
                      value={intakeForm.freightCost}
                      onChange={(e) => setIntakeForm({ ...intakeForm, freightCost: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg bg-white border border-sky-200"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Customs (BDT)</label>
                    <input
                      type="number"
                      value={intakeForm.customsCost}
                      onChange={(e) => setIntakeForm({ ...intakeForm, customsCost: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg bg-white border border-sky-200"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-sky-200/80 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-600">Calculated Landed Cost:</span>
                    <strong className="font-mono text-sky-900 text-sm ml-2">
                      ৳{(intakeForm.purchaseCost + intakeForm.freightCost + intakeForm.customsCost).toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-600">Retail Target:</span>
                    <input
                      type="number"
                      value={intakeForm.retailPrice}
                      onChange={(e) => setIntakeForm({ ...intakeForm, retailPrice: Number(e.target.value) })}
                      className="ml-2 w-28 px-2 py-1 text-xs font-mono font-bold rounded bg-white border border-sky-200 text-right"
                    />
                  </div>
                </div>
              </div>

              {/* QC Stamp */}
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="qcPassed"
                  checked={intakeForm.qcPassed}
                  onChange={(e) => setIntakeForm({ ...intakeForm, qcPassed: e.target.checked })}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <label htmlFor="qcPassed" className="text-xs font-bold text-slate-800 cursor-pointer">
                  100% Certified Diagnostics Passed (Display, TrueTone, Biometrics & Audio Verified)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddDeviceModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isSubmitting ? 'Registering Unit...' : 'Stock Device Unit'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: LASER BARCODE / IMEI SCANNER SIMULATOR                           */}
      {/* ========================================================================= */}
      {showScannerModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowScannerModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Barcode className="w-5 h-5 text-sky-600" />
                <h3 className="font-extrabold text-slate-900 text-base">Handheld Scanner Simulator</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowScannerModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Point your handheld laser barcode scanner or type any Serial Number / IMEI to instantly pull up the device's 360 profile.
            </p>

            <form onSubmit={handleBarcodeScan} className="space-y-3">
              <div>
                <input
                  type="text"
                  autoFocus
                  placeholder="Scan or type barcode (e.g. 358912119988772)..."
                  value={scannerInput}
                  onChange={(e) => setScannerInput(e.target.value)}
                  className="w-full px-4 py-3 text-sm font-mono font-bold rounded-xl bg-slate-50 border-2 border-sky-400/80 focus:outline-none focus:border-sky-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowScannerModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-xs"
                >
                  Lookup Barcode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: INITIATE STOCK TRANSFER MODAL                                    */}
      {/* ========================================================================= */}
      {showTransferModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowTransferModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-sky-600" />
                <h3 className="font-extrabold text-slate-900 text-base">Initiate Stock Transfer</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInitiateTransferSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Origin Hub (Source)</label>
                  <select
                    value={transferForm.fromLocationId}
                    onChange={(e) => setTransferForm({ ...transferForm, fromLocationId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="loc_wh_central">Central Warehouse (Tejgaon)</option>
                    <option value="loc_sh_gulshan">Dhaka Flagship (Gulshan 2)</option>
                    <option value="loc_sh_banani">Banani Express Showroom</option>
                    <option value="loc_sc_dhanmondi">Dhanmondi Lab & Care Center</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Destination Hub</label>
                  <select
                    value={transferForm.toLocationId}
                    onChange={(e) => setTransferForm({ ...transferForm, toLocationId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="loc_sh_gulshan">Dhaka Flagship (Gulshan 2)</option>
                    <option value="loc_sh_banani">Banani Express Showroom</option>
                    <option value="loc_sc_dhanmondi">Dhanmondi Lab & Care Center</option>
                    <option value="loc_wh_central">Central Warehouse (Tejgaon)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Number of Units to Dispatch</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={transferForm.transferQuantity}
                  onChange={(e) => setTransferForm({ ...transferForm, transferQuantity: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Transfer Notes / Van Manifest</label>
                <input
                  type="text"
                  value={transferForm.notes}
                  onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-xs cursor-pointer"
                >
                  {isSubmitting ? 'Dispatching...' : 'Dispatch Hub Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: STATUS UPDATER (CARE LAB / STOCK / SOLD)                         */}
      {/* ========================================================================= */}
      {statusChangingDevice && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setStatusChangingDevice(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-slate-900 text-base">Update Device Status</h3>
              <button
                type="button"
                onClick={() => setStatusChangingDevice(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl text-xs space-y-1">
              <span className="font-bold text-slate-900 block">{statusChangingDevice.model}</span>
              <span className="font-mono text-slate-500">IMEI: {statusChangingDevice.imei} (SN: {statusChangingDevice.serial})</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">New Operational Status</label>
                <select
                  value={newStatusValue}
                  onChange={(e) => setNewStatusValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="In Stock">In Stock (Available for Retail/Wholesale)</option>
                  <option value="In Service">In Service (Dhanmondi Care Lab)</option>
                  <option value="In Transit">In Transit (Inter-Hub Transit)</option>
                  <option value="Sold">Sold (Archived)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Status Reason / Action Notes</label>
                <input
                  type="text"
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  placeholder="e.g. Battery calibration & speaker acoustic cleaning in Care Lab"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStatusChangingDevice(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateStatusSubmit}
                disabled={isSubmitting}
                className="px-5 py-2.5 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-xs cursor-pointer"
              >
                {isSubmitting ? 'Updating...' : 'Save Status'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
