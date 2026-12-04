import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Truck,
  Plus,
  Search,
  Building2,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldAlert,
  FileText,
  Info,
  Eye,
  X,
  Package,
  Calendar,
  Layers,
  Check,
  Phone,
  Mail,
  MessageCircle,
  MapPin,
  Globe,
  ShieldCheck,
  Printer,
  Copy,
  Star,
  ExternalLink,
  ArrowRight,
  Plane,
  Barcode,
  QrCode,
  RefreshCw,
  Send,
  CreditCard,
  PlusCircle,
  Trash2,
  Edit3,
  Smartphone,
  Cpu,
  Battery,
  Filter,
  Lock,
  Key,
  EyeOff,
} from 'lucide-react';
import { Supplier, ShippingAgent, PurchaseOrder, ShipmentTracking, DeviceIMEI } from '../types';
import { INITIAL_DEVICES_IMEI } from '../mockData';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { AdminApi } from '../api';
import { getPartnerPassword, setPartnerPassword, generateUniquePartnerPassword } from '../utils/partnerAuth';

const FALLBACK_PHONE_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%230f172a'/%3E%3Crect x='15' y='10' width='70' height='80' rx='14' fill='%231e293b' stroke='%2338bdf8' stroke-width='2'/%3E%3Ccircle cx='35' cy='28' r='7' fill='%230f172a' stroke='%2338bdf8' stroke-width='1.5'/%3E%3Ccircle cx='55' cy='28' r='7' fill='%230f172a' stroke='%2338bdf8' stroke-width='1.5'/%3E%3Ccircle cx='45' cy='45' r='7' fill='%230f172a' stroke='%2338bdf8' stroke-width='1.5'/%3E%3Crect x='30' y='68' width='40' height='4' rx='2' fill='%2338bdf8' opacity='0.7'/%3E%3C/svg%3E";

const DEVICE_PHONE_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Cdefs%3E%3ClinearGradient id='bg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f172a'/%3E%3Cstop offset='100%25' stop-color='%230369a1'/%3E%3C/linearGradient%3E%3ClinearGradient id='screen' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%231e293b'/%3E%3Cstop offset='100%25' stop-color='%230f172a'/%3E%3C/linearGradient%3E%3ClinearGradient id='ti' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0%25' stop-color='%2394a3b8'/%3E%3Cstop offset='50%25' stop-color='%23cbd5e1'/%3E%3Cstop offset='100%25' stop-color='%2364748b'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='120' height='120' rx='24' fill='url(%23bg)'/%3E%3Crect x='36' y='14' width='48' height='92' rx='12' fill='url(%23ti)' stroke='%230284c7' stroke-width='1'/%3E%3Crect x='39' y='17' width='42' height='86' rx='9' fill='url(%23screen)'/%3E%3Crect x='52' y='21' width='16' height='5' rx='2.5' fill='%23000000'/%3E%3Ccircle cx='60' cy='60' r='14' fill='%2338bdf8' opacity='0.35'/%3E%3Ccircle cx='60' cy='60' r='7' fill='%230284c7' opacity='0.5'/%3E%3Crect x='53' y='96' width='14' height='2' rx='1' fill='%2394a3b8' opacity='0.8'/%3E%3C/svg%3E";

const DEVICE_LAPTOP_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Cdefs%3E%3ClinearGradient id='mbg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f172a'/%3E%3Cstop offset='100%25' stop-color='%230369a1'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='120' height='120' rx='24' fill='url(%23mbg)'/%3E%3Crect x='25' y='28' width='70' height='46' rx='4' fill='%231e293b' stroke='%2394a3b8' stroke-width='1.5'/%3E%3Crect x='29' y='32' width='62' height='38' rx='2' fill='%230f172a'/%3E%3Ccircle cx='60' cy='51' r='10' fill='%2338bdf8' opacity='0.4'/%3E%3Cpath d='M16 75 L104 75 L98 83 L22 83 Z' fill='%2394a3b8'/%3E%3Crect x='52' y='75' width='16' height='2' rx='1' fill='%2364748b'/%3E%3C/svg%3E";

function getDeviceFallbackSvg(modelName?: string): string {
  const m = (modelName || '').toLowerCase();
  if (m.includes('macbook') || m.includes('laptop')) {
    return DEVICE_LAPTOP_SVG;
  }
  return DEVICE_PHONE_SVG;
}

interface Props {
  suppliers: Supplier[];
  agents: ShippingAgent[];
  pos: PurchaseOrder[];
  shipments: ShipmentTracking[];
  devices?: DeviceIMEI[];
  onRefreshProcurement?: () => Promise<void>;
  onAddSupplier?: (sup: Partial<Supplier>) => void;
  onUpdatePoStatus?: (id: string, status: PurchaseOrder['status']) => void;
  onOpenSupplierPortal?: (id: string) => void;
  onOpenAgentPortal?: (id: string) => void;
  showToast: (msg: string) => void;
}

export function ProcurementModule({
  suppliers,
  agents,
  pos,
  shipments,
  devices = [],
  onRefreshProcurement,
  onAddSupplier,
  onUpdatePoStatus,
  onOpenSupplierPortal,
  onOpenAgentPortal,
  showToast,
}: Props) {
  const [activeSubTab, setActiveSubTab] = useState<'pos' | 'suppliers' | 'shipments' | 'agents' | 'products' | 'portals'>('pos');
  const [devicesList, setDevicesList] = useState<DeviceIMEI[]>(devices && devices.length > 0 ? devices : INITIAL_DEVICES_IMEI);

  // Local partner shipments loader for instant reactive sync
  const [localHqShipments, setLocalHqShipments] = useState<ShipmentTracking[]>([]);

  const loadLocalHqShipments = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('reneoo_hq_inbound_shipments');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            const mapped: ShipmentTracking[] = parsed.map((s: any) => {
              const rawStatus = (s.status || '').toLowerCase();
              let mappedStatus: any = 'In Transit';
              if (rawStatus === 'agent_received') mappedStatus = 'Departed Origin';
              else if (rawStatus === 'in_transit' || rawStatus === 'dispatched_by_supplier') mappedStatus = 'In Transit';
              else if (rawStatus === 'customs_hold') mappedStatus = 'Customs Clearance';
              else if (rawStatus === 'customs_cleared' || rawStatus === 'on_going_warehouse') mappedStatus = 'Dispatched to Hub';
              else if (rawStatus === 'verified_and_stocked') mappedStatus = 'Inspected & Received';

              return {
                id: s.id,
                shipmentNumber: s.shipmentNumber,
                poNumber: s.poNumber || 'PO-2026-REF',
                supplierName: s.supplierName || 'Global Apex Trading LLC',
                agentName: s.shippingAgentName || 'Skyline Express Freight',
                origin: s.origin || (s.supplierCity ? `${s.supplierCity} Cargo` : 'Dubai Intl Cargo (DXB)'),
                destination: 'Reneoo Central Hub (House 18, Road 27, Dhanmondi)',
                unitsCount: Number(s.totalUnitsInShipment) || 10,
                estimatedArrival: new Date().toISOString().split('T')[0],
                clearingCostEstBDT:
                  (Number(s.customsDutyChargeBDT) || 75000) + (Number(s.clearingChargeBDT) || 15000),
                status: mappedStatus,
                discrepanciesCount: 0,
                rawShipment: s,
              };
            });
            setLocalHqShipments(mapped);
          }
        }
      } catch (e) {
        console.warn('Local HQ shipments load note:', e);
      }
    }
  }, []);

  useEffect(() => {
    loadLocalHqShipments();
    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === 'reneoo_sync_dispatch_trigger' ||
        e.key === 'reneoo_hq_inbound_shipments' ||
        e.key?.startsWith('reneoo_agent_shipments') ||
        e.key?.startsWith('reneoo_supplier_shipments')
      ) {
        loadLocalHqShipments();
        if (onRefreshProcurement) {
          onRefreshProcurement();
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [loadLocalHqShipments, onRefreshProcurement]);

  const allActiveShipments = useMemo(() => {
    const list = [...localHqShipments];
    for (const shp of shipments) {
      if (
        !list.some(
          (x) =>
            x.id === shp.id ||
            (x.shipmentNumber && x.shipmentNumber === shp.shipmentNumber) ||
            (x.trackingNumber && shp.trackingNumber && x.trackingNumber === shp.trackingNumber)
        )
      ) {
        list.push(shp);
      }
    }
    return list;
  }, [localHqShipments, shipments]);
  const [selectedDeviceForPassport, setSelectedDeviceForPassport] = useState<DeviceIMEI | null>(null);
  const [productStageFilter, setProductStageFilter] = useState<'all' | 'stage1' | 'stage2' | 'stage3' | 'sold'>('all');
  const [productSearch, setProductSearch] = useState('');
  const [selectedProductConsignment, setSelectedProductConsignment] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedPo, setSelectedPo] = useState<PurchaseOrder | null>(null);
  const [selectedSupplierForDetails, setSelectedSupplierForDetails] = useState<Supplier | null>(null);
  const [selectedAgentForDetails, setSelectedAgentForDetails] = useState<ShippingAgent | null>(null);
  const [selectedShipmentForDetails, setSelectedShipmentForDetails] = useState<ShipmentTracking | null>(null);
  const [selectedPipelineShipment, setSelectedPipelineShipment] = useState<ShipmentTracking | null>(null);
  const [copiedPortalId, setCopiedPortalId] = useState<string | null>(null);
  const [supplierModalTab, setSupplierModalTab] = useState<'pos' | 'shipments' | 'inventory'>('pos');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Production Action Modals State
  const [showCreatePoModal, setShowCreatePoModal] = useState(false);
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [showAddAgentModal, setShowAddAgentModal] = useState(false);
  const [showCreateShipmentModal, setShowCreateShipmentModal] = useState(false);
  const [showRecordPaymentModal, setShowRecordPaymentModal] = useState(false);
  const [scanImeiModal, setScanImeiModal] = useState(false);
  const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(null);
  const [deletingAgent, setDeletingAgent] = useState<ShippingAgent | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Form State: Create Purchase Order
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poCurrency, setPoCurrency] = useState<string>('USD');
  const [poExchangeRate, setPoExchangeRate] = useState<number>(121.5);
  const [poDeliveryDate, setPoDeliveryDate] = useState<string>('');
  const [poNotes, setPoNotes] = useState<string>('');
  const [poItems, setPoItems] = useState<Array<{
    modelName: string;
    storage: string;
    color: string;
    grade: string;
    quantityOrdered: number;
    unitPrice: number;
  }>>([
    {
      modelName: 'iPhone 15 Pro',
      storage: '128 GB',
      color: 'Natural Titanium',
      grade: 'Grade A+ Pristine',
      quantityOrdered: 20,
      unitPrice: 850,
    },
  ]);

  // Form State: Add Global Supplier
  const [supName, setSupName] = useState('');
  const [supCode, setSupCode] = useState('');
  const [supCountry, setSupCountry] = useState('United Arab Emirates');
  const [supCity, setSupCity] = useState('Dubai');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supCurrency, setSupCurrency] = useState<string>('AED');
  const [supBankName, setSupBankName] = useState('Emirates NBD');
  const [supSwift, setSupSwift] = useState('');
  const [supAccount, setSupAccount] = useState('');

  // Form State: Add Shipping Agent
  const [agtName, setAgtName] = useState('');
  const [agtCode, setAgtCode] = useState('');
  const [agtContact, setAgtContact] = useState('');
  const [agtPhone, setAgtPhone] = useState('');
  const [agtEmail, setAgtEmail] = useState('');
  const [agtMode, setAgtMode] = useState<string>('air_freight');
  const [agtPort, setAgtPort] = useState<string>('Dhaka Airport Cargo (DAC)');
  const [agtRate, setAgtRate] = useState<number>(850);
  const [agtCustomsFee, setAgtCustomsFee] = useState<number>(15000);

  // Form State: Create Shipment Consignment
  const [shpPoId, setShpPoId] = useState('');
  const [shpAgentId, setShpAgentId] = useState('');
  const [shpAwb, setShpAwb] = useState('');
  const [shpMode, setShpMode] = useState<string>('air');
  const [shpFreightBDT, setShpFreightBDT] = useState<number>(85000);
  const [shpCustomsDutyBDT, setShpCustomsDutyBDT] = useState<number>(180000);
  const [shpClearingBDT, setShpClearingBDT] = useState<number>(20000);
  const [shpUnits, setShpUnits] = useState<number>(20);
  const [shpArrivalDate, setShpArrivalDate] = useState<string>('');
  const [shpNotes, setShpNotes] = useState<string>('');

  // Form State: Record Wire / Supplier Payment
  const [pmtPayableType, setPmtPayableType] = useState<'supplier' | 'shipping_agent'>('supplier');
  const [pmtTargetId, setPmtTargetId] = useState('');
  const [pmtAmountBDT, setPmtAmountBDT] = useState<number>(1000000);
  const [pmtMethod, setPmtMethod] = useState<string>('SWIFT Wire');
  const [pmtReference, setPmtReference] = useState('');
  const [pmtNotes, setPmtNotes] = useState('');

  // Form State: Enhanced Physical Goods Receipt Console
  const [scanShipmentId, setScanShipmentId] = useState('');
  const [scanReceivedBy, setScanReceivedBy] = useState('Tanvir Ahmed (Warehouse Operations Lead)');
  const [scanSerial, setScanSerial] = useState('');
  const [scanImei1, setScanImei1] = useState('');
  const [scanBattery, setScanBattery] = useState<number>(96);
  const [scanGrade, setScanGrade] = useState<string>('Grade A+ Like-New');
  const [scanRetailPrice, setScanRetailPrice] = useState<number>(115000);
  const [scanQcNotes, setScanQcNotes] = useState('Verified 42-point hardware inspection passed');
  const [scannedBatch, setScannedBatch] = useState<Array<{
    serialNumber: string;
    imei1: string;
    grade: string;
    batteryHealth: number;
    retailPrice: number;
    qcNotes: string;
    modelName?: string;
  }>>([]);

  useEffect(() => {
    if (devices && devices.length > 0) {
      setDevicesList(devices);
    } else {
      AdminApi.getInventoryDevices()
        .then((res: any) => {
          if (Array.isArray(res) && res.length > 0) {
            const mapped: DeviceIMEI[] = res.map((d: any) => ({
              id: d.id,
              imei: d.imei1 || d.imei || d.serialNumber,
              imei2: d.imei2 || null,
              serial: d.serialNumber || d.serial || 'RN-SN-PENDING',
              model: d.modelName || d.model || 'Certified Smartphone',
              productId: d.productId,
              color: d.color || 'Titanium',
              storage: d.storage || '256 GB',
              grade: d.grade || 'Like-New',
              batteryHealth: d.batteryHealth || 96,
              cycleCount: d.batteryCycles || 40,
              status:
                d.status === 'in_stock'
                  ? 'In Stock'
                  : d.status === 'in_transit'
                  ? 'In Transit'
                  : d.status === 'sold'
                  ? 'Sold'
                  : d.status || 'In Stock',
              currentLocation: d.currentLocationId || 'Central Warehouse (Dhaka)',
              supplierId: 'sup_1',
              supplierName: d.supplierName || 'Apex Global (Dubai)',
              purchaseCostBDT: d.purchaseCost || 88500,
              freightCostBDT: d.freightCost || 2500,
              customsCostBDT: d.customsCost || 6500,
              landedCostBDT: d.landedCost || 97500,
              sellingPriceBDT: d.retailPrice || 112000,
              marginBDT: (d.retailPrice || 112000) - (d.landedCost || 97500),
              qcPassed: d.qcPassed !== false,
              qcNotes: d.qcNotes || '42-point hardware inspection passed',
              batchNumber: d.batchNumber || 'PO-2026-DXB',
            }));
            setDevicesList(mapped);
          }
        })
        .catch(() => {});
    }
  }, [devices]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(label);
    setTimeout(() => setCopiedId(null), 2000);
    showToast(`Copied ${label} to clipboard`);
  };

  const handleCopyPortalUrl = (type: 'supplier' | 'agent', id: string) => {
    const url = `${window.location.origin}/?portal=${type}&id=${encodeURIComponent(id)}`;
    navigator.clipboard.writeText(url);
    setCopiedPortalId(`${type}-${id}`);
    showToast(`Copied ${type === 'supplier' ? 'Supplier' : 'Shipping Agent'} Portal link!`);
    setTimeout(() => setCopiedPortalId(null), 2500);
  };

  const handleOpenStandalonePortal = (type: 'supplier' | 'agent', id: string) => {
    const url = `${window.location.origin}/?portal=${type}&id=${encodeURIComponent(id)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [copiedPasswordId, setCopiedPasswordId] = useState<string | null>(null);
  const [, setPwdVersion] = useState(0);

  const handleCopyPassword = (pwd: string, id: string) => {
    navigator.clipboard.writeText(pwd);
    setCopiedPasswordId(id);
    showToast(`Partner Portal Password copied: ${pwd}`);
    setTimeout(() => setCopiedPasswordId(null), 2500);
  };

  const togglePasswordVisible = (id: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleRegeneratePassword = (type: 'supplier' | 'agent', id: string, name: string) => {
    const newPwd = generateUniquePartnerPassword(type, name);
    setPartnerPassword(id, newPwd);
    showToast(`New unique password generated for ${name}: ${newPwd}`);
    setPwdVersion((v) => v + 1);
  };

  const getPoProductImage = (po: PurchaseOrder) => {
    if (po.imageUrl && po.imageUrl.trim() !== '') return po.imageUrl;
    const linkedShp = shipments.find((s) => s.poNumber === po.poNumber || s.poId === po.id);
    if (linkedShp?.rawShipment?.productImage && linkedShp.rawShipment.productImage.trim() !== '') {
      return linkedShp.rawShipment.productImage;
    }
    if (typeof window !== 'undefined' && po.supplierId) {
      try {
        const savedProds = JSON.parse(localStorage.getItem(`reneoo_products_${po.supplierId}`) || '[]');
        const found = savedProds.find((sp: any) => sp.image && sp.image.trim() !== '');
        if (found?.image) return found.image;
      } catch {}
    }
    const model = (po.targetModel || '').toLowerCase();
    if (model.includes('macbook') || po.poNumber === 'PO-2026-090') {
      return 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80';
    }
    if (model.includes('13') || po.poNumber === 'PO-2026-091') {
      return 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80';
    }
    if (model.includes('s24') || model.includes('samsung') || po.poNumber === 'PO-2026-092') {
      return 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=600&q=80';
    }
    if (model.includes('pixel') || po.poNumber === 'PO-2026-093') {
      return 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=600&q=80';
    }
    return 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80';
  };

  const handleManualSync = async () => {
    if (onRefreshProcurement) {
      setIsSyncing(true);
      try {
        await onRefreshProcurement();
        showToast('Procurement data synced live with PostgreSQL');
      } catch {
        showToast('Sync completed');
      } finally {
        setIsSyncing(false);
      }
    }
  };

  // HANDLERS
  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poSupplierId && suppliers.length > 0) {
      setPoSupplierId(suppliers[0].id);
    }
    const supId = poSupplierId || suppliers[0]?.id;
    if (!supId) {
      showToast('Please select a supplier');
      return;
    }
    if (poItems.length === 0) {
      showToast('Please add at least one line item to the order');
      return;
    }

    setIsSubmitting(true);
    try {
      await AdminApi.createPurchaseOrder({
        supplierId: supId,
        currency: poCurrency,
        exchangeRate: poExchangeRate,
        expectedDeliveryDate: poDeliveryDate || undefined,
        notes: poNotes || 'Issued via Reneoo Procurement Cloud',
        items: poItems.map((it) => ({
          modelName: it.modelName,
          storage: it.storage,
          color: it.color,
          grade: it.grade,
          quantityOrdered: Number(it.quantityOrdered) || 1,
          unitPrice: Number(it.unitPrice) || 0,
        })),
      });

      showToast(`Purchase order successfully generated and registered in PostgreSQL!`);
      setShowCreatePoModal(false);
      if (onRefreshProcurement) await onRefreshProcurement();
    } catch (err: any) {
      showToast(err.message || 'Failed to create purchase order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName || !supEmail || !supPhone) {
      showToast('Please fill in required supplier details');
      return;
    }

    setIsSubmitting(true);
    try {
      const generatedCode = supCode || `SUP-${supCity.slice(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;
      const uniquePass = generateUniquePartnerPassword('supplier', supName);
      const res = await AdminApi.createProcurementSupplier({
        name: supName,
        code: generatedCode,
        country: supCountry,
        city: supCity,
        contactPerson: supContact || 'Operations Lead',
        phone: supPhone,
        email: supEmail,
        currency: supCurrency,
        bankDetails: {
          bankName: supBankName,
          swiftCode: supSwift,
          accountNumber: supAccount,
        },
      });

      const assignedId = res?.id || generatedCode;
      setPartnerPassword(assignedId, uniquePass);
      setPartnerPassword(generatedCode, uniquePass);

      showToast(`Supplier "${supName}" registered! Unique Password: ${uniquePass}`);
      setShowAddSupplierModal(false);
      setSupName('');
      setSupEmail('');
      setSupPhone('');
      if (onRefreshProcurement) await onRefreshProcurement();
    } catch (err: any) {
      showToast(err.message || 'Failed to register supplier');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateShippingAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agtName || !agtPhone) {
      showToast('Please fill in required shipping agent details');
      return;
    }

    setIsSubmitting(true);
    try {
      const code = agtCode || `AGT-${agtName.slice(0, 4).toUpperCase().replace(/\s/g, '')}`;
      const uniquePass = generateUniquePartnerPassword('agent', agtName);
      const res = await AdminApi.createProcurementShippingAgent({
        name: agtName,
        code,
        contactPerson: agtContact || 'Logistics Coordinator',
        phone: agtPhone,
        email: agtEmail || `agent_${Date.now()}@clearing.com.bd`,
        mode: agtMode,
        baseRatePerKg: Number(agtRate) || 850,
        customsHandlingFee: Number(agtCustomsFee) || 15000,
      });

      const assignedId = res?.id || code;
      setPartnerPassword(assignedId, uniquePass);
      setPartnerPassword(code, uniquePass);

      showToast(`Shipping agent "${agtName}" registered! Unique Password: ${uniquePass}`);
      setShowAddAgentModal(false);
      setAgtName('');
      setAgtPhone('');
      setAgtEmail('');
      if (onRefreshProcurement) await onRefreshProcurement();
    } catch (err: any) {
      showToast(err.message || 'Failed to register shipping agent');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSupplier = async (sup: Supplier) => {
    setIsSubmitting(true);
    try {
      await AdminApi.deleteProcurementSupplier(sup.id);
      showToast(`Supplier "${sup.name}" deleted successfully`);
      setDeletingSupplier(null);
      if (selectedSupplierForDetails?.id === sup.id) setSelectedSupplierForDetails(null);
      if (onRefreshProcurement) await onRefreshProcurement();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete supplier');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteShippingAgent = async (ag: ShippingAgent) => {
    setIsSubmitting(true);
    try {
      await AdminApi.deleteProcurementShippingAgent(ag.id);
      showToast(`Shipping agent "${ag.name}" deleted successfully`);
      setDeletingAgent(null);
      if (selectedAgentForDetails?.id === ag.id) setSelectedAgentForDetails(null);
      if (onRefreshProcurement) await onRefreshProcurement();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete shipping agent');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    const poId = shpPoId || pos[0]?.id;
    const agtId = shpAgentId || agents[0]?.id;
    if (!poId || !agtId) {
      showToast('Please select a purchase order and shipping agent');
      return;
    }

    setIsSubmitting(true);
    try {
      const targetPo = pos.find((p) => p.id === poId);
      const poItemId = (targetPo as any)?.items?.[0]?.id || 'poi_default';
      const awb = shpAwb || `AWB-${Math.floor(10000000 + Math.random() * 90000000)}-DAC`;

      await AdminApi.createProcurementShipment({
        poId,
        shippingAgentId: agtId,
        trackingAirwayBill: awb,
        mode: shpMode,
        freightChargeBDT: Number(shpFreightBDT) || 0,
        customsDutyChargeBDT: Number(shpCustomsDutyBDT) || 0,
        clearingChargeBDT: Number(shpClearingBDT) || 0,
        estimatedArrivalDate: shpArrivalDate || undefined,
        notes: shpNotes || 'Consignment in transit to Central Warehouse',
        items: [
          {
            poItemId,
            quantitySent: Number(shpUnits) || 10,
          },
        ],
      });

      showToast(`Shipment ${awb} dispatched! Landed cost allocated per unit.`);
      setShowCreateShipmentModal(false);
      if (onRefreshProcurement) await onRefreshProcurement();
    } catch (err: any) {
      showToast(err.message || 'Failed to dispatch shipment consignment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = pmtTargetId || (pmtPayableType === 'supplier' ? suppliers[0]?.id : agents[0]?.id);
    if (!targetId) {
      showToast('Please select payable entity');
      return;
    }
    if (!pmtAmountBDT || pmtAmountBDT <= 0) {
      showToast('Please enter a valid payment amount');
      return;
    }

    setIsSubmitting(true);
    try {
      await AdminApi.recordProcurementPayment({
        payableType: pmtPayableType,
        supplierId: pmtPayableType === 'supplier' ? targetId : undefined,
        shippingAgentId: pmtPayableType === 'shipping_agent' ? targetId : undefined,
        amountBDT: Number(pmtAmountBDT),
        paymentMethod: pmtMethod,
        transactionReference: pmtReference || `SWIFT-WIRE-${Date.now().toString().slice(-6)}`,
        notes: pmtNotes || 'Procurement wire transfer settlement',
      });

      showToast(`Payment of ৳${Number(pmtAmountBDT).toLocaleString()} registered! Outstanding dues updated.`);
      setShowRecordPaymentModal(false);
      setPmtReference('');
      setPmtNotes('');
      if (onRefreshProcurement) await onRefreshProcurement();
    } catch (err: any) {
      showToast(err.message || 'Failed to record payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddUnitToQueue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanSerial && !scanImei1) {
      showToast('Please enter or scan a Serial Number or IMEI');
      return;
    }

    const cleanSerial = (scanSerial || `RN-SN-${Math.floor(100000 + Math.random() * 900000)}`).trim();
    const cleanImei = (scanImei1 || `3589${Math.floor(10000000000 + Math.random() * 90000000000)}`).trim();

    if (scannedBatch.some((u) => u.serialNumber === cleanSerial || u.imei1 === cleanImei)) {
      showToast('Duplicate Serial Number or IMEI already in intake queue');
      return;
    }

    setScannedBatch((prev) => [
      ...prev,
      {
        serialNumber: cleanSerial,
        imei1: cleanImei,
        grade: scanGrade,
        batteryHealth: Number(scanBattery) || 96,
        retailPrice: Number(scanRetailPrice) || 115000,
        qcNotes: scanQcNotes,
      },
    ]);

    setScanSerial('');
    setScanImei1('');
    showToast(`Added Serial ${cleanSerial} to intake queue (${scannedBatch.length + 1} total)`);
  };

  const handleVerifyGoodsReceipt = async () => {
    const shipmentId = scanShipmentId || shipments[0]?.id;
    if (!shipmentId) {
      showToast('Please select a shipment to verify receipt');
      return;
    }
    if (scannedBatch.length === 0) {
      showToast('Intake queue is empty. Scan at least one hardware unit before proceeding');
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedShipmentObj = shipments.find((s) => s.id === shipmentId) as any;
      const poItemId = selectedShipmentObj?.rawShipment?.items?.[0]?.poItemId || 'poi_1';

      await AdminApi.verifyGoodsReceipt(shipmentId, {
        receivedBy: scanReceivedBy || 'Tanvir Ahmed (Warehouse Lead)',
        notes: `Intake verified for shipment ${selectedShipmentObj?.shipmentNumber || shipmentId}`,
        scannedUnits: scannedBatch.map((unit) => ({
          serialNumber: unit.serialNumber,
          imei1: unit.imei1,
          poItemId,
          batteryHealth: unit.batteryHealth,
          grade: unit.grade,
          retailPrice: unit.retailPrice,
          qcNotes: unit.qcNotes,
        })),
      });

      showToast(`🎉 Success! ${scannedBatch.length} physical units provisioned directly into inventory with calculated landed cost!`);
      setScannedBatch([]);
      setScanImeiModal(false);
      if (onRefreshProcurement) await onRefreshProcurement();
    } catch (err: any) {
      showToast(err.message || 'Failed to verify goods receipt');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculations
  const totalBilled = suppliers.reduce((acc, s) => acc + s.totalBilled, 0);
  const totalDues = suppliers.reduce((acc, s) => acc + s.outstandingDue, 0);
  const unitsInTransit = shipments
    .filter((s) => s.status !== 'Inspected & Received')
    .reduce((acc, s) => acc + s.unitsCount, 0);

  const filteredPos = pos.filter(
    (p) =>
      p.poNumber.toLowerCase().includes(search.toLowerCase()) ||
      p.supplierName.toLowerCase().includes(search.toLowerCase()) ||
      p.targetModel.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Module Title & Quick Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
                Procurement & Global Supply Chain
              </h1>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            title="Sync live records from PostgreSQL database"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-sky-600 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Live Sync'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (suppliers.length > 0 && !pmtTargetId) setPmtTargetId(suppliers[0].id);
              setShowRecordPaymentModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-bold shadow-2xs transition-all cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
            <span>Record Payment</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (shipments.length > 0 && !scanShipmentId) setScanShipmentId(shipments[0].id);
              setScanImeiModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 text-emerald-100" />
            <span>Verify Goods Receipt (Scan IMEI)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (suppliers.length > 0 && !poSupplierId) setPoSupplierId(suppliers[0].id);
              setShowCreatePoModal(true);
            }}
            className="flex items-center gap-1.5 btn-futuristic text-xs font-bold px-4 py-2 rounded-2xl shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Issue Purchase Order</span>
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
                <Truck className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Units In Transit</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Dubai DXB & Hong Kong HKG">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {unitsInTransit}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>Across 2 Shipments</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Total Billed (YTD)</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="AED & USD Multi-currency">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              ৳{(totalBilled / 1000000).toFixed(1)}M
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>Procured</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Supplier Dues</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Within net-30 day window">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              ৳{(totalDues / 100000).toFixed(1)}L
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
              <span>Scheduled Wire</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Clearing Agents</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Airport Cargo & CTG Sea Port">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {agents.length} Agents
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>Active C&F</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3.5">
        <button
          onClick={() => setActiveSubTab('pos')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
            activeSubTab === 'pos'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Purchase Orders ({pos.length})
        </button>
        <button
          onClick={() => setActiveSubTab('shipments')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
            activeSubTab === 'shipments'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Active Shipments ({allActiveShipments.length})
        </button>
        <button
          onClick={() => setActiveSubTab('suppliers')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
            activeSubTab === 'suppliers'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Global Suppliers ({suppliers.length})
        </button>
        <button
          onClick={() => setActiveSubTab('agents')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all ${
            activeSubTab === 'agents'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Shipping Agents ({agents.length})
        </button>
        <button
          onClick={() => setActiveSubTab('products')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all flex items-center gap-2 ${
            activeSubTab === 'products'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25'
              : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50'
          }`}
        >
          <Barcode className="w-4 h-4 text-emerald-500" />
          <span>Device inventory ({devicesList.length})</span>
        </button>
        <button
          onClick={() => setActiveSubTab('portals')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all flex items-center gap-2 ${
            activeSubTab === 'portals'
              ? 'bg-gradient-to-r from-sky-700 to-indigo-800 text-white shadow-md shadow-indigo-600/25'
              : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-indigo-400" />
          <span>Partner Portals &amp; Live Sync</span>
        </button>
      </div>

      {/* SUB-TAB 1: PURCHASE ORDERS */}
      {activeSubTab === 'pos' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search PO, supplier, device model..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="text-xs text-slate-500 font-medium">
                Showing {filteredPos.length} purchase orders
              </div>
              <button
                type="button"
                onClick={() => {
                  if (suppliers.length > 0 && !poSupplierId) setPoSupplierId(suppliers[0].id);
                  setShowCreatePoModal(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold shadow-2xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Issue Purchase Order</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-4 px-5">PO Number & Date</th>
                  <th className="py-4 px-5">Supplier & Origin</th>
                  <th className="py-4 px-5">Target Model</th>
                  <th className="py-4 px-5">Units (Recv / Ord)</th>
                  <th className="py-4 px-5">Cost (Foreign / BDT)</th>
                  <th className="py-4 px-5">Payment Dues</th>
                  <th className="py-4 px-5">Status & Pipeline</th>
                  <th className="py-4 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPos.map((p) => {
                  const due = p.totalBDT - p.paidBDT;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5">
                        <span className="font-extrabold text-[#0c4a6e] block text-sm">{p.poNumber}</span>
                        <span className="text-xs text-slate-500">{p.orderDate}</span>
                      </td>
                      <td className="py-4 px-5 font-semibold text-slate-800 text-sm">
                        {p.supplierName}
                      </td>
                      <td className="py-4 px-5">
                        <div
                          onClick={() => setSelectedPo(p)}
                          className="flex items-center gap-3 group cursor-pointer"
                          title="Click to view device details & purchase order"
                        >
                          <div className="relative w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center group-hover:ring-2 group-hover:ring-sky-500/50 transition-all shadow-2xs">
                            <img
                              src={getPoProductImage(p)}
                              alt={p.targetModel}
                              onError={(e) => {
                                const img = e.currentTarget as HTMLImageElement;
                                img.onerror = null;
                                img.src = getDeviceFallbackSvg(p.targetModel);
                              }}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              loading="lazy"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 group-hover:text-sky-600 transition-colors block truncate max-w-[210px] text-sm">
                              {p.targetModel}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-xs text-sky-700 font-semibold truncate max-w-[130px]">
                                {p.variant}
                              </span>
                              {p.grade && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold shrink-0 border border-slate-200">
                                  {p.grade.split(' ')[0]}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-1.5 font-bold text-sm">
                          <span className="text-emerald-600">{p.receivedQty}</span>
                          <span className="text-slate-300">/</span>
                          <span className="text-slate-900">{p.orderedQty}</span>
                        </div>
                        <div className="w-20 h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${(p.receivedQty / p.orderedQty) * 100}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-900 block text-sm">
                          ৳{(p.totalBDT / 1000).toLocaleString('en-IN')}k
                        </span>
                        <span className="text-xs text-slate-500">
                          {p.unitPriceForeign} {p.currency} @ {p.exchangeRateBDT}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        {due > 0 ? (
                          <span className="font-bold text-rose-600 block text-sm">
                            ৳{(due / 1000).toLocaleString('en-IN')}k Due
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Fully Paid
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                            p.status === 'In Inventory'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : p.status === 'In Transit'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedPo(p)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200/80 text-xs font-bold cursor-pointer transition-all shadow-2xs hover:shadow-xs active:scale-95"
                            title="See full PO & device details"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-600" />
                            <span>Details</span>
                          </button>
                          <select
                            value={p.status}
                            onChange={(e) => {
                              if (onUpdatePoStatus) {
                                onUpdatePoStatus(p.id, e.target.value as PurchaseOrder['status']);
                              }
                              showToast(`Updated ${p.poNumber} status to ${e.target.value}`);
                            }}
                            className="text-[11px] bg-slate-50 hover:bg-white border border-slate-200 rounded-xl px-2 py-1 font-semibold focus:outline-none cursor-pointer"
                          >
                            <option value="Ordered">Ordered</option>
                            <option value="Supplier Preparing">Supplier Preparing</option>
                            <option value="Agent Received">Agent Received</option>
                            <option value="In Transit">In Transit</option>
                            <option value="Received at Warehouse">Received at Warehouse</option>
                            <option value="In Inventory">In Inventory</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      

      {/* SUB-TAB 2: SHIPMENTS */}
      {activeSubTab === 'shipments' && (
        <div className="space-y-5">
          {/* Inbound Shipment Pipeline Header */}
          <div className="bg-gradient-to-r from-sky-950 via-[#0c4a6e] to-[#0369a1] text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-sky-800/40 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 text-sky-200">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    Shipment Pipeline
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (pos.length > 0 && !shpPoId) setShpPoId(pos[0].id);
                  if (agents.length > 0 && !shpAgentId) setShpAgentId(agents[0].id);
                  setShowCreateShipmentModal(true);
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-sky-950 hover:bg-sky-50 text-xs font-bold shadow-md transition-all cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4 text-sky-700" />
                <span>New Shipment</span>
              </button>
            </div>

            {/* Pipeline Stage Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mt-6 pt-5 border-t border-white/10 relative z-10">
              {/* Stage 1 */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-sky-400/30 text-sky-200 font-black text-xs flex items-center justify-center border border-sky-400/30">1</span>
                  <span className="font-bold text-white text-sm">Supplier Dispatch</span>
                </div>
                <span className="text-sm font-black text-white px-3 py-1 rounded-xl bg-white/15">
                  {allActiveShipments.length}
                </span>
              </div>

              {/* Stage 2 */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-amber-400/30 text-amber-200 font-black text-xs flex items-center justify-center border border-amber-400/30">2</span>
                  <span className="font-bold text-white text-sm">Customs Clearing</span>
                </div>
                <span className="text-sm font-black text-amber-300 px-3 py-1 rounded-xl bg-white/15">
                  {allActiveShipments.filter((s) => s.status === 'Dispatched to Hub' || s.status === 'Customs Clearance' || s.status === 'Departed Origin' || s.status === 'In Transit').length}
                </span>
              </div>

              {/* Stage 3 */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-emerald-400/30 text-emerald-200 font-black text-xs flex items-center justify-center border border-emerald-400/30">3</span>
                  <span className="font-bold text-white text-sm">Warehouse Intake</span>
                </div>
                <span className="text-sm font-black text-emerald-300 px-3 py-1 rounded-xl bg-white/15">
                  {allActiveShipments.filter((s) => s.status === 'Inspected & Received' || (s.status as string) === 'verified_and_stocked').length}
                </span>
              </div>
            </div>
          </div>

          {/* Consignments List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-slate-900">
                Active shipments ({allActiveShipments.length})
              </h3>
              <span className="text-xs text-slate-500">Live status</span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {allActiveShipments.map((s) => {
                const matchedPo = pos.find((p) => p.poNumber === s.poNumber);
                const isStage1Complete = true; // Supplier has uploaded and dispatched
                const isStage2Complete =
                  s.status === 'Dispatched to Hub' ||
                  s.status === 'Inspected & Received' ||
                  (s.status as string) === 'on_going_warehouse' ||
                  (s.status as string) === 'customs_cleared';
                const isStage3Complete =
                  s.status === 'Inspected & Received' ||
                  (s.status as string) === 'verified_and_stocked';

                const productTitle =
                  s.rawShipment?.productModel ||
                  matchedPo?.targetModel ||
                  (s.poNumber === 'PO-2026-089' ? 'Apple iPhone 15 Pro' :
                   s.poNumber === 'PO-2026-090' ? 'Apple MacBook Air M2' :
                   s.poNumber === 'PO-2026-091' ? 'Apple iPhone 13' :
                   s.poNumber === 'PO-2026-092' ? 'Samsung Galaxy S24 Ultra' :
                   s.poNumber === 'PO-2026-093' ? 'Google Pixel 8 Pro' :
                   'Certified Devices Batch');

                return (
                  <div
                    key={s.id}
                    className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4 hover:shadow-md hover:border-sky-300 transition-all"
                  >
                    {/* Consignment Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 shrink-0 shadow-2xs bg-slate-900 flex items-center justify-center relative">
                          <img
                            src={
                              (s.rawShipment?.productImage && s.rawShipment.productImage.trim() !== '')
                                ? s.rawShipment.productImage
                                : (matchedPo?.imageUrl && matchedPo.imageUrl.trim() !== '')
                                ? matchedPo.imageUrl
                                : matchedPo
                                ? getPoProductImage(matchedPo)
                                : getPoProductImage({
                                    targetModel: productTitle,
                                    poNumber: s.poNumber,
                                  } as any)
                            }
                            alt={productTitle}
                            onClick={() => matchedPo && setSelectedPo(matchedPo)}
                            onError={(e) => {
                              const img = e.currentTarget as HTMLImageElement;
                              img.onerror = null;
                              img.src = getDeviceFallbackSvg(productTitle);
                            }}
                            className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                            title="Click to view Purchase Order & handset details"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-lg border border-sky-200">
                              {s.shipmentNumber}
                            </span>
                            <span className="text-xs text-slate-400">•</span>
                            <span className="text-xs font-semibold text-slate-600">
                              AWB: {s.trackingNumber || s.rawShipment?.trackingAirwayBill || s.rawShipment?.billOfLadingAWB || 'AWB-2026-DAC'}
                            </span>
                          </div>
                          <h4 className="font-extrabold text-slate-900 text-base mt-0.5">
                            {productTitle}
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-medium mt-0.5">
                            <span>
                              PO: <strong className="text-slate-700">{s.poNumber}</strong>
                            </span>
                            {s.rawShipment?.productSpecs && (
                              <>
                                <span>•</span>
                                <span className="text-slate-600 font-semibold">{s.rawShipment.productSpecs}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                          isStage3Complete
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isStage2Complete
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {isStage3Complete
                            ? 'Inspected & Received'
                            : isStage2Complete
                            ? 'Dispatched to Hub (En Route)'
                            : s.status}
                        </span>
                      </div>
                    </div>

                    {/* 3-Stage Visual Pipeline Bar for this Shipment */}
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center justify-between">
                        <span>Cross-Portal Live Pipeline Flow</span>
                        <span className="text-sky-700 font-semibold font-mono">
                          {isStage3Complete ? 'Stage 3 of 3 Completed' : isStage2Complete ? 'Stage 2 Completed • En Route to Stage 3' : 'Stage 1 Completed • In Stage 2'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Step 1: Supplier Portal Upload */}
                        <div className={`p-3 rounded-xl border transition-all ${
                          isStage1Complete ? 'bg-sky-50/70 border-sky-200 text-sky-950' : 'bg-white border-slate-200 text-slate-600'
                        }`}>
                          <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-sky-600" />
                              1. Supplier Uploaded
                            </span>
                            <span className="text-[10px] bg-sky-200/60 text-sky-800 px-1.5 py-0.5 rounded font-mono">
                              Portal Dispatched
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">
                            <strong>{s.supplierName}</strong> ({s.origin})
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {s.unitsCount} Handsets Manifested
                          </p>
                        </div>

                        {/* Step 2: C&F Agent Customs Clearance */}
                        <div className={`p-3 rounded-xl border transition-all ${
                          isStage2Complete
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                            : 'bg-amber-50/70 border-amber-200 text-amber-950'
                        }`}>
                          <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span className="flex items-center gap-1.5">
                              {isStage2Complete ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                              )}
                              2. C&amp;F Agent Customs
                            </span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                              isStage2Complete ? 'bg-emerald-200/60 text-emerald-800' : 'bg-amber-200/60 text-amber-800'
                            }`}>
                              {isStage2Complete ? 'Duty Cleared' : 'In Assessment'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">
                            <strong>{s.agentName}</strong> (DAC Cargo)
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Customs Duty: ৳{s.clearingCostEstBDT.toLocaleString('en-IN')}
                          </p>
                        </div>

                        {/* Step 3: HQ Warehouse Intake */}
                        <div className={`p-3 rounded-xl border transition-all ${
                          isStage3Complete
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                            : isStage2Complete
                            ? 'bg-sky-50/70 border-sky-200 text-sky-950'
                            : 'bg-white border-slate-200 text-slate-400'
                        }`}>
                          <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span className="flex items-center gap-1.5">
                              {isStage3Complete ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Building2 className="w-4 h-4 text-sky-600" />
                              )}
                              3. Warehouse Intake
                            </span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                              isStage3Complete ? 'bg-emerald-200/60 text-emerald-800' : 'bg-slate-200 text-slate-700'
                            }`}>
                              {isStage3Complete ? 'IMEIs Stocked' : 'Dock Receiving'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">
                            <strong>{s.destination}</strong>
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            ETA: {s.estimatedArrival}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        <span>Total Units: <strong className="text-slate-900">{s.unitsCount} Phones</strong></span>
                        <span>•</span>
                        <span>Clearing Fee: <strong className="text-slate-900">৳{s.clearingCostEstBDT.toLocaleString('en-IN')}</strong></span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Track Individual Handsets in this Flow */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProductConsignment(s.shipmentNumber);
                            setProductSearch(s.supplierName.split(' ')[0] || '');
                            setActiveSubTab('products');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>View devices ({s.unitsCount})</span>
                        </button>

                        {/* Primary Cross-Portal Audit Tracker */}
                        <button
                          type="button"
                          onClick={() => setSelectedPipelineShipment(s)}
                          className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span>Track shipment</span>
                        </button>

                        {/* Inward Warehouse Scan Action (if not yet completed) */}
                        {!isStage3Complete ? (
                          <button
                            type="button"
                            onClick={() => {
                              setScanShipmentId(s.id);
                              setScanImeiModal(true);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                          >
                            <Barcode className="w-3.5 h-3.5" />
                            <span>Receive &amp; Scan IMEIs</span>
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1 border border-emerald-200">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>IMEIs Stocked</span>
                          </span>
                        )}

                        {/* Full Details Modal */}
                        <button
                          type="button"
                          onClick={() => setSelectedShipmentForDetails(s)}
                          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                          title="View Technical Flight & Cost Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      

      {/* SUB-TAB 3: SUPPLIERS */}
      {activeSubTab === 'suppliers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 px-1">
            <h3 className="text-sm font-bold text-slate-900">
              Certified Global Suppliers ({suppliers.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowAddSupplierModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-2xs hover:shadow-md transition-all cursor-pointer self-start sm:self-auto shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Register Global Supplier</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {suppliers.map((sup) => (
              <div
                key={sup.id}
                className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold font-mono px-2.5 py-0.5 rounded-lg bg-sky-50 text-[#0284c7] border border-sky-200/60">
                      {sup.code}
                    </span>
                    <span className="text-xs font-bold text-amber-500 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {sup.rating}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base">{sup.name}</h3>
                  <span className="text-xs text-slate-500 block mb-3 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-rose-500" />
                    {sup.city}, {sup.country} ({sup.currency})
                  </span>

                  <div className="space-y-1.5 text-xs text-slate-600 mb-4 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <p className="flex justify-between">
                      <span className="text-slate-400">Rep:</span>
                      <strong>{sup.contactPerson}</strong>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-400">Email:</span>
                      <span className="text-slate-700 truncate max-w-[160px]">{sup.email}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-400">Phone:</span>
                      <span className="font-mono text-slate-700">{sup.phone}</span>
                    </p>
                  </div>

                  {/* Private Standalone Portal Access Section */}
                  <div className="p-3 rounded-2xl bg-sky-50/70 border border-sky-200/70 space-y-2 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-sky-900 flex items-center gap-1">
                        <Globe className="w-3 h-3 text-sky-600" />
                        Supplier Portal Link
                      </span>
                      <span className="text-[10px] font-mono text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded">
                        Isolated
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyPortalUrl('supplier', sup.id)}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-white border border-sky-200 hover:bg-sky-100 text-sky-800 text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs"
                      >
                        {copiedPortalId === `supplier-${sup.id}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700">Link Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-sky-600" />
                            <span>Copy Portal URL</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenStandalonePortal('supplier', sup.id)}
                        title="Open Supplier Portal in Standalone Tab"
                        className="py-1.5 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Partner Unique Access Password */}
                    {(() => {
                      const supPwd = getPartnerPassword('supplier', sup.id, sup.name);
                      const isVisible = !!visiblePasswords[sup.id];
                      return (
                        <div className="pt-2 border-t border-sky-200/60 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Key className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="text-[11px] font-bold text-slate-600 shrink-0">Password:</span>
                            <span className="font-mono font-bold text-xs text-sky-950 bg-white px-2 py-0.5 rounded border border-sky-200 truncate">
                              {isVisible ? supPwd : '••••••••••••'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => togglePasswordVisible(sup.id)}
                              className="p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-white transition-colors cursor-pointer"
                              title={isVisible ? 'Hide Password' : 'Show Password'}
                            >
                              {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyPassword(supPwd, sup.id)}
                              className="px-2 py-1 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                              title="Copy password to send to supplier"
                            >
                              {copiedPasswordId === sup.id ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div>
                  <div className="pt-3 border-t border-slate-100 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Shipped:</span>
                      <span className="font-bold text-slate-900">{sup.totalShippedUnits} Units</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Outstanding Due:</span>
                      <span className="font-bold text-rose-600">
                        ৳{sup.outstandingDue.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSupplierForDetails(sup);
                        setSupplierModalTab('pos');
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingSupplier(sup);
                      }}
                      title="Delete Supplier"
                      className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-600 hover:text-rose-700 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      

      {/* SUB-TAB 4: SHIPPING AGENTS */}
      {activeSubTab === 'agents' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 px-1">
            <h3 className="text-sm font-bold text-slate-900">
              Customs Clearing &amp; Forwarding Agents ({agents.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowAddAgentModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-2xs hover:shadow-md transition-all cursor-pointer self-start sm:self-auto shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Shipping Agent</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.map((ag) => (
              <div
                key={ag.id}
                className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base">{ag.name}</h3>
                      <span className="text-xs text-indigo-600 font-semibold flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-indigo-500" />
                        {ag.clearingPort}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#0c4a6e] bg-sky-50 border border-sky-200/80 px-2.5 py-1 rounded-xl">
                      ৳{ag.ratePerKg} / kg
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <p className="flex justify-between">
                      <span className="text-slate-400">Broker:</span>
                      <strong>{ag.contactPerson}</strong>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-400">Phone:</span>
                      <span className="font-mono text-slate-700">{ag.phone}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-400">Email:</span>
                      <span className="text-slate-700 truncate max-w-[200px]">{ag.email}</span>
                    </p>
                  </div>

                  {/* Private Standalone Forwarder Portal Access Section */}
                  <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-amber-900 flex items-center gap-1">
                        <Plane className="w-3 h-3 text-amber-600" />
                        Shipping Agent Portal Link
                      </span>
                      <span className="text-[10px] font-mono text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                        Customs Console
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyPortalUrl('agent', ag.id)}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-white border border-amber-200 hover:bg-amber-100 text-amber-800 text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs"
                      >
                        {copiedPortalId === `agent-${ag.id}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700">Link Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-amber-600" />
                            <span>Copy Portal URL</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenStandalonePortal('agent', ag.id)}
                        title="Open Shipping Agent Portal in Standalone Tab"
                        className="py-1.5 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Partner Unique Access Password */}
                    {(() => {
                      const agtPwd = getPartnerPassword('agent', ag.id, ag.name);
                      const isVisible = !!visiblePasswords[ag.id];
                      return (
                        <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Key className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="text-[11px] font-bold text-slate-600 shrink-0">Password:</span>
                            <span className="font-mono font-bold text-xs text-amber-950 bg-white px-2 py-0.5 rounded border border-amber-200 truncate">
                              {isVisible ? agtPwd : '••••••••••••'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => togglePasswordVisible(ag.id)}
                              className="p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-white transition-colors cursor-pointer"
                              title={isVisible ? 'Hide Password' : 'Show Password'}
                            >
                              {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyPassword(agtPwd, ag.id)}
                              className="px-2 py-1 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                              title="Copy password to send to shipping agent"
                            >
                              {copiedPasswordId === ag.id ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs pt-3 border-t border-slate-100">
                    <span className="text-slate-500">Total Handled: <strong className="text-slate-900">{ag.totalShipmentsHandled} Shipments</strong></span>
                    <span className="text-rose-600 font-bold">Due: ৳{ag.outstandingClearingDues.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex items-center gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => setSelectedAgentForDetails(ag)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingAgent(ag);
                      }}
                      title="Delete Shipping Agent"
                      className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-600 hover:text-rose-700 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      

      

      

      
      {/* SUB-TAB 5: INDIVIDUAL DEVICES */}
      {activeSubTab === 'products' && (() => {
        const filteredDevices = devicesList.filter((d) => {
          const q = productSearch.toLowerCase().trim();
          const matchesSearch =
            !q ||
            d.model.toLowerCase().includes(q) ||
            d.imei.toLowerCase().includes(q) ||
            (d.imei2 && d.imei2.toLowerCase().includes(q)) ||
            d.serial.toLowerCase().includes(q) ||
            (d.color && d.color.toLowerCase().includes(q)) ||
            (d.storage && d.storage.toLowerCase().includes(q)) ||
            (d.supplierName && d.supplierName.toLowerCase().includes(q)) ||
            (d.batchNumber && d.batchNumber.toLowerCase().includes(q));

          let matchesStage = true;
          if (productStageFilter === 'stage1') {
            matchesStage = d.status === 'In Transit' || (d.currentLocation && d.currentLocation.toLowerCase().includes('origin'));
          } else if (productStageFilter === 'stage2') {
            matchesStage = (d.customsCostBDT || 0) > 0 || d.status === 'In Transit';
          } else if (productStageFilter === 'stage3') {
            matchesStage = d.status === 'In Stock';
          } else if (productStageFilter === 'sold') {
            matchesStage = d.status === 'Sold';
          }

          let matchesConsignment = true;
          if (selectedProductConsignment !== 'all') {
            matchesConsignment = d.batchNumber === selectedProductConsignment || d.batchNumber?.includes(selectedProductConsignment);
          }

          return matchesSearch && matchesStage && matchesConsignment;
        });

        const stage1Count = devicesList.filter((d) => d.status === 'In Transit').length;
        const stage2Count = devicesList.filter((d) => (d.customsCostBDT || 0) > 0).length;
        const stage3Count = devicesList.filter((d) => d.status === 'In Stock').length;
        const soldCount = devicesList.filter((d) => d.status === 'Sold').length;

        return (
          <div className="space-y-5">
            {/* Header Banner - Styled matching Active Shipments */}
            <div className="bg-gradient-to-r from-sky-950 via-[#0c4a6e] to-[#0369a1] text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-sky-800/40 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 text-sky-200">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      Device Unit Inventory
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setProductSearch('');
                      setProductStageFilter('all');
                      setSelectedProductConsignment('all');
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-all cursor-pointer shadow-xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScanImeiModal(true)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-sky-950 hover:bg-sky-50 text-xs font-bold shadow-md transition-all cursor-pointer shrink-0"
                  >
                    <Barcode className="w-4 h-4 text-sky-700" />
                    <span>Receive New Device</span>
                  </button>
                </div>
              </div>

              {/* Metric Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6 pt-5 border-t border-white/10 relative z-10">
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                  <span className="font-bold text-white text-sm">Total Units</span>
                  <span className="text-sm font-black text-white px-3 py-1 rounded-xl bg-white/15">
                    {devicesList.length}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                  <span className="font-bold text-white text-sm">In Transit</span>
                  <span className="text-sm font-black text-sky-300 px-3 py-1 rounded-xl bg-white/15">
                    {stage1Count}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                  <span className="font-bold text-white text-sm">Customs Cleared</span>
                  <span className="text-sm font-black text-amber-300 px-3 py-1 rounded-xl bg-white/15">
                    {stage2Count}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                  <span className="font-bold text-white text-sm">In Warehouse</span>
                  <span className="text-sm font-black text-emerald-300 px-3 py-1 rounded-xl bg-white/15">
                    {stage3Count}
                  </span>
                </div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by model, serial number, IMEI, or supplier..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium text-slate-800"
                  />
                  {productSearch && (
                    <button
                      type="button"
                      onClick={() => setProductSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-slate-500 mr-1">Status:</span>
                  {[
                    { id: 'all', label: `All (${devicesList.length})` },
                    { id: 'stage1', label: `In transit (${stage1Count})` },
                    { id: 'stage2', label: `Customs (${stage2Count})` },
                    { id: 'stage3', label: `In stock (${stage3Count})` },
                    { id: 'sold', label: `Sold (${soldCount})` },
                  ].map((filter) => (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => setProductStageFilter(filter.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                        productStageFilter === filter.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Consignment Quick Chips */}
              <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-400 font-medium">Shipment:</span>
                <button
                  type="button"
                  onClick={() => setSelectedProductConsignment('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    selectedProductConsignment === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  All shipments
                </button>
                {shipments.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedProductConsignment(s.shipmentNumber)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                      selectedProductConsignment === s.shipmentNumber
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-50 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                    }`}
                  >
                    <span>{s.shipmentNumber}</span>
                    <span className="text-[11px] opacity-75">({s.unitsCount})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Device unit registry ({filteredDevices.length})
                  </h3>
                  <span className="text-xs text-slate-500">Tracked items with serial numbers and landed costs</span>
                </div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  Active tracking
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold text-xs border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Device details</th>
                      <th className="py-3 px-4">Supplier &amp; cost</th>
                      <th className="py-3 px-4">Customs &amp; freight</th>
                      <th className="py-3 px-4">Stock &amp; location</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDevices.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-400">
                          <Smartphone className="w-8 h-8 mx-auto mb-2 opacity-40" />
                          <p className="font-semibold text-sm text-slate-600">No devices found</p>
                          <p className="text-xs text-slate-400 mt-0.5">Try adjusting your search query or filters</p>
                        </td>
                      </tr>
                    ) : (
                      filteredDevices.map((d) => {
                        const purchaseCost = d.purchaseCostBDT || 88500;
                        const freightCost = d.freightCostBDT || 2500;
                        const customsCost = d.customsCostBDT || 6500;
                        const landedCost = d.landedCostBDT || purchaseCost + freightCost + customsCost;
                        const retailPrice = d.sellingPriceBDT || Math.round(landedCost * 1.15);
                        const margin = retailPrice - landedCost;

                        const isStocked = d.status === 'In Stock';
                        const isSold = d.status === 'Sold';

                        return (
                          <tr key={d.id || d.imei} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-4 align-top">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-900 text-sm">
                                    {d.model}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700">
                                    {d.storage}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                    {d.grade}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 font-mono text-xs text-slate-600">
                                  <span>SN: <strong className="text-slate-800">{d.serial}</strong></span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    IMEI: <strong className="text-sky-700">{d.imei}</strong>
                                    <button
                                      type="button"
                                      onClick={() => copyToClipboard(d.imei, `IMEI ${d.imei}`)}
                                      title="Copy IMEI"
                                      className="text-slate-400 hover:text-sky-600 cursor-pointer"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                  <span>Color: {d.color}</span>
                                  <span>•</span>
                                  <span className="text-emerald-700 font-medium flex items-center gap-0.5">
                                    <Battery className="w-3 h-3" />
                                    {d.batteryHealth}% battery ({d.cycleCount || 35} cycles)
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top">
                              <div className="space-y-1">
                                <span className="font-semibold text-slate-800 block">
                                  {d.supplierName || 'Apex Global (Dubai)'}
                                </span>
                                <span className="text-xs text-slate-600 block">
                                  Unit price: <strong className="text-slate-900">৳{purchaseCost.toLocaleString('en-IN')}</strong>
                                </span>
                                <span className="text-xs text-slate-400 font-mono block">
                                  Batch: {d.batchNumber || 'DXB-BATCH-99'}
                                </span>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top">
                              <div className="space-y-1">
                                <span className="font-semibold text-slate-800 block">
                                  DAC cargo village
                                </span>
                                <div className="text-xs text-slate-600 space-y-0.5">
                                  <div>Duty: <strong className="text-amber-700">৳{customsCost.toLocaleString('en-IN')}</strong></div>
                                  <div>Freight: <strong className="text-slate-700">৳{freightCost.toLocaleString('en-IN')}</strong></div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top">
                              <div className="space-y-1">
                                <span className="font-semibold text-slate-800 block">
                                  {d.currentLocation || 'Central warehouse (Dhaka)'}
                                </span>
                                <div className="text-xs text-slate-600">
                                  <span>Landed: <strong className="text-slate-900">৳{landedCost.toLocaleString('en-IN')}</strong></span>
                                  <span className="text-slate-400 mx-1">➔</span>
                                  <span>Retail: <strong className="text-emerald-700">৳{retailPrice.toLocaleString('en-IN')}</strong></span>
                                </div>

                                <div className="flex items-center gap-1 pt-1">
                                  <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                    isStocked
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : isSold
                                      ? 'bg-slate-100 text-slate-700 border-slate-200'
                                      : 'bg-sky-50 text-sky-700 border-sky-200'
                                  }`}>
                                    {isStocked ? 'In stock' : isSold ? 'Sold' : 'In transit'}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedDeviceForPassport(d)}
                                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Details</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(d.imei, `IMEI ${d.imei}`)}
                                  title="Copy IMEI"
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                                >
                                  <Barcode className="w-3.5 h-3.5" />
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
        );
      })()}


      {/* SUB-TAB 6: PARTNER PORTALS & LIVE SYNC HUB */}
      {activeSubTab === 'portals' && (
        <div className="space-y-6">
          {/* Multi-Tenant Security & Isolation Architecture Banner - Styled matching Active Shipments */}
          <div className="bg-gradient-to-r from-sky-950 via-[#0c4a6e] to-[#0369a1] text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-sky-800/40 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 text-sky-200">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    Partner Portals &amp; Live Sync
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-sky-100 font-bold backdrop-blur-md">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Dhanmondi Central Hub Active</span>
                </div>
              </div>
            </div>

            {/* Pipeline Stage Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mt-6 pt-5 border-t border-white/10 relative z-10">
              {/* Stage 1 */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-sky-400/30 text-sky-200 font-black text-xs flex items-center justify-center border border-sky-400/30">1</span>
                  <span className="font-bold text-white text-sm">Supplier Portals</span>
                </div>
                <span className="text-sm font-black text-white px-3 py-1 rounded-xl bg-white/15">
                  {suppliers.length} Active
                </span>
              </div>

              {/* Stage 2 */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-amber-400/30 text-amber-200 font-black text-xs flex items-center justify-center border border-amber-400/30">2</span>
                  <span className="font-bold text-white text-sm">Shipping Agent Portals</span>
                </div>
                <span className="text-sm font-black text-amber-300 px-3 py-1 rounded-xl bg-white/15">
                  {agents.length} Active
                </span>
              </div>

              {/* Stage 3 */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-emerald-400/30 text-emerald-200 font-black text-xs flex items-center justify-center border border-emerald-400/30">3</span>
                  <span className="font-bold text-white text-sm">Dhanmondi Central Hub</span>
                </div>
                <span className="text-sm font-black text-emerald-300 px-3 py-1 rounded-xl bg-white/15">
                  Live Aggregated
                </span>
              </div>
            </div>
          </div>

          {/* Section 1: Suppliers Directory with Direct Isolated Portal Links */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-sky-600" />
                  <span>Authorized Supplier Partner Portals ({suppliers.length})</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddSupplierModal(true)}
                className="px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Supplier Partner</span>
              </button>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {suppliers.map((sup) => {
                const isCopied = copiedPortalId === `supplier-${sup.id}`;

                return (
                  <div
                    key={sup.id}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-sky-300 hover:shadow-md transition-all bg-white space-y-3.5 group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold shrink-0 border border-sky-100">
                          <Globe className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700">
                              {sup.code}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Active Partner
                            </span>
                          </div>
                          <h4 className="font-extrabold text-slate-900 text-base leading-snug mt-0.5">
                            {sup.name}
                          </h4>
                          <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            <span>{sup.city}, {sup.country}</span>
                            <span>•</span>
                            <span>Currency: <strong>{sup.currency}</strong></span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2">
                      <span className="text-slate-500 font-medium truncate font-mono text-[11px]">
                        /?portal=supplier&amp;id={sup.id}
                      </span>
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded shrink-0 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>Isolated Session</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleCopyPortalUrl('supplier', sup.id)}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-sky-700 hover:bg-sky-50 border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        title="Copy direct secret URL for this supplier"
                      >
                        {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isCopied ? 'Link Copied!' : 'Copy Portal Link'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenSupplierPortal) {
                            onOpenSupplierPortal(sup.id);
                          } else {
                            handleOpenStandalonePortal('supplier', sup.id);
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Supplier Portal</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Shipping Agents Directory with Direct Isolated Portal Links */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-emerald-600" />
                  <span>Authorized Shipping &amp; C&amp;F Agent Portals ({agents.length})</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddAgentModal(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Shipping Agent</span>
              </button>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {agents.map((ag) => {
                const isCopied = copiedPortalId === `agent-${ag.id}`;

                return (
                  <div
                    key={ag.id}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all bg-white space-y-3.5 group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold shrink-0 border border-emerald-100">
                          <Truck className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700">
                              {ag.code || ag.id.toUpperCase()}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Verified C&amp;F Agent
                            </span>
                          </div>
                          <h4 className="font-extrabold text-slate-900 text-base leading-snug mt-0.5">
                            {ag.name}
                          </h4>
                          <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>Station: <strong>{ag.clearingPort || 'Dhaka Airport Cargo (DAC)'}</strong></span>
                            <span>•</span>
                            <span>Contact: {ag.contactPerson}</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2">
                      <span className="text-slate-500 font-medium truncate font-mono text-[11px]">
                        /?portal=agent&amp;id={ag.id}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded shrink-0 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>Isolated Session</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleCopyPortalUrl('agent', ag.id)}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        title="Copy direct secret URL for this shipping agent"
                      >
                        {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isCopied ? 'Link Copied!' : 'Copy Portal Link'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenAgentPortal) {
                            onOpenAgentPortal(ag.id);
                          } else {
                            handleOpenStandalonePortal('agent', ag.id);
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Agent Portal</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}


      {/* PURCHASE ORDER DETAILS MODAL */}
      {selectedPo && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedPo(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-100 overflow-hidden my-8 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-sky-500/10 text-sky-600 rounded-2xl border border-sky-500/20">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-900 font-mono text-base">
                      {selectedPo.poNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        selectedPo.status === 'In Inventory'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                          : selectedPo.status === 'In Transit'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200/60'
                      }`}
                    >
                      {selectedPo.status}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">
                    Order Date: {selectedPo.orderDate} · Ref: {selectedPo.id}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedPo(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Product Visual & Header Info */}
              <div className="flex flex-col sm:flex-row gap-5 items-start bg-gradient-to-br from-slate-50 to-sky-50/40 p-4 rounded-2xl border border-slate-100">
                <div className="relative w-full sm:w-44 h-44 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-sm shrink-0 flex items-center justify-center">
                  <img
                    src={getPoProductImage(selectedPo)}
                    alt={selectedPo.targetModel}
                    onError={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      img.onerror = null;
                      img.src = getDeviceFallbackSvg(selectedPo.targetModel);
                    }}
                    className="w-full h-full object-cover"
                  />
                  {selectedPo.grade && (
                    <div className="absolute top-2 left-2 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs">
                      {selectedPo.grade}
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2 min-w-0">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-600 block">
                      Target Device & Model
                    </span>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                      {selectedPo.targetModel}
                    </h2>
                    <p className="text-xs font-semibold text-indigo-600 mt-0.5">
                      {selectedPo.variant}
                    </p>
                  </div>

                  {selectedPo.specifications && selectedPo.specifications.length > 0 && (
                    <div className="pt-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                        Verified Specifications
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedPo.specifications.map((spec, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 text-[11px] font-medium bg-white text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200/80 shadow-2xs"
                          >
                            <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Quantities & Fulfillment Progress */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Fulfillment & Units Received
                  </span>
                  <span className="text-xs font-extrabold text-emerald-600">
                    {Math.round((selectedPo.receivedQty / (selectedPo.orderedQty || 1)) * 100)}% Fulfilled
                  </span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        (selectedPo.receivedQty / (selectedPo.orderedQty || 1)) * 100
                      )}%`,
                    }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center pt-1 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Ordered Qty</span>
                    <span className="text-base font-extrabold text-slate-900">{selectedPo.orderedQty} Units</span>
                  </div>
                  <div className="bg-emerald-50/60 p-2.5 rounded-xl">
                    <span className="text-[10px] text-emerald-600 font-bold uppercase block">Received Qty</span>
                    <span className="text-base font-extrabold text-emerald-700">{selectedPo.receivedQty} Units</span>
                  </div>
                  <div className="bg-amber-50/60 p-2.5 rounded-xl">
                    <span className="text-[10px] text-amber-600 font-bold uppercase block">Pending In-Transit</span>
                    <span className="text-base font-extrabold text-amber-700">
                      {Math.max(0, selectedPo.orderedQty - selectedPo.receivedQty)} Units
                    </span>
                  </div>
                </div>
              </div>

              {/* Financial & Cost Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Unit Cost & FX Conversion
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-600">Foreign Unit Cost:</span>
                    <span className="font-extrabold text-slate-900">
                      {selectedPo.unitPriceForeign.toLocaleString()} {selectedPo.currency}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-600">Exchange Rate:</span>
                    <span className="font-bold text-slate-900">
                      ৳{selectedPo.exchangeRateBDT} / {selectedPo.currency}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between pt-1 border-t border-slate-200/60">
                    <span className="text-slate-600 font-medium">Landed Unit Est (BDT):</span>
                    <span className="font-extrabold text-indigo-600">
                      ৳{Math.round(selectedPo.unitPriceForeign * selectedPo.exchangeRateBDT).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Total PO Financial Settlement
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-600">Total Billed:</span>
                    <span className="font-extrabold text-slate-900">
                      ৳{selectedPo.totalBDT.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-600">Total Paid:</span>
                    <span className="font-bold text-emerald-600">
                      ৳{selectedPo.paidBDT.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between pt-1 border-t border-slate-200/60">
                    <span className="text-slate-600 font-medium">Outstanding Due:</span>
                    <span
                      className={`font-extrabold ${
                        selectedPo.totalBDT - selectedPo.paidBDT > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {selectedPo.totalBDT - selectedPo.paidBDT > 0
                        ? `৳${(selectedPo.totalBDT - selectedPo.paidBDT).toLocaleString('en-IN')}`
                        : 'Settled (৳0 Due)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Supplier & Shipment Details */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Supplier & Logistics Details
                  </span>
                  {selectedPo.trackingNumber && (
                    <span className="font-mono text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                      Tracking: {selectedPo.trackingNumber}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Supplier</span>
                    <span className="font-bold text-slate-900 block">{selectedPo.supplierName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Expected Hub Delivery</span>
                    <span className="font-bold text-slate-900 block">
                      {selectedPo.expectedDelivery || '2026-11-15 (Estimated)'}
                    </span>
                  </div>
                </div>

                {selectedPo.notes && (
                  <div className="pt-2 border-t border-slate-200/60">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Inspection / Order Notes</span>
                    <p className="text-slate-600 mt-1 text-xs leading-relaxed italic">
                      "{selectedPo.notes}"
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-200/80 bg-slate-50 flex flex-col gap-3">
              {/* Row 1: Pipeline Status & Quick Logistics/Payment Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 shrink-0">Pipeline Status:</span>
                  <select
                    value={selectedPo.status}
                    onChange={async (e) => {
                      const newStatus = e.target.value as PurchaseOrder['status'];
                      if (onUpdatePoStatus) {
                        onUpdatePoStatus(selectedPo.id, newStatus);
                      }
                      try {
                        await AdminApi.updatePOStatus(selectedPo.id, newStatus);
                      } catch (err) {
                        console.error(err);
                      }
                      setSelectedPo({ ...selectedPo, status: newStatus });
                      showToast(`Updated ${selectedPo.poNumber} status to ${newStatus}`);
                      if (onRefreshProcurement) onRefreshProcurement();
                    }}
                    className="text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 font-bold focus:outline-none cursor-pointer shadow-2xs transition-colors"
                  >
                    <option value="Ordered">Ordered</option>
                    <option value="Supplier Preparing">Supplier Preparing</option>
                    <option value="Agent Received">Agent Received</option>
                    <option value="In Transit">In Transit</option>
                    <option value="Received at Warehouse">Received at Warehouse</option>
                    <option value="In Inventory">In Inventory</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setPmtPayableType('supplier');
                      if (selectedPo.supplierId) {
                        setPmtTargetId(selectedPo.supplierId);
                      } else if (suppliers.length > 0) {
                        const matchedSup = suppliers.find((s) => s.name === selectedPo.supplierName);
                        setPmtTargetId(matchedSup ? matchedSup.id : suppliers[0].id);
                      }
                      setShowRecordPaymentModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-xl border border-amber-200 cursor-pointer transition-all shadow-2xs whitespace-nowrap"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Record Wire Payment</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShpPoId(selectedPo.id);
                      if (agents.length > 0) setShpAgentId(agents[0].id);
                      setShowCreateShipmentModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-sky-50 text-[#0284c7] hover:bg-sky-100 rounded-xl border border-sky-200 cursor-pointer transition-all shadow-2xs whitespace-nowrap"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Dispatch Consignment</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Modal Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedPo(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-200 bg-slate-100 rounded-xl cursor-pointer transition-all"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matchedShipment = shipments.find((s) => s.poNumber === selectedPo.poNumber || s.poId === selectedPo.id);
                    if (matchedShipment) setScanShipmentId(matchedShipment.id);
                    setScanImeiModal(true);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl shadow-xs cursor-pointer transition-all"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Verify IMEI Receipt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      

      {/* MODAL 1: PHYSICAL GOODS RECEIPT & HARDWARE INTAKE SCANNER */}
      {scanImeiModal && (() => {
        const activeShipment = shipments.find((s) => s.id === scanShipmentId) || shipments[0];
        const landedSurchargePerUnit = activeShipment && activeShipment.unitsCount > 0
          ? Math.round((activeShipment.clearingCostEstBDT || 0) / activeShipment.unitsCount)
          : 0;

        return (
          <div
            className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setScanImeiModal(false)}
          >
            <div
              className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-sky-100 overflow-hidden my-6 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-5 sm:p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/90 via-white to-sky-50/50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/25 shrink-0">
                    <Barcode className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-[#0c4a6e] text-lg sm:text-xl tracking-tight">
                      Physical Goods Receipt & Device Intake Scanner
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScanImeiModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">
                {/* Shipment & Landed Cost Selection Banner */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-gradient-to-br from-slate-50 to-sky-50/50 p-4 rounded-2xl border border-sky-100/80">
                  <div className="md:col-span-2 space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      Select Arrived Cargo Consignment
                    </label>
                    <select
                      value={scanShipmentId || (activeShipment ? activeShipment.id : '')}
                      onChange={(e) => setScanShipmentId(e.target.value)}
                      className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none focus:border-sky-500 cursor-pointer shadow-2xs"
                    >
                      {shipments.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.shipmentNumber} • Ref {s.poNumber} ({s.unitsCount} Units) • AWB: {s.trackingNumber} • {s.status}
                        </option>
                      ))}
                    </select>
                    {activeShipment && (
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1 font-medium">
                        <span>Forwarder: <strong className="text-slate-800">{activeShipment.agentName}</strong></span>
                        <span>•</span>
                        <span>Origin: <strong className="text-slate-800">{activeShipment.origin}</strong></span>
                        <span>•</span>
                        <span>Manifest: <strong className="text-slate-800">{activeShipment.unitsCount} Handsets</strong></span>
                      </div>
                    )}
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-sky-100 shadow-2xs flex flex-col justify-center">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Allocated Surcharge</span>
                    <span className="text-lg font-extrabold text-[#0284c7]">
                      +৳{landedSurchargePerUnit.toLocaleString('en-IN')} / unit
                    </span>
                    <span className="text-[10px] text-emerald-600 font-semibold">
                      Freight + Customs + Port Clearing included
                    </span>
                  </div>
                </div>

                {/* Hardware Unit Barcode & QC Intake Form */}
                <form onSubmit={handleAddUnitToQueue} className="bg-slate-50/80 p-4 sm:p-5 rounded-2xl border border-slate-200/80 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0c4a6e] uppercase tracking-wider flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-sky-600" />
                      <span>Intake Unit Scanner Form</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium">QC Inspector:</span>
                      <input
                        type="text"
                        value={scanReceivedBy}
                        onChange={(e) => setScanReceivedBy(e.target.value)}
                        placeholder="Warehouse Technician"
                        className="text-xs px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-sky-500 w-48"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Serial Number (Required)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. F2LZ9980N4G"
                        value={scanSerial}
                        onChange={(e) => setScanSerial(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        IMEI Number (15 Digits)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 358912110481920"
                        value={scanImei1}
                        onChange={(e) => setScanImei1(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Cosmetic Lab Grade
                      </label>
                      <select
                        value={scanGrade}
                        onChange={(e) => setScanGrade(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                      >
                        <option value="Pristine (A+)">Pristine (A+) - Zero Blemishes</option>
                        <option value="Grade A">Grade A - Excellent Like New</option>
                        <option value="Grade B">Grade B - Light Micro-Scratches</option>
                        <option value="Grade C">Grade C - Noticeable Scuffs</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Battery Health (%)
                      </label>
                      <input
                        type="number"
                        min="70"
                        max="100"
                        value={scanBattery}
                        onChange={(e) => setScanBattery(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        Showroom Retail Price (BDT ৳)
                      </label>
                      <input
                        type="number"
                        step="500"
                        value={scanRetailPrice}
                        onChange={(e) => setScanRetailPrice(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs font-bold text-[#0c4a6e] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        QC & Diagnostic Notes
                      </label>
                      <input
                        type="text"
                        placeholder="FaceID OK, TrueTone OK, OEM Display"
                        value={scanQcNotes}
                        onChange={(e) => setScanQcNotes(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold transition-all shadow-xs hover:shadow-md cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Stage Unit to Intake Batch</span>
                    </button>
                  </div>
                </form>

                {/* Staged Units Batch Queue */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-emerald-600" />
                      <span>Verified Units in Intake Batch ({scannedBatch.length} Ready for Stock Provisioning)</span>
                    </span>
                    {scannedBatch.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setScannedBatch([])}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                      >
                        Clear Intake Batch
                      </button>
                    )}
                  </div>

                  {scannedBatch.length === 0 ? (
                    <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50">
                      <Barcode className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-600">Intake queue is currently empty</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Scan or enter hardware serial number & IMEI above to stage units for showroom inventory.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-2xs">
                      <div className="overflow-x-auto max-h-48">
                        <table className="w-full text-left text-xs">
                          <thead className="sticky top-0 bg-slate-50 border-b border-slate-100 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                            <tr>
                              <th className="py-2.5 px-3">Serial No</th>
                              <th className="py-2.5 px-3">IMEI 1</th>
                              <th className="py-2.5 px-3">Grade</th>
                              <th className="py-2.5 px-3">Battery</th>
                              <th className="py-2.5 px-3">Retail Price</th>
                              <th className="py-2.5 px-3">QC Check</th>
                              <th className="py-2.5 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {scannedBatch.map((u, i) => (
                              <tr key={i} className="hover:bg-sky-50/30">
                                <td className="py-2 px-3 font-mono font-bold text-slate-900">{u.serialNumber}</td>
                                <td className="py-2 px-3 font-mono text-sky-700">{u.imei1}</td>
                                <td className="py-2 px-3">
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                                    {u.grade}
                                  </span>
                                </td>
                                <td className="py-2 px-3 font-bold text-emerald-600">{u.batteryHealth}%</td>
                                <td className="py-2 px-3 font-bold text-[#0c4a6e]">৳{u.retailPrice?.toLocaleString('en-IN')}</td>
                                <td className="py-2 px-3 text-slate-500 truncate max-w-[120px]">{u.qcNotes}</td>
                                <td className="py-2 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setScannedBatch(scannedBatch.filter((_, idx) => idx !== i))}
                                    className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 sm:p-5 border-t border-sky-100 bg-sky-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Units will be tagged <strong>status: in_stock</strong> for POS machine barcode scanning.</span>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setScanImeiModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 bg-white border border-slate-200 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting || scannedBatch.length === 0}
                    onClick={handleVerifyGoodsReceipt}
                    className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Provisioning Inventory...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verify & Intake {scannedBatch.length} Units into Inventory</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}


      
      {/* MODAL 2: CREATE PURCHASE ORDER */}
      {showCreatePoModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setShowCreatePoModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-sky-100 overflow-hidden my-6 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/90 via-white to-sky-50/50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/25 shrink-0">
                  <Package className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#0c4a6e] text-lg sm:text-xl tracking-tight">
                    Issue Global Purchase Order
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreatePoModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleCreatePO} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {/* Supplier & FX Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-1">
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Select Supplier Partner
                  </label>
                  <select
                    value={poSupplierId || (suppliers[0]?.id || '')}
                    onChange={(e) => {
                      setPoSupplierId(e.target.value);
                      const targetSup = suppliers.find((s) => s.id === e.target.value);
                      if (targetSup) {
                        setPoCurrency(targetSup.currency);
                        if (targetSup.currency === 'USD') setPoExchangeRate(122.5);
                        else if (targetSup.currency === 'AED') setPoExchangeRate(33.4);
                        else if (targetSup.currency === 'HKD') setPoExchangeRate(15.7);
                        else if (targetSup.currency === 'JPY') setPoExchangeRate(0.81);
                      }
                    }}
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.country} • {s.currency})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Billing Currency
                  </label>
                  <select
                    value={poCurrency}
                    onChange={(e) => {
                      setPoCurrency(e.target.value);
                      if (e.target.value === 'USD') setPoExchangeRate(122.5);
                      else if (e.target.value === 'AED') setPoExchangeRate(33.4);
                      else if (e.target.value === 'HKD') setPoExchangeRate(15.7);
                      else if (e.target.value === 'JPY') setPoExchangeRate(0.81);
                    }}
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="USD">USD ($ - US Dollar)</option>
                    <option value="AED">AED (د.إ - UAE Dirham)</option>
                    <option value="HKD">HKD (HK$ - Hong Kong Dollar)</option>
                    <option value="JPY">JPY (¥ - Japanese Yen)</option>
                    <option value="EUR">EUR (€ - Euro)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    FX Exchange Rate (1 {poCurrency} = BDT ৳)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={poExchangeRate}
                    onChange={(e) => setPoExchangeRate(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-bold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Line Items Manager */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0c4a6e] uppercase tracking-wider">
                    PO Line Items & Specifications
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPoItems([
                        ...poItems,
                        { modelName: 'iPhone 15 Pro', storage: '128 GB', color: 'Natural Titanium', grade: 'Grade A+ Pristine', quantityOrdered: 10, unitPrice: 750 },
                      ]);
                    }}
                    className="flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add SKU Row</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {poItems.map((item, idx) => {
                    const rowTotalBDT = item.quantityOrdered * item.unitPrice * poExchangeRate;
                    return (
                      <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-3">
                        <div className="flex-1 w-full sm:w-auto">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Device Model</label>
                          <input
                            type="text"
                            required
                            value={item.modelName}
                            onChange={(e) => {
                              const updated = [...poItems];
                              updated[idx].modelName = e.target.value;
                              setPoItems(updated);
                            }}
                            className="w-full px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                          />
                        </div>

                        <div className="w-full sm:w-32">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Grade</label>
                          <select
                            value={item.grade}
                            onChange={(e) => {
                              const updated = [...poItems];
                              updated[idx].grade = e.target.value;
                              setPoItems(updated);
                            }}
                            className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                          >
                            <option value="Grade A+ Pristine">Grade A+ Pristine</option>
                            <option value="Grade A">Grade A</option>
                            <option value="Grade B">Grade B</option>
                          </select>
                        </div>

                        <div className="w-full sm:w-24">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Qty</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantityOrdered}
                            onChange={(e) => {
                              const updated = [...poItems];
                              updated[idx].quantityOrdered = Number(e.target.value) || 1;
                              setPoItems(updated);
                            }}
                            className="w-full px-2.5 py-1.5 text-xs font-bold text-center bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                          />
                        </div>

                        <div className="w-full sm:w-28">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Unit ({poCurrency})</label>
                          <input
                            type="number"
                            min="1"
                            value={item.unitPrice}
                            onChange={(e) => {
                              const updated = [...poItems];
                              updated[idx].unitPrice = Number(e.target.value) || 0;
                              setPoItems(updated);
                            }}
                            className="w-full px-2.5 py-1.5 text-xs font-bold text-center bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                          />
                        </div>

                        <div className="w-full sm:w-36 text-right sm:text-left">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Subtotal (BDT)</label>
                          <span className="text-xs font-extrabold text-[#0c4a6e] block pt-1">
                            ৳{Math.round(rowTotalBDT).toLocaleString('en-IN')}
                          </span>
                        </div>

                        {poItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setPoItems(poItems.filter((_, i) => i !== idx))}
                            className="text-rose-500 hover:text-rose-700 p-1.5 cursor-pointer self-end sm:self-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Date & Order Instructions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Expected Arrival Date
                  </label>
                  <input
                    type="date"
                    value={poDeliveryDate}
                    onChange={(e) => setPoDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    PO Inspection / QC Instructions
                  </label>
                  <input
                    type="text"
                    value={poNotes}
                    onChange={(e) => setPoNotes(e.target.value)}
                    placeholder="Battery >= 95%, original Apple displays, no chassis dings"
                    className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Financial Calculation Summary Card */}
              {(() => {
                const totalUnits = poItems.reduce((acc, it) => acc + (it.quantityOrdered || 0), 0);
                const totalForeign = poItems.reduce((acc, it) => acc + (it.quantityOrdered * it.unitPrice || 0), 0);
                const totalBDT = Math.round(totalForeign * poExchangeRate);

                return (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-500/10 via-sky-500/5 to-transparent border border-sky-200/80 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-sky-800 uppercase tracking-wider block">
                        Estimated Purchase Order Total
                      </span>
                      <span className="text-xs text-slate-600 font-medium">
                        {totalUnits} Units Total • {totalForeign.toLocaleString()} {poCurrency}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-extrabold text-[#0c4a6e] block tracking-tight">
                        ৳{totalBDT.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[11px] text-emerald-600 font-bold">
                        Calculated at ৳{poExchangeRate}/{poCurrency}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Form Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreatePoModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-white rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Issuing Purchase Order...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirm & Issue Purchase Order</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      

      {/* MODAL 3: REGISTER GLOBAL SUPPLIER */}
      {showAddSupplierModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setShowAddSupplierModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-sky-100 overflow-hidden my-6 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/90 via-white to-sky-50/50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/25 shrink-0">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#0c4a6e] text-lg sm:text-xl tracking-tight">
                    Register Certified Global Refurbished Supplier
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddSupplierModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleCreateSupplier} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Supplier Company Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Global Hardware LLC"
                    value={supName}
                    onChange={(e) => setSupName(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Supplier Code (Auto if empty)</label>
                  <input
                    type="text"
                    placeholder="e.g. SUP-DXB-04"
                    value={supCode}
                    onChange={(e) => setSupCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Country of Origin</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. United Arab Emirates"
                    value={supCountry}
                    onChange={(e) => setSupCountry(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Hub City</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dubai"
                    value={supCity}
                    onChange={(e) => setSupCity(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Operations Contact Person</label>
                  <input
                    type="text"
                    placeholder="e.g. Tariq Al-Mansoor"
                    value={supContact}
                    onChange={(e) => setSupContact(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Phone / WhatsApp</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. +971 4 398 2210"
                    value={supPhone}
                    onChange={(e) => setSupPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Official Email</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. procurement@apexdevices.ae"
                    value={supEmail}
                    onChange={(e) => setSupEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Billing Currency</label>
                  <select
                    value={supCurrency}
                    onChange={(e) => setSupCurrency(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="AED">AED (د.إ)</option>
                    <option value="HKD">HKD (HK$)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              {/* Banking & Settlement Details */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                <span className="text-[11px] font-bold text-[#0c4a6e] uppercase tracking-wider block">
                  International SWIFT / TT Wire Settlement Details
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Bank Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Emirates NBD Bank PJSC"
                      value={supBankName}
                      onChange={(e) => setSupBankName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">SWIFT / BIC Code</label>
                    <input
                      type="text"
                      placeholder="e.g. EBILAEADXXX"
                      value={supSwift}
                      onChange={(e) => setSupSwift(e.target.value.toUpperCase())}
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">IBAN / Account No</label>
                    <input
                      type="text"
                      placeholder="e.g. AE8402600000012345678"
                      value={supAccount}
                      onChange={(e) => setSupAccount(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSupplierModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-white rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Partner...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Register Supplier Partner</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      

      {/* MODAL 4: REGISTER SHIPPING AGENT */}
      {showAddAgentModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setShowAddAgentModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-sky-100 overflow-hidden my-6 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/90 via-white to-sky-50/50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/25 shrink-0">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#0c4a6e] text-lg sm:text-xl tracking-tight">
                    Register C&F Shipping Agent & Broker
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddAgentModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleCreateShippingAgent} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Company / Agency Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TransAir Express Cargo BD"
                    value={agtName}
                    onChange={(e) => setAgtName(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Agent Code (Auto if empty)</label>
                  <input
                    type="text"
                    placeholder="e.g. AGT-TRANSAIR"
                    value={agtCode}
                    onChange={(e) => setAgtCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Primary Mode</label>
                  <select
                    value={agtMode}
                    onChange={(e) => setAgtMode(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="Air">Air Express Cargo</option>
                    <option value="Sea">Sea / Ocean Container</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Port Station</label>
                  <select
                    value={agtPort}
                    onChange={(e) => setAgtPort(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="Dhaka Airport Cargo (DAC)">Dhaka Airport Cargo (DAC)</option>
                    <option value="Chattogram Port (CTG)">Chattogram Sea Port (CTG)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Broker Contact Person</label>
                  <input
                    type="text"
                    placeholder="e.g. Enamul Kabir (Customs Officer)"
                    value={agtContact}
                    onChange={(e) => setAgtContact(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Phone / WhatsApp</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. +880 1711 908877"
                    value={agtPhone}
                    onChange={(e) => setAgtPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Base Freight Rate (BDT / kg)</label>
                  <input
                    type="number"
                    value={agtRate}
                    onChange={(e) => setAgtRate(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-bold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Customs Handling Fee (BDT)</label>
                  <input
                    type="number"
                    value={agtCustomsFee}
                    onChange={(e) => setAgtCustomsFee(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-bold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddAgentModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-white rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Agent...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Register Shipping Agent</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      

      {/* MODAL 5: CREATE SHIPMENT CONSIGNMENT */}
      {showCreateShipmentModal && (() => {
        const totalClearingSurcharge = Number(shpFreightBDT) + Number(shpCustomsDutyBDT) + Number(shpClearingBDT);
        const surchargePerUnit = shpUnits > 0 ? Math.round(totalClearingSurcharge / shpUnits) : 0;
        const targetPo = pos.find((p) => p.id === shpPoId);

        return (
          <div
            className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setShowCreateShipmentModal(false)}
          >
            <div
              className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-sky-100 overflow-hidden my-6 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-5 sm:p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/90 via-white to-sky-50/50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/25 shrink-0">
                    <Truck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-[#0c4a6e] text-lg sm:text-xl tracking-tight">
                      Dispatch Cargo Consignment & Landed Cost Allocation
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateShipmentModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <form onSubmit={handleCreateShipment} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Target Purchase Order</label>
                    <select
                      value={shpPoId || (pos[0]?.id || '')}
                      onChange={(e) => setShpPoId(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                    >
                      {pos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.poNumber} • {p.targetModel} ({p.orderedQty} Units) • {p.supplierName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">C&F Forwarder / Agent</label>
                    <select
                      value={shpAgentId || (agents[0]?.id || '')}
                      onChange={(e) => setShpAgentId(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                    >
                      {agents.map((ag) => (
                        <option key={ag.id} value={ag.id}>
                          {ag.name} ({ag.clearingPort})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Airway Bill / Tracking No</label>
                    <input
                      type="text"
                      placeholder="e.g. AWB-8839210-DAC"
                      value={shpAwb}
                      onChange={(e) => setShpAwb(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Transit Mode</label>
                    <select
                      value={shpMode}
                      onChange={(e) => setShpMode(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                    >
                      <option value="Air">Air Express Flight (DAC)</option>
                      <option value="Sea">Ocean Cargo Vessel (CTG)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Units Sent in this Flight</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={shpUnits}
                      onChange={(e) => setShpUnits(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2 text-xs font-bold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Est. Port Arrival Date</label>
                    <input
                      type="date"
                      value={shpArrivalDate}
                      onChange={(e) => setShpArrivalDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Surcharge Breakdowns */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                  <span className="text-[11px] font-bold text-[#0c4a6e] uppercase tracking-wider block">
                    Customs Duty & Port Freight Charges (BDT ৳)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Airway Freight</label>
                      <input
                        type="number"
                        value={shpFreightBDT}
                        onChange={(e) => setShpFreightBDT(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-bold text-[#0c4a6e] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Customs Duty & Tax</label>
                      <input
                        type="number"
                        value={shpCustomsDutyBDT}
                        onChange={(e) => setShpCustomsDutyBDT(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-bold text-[#0c4a6e] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">C&F Clearing Fee</label>
                      <input
                        type="number"
                        value={shpClearingBDT}
                        onChange={(e) => setShpClearingBDT(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-bold text-[#0c4a6e] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Landed Cost Calculation Card */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-500/10 via-sky-500/5 to-transparent border border-sky-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-sky-800 uppercase tracking-wider block">
                      True Landed Surcharge Allocation
                    </span>
                    <span className="text-xs text-slate-600 font-medium">
                      Total Logistics: ৳{totalClearingSurcharge.toLocaleString('en-IN')} across {shpUnits} handsets
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-extrabold text-[#0c4a6e] block tracking-tight">
                      +৳{surchargePerUnit.toLocaleString('en-IN')} / unit
                    </span>
                    <span className="text-[11px] text-emerald-600 font-bold">
                      Appended to base cost upon warehouse receipt
                    </span>
                  </div>
                </div>

                {/* Transit Notes */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Consignment Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Flight EK582 arriving Hazrat Shahjalal International Airport"
                    value={shpNotes}
                    onChange={(e) => setShpNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateShipmentModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-5 py-2 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-white rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Dispatching...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Dispatch Consignment & Track AWB</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}


      
      {/* MODAL 6: RECORD WIRE / SUPPLIER PAYMENT */}
      {showRecordPaymentModal && (() => {
        const targetList = pmtPayableType === 'supplier' ? suppliers : agents;
        const selectedEntity: any = targetList.find((e) => e.id === pmtTargetId) || targetList[0];
        const outstandingDue = pmtPayableType === 'supplier'
          ? (selectedEntity?.outstandingDue || 0)
          : (selectedEntity?.outstandingClearingDues || 0);

        return (
          <div
            className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setShowRecordPaymentModal(false)}
          >
            <div
              className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-sky-100 overflow-hidden my-6 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-5 sm:p-6 border-b border-sky-100 bg-gradient-to-r from-emerald-50/90 via-white to-sky-50/50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/25 shrink-0">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-[#0c4a6e] text-lg sm:text-xl tracking-tight">
                      Record Procurement Settlement Payment
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRecordPaymentModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <form onSubmit={handleRecordPayment} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
                {/* Entity Type Switcher */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1.5">Payable Category</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPmtPayableType('supplier');
                        if (suppliers.length > 0) setPmtTargetId(suppliers[0].id);
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        pmtPayableType === 'supplier'
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Global Hardware Supplier
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPmtPayableType('shipping_agent');
                        if (agents.length > 0) setPmtTargetId(agents[0].id);
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        pmtPayableType === 'shipping_agent'
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      C&F Shipping Forwarder
                    </button>
                  </div>
                </div>

                {/* Target Entity Dropdown */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Select {pmtPayableType === 'supplier' ? 'Supplier' : 'Freight Forwarder'}
                  </label>
                  <select
                    value={pmtTargetId || (selectedEntity ? selectedEntity.id : '')}
                    onChange={(e) => setPmtTargetId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    {targetList.map((ent: any) => {
                      const due = pmtPayableType === 'supplier' ? ent.outstandingDue : ent.outstandingClearingDues;
                      return (
                        <option key={ent.id} value={ent.id}>
                          {ent.name} (Outstanding Due: ৳{Number(due || 0).toLocaleString('en-IN')})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Due Indicator Card */}
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-amber-800 uppercase block">Current Outstanding Balance</span>
                    <span className="text-xs font-semibold text-amber-900">{selectedEntity?.name || 'Selected Entity'}</span>
                  </div>
                  <span className="text-base font-extrabold text-amber-800">
                    ৳{Number(outstandingDue || 0).toLocaleString('en-IN')}
                  </span>
                </div>

                {/* Payment Amount & Method */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Payment Amount (BDT ৳)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 500000"
                      value={pmtAmountBDT || ''}
                      onChange={(e) => setPmtAmountBDT(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-extrabold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Payment Channel</label>
                    <select
                      value={pmtMethod}
                      onChange={(e) => setPmtMethod(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                    >
                      <option value="SWIFT Wire">SWIFT Wire Transfer</option>
                      <option value="TT Transfer">TT / Telegraphic Transfer</option>
                      <option value="LC">Letter of Credit (LC)</option>
                      <option value="Bank Cheque">Corporate Bank Cheque</option>
                      <option value="Cash Settlement">Cash Desk Settlement</option>
                    </select>
                  </div>
                </div>

                {/* Reference & Notes */}
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">SWIFT / Bank Reference</label>
                    <input
                      type="text"
                      placeholder="e.g. SWIFT-TXN-98472910"
                      value={pmtReference}
                      onChange={(e) => setPmtReference(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Settlement Memo / Notes</label>
                    <input
                      type="text"
                      placeholder="e.g. 50% advance for PO-2026-090"
                      value={pmtNotes}
                      onChange={(e) => setPmtNotes(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRecordPaymentModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !pmtAmountBDT}
                    className="flex items-center gap-2 px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Processing Wire...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm & Settle Dues</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}


            {/* GLOBAL SUPPLIER FULL PROFILE & HISTORY MODAL */}
      {selectedSupplierForDetails && (() => {
        const sup = selectedSupplierForDetails;
        const supplierPos = pos.filter(
          (p) =>
            p.supplierId === sup.id ||
            p.supplierName.toLowerCase().includes(sup.name.toLowerCase()) ||
            sup.name.toLowerCase().includes(p.supplierName.toLowerCase())
        );
        const supplierShipments = shipments.filter(
          (s) =>
            s.supplierName.toLowerCase().includes(sup.name.toLowerCase()) ||
            sup.name.toLowerCase().includes(s.supplierName.toLowerCase())
        );
        const supplierDevices = INITIAL_DEVICES_IMEI.filter(
          (d) =>
            d.supplierId === sup.id ||
            d.supplierName.toLowerCase().includes(sup.name.toLowerCase()) ||
            sup.name.toLowerCase().includes(d.supplierName.toLowerCase())
        );

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setSelectedSupplierForDetails(null)}
          >
            <div
              className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-sky-100 overflow-hidden my-6 animate-pop max-h-[92vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/80 via-white to-sky-50/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/25">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-extrabold text-[#0c4a6e]">
                        {sup.name}
                      </h2>
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-sky-100 text-[#0284c7] border border-sky-200">
                        {sup.code}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {sup.rating} Rating
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {sup.status || 'Active'} Partner
                      </span>
                    </div>
                    <p className="text-xs text-[#64809c] mt-0.5 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" />
                      <span>{sup.city}, {sup.country} • Currency: {sup.currency}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDeletingSupplier(sup)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Delete Supplier</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0c4a6e] hover:bg-sky-50 flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Printer className="w-3.5 h-3.5 text-sky-600" />
                    <span className="hidden sm:inline">Print Dossier</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSupplierForDetails(null)}
                    className="p-2 rounded-xl text-slate-400 hover:text-[#0c4a6e] hover:bg-sky-50 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6 overflow-y-auto">
                {/* 4 Financial & Supply Chain KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 via-white to-sky-50/50 border border-sky-200/70">
                    <span className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider block">
                      Total Invoiced
                    </span>
                    <span className="text-lg font-black text-[#0c4a6e] mt-1 block">
                      ৳{sup.totalBilled?.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5 block">
                      Paid: ৳{sup.totalPaid?.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-500/10 via-white to-rose-50/40 border border-rose-200/70">
                    <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block">
                      Outstanding Due
                    </span>
                    <span className="text-lg font-black text-rose-700 mt-1 block">
                      ৳{sup.outstandingDue?.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-semibold text-rose-600 mt-0.5 block">
                      {sup.outstandingDue > 0 ? 'Pending Settlement' : '✓ Zero Balance'}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-white to-emerald-50/40 border border-emerald-200/70">
                    <span className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider block">
                      Delivered Units
                    </span>
                    <span className="text-lg font-black text-emerald-800 mt-1 block">
                      {sup.totalShippedUnits} Units
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-600 mt-0.5 block">
                      40-Point QA Certified
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 via-white to-sky-50/50 border border-sky-200/70">
                    <span className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider block">
                      Pipeline Units
                    </span>
                    <span className="text-lg font-black text-[#0c4a6e] mt-1 block">
                      {sup.pendingUnits} Units
                    </span>
                    <span className="text-[11px] text-sky-700 mt-0.5 block">
                      In Transit & Inspection
                    </span>
                  </div>
                </div>

                {/* Corporate Trade & Quality Profile */}
                <div className="p-5 rounded-2xl bg-sky-50/50 border border-sky-200/70">
                  <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0c4a6e] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-sky-600" />
                      <span>Corporate & Commercial Profile</span>
                    </h3>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${sup.phone}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 text-sky-700 text-xs font-bold hover:bg-sky-200 transition-colors"
                        title="Call Trade Desk"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Call</span>
                      </a>
                      <a
                        href={`https://wa.me/${sup.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                          `Hello ${sup.contactPerson}, this is Reneoo Procurement Desk regarding our vendor account with ${sup.name}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold hover:bg-emerald-200 transition-colors"
                        title="Chat on WhatsApp"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                      <a
                        href={`mailto:${sup.email}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 text-sky-700 text-xs font-bold hover:bg-sky-200 transition-colors"
                        title="Email Supplier"
                      >
                        <Mail className="w-3 h-3" />
                        <span>Email</span>
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 block font-medium">Trade Representative:</span>
                      <strong className="text-[#0c4a6e]">{sup.contactPerson}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Official Email:</span>
                      <strong className="text-slate-700">{sup.email}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Phone / WhatsApp:</span>
                      <strong className="text-slate-700 font-mono">{sup.phone}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Freezone / Trade Hub:</span>
                      <strong className="text-slate-700">{sup.city}, {sup.country}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Base Currency:</span>
                      <strong className="text-[#0c4a6e]">{sup.currency} (Direct Exchange Rate)</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Settlement Method:</span>
                      <strong className="text-slate-700">SWIFT Wire / TT / LC</strong>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-400 block font-medium">Quality Diagnostics Standard:</span>
                      <strong className="text-emerald-700">Certified Grade A/A+, Battery 90%+, Clean IMEI/ESN</strong>
                    </div>
                  </div>
                </div>

                {/* Subtabs for History */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-sky-100 pb-2 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => setSupplierModalTab('pos')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                        supplierModalTab === 'pos'
                          ? 'bg-[#0284c7] text-white shadow-xs'
                          : 'bg-sky-50 text-slate-600 hover:bg-sky-100'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Purchase Orders ({supplierPos.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupplierModalTab('shipments')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                        supplierModalTab === 'shipments'
                          ? 'bg-[#0284c7] text-white shadow-xs'
                          : 'bg-sky-50 text-slate-600 hover:bg-sky-100'
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Inbound Consignments ({supplierShipments.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupplierModalTab('inventory')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                        supplierModalTab === 'inventory'
                          ? 'bg-[#0284c7] text-white shadow-xs'
                          : 'bg-sky-50 text-slate-600 hover:bg-sky-100'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>Sourced Serial/IMEI Batches ({supplierDevices.length})</span>
                    </button>
                  </div>

                  {/* Tab 1: POs */}
                  {supplierModalTab === 'pos' && (
                    <div className="rounded-2xl border border-sky-200/70 overflow-hidden bg-white">
                      {supplierPos.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                          No purchase orders recorded yet with this supplier.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-sky-50/70 border-b border-sky-100 text-[#64809c] font-bold uppercase tracking-wider">
                              <th className="py-2.5 px-3">PO Number</th>
                              <th className="py-2.5 px-3">Date</th>
                              <th className="py-2.5 px-3">Target Model</th>
                              <th className="py-2.5 px-3">Quantity</th>
                              <th className="py-2.5 px-3">Amount (BDT)</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-sky-100/60 font-medium text-[#1e3a5f]">
                            {supplierPos.map((po) => (
                              <tr key={po.id} className="hover:bg-sky-50/40">
                                <td className="py-2.5 px-3 font-mono font-bold text-sky-700">
                                  {po.poNumber}
                                </td>
                                <td className="py-2.5 px-3 text-slate-500">{po.orderDate}</td>
                                <td className="py-2.5 px-3 font-semibold text-[#0c4a6e]">{po.targetModel}</td>
                                <td className="py-2.5 px-3">
                                  <span className="font-bold text-slate-800">{po.receivedQty}</span> / {po.orderedQty} Units
                                </td>
                                <td className="py-2.5 px-3 font-black text-[#0c4a6e]">
                                  ৳{po.totalBDT?.toLocaleString()}
                                </td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      po.status === 'In Inventory'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : po.status === 'In Transit'
                                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                        : 'bg-sky-50 text-sky-700 border border-sky-200'
                                    }`}
                                  >
                                    {po.status}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedPo(po)}
                                    className="p-1 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                                    title="View PO Details"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* Tab 2: Shipments */}
                  {supplierModalTab === 'shipments' && (
                    <div className="rounded-2xl border border-sky-200/70 overflow-hidden bg-white">
                      {supplierShipments.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                          No inbound consignments logged for this supplier.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-sky-50/70 border-b border-sky-100 text-[#64809c] font-bold uppercase tracking-wider">
                              <th className="py-2.5 px-3">Shipment Ref</th>
                              <th className="py-2.5 px-3">PO Link</th>
                              <th className="py-2.5 px-3">Air / Sea Route</th>
                              <th className="py-2.5 px-3">Clearing Agent</th>
                              <th className="py-2.5 px-3">Units</th>
                              <th className="py-2.5 px-3">ETA</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-sky-100/60 font-medium text-[#1e3a5f]">
                            {supplierShipments.map((s) => (
                              <tr key={s.id} className="hover:bg-sky-50/40">
                                <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">
                                  {s.shipmentNumber}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-slate-600">{s.poNumber}</td>
                                <td className="py-2.5 px-3 font-medium text-slate-800">
                                  {s.origin} → {s.destination}
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-[#0c4a6e]">{s.agentName}</td>
                                <td className="py-2.5 px-3 font-bold text-slate-900">{s.unitsCount} Units</td>
                                <td className="py-2.5 px-3 text-slate-500">{s.estimatedArrival}</td>
                                <td className="py-2.5 px-3">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                    {s.status}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedShipmentForDetails(s)}
                                    className="px-2.5 py-1 rounded-lg border border-sky-200 text-xs font-semibold text-sky-700 bg-white hover:bg-sky-50 transition-colors inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Details</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* Tab 3: Sourced Devices & IMEI */}
                  {supplierModalTab === 'inventory' && (
                    <div className="rounded-2xl border border-sky-200/70 overflow-hidden bg-white">
                      {supplierDevices.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                          Devices received are cataloged directly into central inventory.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-sky-50/70 border-b border-sky-100 text-[#64809c] font-bold uppercase tracking-wider">
                              <th className="py-2.5 px-3">IMEI / Serial</th>
                              <th className="py-2.5 px-3">Model</th>
                              <th className="py-2.5 px-3">Specs</th>
                              <th className="py-2.5 px-3">Battery</th>
                              <th className="py-2.5 px-3">Landed Cost</th>
                              <th className="py-2.5 px-3">Selling Price</th>
                              <th className="py-2.5 px-3 text-right">Gross Margin</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-sky-100/60 font-medium text-[#1e3a5f]">
                            {supplierDevices.map((d) => (
                              <tr key={d.imei} className="hover:bg-sky-50/40">
                                <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                                  {d.imei}
                                  <span className="block text-[10px] text-slate-400 font-mono">{d.serial}</span>
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-[#0c4a6e]">{d.model}</td>
                                <td className="py-2.5 px-3 text-slate-600">
                                  {d.color} • {d.storage} • {d.grade}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-emerald-600">{d.batteryHealth}%</td>
                                <td className="py-2.5 px-3 font-mono text-slate-700">৳{d.landedCostBDT.toLocaleString()}</td>
                                <td className="py-2.5 px-3 font-mono font-bold text-slate-900">৳{d.sellingPriceBDT.toLocaleString()}</td>
                                <td className="py-2.5 px-3 font-mono font-black text-emerald-700 text-right">
                                  +৳{d.marginBDT.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-sky-100 bg-sky-50/50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <img src={RENEOO_LOGO_DATA_URI} alt="Reneoo" className="h-4 w-auto object-contain opacity-80" />
                  <span className="text-xs text-[#64809c] font-medium hidden sm:inline">
                    • Global Supply Chain Dossier • Code: {sup.code}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 ml-auto">
                  <a
                    href={`https://wa.me/${sup.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                      `Hello ${sup.contactPerson}, this is Reneoo Procurement Desk regarding our vendor account with ${sup.name}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Vendor Desk</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedSupplierForDetails(null)}
                    className="px-5 py-2 rounded-xl bg-[#0c4a6e] hover:bg-[#0369a1] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Close Dossier
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}


      
      {/* SHIPPING AGENT & LOGISTICS PARTNER FULL PROFILE MODAL */}
      {selectedAgentForDetails && (() => {
        const ag = selectedAgentForDetails;
        const agentShipments = shipments.filter(
          (s) =>
            s.agentName.toLowerCase() === ag.name.toLowerCase() ||
            s.agentName.toLowerCase().includes(ag.name.toLowerCase()) ||
            ag.name.toLowerCase().includes(s.agentName.toLowerCase())
        );

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setSelectedAgentForDetails(null)}
          >
            <div
              className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-sky-100 overflow-hidden my-6 animate-pop max-h-[92vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/80 via-white to-sky-50/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/25">
                    <Truck className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-extrabold text-[#0c4a6e]">
                        {ag.name}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {ag.clearingPort}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Licensed C&F Agent
                      </span>
                    </div>
                    <p className="text-xs text-[#64809c] mt-0.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      <span>Customs Clearance Station: {ag.clearingPort} • Standard Tariff: ৳{ag.ratePerKg}/kg</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDeletingAgent(ag)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Delete Agent</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0c4a6e] hover:bg-sky-50 flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Printer className="w-3.5 h-3.5 text-sky-600" />
                    <span className="hidden sm:inline">Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedAgentForDetails(null)}
                    className="p-2 rounded-xl text-slate-400 hover:text-[#0c4a6e] hover:bg-sky-50 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6 overflow-y-auto">
                {/* 4 Logistics & Clearance KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 via-white to-sky-50/50 border border-sky-200/70">
                    <span className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider block">
                      Handled Shipments
                    </span>
                    <span className="text-lg font-black text-[#0c4a6e] mt-1 block">
                      {ag.totalShipmentsHandled} Shipments
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5 block">
                      Air & Sea Freight
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-white to-indigo-50/40 border border-indigo-200/70">
                    <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider block">
                      Clearing Tariff
                    </span>
                    <span className="text-lg font-black text-indigo-900 mt-1 block">
                      ৳{ag.ratePerKg} / kg
                    </span>
                    <span className="text-[11px] text-indigo-600 mt-0.5 block">
                      Inclusive of Port Handling
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-500/10 via-white to-rose-50/40 border border-rose-200/70">
                    <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block">
                      Clearing Dues
                    </span>
                    <span className="text-lg font-black text-rose-700 mt-1 block">
                      ৳{ag.outstandingClearingDues.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-rose-600 mt-0.5 block">
                      {ag.outstandingClearingDues > 0 ? 'Pending Settlement' : 'Settled Clean'}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-white to-emerald-50/40 border border-emerald-200/70">
                    <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
                      Port SLA Lead Time
                    </span>
                    <span className="text-lg font-black text-emerald-900 mt-1 block">
                      24–48 Hours
                    </span>
                    <span className="text-[11px] text-emerald-600 mt-0.5 block">
                      BTRC NOC & Release
                    </span>
                  </div>
                </div>

                {/* Operations & Broker Profile */}
                <div className="p-5 rounded-2xl bg-sky-50/50 border border-sky-200/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0c4a6e] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-sky-600" />
                      <span>Customs Brokerage & Operations Details</span>
                    </h3>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${ag.phone}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 text-sky-700 text-xs font-bold hover:bg-sky-200 transition-colors"
                        title="Call Broker"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Call</span>
                      </a>
                      <a
                        href={`https://wa.me/${ag.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                          `Hello ${ag.contactPerson}, this is Reneoo Logistics Desk regarding customs clearance with ${ag.name}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold hover:bg-emerald-200 transition-colors"
                        title="Chat on WhatsApp"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                      <a
                        href={`mailto:${ag.email}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 text-sky-700 text-xs font-bold hover:bg-sky-200 transition-colors"
                        title="Email Broker"
                      >
                        <Mail className="w-3 h-3" />
                        <span>Email</span>
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
                    <div>
                      <span className="text-slate-400 block font-medium">Authorized Broker Contact:</span>
                      <strong className="text-[#0c4a6e] text-sm">{ag.contactPerson}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Official Dispatch Phone:</span>
                      <strong className="text-slate-800 font-mono">{ag.phone}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Clearance Port:</span>
                      <strong className="text-indigo-800">{ag.clearingPort}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Brokerage Email:</span>
                      <strong className="text-slate-700">{ag.email}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Port Bond Code:</span>
                      <strong className="text-slate-700 font-mono">BOND-DAC-8921-RN</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Tariff Rate:</span>
                      <strong className="text-emerald-700">৳{ag.ratePerKg} / kg (Electronics Airway)</strong>
                    </div>
                  </div>
                </div>

                {/* Handled Shipments History */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0c4a6e] flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-sky-600" />
                      <span>Shipment Clearance History ({agentShipments.length} Handled)</span>
                    </h3>
                  </div>

                  <div className="rounded-2xl border border-sky-200/70 overflow-hidden bg-white">
                    {agentShipments.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        All consignments cleared through this agent have been filed into archives.
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-sky-50/70 border-b border-sky-100 text-[#64809c] font-bold uppercase tracking-wider">
                            <th className="py-2.5 px-3">Shipment #</th>
                            <th className="py-2.5 px-3">PO Link</th>
                            <th className="py-2.5 px-3">Supplier</th>
                            <th className="py-2.5 px-3">Route</th>
                            <th className="py-2.5 px-3">Units</th>
                            <th className="py-2.5 px-3">Clearing Cost</th>
                            <th className="py-2.5 px-3">Customs Status</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-100/60 font-medium text-[#1e3a5f]">
                          {agentShipments.map((s) => (
                            <tr key={s.id} className="hover:bg-sky-50/40">
                              <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">
                                {s.shipmentNumber}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-600">{s.poNumber}</td>
                              <td className="py-2.5 px-3 font-semibold text-[#0c4a6e]">{s.supplierName}</td>
                              <td className="py-2.5 px-3 text-slate-700">
                                {s.origin} → {s.destination}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-slate-900">{s.unitsCount} Units</td>
                              <td className="py-2.5 px-3 font-bold text-[#0c4a6e]">
                                ৳{s.clearingCostEstBDT?.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  {s.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => setSelectedShipmentForDetails(s)}
                                  className="px-2.5 py-1 rounded-lg border border-sky-200 text-xs font-semibold text-sky-700 bg-white hover:bg-sky-50 transition-colors inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Details</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-sky-100 bg-sky-50/50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <img src={RENEOO_LOGO_DATA_URI} alt="Reneoo" className="h-4 w-auto object-contain opacity-80" />
                  <span className="text-xs text-[#64809c] font-medium hidden sm:inline">
                    • Customs Forwarder Protocol • Station: {ag.clearingPort}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 ml-auto">
                  <a
                    href={`https://wa.me/${ag.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                      `Hello ${ag.contactPerson}, this is Reneoo Logistics Desk regarding customs clearance with ${ag.name}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Customs Desk</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedAgentForDetails(null)}
                    className="px-5 py-2 rounded-xl bg-[#0c4a6e] hover:bg-[#0369a1] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Close Profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}


      
      {/* 3-STAGE CROSS-PORTAL CONSIGNMENT AUDIT MODAL */}
      {selectedPipelineShipment && (() => {
        const shp = selectedPipelineShipment;
        const matchedPo = pos.find((p) => p.poNumber === shp.poNumber);
        const matchedSupplier = suppliers.find(
          (s) => s.name.toLowerCase() === shp.supplierName.toLowerCase() || s.id === matchedPo?.supplierId
        );
        const matchedAgent = agents.find(
          (a) => a.name.toLowerCase() === shp.agentName.toLowerCase() || a.name.toLowerCase().includes(shp.agentName.toLowerCase())
        );

        const isStage1Done = true;
        const isStage2Done = shp.status === 'Dispatched to Hub' || shp.status === 'Inspected & Received';
        const isStage3Done = shp.status === 'Inspected & Received';

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 p-5 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-sky-300 bg-sky-900/60 px-2 py-0.5 rounded border border-sky-700/60">
                        {shp.shipmentNumber}
                      </span>
                      <span className="text-xs text-slate-300">
                        Ref PO: <strong className="text-white">{shp.poNumber}</strong>
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-white mt-0.5">
                      Shipment tracking & audit
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPipelineShipment(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Sub-header Consignment Metrics */}
              <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shrink-0">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Consignment Route</span>
                  <span className="font-bold text-slate-800">{shp.origin} → {shp.destination}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Handset Quantity</span>
                  <span className="font-bold text-slate-800">{shp.unitsCount} Phones</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Air Waybill (AWB)</span>
                  <span className="font-mono font-bold text-sky-700">{shp.trackingNumber || shp.rawShipment?.billOfLadingAWB || 'AWB-2026-DAC'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Pipeline Stage</span>
                  <span className={`font-bold inline-block px-2 py-0.5 rounded text-[11px] ${
                    isStage3Done ? 'bg-emerald-100 text-emerald-800' : isStage2Done ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {shp.status}
                  </span>
                </div>
              </div>

              {/* 3 Stages Content (Scrollable) */}
              <div className="p-5 space-y-4 overflow-y-auto flex-1">
                {/* STAGE 1: SUPPLIER PORTAL */}
                <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-xl bg-sky-600 text-white font-black text-xs flex items-center justify-center">
                        1
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                          Stage 1: Overseas Supplier Portal (Upload &amp; Manifest)
                        </h4>
                        <span className="text-[11px] text-slate-500">Supplier packed and dispatched batch from origin hub</span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                      Uploaded &amp; Dispatched
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3 rounded-xl border border-sky-100 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Supplier Name</span>
                      <span className="font-bold text-slate-800">{shp.supplierName}</span>
                      <span className="text-[10px] text-slate-500 block">{shp.origin}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Products Manifested</span>
                      <span className="font-bold text-slate-800">{matchedPo?.targetModel || 'Flagship Smartphones'}</span>
                      <span className="text-[10px] text-slate-500 block">{shp.unitsCount} Handsets in Sealed Carton</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Supplier Contact</span>
                      <span className="font-bold text-slate-800">{matchedSupplier?.contactPerson || 'Export Dispatch Lead'}</span>
                      <span className="text-[10px] text-slate-500 block">{matchedSupplier?.email || 'supplier@apex-dxb.ae'}</span>
                    </div>
                  </div>

                  {/* Supplier Portal Link Generator for HQ Sharing */}
                  {matchedSupplier && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs">
                      <span className="text-slate-500 text-[11px]">
                        Supplier Portal Link: <code className="text-sky-700 bg-sky-100/60 px-1.5 py-0.5 rounded font-mono">/?portal=supplier&amp;id={matchedSupplier.id}</code>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyPortalUrl('supplier', matchedSupplier.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 hover:bg-sky-50 text-sky-700 text-xs font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy Portal URL</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenStandalonePortal('supplier', matchedSupplier.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <span>Open in Tab</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* STAGE 2: SHIPPING & C&F AGENT PORTAL */}
                <div className={`rounded-2xl border p-4 space-y-3 ${
                  isStage2Done ? 'border-emerald-200 bg-emerald-50/40' : 'border-amber-200 bg-amber-50/40'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center ${
                        isStage2Done ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
                      }`}>
                        2
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                          Stage 2: Shipping &amp; C&amp;F Agent Portal (Port &amp; Customs)
                        </h4>
                        <span className="text-[11px] text-slate-500">C&F agent landed cargo at airport and handled NBR customs duty</span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${
                      isStage2Done
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'
                    }`}>
                      {isStage2Done ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Customs Cleared &amp; Released
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                          Customs Assessment in Progress
                        </>
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3 rounded-xl border border-slate-200/80 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">C&amp;F Clearing Agent</span>
                      <span className="font-bold text-slate-800">{shp.agentName}</span>
                      <span className="text-[10px] text-slate-500 block">Dhaka Airport Cargo Terminal (DAC)</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Customs Duty &amp; Charges</span>
                      <span className="font-bold text-slate-800">৳{shp.clearingCostEstBDT.toLocaleString('en-IN')}</span>
                      <span className="text-[10px] text-emerald-600 font-semibold block">NBR Bill of Entry Attached</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Transit Release</span>
                      <span className="font-bold text-slate-800">{isStage2Done ? 'Released to En Route' : 'Port Hold / Clearance'}</span>
                      <span className="text-[10px] text-slate-500 block">Transit truck assigned to Hub</span>
                    </div>
                  </div>

                  {/* Agent Portal Link Generator */}
                  {matchedAgent && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs">
                      <span className="text-slate-500 text-[11px]">
                        Agent Portal Link: <code className="text-amber-700 bg-amber-100/60 px-1.5 py-0.5 rounded font-mono">/?portal=agent&amp;id={matchedAgent.id}</code>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyPortalUrl('agent', matchedAgent.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 hover:bg-amber-50 text-amber-700 text-xs font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy Portal URL</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenStandalonePortal('agent', matchedAgent.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <span>Open in Tab</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* STAGE 3: HQ CENTRAL WAREHOUSE INTAKE */}
                <div className={`rounded-2xl border p-4 space-y-3 ${
                  isStage3Done ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/70'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center ${
                        isStage3Done ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'
                      }`}>
                        3
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                          3. Warehouse intake
                        </h4>
                        <span className="text-[11px] text-slate-500">Warehouse inspected hardware, scanned IMEIs, and stocked into inventory</span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${
                      isStage3Done
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-sky-100 text-sky-800 border-sky-200'
                    }`}>
                      {isStage3Done ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          Handsets Stocked &amp; Available
                        </>
                      ) : (
                        <>
                          <Building2 className="w-3.5 h-3.5 text-sky-600" />
                          En Route / Dock Intake Pending
                        </>
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3 rounded-xl border border-slate-200/80 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Receiving Destination</span>
                      <span className="font-bold text-slate-800">{shp.destination}</span>
                      <span className="text-[10px] text-slate-500 block">Reneoo Central Logistics Hub</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">42-Point QC &amp; IMEI Scan</span>
                      <span className="font-bold text-slate-800">
                        {isStage3Done ? `${shp.unitsCount} / ${shp.unitsCount} IMEIs Scanned` : 'Pending Dock Intake'}
                      </span>
                      <span className="text-[10px] text-slate-500 block">Hardware inspection &amp; battery test</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Inventory Status</span>
                      <span className={`font-bold block ${isStage3Done ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {isStage3Done ? 'Live in Storefront Stock' : 'Awaiting Physical Goods Receipt'}
                      </span>
                      <span className="text-[10px] text-slate-500 block">ETA: {shp.estimatedArrival}</span>
                    </div>
                  </div>

                  {/* Immediate Warehouse Intake Action Button */}
                  {!isStage3Done && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setScanShipmentId(shp.id);
                          setSelectedPipelineShipment(null);
                          setScanImeiModal(true);
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
                      >
                        <Barcode className="w-4 h-4" />
                        <span>Receive at Central Warehouse &amp; Scan IMEIs Now</span>
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

                {/* STAGE-BY-STAGE INDIVIDUAL HANDSET MANIFEST */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                      <h4 className="font-extrabold text-slate-900 text-sm">
                        Individual Products Tracked in this Consignment Flow ({shp.unitsCount} Handsets)
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProductConsignment(shp.shipmentNumber);
                        setSelectedPipelineShipment(null);
                        setActiveSubTab('products');
                      }}
                      className="text-xs text-teal-700 hover:text-teal-900 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Full Handset Registry</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden text-xs">
                    {(devicesList.filter((d) => d.batchNumber === shp.shipmentNumber || d.supplierName.toLowerCase() === shp.supplierName.toLowerCase()).slice(0, 5).length > 0
                      ? devicesList.filter((d) => d.batchNumber === shp.shipmentNumber || d.supplierName.toLowerCase() === shp.supplierName.toLowerCase()).slice(0, 5)
                      : devicesList.slice(0, 3)
                    ).map((dev) => (
                      <div key={dev.id || dev.imei} className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{dev.model}</span>
                            <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-mono">{dev.storage}</span>
                            <span className="text-[10px] bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded font-bold border border-teal-200">{dev.grade}</span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 block mt-0.5">
                            SN: {dev.serial} • IMEI: {dev.imei}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 uppercase font-bold block">Landed Cost</span>
                            <span className="font-bold text-slate-800">৳{(dev.landedCostBDT || 97500).toLocaleString('en-IN')}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPipelineShipment(null);
                              setSelectedDeviceForPassport(dev);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Passport</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              {/* Modal Footer */}
              <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between shrink-0">
                <span className="text-xs text-slate-500">
                  Audit report synchronized with Reneoo Central Procurement Engine &amp; PostgreSQL.
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedPipelineShipment(null)}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Close Audit
                </button>
              </div>
            </div>
          </div>
        );
      })()}


      
      {/* DEVICE 360 PRODUCT PASSPORT & FLOW MODAL */}
      {selectedDeviceForPassport && (() => {
        const dev = selectedDeviceForPassport;
        const purchaseCost = dev.purchaseCostBDT || 88500;
        const freightCost = dev.freightCostBDT || 2500;
        const customsCost = dev.customsCostBDT || 6500;
        const landedCost = dev.landedCostBDT || purchaseCost + freightCost + customsCost;
        const retailPrice = dev.sellingPriceBDT || Math.round(landedCost * 1.15);
        const margin = retailPrice - landedCost;

        const isStocked = dev.status === 'In Stock';
        const isSold = dev.status === 'Sold';

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95">
              {/* Header */}
              <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 p-5 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-400 shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-teal-300 bg-teal-900/60 px-2 py-0.5 rounded border border-teal-700/60">
                        {dev.serial}
                      </span>
                      <span className="text-xs text-slate-300">
                        IMEI: <strong className="text-white">{dev.imei}</strong>
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-white mt-0.5">
                      Hardware Unit 360 Passport &amp; Lifecycle
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDeviceForPassport(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Sub-header Handset Specs */}
              <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shrink-0">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Model &amp; Storage</span>
                  <span className="font-bold text-slate-800">{dev.model} ({dev.storage})</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Condition Grade</span>
                  <span className="font-bold text-teal-700">{dev.grade}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Battery Health</span>
                  <span className="font-bold text-emerald-700">{dev.batteryHealth}% ({dev.cycleCount || 35} cycles)</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Current Status</span>
                  <span className={`font-bold inline-block px-2 py-0.5 rounded text-[11px] ${
                    isStocked ? 'bg-emerald-100 text-emerald-800' : isSold ? 'bg-indigo-100 text-indigo-800' : 'bg-sky-100 text-sky-800'
                  }`}>
                    {dev.status}
                  </span>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
                {/* Visual 5-Step Supply Chain Flow Timeline */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-teal-600" />
                    <span>Shipment & intake history</span>
                  </h4>

                  <div className="space-y-3 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-slate-200">
                    {/* Step 1: Supplier Upload */}
                    <div className="relative flex items-start gap-3 pl-7">
                      <div className="absolute left-1.5 top-0.5 w-3.5 h-3.5 rounded-full bg-sky-500 ring-4 ring-white" />
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900 font-bold">1. Uploaded &amp; Manifested at Origin Hub</strong>
                          <span className="text-[10px] bg-sky-100 text-sky-800 px-1.5 py-0.2 rounded font-mono">Stage 1</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">
                          Partner <strong>{dev.supplierName || 'Apex Global Trading (Dubai)'}</strong> packaged handset into export batch <code>{dev.batchNumber || 'DXB-BATCH-99'}</code>. Purchase price: <strong>৳{purchaseCost.toLocaleString('en-IN')}</strong>.
                        </p>
                      </div>
                    </div>

                    {/* Step 2: International Freight */}
                    <div className="relative flex items-start gap-3 pl-7">
                      <div className="absolute left-1.5 top-0.5 w-3.5 h-3.5 rounded-full bg-indigo-500 ring-4 ring-white" />
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900 font-bold">2. Priority Air Freight Handover</strong>
                          <span className="text-[10px] bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded font-mono">Carrier</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">
                          Sealed cargo manifested under Master Air Waybill (AWB) routed Dubai/Shenzhen ➔ Hazrat Shahjalal Intl Cargo Village (DAC). Freight cost: <strong>৳{freightCost.toLocaleString('en-IN')}</strong>.
                        </p>
                      </div>
                    </div>

                    {/* Step 3: Customs & Port Clearance */}
                    <div className="relative flex items-start gap-3 pl-7">
                      <div className="absolute left-1.5 top-0.5 w-3.5 h-3.5 rounded-full bg-amber-500 ring-4 ring-white" />
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900 font-bold">3. Port Landing &amp; Customs Duty Assessed</strong>
                          <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-mono">Stage 2</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">
                          Forwarder FastWing Logistics cleared NBR customs appraisal. Allocated import duty: <strong>৳{customsCost.toLocaleString('en-IN')}</strong> paid with official Bill of Entry.
                        </p>
                      </div>
                    </div>

                    {/* Step 4: Warehouse Intake & 42-Point QC */}
                    <div className="relative flex items-start gap-3 pl-7">
                      <div className="absolute left-1.5 top-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-4 ring-white" />
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900 font-bold">4. Central Warehouse Dock Intake &amp; 42-Point QC</strong>
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-mono">Stage 3</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">
                          Handset unboxed at Reneoo Central Hub (Dhaka). Barcode laser scanned. 42-point diagnostic audit completed: TrueTone display, biometric sensor, and battery health at <strong>{dev.batteryHealth}%</strong>.
                        </p>
                      </div>
                    </div>

                    {/* Step 5: Live Catalog & Stock */}
                    <div className="relative flex items-start gap-3 pl-7">
                      <div className={`absolute left-1.5 top-0.5 w-3.5 h-3.5 rounded-full ring-4 ring-white ${isStocked ? 'bg-teal-500' : 'bg-slate-400'}`} />
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900 font-bold">5. Stocked to Live Catalog &amp; Storefront</strong>
                          <span className="text-[10px] bg-teal-100 text-teal-800 px-1.5 py-0.2 rounded font-mono">Available</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">
                          Handset linked to warehouse inventory bin at <strong>{dev.currentLocation || 'Reneoo Central Hub (Dhanmondi)'}</strong>. Activated for customer order placement.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Landed Cost Accounting Waterfall */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <h4 className="font-extrabold text-slate-900 text-sm flex items-center justify-between">
                    <span>Landed cost breakdown</span>
                    <span className="text-xs font-mono font-bold text-teal-800 bg-teal-100 px-2 py-0.5 rounded">
                      Gross Margin: ৳{margin.toLocaleString('en-IN')} ({Math.round((margin / retailPrice) * 100)}%)
                    </span>
                  </h4>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">1. Supplier Purchase</span>
                      <span className="font-bold text-slate-800">৳{purchaseCost.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">2. Air Freight Fee</span>
                      <span className="font-bold text-slate-800">৳{freightCost.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">3. Customs Duty</span>
                      <span className="font-bold text-slate-800">৳{customsCost.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="bg-teal-50 p-2.5 rounded-xl border border-teal-200">
                      <span className="text-teal-700 text-[10px] uppercase font-bold block">Total Landed Cost</span>
                      <span className="font-black text-teal-900 text-sm">৳{landedCost.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* Barcode & IMEI Tag */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Barcode & serial label</span>
                    <p className="font-mono font-bold text-slate-800 text-sm mt-0.5">
                      *{dev.serial}* ||| *{dev.imei}*
                    </p>
                    <span className="text-[11px] text-slate-500">QC Passed: {dev.qcNotes || '42-point hardware test passed'}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(dev.imei, `IMEI ${dev.imei}`)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy IMEI</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print IMEI Tag</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between shrink-0">
                <span className="text-xs text-slate-500">
                  Inspected and verified by Reneoo Quality Control.
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedDeviceForPassport(null)}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Close Passport
                </button>
              </div>
            </div>
          </div>
        );
      })()}


      

            {/* ACTIVE SHIPMENT FULL DETAILS & LIVE TRACKING MODAL */}
      {selectedShipmentForDetails && (() => {
        const shp = selectedShipmentForDetails;
        const matchedPo = pos.find((p) => p.poNumber === shp.poNumber);
        const matchedSupplier = suppliers.find(
          (s) => s.name.toLowerCase() === shp.supplierName.toLowerCase() || s.id === matchedPo?.supplierId
        );
        const matchedAgent = agents.find(
          (a) => a.name.toLowerCase() === shp.agentName.toLowerCase() || a.name.toLowerCase().includes(shp.agentName.toLowerCase())
        );
        const associatedDevices = INITIAL_DEVICES_IMEI.filter(
          (d) => d.supplierName.toLowerCase() === shp.supplierName.toLowerCase()
        );

        const isReceived = shp.status === 'Inspected & Received';
        const isCustoms = shp.status === 'Customs Clearance';
        const isHub = shp.status === 'Dispatched to Hub';
        const currentStep = isReceived ? 5 : isHub ? 4 : isCustoms ? 3 : 2;

        const waypoints = [
          {
            step: 1,
            title: 'Export Handover & Origin Sealed',
            location: shp.origin,
            detail: `Consignment packaged & sealed by ${shp.supplierName} export logistics hub. Bill of Lading filed.`,
            status: 'completed',
            time: '24 Oct 2026, 09:30 AM',
          },
          {
            step: 2,
            title: 'International Air Freight Departed',
            location: `${shp.origin} ➔ DAC`,
            detail: `Priority air freight manifested under AWB #${shp.shipmentNumber}. Coordinated by ${shp.agentName}.`,
            status: currentStep >= 2 ? (currentStep === 2 ? 'active' : 'completed') : 'pending',
            time: currentStep >= 2 ? '26 Oct 2026, 03:15 PM' : 'Scheduled',
          },
          {
            step: 3,
            title: 'Port Inbound & Customs Bond Gate-In',
            location: 'Hazrat Shahjalal Intl Cargo Village (DAC)',
            detail: 'Cargo landed at DAC bonded terminal. Awaiting physical bill of entry appraisal.',
            status: currentStep >= 3 ? (currentStep === 3 ? 'active' : 'completed') : 'pending',
            time: currentStep >= 3 ? '28 Oct 2026, 11:45 AM' : `Est: ${shp.estimatedArrival}`,
          },
          {
            step: 4,
            title: 'Customs Duty Clearance & Tariff Release',
            location: 'Customs Clearing Station (DAC Terminal 2)',
            detail: `Customs assessment: ৳${shp.clearingCostEstBDT.toLocaleString('en-IN')} assessed. Escort release approved.`,
            status: currentStep >= 4 ? (currentStep === 4 ? 'active' : 'completed') : 'pending',
            time: currentStep >= 4 ? '30 Oct 2026, 02:00 PM' : 'In Appraisal',
          },
          {
            step: 5,
            title: 'Lab Delivery, QC Inspection & IMEI Cataloging',
            location: shp.destination,
            detail: `Final mile secure transit. Unboxed, inspected for blemishes, and individual IMEIs cataloged.`,
            status: currentStep >= 5 ? 'completed' : 'pending',
            time: currentStep >= 5 ? '30 Oct 2026, 05:30 PM' : 'Awaiting Lab Gate',
          },
        ];

        return (
          <div
            className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setSelectedShipmentForDetails(null)}
          >
            <div
              className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-sky-100 overflow-hidden my-6 animate-pop max-h-[92vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/80 via-white to-sky-50/40 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-[#0284c7] text-white flex items-center justify-center shadow-md shadow-sky-600/25 shrink-0">
                    <Plane className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-bold text-[#0c4a6e]">
                        {shp.shipmentNumber}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {shp.origin} ✈ {shp.destination}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          isReceived
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {shp.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#64809c] mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>C&F Forwarder: <strong className="text-[#0c4a6e]">{shp.agentName}</strong></span>
                      <span>•</span>
                      <span>Supplier: <strong className="text-[#0c4a6e]">{shp.supplierName}</strong></span>
                      <span>•</span>
                      {matchedPo ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedShipmentForDetails(null);
                            setSelectedPo(matchedPo);
                          }}
                          className="text-sky-600 hover:text-sky-700 font-semibold underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          Ref PO: {shp.poNumber}
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span>Ref PO: {shp.poNumber}</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-[#0c4a6e] hover:bg-sky-50 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-sky-600" />
                    <span className="hidden sm:inline">Print Air Waybill</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedShipmentForDetails(null)}
                    className="p-2 rounded-xl text-slate-400 hover:text-[#0c4a6e] hover:bg-sky-50 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6 overflow-y-auto">
                {/* 4 Quick KPI Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="p-4 rounded-2xl bg-white border border-sky-100/90 shadow-2xs">
                    <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider block mb-1">
                      Consignment Volume
                    </span>
                    <span className="text-xl font-bold text-[#0c4a6e] block">
                      {shp.unitsCount} Units
                    </span>
                    <span className="text-xs text-slate-500 font-normal mt-0.5 truncate block">
                      {matchedPo?.targetModel || 'Flagship Phones'}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-sky-100/90 shadow-2xs">
                    <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider block mb-1">
                      Est. Clearing Duty
                    </span>
                    <span className="text-xl font-bold text-[#0c4a6e] block">
                      ৳{shp.clearingCostEstBDT.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-500 font-normal mt-0.5 block">
                      ~৳{Math.round(shp.clearingCostEstBDT / Math.max(1, shp.unitsCount)).toLocaleString()}/unit
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-sky-100/90 shadow-2xs">
                    <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider block mb-1">
                      Est. Arrival Date
                    </span>
                    <span className="text-xl font-bold text-[#0c4a6e] block">
                      {shp.estimatedArrival}
                    </span>
                    <span className="text-xs text-slate-500 font-normal mt-0.5 block">
                      Via {shp.origin.split(' ')[0]}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-sky-100/90 shadow-2xs">
                    <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider block mb-1">
                      Verification Status
                    </span>
                    <span className={`text-base font-bold block ${shp.discrepanciesCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {shp.discrepanciesCount > 0 ? `${shp.discrepanciesCount} Flagged Issues` : '✓ 100% Clean Receipt'}
                    </span>
                    <span className="text-xs text-slate-500 font-normal mt-0.5 block">
                      {shp.discrepanciesCount > 0 ? 'Review RMA logs' : 'Passed lab check'}
                    </span>
                  </div>
                </div>

                {/* Waypoints Live Tracking Stepper */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-sky-50/60 via-white to-sky-50/40 border border-sky-100 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0c4a6e] uppercase tracking-wider flex items-center gap-2">
                      <Truck className="w-4 h-4 text-sky-600" />
                      <span>Live Waypoint Logistics & Customs Tracking Timeline</span>
                    </h3>
                    <span className="text-xs font-semibold text-sky-700 bg-sky-100/70 px-2.5 py-0.5 rounded-full">
                      Step {currentStep} of 5 Active
                    </span>
                  </div>

                  <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-sky-200">
                    {waypoints.map((wp) => {
                      const isComplete = wp.status === 'completed';
                      const isActive = wp.status === 'active';
                      return (
                        <div key={wp.step} className="relative group">
                          {/* Dot / Icon */}
                          <div
                            className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              isComplete
                                ? 'bg-emerald-500 text-white shadow-xs'
                                : isActive
                                ? 'bg-sky-600 text-white ring-4 ring-sky-100 animate-pulse'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {isComplete ? '✓' : wp.step}
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <div>
                              <h4 className={`text-sm font-bold ${isActive ? 'text-sky-700' : isComplete ? 'text-slate-900' : 'text-slate-400'}`}>
                                {wp.title}
                              </h4>
                              <p className="text-xs text-slate-500 font-medium mt-0.5">
                                {wp.detail}
                              </p>
                              <div className="flex items-center gap-2 mt-1 text-[11px] text-[#64809c]">
                                <MapPin className="w-3 h-3 text-sky-500" />
                                <span>{wp.location}</span>
                              </div>
                            </div>
                            <span className="text-xs font-medium text-slate-500 shrink-0 sm:text-right">
                              {wp.time}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Key Stakeholders & PO Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {/* PO Card */}
                  <div className="p-4 rounded-2xl bg-white border border-sky-100 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider">Purchase Order</span>
                      <Package className="w-4 h-4 text-sky-600" />
                    </div>
                    <div className="font-bold text-sm text-[#0c4a6e]">{shp.poNumber}</div>
                    <div className="text-xs text-slate-600 font-normal">
                      {matchedPo ? `${matchedPo.targetModel} (${matchedPo.orderedQty} pcs)` : 'Hardware PO Record'}
                    </div>
                    {matchedPo && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedShipmentForDetails(null);
                          setSelectedPo(matchedPo);
                        }}
                        className="text-xs font-semibold text-sky-600 hover:text-sky-700 underline inline-flex items-center gap-1 pt-1 cursor-pointer"
                      >
                        <span>View Purchase Order</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Supplier Card */}
                  <div className="p-4 rounded-2xl bg-white border border-sky-100 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider">Global Supplier</span>
                      <Building2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="font-bold text-sm text-[#0c4a6e]">{shp.supplierName}</div>
                    <div className="text-xs text-slate-600 font-normal">
                      {matchedSupplier ? `${matchedSupplier.country} • ${matchedSupplier.contactPerson}` : 'Origin Exporter'}
                    </div>
                    {matchedSupplier && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedShipmentForDetails(null);
                          setSelectedSupplierForDetails(matchedSupplier);
                        }}
                        className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 underline inline-flex items-center gap-1 pt-1 cursor-pointer"
                      >
                        <span>View Supplier Profile</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Shipping Agent Card */}
                  <div className="p-4 rounded-2xl bg-white border border-sky-100 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider">C&F Freight Forwarder</span>
                      <Truck className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div className="font-bold text-sm text-[#0c4a6e]">{shp.agentName}</div>
                    <div className="text-xs text-slate-600 font-normal">
                      {matchedAgent ? `${matchedAgent.clearingPort} • ${matchedAgent.contactPerson}` : 'Customs Broker'}
                    </div>
                    {matchedAgent && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedShipmentForDetails(null);
                          setSelectedAgentForDetails(matchedAgent);
                        }}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 underline inline-flex items-center gap-1 pt-1 cursor-pointer"
                      >
                        <span>View Forwarder Profile</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Manifested Devices IMEI Register */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#0c4a6e] flex items-center gap-2">
                      <Layers className="w-4 h-4 text-sky-600" />
                      <span>Manifested Handset Devices & IMEI Register ({associatedDevices.length > 0 ? associatedDevices.length : shp.unitsCount} Handsets)</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setScanImeiModal(true)}
                      className="px-3 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold transition-colors flex items-center gap-1 border border-sky-200 cursor-pointer"
                    >
                      <span>Scan Barcodes for Batch</span>
                    </button>
                  </div>

                  <div className="rounded-2xl border border-sky-100 overflow-hidden bg-white shadow-2xs">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-sky-50/70 border-b border-sky-100 text-[#64809c] font-semibold uppercase tracking-wider">
                          <th className="py-2.5 px-3">IMEI</th>
                          <th className="py-2.5 px-3">Serial No</th>
                          <th className="py-2.5 px-3">Model</th>
                          <th className="py-2.5 px-3">Color / Storage</th>
                          <th className="py-2.5 px-3">Grade</th>
                          <th className="py-2.5 px-3">Battery</th>
                          <th className="py-2.5 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-100/60 text-[#1e3a5f]">
                        {(associatedDevices.length > 0 ? associatedDevices : INITIAL_DEVICES_IMEI.slice(0, 4)).map((dev) => (
                          <tr key={dev.imei} className="hover:bg-sky-50/40">
                            <td className="py-2.5 px-3 font-mono font-medium text-sky-700">{dev.imei}</td>
                            <td className="py-2.5 px-3 font-mono text-slate-500">{dev.serial}</td>
                            <td className="py-2.5 px-3 font-semibold text-[#0c4a6e]">{dev.model}</td>
                            <td className="py-2.5 px-3 text-slate-600">{dev.color} • {dev.storage}</td>
                            <td className="py-2.5 px-3">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                                {dev.grade}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-emerald-600">{dev.batteryHealth}%</td>
                            <td className="py-2.5 px-3 text-right">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {dev.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-4 border-t border-sky-100 bg-sky-50/50 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5">
                  <img src={RENEOO_LOGO_DATA_URI} alt="Reneoo" className="h-4 w-auto object-contain opacity-80" />
                  <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                    • Logistics Bill of Lading • Customs Station Clearance Desk
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {matchedAgent?.phone && (
                    <a
                      href={`https://wa.me/${matchedAgent.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Inquiring about active shipment ${shp.shipmentNumber} (Ref PO: ${shp.poNumber}).`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp C&F Desk</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setScanShipmentId(shp.id);
                      setSelectedShipmentForDetails(null);
                      setScanImeiModal(true);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    <Barcode className="w-3.5 h-3.5" />
                    <span>Intake & Scan IMEIs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedShipmentForDetails(null)}
                    className="px-5 py-2 rounded-xl bg-[#0c4a6e] hover:bg-[#0369a1] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Close Details
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}


      
      {/* CONFIRM DELETE SUPPLIER MODAL */}
      {deletingSupplier && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setDeletingSupplier(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-rose-100 space-y-4 animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Delete Global Supplier?</h3>
                <p className="text-xs text-slate-500 font-medium">This action cannot be undone</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200/70 space-y-1 text-xs text-rose-900">
              <p className="font-bold">{deletingSupplier.name} ({deletingSupplier.code})</p>
              <p className="text-rose-700 font-medium">{deletingSupplier.city}, {deletingSupplier.country} • Currency: {deletingSupplier.currency}</p>
              <p className="text-[11px] text-rose-600 pt-1">
                Removing this partner will purge or deactivate their profile from active procurement and supply chain orders.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSupplier(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleDeleteSupplier(deletingSupplier)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl shadow-xs cursor-pointer transition-all"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete Supplier</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      

      {/* CONFIRM DELETE SHIPPING AGENT MODAL */}
      {deletingAgent && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setDeletingAgent(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-rose-100 space-y-4 animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Delete Shipping Agent?</h3>
                <p className="text-xs text-slate-500 font-medium">This action cannot be undone</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200/70 space-y-1 text-xs text-rose-900">
              <p className="font-bold">{deletingAgent.name}</p>
              <p className="text-rose-700 font-medium">Customs Port: {deletingAgent.clearingPort}</p>
              <p className="text-[11px] text-rose-600 pt-1">
                Removing this forwarder will detach them from future cargo consignments and airport/port clearing tracking.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingAgent(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleDeleteShippingAgent(deletingAgent)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl shadow-xs cursor-pointer transition-all"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete Agent</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      
    </div>
  );
}
