import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  LayoutGrid,
  CreditCard,
  Users,
  MessageSquare,
  Package,
  FileText,
  BarChart2,
  Sparkles,
  Settings,
  Shield,
  HelpCircle,
  Search,
  Calendar,
  Filter,
  ArrowUpDown,
  MoreHorizontal,
  Info,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  RefreshCw,
  Eye,
  EyeOff,
  BatteryCharging,
  Clock,
  ExternalLink,
  ChevronLeft,
  X,
  Menu,
  CheckCircle2,
  Smartphone,
  Wrench,
  ArrowLeftRight,
  BookOpen,
  Megaphone,
  Truck,
  ShoppingBag,
  Award,
  DollarSign,
  RotateCcw,
  Receipt,
  UserCheck,
  ShieldCheck,
  Layers,
  Building2,
  Star,
  Globe,
  Bell,
  Database,
  UploadCloud,
  Image as ImageIcon,
  ShoppingCart,
  Edit3,
  Trash2,
  Tag,
  Check,
  Camera,
  Phone,
  Mail,
  MapPin,
  User,
  MessageCircle,
  Printer,
  Copy,
  Barcode,
  QrCode,
  Zap,
  Lock,
  LogOut,
} from 'lucide-react';
import {
  CourierDispatchModal,
  CourierWaybillModal,
  CourierTrackingModal,
  CourierSettingsModal,
  CourierSettingsData,
} from './modules/CourierIntegrationModal';
import { CourierReportModal } from './modules/CourierReportModal';
import {
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_SERVICING,
  INITIAL_EXCHANGE,
  INITIAL_ARTICLES,
  INITIAL_CUSTOMERS,
  Product,
  Order,
  ServicingTicket,
  ServicingSummary,
  SparePartItem,
  ExchangeTicket,
  Article,
  CustomerProfile,
  CustomerOrderHistory,
  CustomerWarrantyPortfolioItem,
} from './data';
import { AdminApi, AdminSessionUser } from './api';
import {
  INITIAL_SUPPLIERS,
  INITIAL_SHIPPING_AGENTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_SHIPMENTS,
  INITIAL_DEVICES_IMEI,
  INITIAL_STOCK_TRANSFERS,
  INITIAL_WHOLESALE_LEADS,
  INITIAL_RETAIL_SALES,
  INITIAL_DEPRECIATION_DATA,
  INITIAL_WARRANTY_CLAIMS,
  INITIAL_LONGEVITY_METRICS,
  INITIAL_STAFF,
  INITIAL_PAYSLIPS,
  INITIAL_CHART_OF_ACCOUNTS,
  INITIAL_JOURNAL_ENTRIES,
  INITIAL_FINANCIAL_SUMMARY,
  INITIAL_LOYALTY_MEMBERS,
  INITIAL_AI_CONVERSATIONS,
  INITIAL_ROLES,
  INITIAL_AUDIT_LOGS,
  INITIAL_RMA_RECORDS,
} from './mockData';
import {
  Supplier,
  ShippingAgent,
  PurchaseOrder,
  ShipmentTracking,
  DeviceIMEI,
  StockTransfer,
  WholesaleLead,
  RetailSaleRecord,
  DepreciationModel,
  WarrantyClaimRecord,
  ProductLongevityMetric,
  StaffMember,
  MonthlyPayslip,
  ChartAccountNode,
  GeneralJournalEntry,
  FinancialSummaryReport,
  BankAccountRecord,
  LoyaltyMember,
  AiSalesConversationLog,
  RolePermissionRule,
  AuditLogItem,
  RmaRecord,
} from './types';

import { ProcurementModule } from './modules/ProcurementModule';
import { InventoryModule } from './modules/InventoryModule';
import { WholesaleModule } from './modules/WholesaleModule';
import { RetailPosModule } from './modules/RetailPosModule';
import { WarrantyLongevityModule } from './modules/WarrantyLongevityModule';
import { AccountingModule } from './modules/AccountingModule';
import { HrStaffModule } from './modules/HrStaffModule';
import { GrowthLoyaltyModule } from './modules/GrowthLoyaltyModule';
import { JournalCmsModule } from './modules/JournalCmsModule';
import { AiSalesModule } from './modules/AiSalesModule';
import { RbacSecurityModule } from './modules/RbacSecurityModule';
import { RmaNotificationsModule } from './modules/RmaNotificationsModule';
import { ServicingCareLabModule } from './modules/ServicingCareLabModule';
import { StoreBannersModule } from './modules/StoreBannersModule';
import { TradeInModule, TradeInAppraisal, TradeInModelItem } from './modules/TradeInModule';
import { OverviewDashboardModule, OverviewAnalyticsData } from './modules/OverviewDashboardModule';
import { SupplierPortalModule } from './modules/SupplierPortalModule';
import { ShippingAgentPortalModule } from './modules/ShippingAgentPortalModule';
import { RENEOO_LOGO_DATA_URI } from './assets/logo';
import { printHtmlDocument, escapeHtmlText } from './utils/printDocument';

export type Tab =
  | 'overview'
  | 'retail'
  | 'orders'
  | 'products'
  | 'customers'
  | 'procurement'
  | 'inventory'
  | 'wholesale'
  | 'servicing'
  | 'warranty'
  | 'exchange'
  | 'accounting'
  | 'hr'
  | 'loyalty'
  | 'ai_sales'
  | 'rbac'
  | 'rma'
  | 'journal'
  | 'marketing'
  | 'database';

export const ALL_TONES: { id: string; label: string; bg: string }[] = [
  { id: 'black', label: 'Black', bg: '#18181b' },
  { id: 'silver', label: 'Silver', bg: '#d4d4d8' },
  { id: 'titanium', label: 'Titanium', bg: '#78716c' },
  { id: 'natural', label: 'Natural', bg: '#a8a29e' },
  { id: 'white', label: 'White', bg: '#f4f4f5' },
  { id: 'blue', label: 'Blue', bg: '#3b82f6' },
  { id: 'green', label: 'Green', bg: '#10b981' },
  { id: 'purple', label: 'Purple', bg: '#a855f7' },
  { id: 'gold', label: 'Gold', bg: '#eab308' },
  { id: 'yellow', label: 'Yellow', bg: '#facc15' },
  { id: 'red', label: 'Red', bg: '#ef4444' },
  { id: 'space-grey', label: 'Space Grey', bg: '#4b5563' },
  { id: 'space-black', label: 'Space Black', bg: '#09090b' },
  { id: 'midnight', label: 'Midnight', bg: '#0f172a' },
  { id: 'starlight', label: 'Starlight', bg: '#fef3c7' },
];

export const ALL_GRADES = [
  { id: 'like-new', label: 'Like-New' },
  { id: 'excellent', label: 'Excellent' },
  { id: 'good', label: 'Good' },
];

export function computeCustomerWarranties(
  customer: CustomerProfile,
  allOrders: Order[] = []
): CustomerWarrantyPortfolioItem[] {
  if (customer.warranties && customer.warranties.length > 0) {
    return customer.warranties;
  }

  const result: CustomerWarrantyPortfolioItem[] = [];
  const matchedOrders = (allOrders || []).filter(
    (o) =>
      (o.userId && o.userId === customer.id) ||
      (o.customerEmail && customer.email && o.customerEmail.toLowerCase() === customer.email.toLowerCase()) ||
      (o.customerPhone && customer.phone && customer.phone !== '+880 1700 000000' && o.customerPhone.includes(customer.phone.replace(/\D/g, '').slice(-8))) ||
      (customer.orders && customer.orders.some((co) => co.id === o.id))
  );

  matchedOrders.forEach((o) => {
    (o.items || []).forEach((it: any, idx: number) => {
      const purchaseDate = o.createdAt || customer.lastOrderDate || '2026-10-28T13:39:48.079Z';
      const months = it.warrantyMonths || (it.warranty ? it.warranty : 12);
      const startMs = new Date(purchaseDate).getTime();
      const endMs = startMs + months * 30 * 86400000;
      const leftMs = Math.max(0, endMs - Date.now());
      const daysRemaining = Math.ceil(leftMs / 86400000);
      const hoursRemaining = Math.floor((leftMs % 86400000) / 3600000);

      result.push({
        id: `warr-${o.id}-${it.id || idx}`,
        orderId: o.id,
        deviceName: it.name,
        variant: it.variant || 'Standard Spec',
        grade: it.grade || 'Certified Excellent',
        purchaseDate: new Date(purchaseDate).toLocaleDateString(),
        warrantyMonths: months,
        expiryDate: new Date(endMs).toLocaleDateString(),
        daysRemaining,
        hoursRemaining,
        status: daysRemaining <= 0 ? 'expired' : daysRemaining <= 30 ? 'expiring_soon' : 'active',
        isCarePlus: months > 12,
      });
    });
  });

  if (result.length === 0 && customer.devicesOwned && customer.devicesOwned.length > 0) {
    customer.devicesOwned.forEach((dev, idx) => {
      const purchaseDate = customer.lastOrderDate || customer.memberSince || '2026-10-28T13:39:48.079Z';
      const months = 12;
      const startMs = new Date(purchaseDate).getTime();
      const endMs = startMs + months * 30 * 86400000;
      const leftMs = Math.max(0, endMs - Date.now());
      const daysRemaining = Math.ceil(leftMs / 86400000);
      const hoursRemaining = Math.floor((leftMs % 86400000) / 3600000);

      result.push({
        id: `warr-dev-${customer.id}-${idx}`,
        orderId: customer.orders?.[0]?.id || 'RN-13369',
        deviceName: dev,
        variant: dev.includes('(') ? dev.replace(/^[^(]+\(([^)]+)\).*$/, '$1') : '128 GB · Certified Spec',
        grade: 'Certified Excellent',
        purchaseDate: new Date(purchaseDate).toLocaleDateString(),
        warrantyMonths: months,
        expiryDate: new Date(endMs).toLocaleDateString(),
        daysRemaining,
        hoursRemaining,
        status: daysRemaining <= 0 ? 'expired' : daysRemaining <= 30 ? 'expiring_soon' : 'active',
        isCarePlus: false,
      });
    });
  }

  return result;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [activeHub, setActiveHub] = useState<string>('Reneoo Central Hub (Dhanmondi)');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [productsViewMode, setProductsViewMode] = useState<'grid' | 'table'>('grid');

  // HQ Admin Session Gate
  const [hqAuthed, setHqAuthed] = useState<boolean>(() => AdminApi.isAuthenticated());
  const [hqUser, setHqUser] = useState<AdminSessionUser | null>(() => AdminApi.getStoredUser());
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  useEffect(() => {
    const onAuthRequired = () => {
      setHqAuthed(false);
      setHqUser(null);
    };
    window.addEventListener('reneoo:auth-required', onAuthRequired);
    return () => window.removeEventListener('reneoo:auth-required', onAuthRequired);
  }, []);

  // Dedicated External Partner Portals ('hq' | 'supplier' | 'agent')
  const [activePortalMode, setActivePortalMode] = useState<'hq' | 'supplier' | 'agent'>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('portal');
      if (p === 'supplier' || p === 'agent') return p;
    }
    return 'hq';
  });
  const [selectedPortalEntityId, setSelectedPortalEntityId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('id');
    }
    return null;
  });

  const handleSwitchPortal = useCallback((mode: 'hq' | 'supplier' | 'agent', entityId?: string) => {
    setActivePortalMode(mode);
    setSelectedPortalEntityId(entityId || null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (mode === 'hq') {
        url.searchParams.delete('portal');
        url.searchParams.delete('id');
      } else {
        url.searchParams.set('portal', mode);
        if (entityId) {
          url.searchParams.set('id', entityId);
        } else {
          url.searchParams.delete('id');
        }
      }
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Live and local state
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [servicing, setServicing] = useState<ServicingTicket[]>(INITIAL_SERVICING);
  const [servicingSummary, setServicingSummary] = useState<ServicingSummary | null>(null);
  const [spareParts, setSpareParts] = useState<SparePartItem[]>([]);
  const [careLabLastSync, setCareLabLastSync] = useState<Date | null>(null);
  const [careLabSyncing, setCareLabSyncing] = useState<boolean>(false);
  const [exchange, setExchange] = useState<ExchangeTicket[]>(INITIAL_EXCHANGE);
  const [tradeInAppraisals, setTradeInAppraisals] = useState<TradeInAppraisal[]>([]);
  const [tradeInModels, setTradeInModels] = useState<TradeInModelItem[]>([]);
  const [tradeInLastSync, setTradeInLastSync] = useState<string | null>(null);
  const [overviewAnalytics, setOverviewAnalytics] = useState<OverviewAnalyticsData | null>(null);
  const [overviewLastSync, setOverviewLastSync] = useState<string | null>(null);
  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);

  // Extended ERP State
  const [suppliers, setSuppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [shippingAgents, setShippingAgents] = useState<ShippingAgent[]>(INITIAL_SHIPPING_AGENTS);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(INITIAL_PURCHASE_ORDERS);
  const [shipments, setShipments] = useState<ShipmentTracking[]>(INITIAL_SHIPMENTS);
  const [devicesImei, setDevicesImei] = useState<DeviceIMEI[]>(INITIAL_DEVICES_IMEI);
  const [transfers, setTransfers] = useState<StockTransfer[]>(INITIAL_STOCK_TRANSFERS);
  const [wholesaleLeads, setWholesaleLeads] = useState<WholesaleLead[]>(INITIAL_WHOLESALE_LEADS);
  const [retailSales, setRetailSales] = useState<RetailSaleRecord[]>(INITIAL_RETAIL_SALES);
  const [depreciationData, setDepreciationData] = useState<DepreciationModel[]>(INITIAL_DEPRECIATION_DATA);
  const [warrantyClaims, setWarrantyClaims] = useState<WarrantyClaimRecord[]>(INITIAL_WARRANTY_CLAIMS);
  const [longevityMetrics, setLongevityMetrics] = useState<ProductLongevityMetric[]>(INITIAL_LONGEVITY_METRICS);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [payslips, setPayslips] = useState<MonthlyPayslip[]>(INITIAL_PAYSLIPS);
  const [chartAccounts, setChartAccounts] = useState<ChartAccountNode[]>(INITIAL_CHART_OF_ACCOUNTS);
  const [journalEntries, setJournalEntries] = useState<GeneralJournalEntry[]>(INITIAL_JOURNAL_ENTRIES);
  const [financialSummary, setFinancialSummary] = useState<FinancialSummaryReport>(INITIAL_FINANCIAL_SUMMARY);
  const [bankAccounts, setBankAccounts] = useState<BankAccountRecord[]>([]);
  const [loyaltyMembers, setLoyaltyMembers] = useState<LoyaltyMember[]>(INITIAL_LOYALTY_MEMBERS);
  const [aiConversations, setAiConversations] = useState<AiSalesConversationLog[]>(INITIAL_AI_CONVERSATIONS);
  const [roles, setRoles] = useState<RolePermissionRule[]>(INITIAL_ROLES);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [rmaRecords, setRmaRecords] = useState<RmaRecord[]>(INITIAL_RMA_RECORDS);

  // User preferences & UI controls
  const [favorites, setFavorites] = useState<Tab[]>([
    'overview',
    'retail',
    'procurement',
    'inventory',
    'accounting',
  ]);
  const [activeRole, setActiveRole] = useState<RolePermissionRule['roleName']>('Super Admin');
  
  const [navSearch, setNavSearch] = useState('');
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    core: true,
    supply: true,
    service: true,
    enterprise: true,
    growth: true,
  });

  const toggleFavorite = (tab: Tab, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) =>
      prev.includes(tab) ? prev.filter((t) => t !== tab) : [...prev, tab],
    );
    showToast(favorites.includes(tab) ? 'Removed from favorites' : 'Pinned to favorites bar!');
  };

  const toggleCategory = (cat: string) => {
    setOpenCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  // Storefront Marketing Settings & CMS
  const [announcementText, setAnnouncementText] = useState<string>(
    '⚡ Certified Refurbished. 40-Point Inspection. 12-Month Warranty. Free Delivery nationwide on orders over ৳20,000.',
  );
  const [announcementEnabled, setAnnouncementEnabled] = useState<boolean>(true);
  const [deliveryFee, setDeliveryFee] = useState<number>(120);
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState<number>(20000);
  const [whatsappNumber, setWhatsappNumber] = useState<string>('+880 1711 000000');
  const [supportPhone, setSupportPhone] = useState<string>('+880 1711 000000');
  const [supportEmail, setSupportEmail] = useState<string>('support@reneoo.com');
  const [showroomAddress, setShowroomAddress] = useState<string>('House 18, Road 27, Dhanmondi, Dhaka 1209');
  const [heroTag, setHeroTag] = useState<string>('Certified Refurbished Hardware');
  const [heroTitle, setHeroTitle] = useState<string>('Raw Prices. Zero Compromise.');
  const [heroSubtitle, setHeroSubtitle] = useState<string>(
    'Every device undergoes our 40-point diagnostic lab overhaul, 12-month replacement warranty, and nationwide door delivery.',
  );
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Backend sync status
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [orderFilter, setOrderFilter] = useState('All');
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<Order | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  // Courier Integration State
  const [courierDispatchOrder, setCourierDispatchOrder] = useState<Order | null>(null);
  const [courierWaybillOrderId, setCourierWaybillOrderId] = useState<string | null>(null);
  const [courierTrackingOrderId, setCourierTrackingOrderId] = useState<string | null>(null);
  const [showCourierSettingsModal, setShowCourierSettingsModal] = useState<boolean>(false);
  const [showCourierReportModal, setShowCourierReportModal] = useState<boolean>(false);
  const [courierSettings, setCourierSettings] = useState<CourierSettingsData>({
    defaultProvider: 'Steadfast',
    pickupHub: 'Reneoo Central Hub (Dhanmondi)',
    pickupAddress: 'House 18, Road 27, Dhanmondi, Dhaka 1209',
    pickupPhone: '+880 1711 002233',
  });
  const [isQuickDispatchingId, setIsQuickDispatchingId] = useState<string | null>(null);

  const handleQuickOneClickDispatch = async (order: Order, preferredCourier?: string) => {
    const courierToUse = preferredCourier || courierSettings.defaultProvider || 'Steadfast';
    setIsQuickDispatchingId(order.id);
    try {
      const isPaid = order.paymentStatus === 'Paid';
      const autoCodAmount = isPaid
        ? 0
        : order.isPreorder && order.depositAmount
        ? Math.max(0, order.total - order.depositAmount)
        : order.total;

      const res = await AdminApi.dispatchOrderCourier(order.id, {
        courierName: courierToUse,
        codAmount: autoCodAmount,
        pickupHub: courierSettings.pickupHub,
      });

      if (res && res.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === order.id ? { ...o, ...res.order } : o))
        );
        if (selectedOrderForDetails && selectedOrderForDetails.id === order.id) {
          setSelectedOrderForDetails((prev) => (prev ? { ...prev, ...res.order } : null));
        }
        showToast(`✓ Order #${order.id} dispatched via ${courierToUse}! Tracking: ${res.consignment?.trackingNumber}`);
      }
    } catch (err: any) {
      showToast(`Error: ${err?.message || 'Failed to dispatch courier'}`);
    } finally {
      setIsQuickDispatchingId(null);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedOrderId(label);
    setTimeout(() => setCopiedOrderId(null), 2000);
    showToast(`Copied ${label} to clipboard`);
  };

  // Customer CRM State
  const [customers, setCustomers] = useState<CustomerProfile[]>(INITIAL_CUSTOMERS);
  const [customersViewMode, setCustomersViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedCustomerForDetails, setSelectedCustomerForDetails] = useState<CustomerProfile | null>(null);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [customerTierFilter, setCustomerTierFilter] = useState('All');

  // New Product Form with All Changeable Specifications
  const initialNewProdState = {
    id: '',
    name: '',
    brand: 'Samsung',
    category: 'Phones',
    kind: 'phone',
    serialNumber: `RN-SN-SAM-${Math.floor(10000 + Math.random() * 90000)}`,
    year: 2024,
    price: 68000,
    retail: 135000,
    stock: 6,
    batteryHealth: 95,
    warranty: 12,
    chip: 'Snapdragon 8 Gen 2',
    badge: 'Save 50%',
    co2Saved: 72,
    rating: 4.8,
    reviewsCount: 42,
    tagline: 'A Dynamic AMOLED canvas with the S Pen included.',
    description: 'Certified authentic flagship device thoroughly tested by Reneoo Lab. 100% genuine parts.',
    boxText: 'Device, S Pen, USB-C charging cable, SIM ejector tool, Reneoo certification report, Warranty card',
    featuresText: '5G, S Pen, USB-C, Wireless charging, 120Hz display, Telephoto camera, Fingerprint',
    colors: ['black', 'green', 'purple'] as string[],
    customColors: [] as { id: string; label: string; bg: string }[],
    grades: ['like-new', 'excellent', 'good'] as string[],
    gradeTiers: [
      { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
      { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
      { id: 'good', label: 'Good (Light wear)', add: -4000 },
    ] as { id?: string; label: string; add: number; desc?: string }[],
    storages: [
      { label: '256 GB', add: 0, storage: '256 GB', ram: '12 GB' },
      { label: '512 GB', add: 12000, storage: '512 GB', ram: '12 GB' },
    ] as { label: string; add: number; storage?: string; ram?: string }[],
    featuredImage: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=800&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
    ] as string[],
    isPublished: true,
  };
  const [newProd, setNewProd] = useState(initialNewProdState);
  const [featuredUploadMode, setFeaturedUploadMode] = useState<'upload' | 'url'>('url');
  const [galleryUploadMode, setGalleryUploadMode] = useState<'upload' | 'url'>('url');
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [editFeaturedUploadMode, setEditFeaturedUploadMode] = useState<'upload' | 'url'>('url');
  const [editGalleryUploadMode, setEditGalleryUploadMode] = useState<'upload' | 'url'>('url');

  // Modal active tabs
  const [editModalTab, setEditModalTab] = useState<'general' | 'diagnostics' | 'variants' | 'media'>('general');
  const [addModalTab, setAddModalTab] = useState<'general' | 'diagnostics' | 'variants' | 'media'>('general');

  // Storage variant inputs
  const [newStorageLabel, setNewStorageLabel] = useState('');
  const [newStorageAdd, setNewStorageAdd] = useState(0);
  const [editStorageLabel, setEditStorageLabel] = useState('');
  const [editStorageAdd, setEditStorageAdd] = useState(0);
  const [editGalleryUrlInput, setEditGalleryUrlInput] = useState('');

  // Custom Color Finish inputs
  const [newCustomColorName, setNewCustomColorName] = useState('');
  const [newCustomColorHex, setNewCustomColorHex] = useState('#6366f1');
  const [editCustomColorName, setEditCustomColorName] = useState('');
  const [editCustomColorHex, setEditCustomColorHex] = useState('#6366f1');
  const [customToneList, setCustomToneList] = useState<{ id: string; label: string; bg: string }[]>([
    { id: 'desert-titanium', label: 'Desert Titanium', bg: '#c5b49e' },
    { id: 'cosmic-orange', label: 'Cosmic Orange', bg: '#f97316' },
    { id: 'sierra-blue', label: 'Sierra Blue', bg: '#93c5fd' },
    { id: 'alpine-green', label: 'Alpine Green', bg: '#15803d' },
  ]);

  // Condition Grade Tier inputs
  const [newGradeLabel, setNewGradeLabel] = useState('');
  const [newGradeAdd, setNewGradeAdd] = useState(0);
  const [editGradeLabel, setEditGradeLabel] = useState('');
  const [editGradeAdd, setEditGradeAdd] = useState(0);

  // Interactive Customer Buying & Gallery Modal
  const [selectedProductForBuy, setSelectedProductForBuy] = useState<Product | null>(null);
  const [activeGalleryPreviewIndex, setActiveGalleryPreviewIndex] = useState(0);
  const [selectedVariantStorage, setSelectedVariantStorage] = useState('Standard');
  const [selectedConditionGrade, setSelectedConditionGrade] = useState('Excellent');
  const [buyerName, setBuyerName] = useState('Sabbir Ahmed');
  const [buyerPhone, setBuyerPhone] = useState('+880 1712 345678');
  const [buyerPaymentMethod, setBuyerPaymentMethod] = useState('bKash (Instant)');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const printOrderReceipt = (order: Order) => {
    const itemsRows = (order.items || [])
      .map(
        (it: any, idx: number) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">${idx + 1}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;">${escapeHtmlText(it.name || 'Certified Hardware')}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:center;">${it.qty || 1}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#0c4a6e;">BDT ${((it.price || 0) * (it.qty || 1)).toLocaleString('en-IN')}</td>
      </tr>`
      )
      .join('');
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Receipt #${escapeHtmlText(order.id)}</title>
      <style>
        @page{size:A4;margin:16mm;}
        body{font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;margin:0;padding:32px;background:#fff;}
        .wrap{max-width:760px;margin:0 auto;}
        .hdr{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0284c7;padding-bottom:18px;margin-bottom:22px;}
        .box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:20px;font-size:13px;line-height:1.6;}
        table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;}
        th{background:#0c4a6e;color:#fff;padding:10px 12px;text-align:left;font-size:11px;text-transform:uppercase;}
      </style></head><body><div class="wrap">
      <div class="hdr">
        <div>
          <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height:34px;width:auto;display:block;" />
          <div style="font-size:11px;font-weight:700;color:#0284c7;text-transform:uppercase;letter-spacing:1px;margin-top:4px;">Certified Pre-Owned Hardware</div>
          <div style="font-size:12px;color:#475569;margin-top:4px;">House 18, Road 27, Dhanmondi, Dhaka 1209 · support@reneoo.com</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:18px;font-weight:800;color:#0284c7;text-transform:uppercase;">Official Receipt</div>
          <div style="font-size:12px;color:#475569;margin-top:4px;"><strong>Order ID:</strong> #${escapeHtmlText(order.id)}<br/><strong>Status:</strong> ${escapeHtmlText(order.status)}</div>
        </div>
      </div>
      <div class="box">
        <strong>Customer:</strong> ${escapeHtmlText(order.customerName)} (${escapeHtmlText(order.customerPhone)})<br/>
        <strong>Email:</strong> ${escapeHtmlText(order.customerEmail || 'N/A')} · <strong>Payment:</strong> ${escapeHtmlText(order.paymentMethod || 'bKash')} (${escapeHtmlText(order.paymentStatus || 'Paid')})<br/>
        <strong>Delivery Address:</strong> ${escapeHtmlText(
          order.shippingAddress
            ? `${order.shippingAddress.line1}, ${order.shippingAddress.area}, ${order.shippingAddress.city}`
            : 'Dhaka Flagship Hub Pickup'
        )}
      </div>
      <table><thead><tr><th>#</th><th>Device / Item</th><th style="text-align:center;">Qty</th><th style="text-align:right;">Amount</th></tr></thead><tbody>${itemsRows}</tbody></table>
      <div style="text-align:right;font-size:18px;font-weight:800;color:#0c4a6e;border-top:2px solid #cbd5e1;padding-top:12px;">
        Total Paid: BDT ${(order.total || 0).toLocaleString('en-IN')}
      </div>
      <div style="margin-top:32px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">Reneoo 40-Point Certified Warranty Protocol · Generated on ${new Date().toLocaleDateString()}</div>
      </div></body></html>`;
    printHtmlDocument(html, showToast);
  };

  // Ping backend & load live data from PostgreSQL
  const checkHealth = async () => {
    setLoading(true);
    const ok = await AdminApi.checkBackendHealth();
    setBackendConnected(ok);
    if (ok) {
      showToast('Live: Connected to NestJS API & Postgres Database (Port 4000)');
      try {
        await AdminApi.ensureAuthenticated();
        const prods = await AdminApi.getProducts();
        if (prods && prods.length > 0) {
          prods.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
          setProducts(prods);
        }
        const ords = await AdminApi.getOrders();
        if (ords && ords.length > 0) setOrders(ords);
        try {
          const cSettings = await AdminApi.getCourierSettings();
          if (cSettings) setCourierSettings(cSettings);
        } catch (e) {
          console.warn('Could not load courier settings:', e);
        }
        await syncCareLabData();
        await syncHrData();
        await syncAccountingData();
        await syncRbacData();
        await syncTradeInData();
        await syncOverviewData();
        await syncProcurementData();
        await syncInventoryData();
        await syncWholesaleData();
        await syncLoyaltyData();
        await syncAiSalesData();
        const arts = await AdminApi.getArticles();
        if (arts && arts.length > 0) setArticles(arts);
        const settings = await AdminApi.getSettings();
        if (settings) {
          if (settings.announcement?.text) setAnnouncementText(settings.announcement.text);
          if (settings.announcement?.enabled !== undefined) setAnnouncementEnabled(settings.announcement.enabled);
          if (settings.delivery?.fee) setDeliveryFee(settings.delivery.fee);
          if (settings.delivery?.freeThreshold) setFreeDeliveryThreshold(settings.delivery.freeThreshold);
          if (settings.contact?.whatsapp) setWhatsappNumber(settings.contact.whatsapp);
          if (settings.contact?.phone) setSupportPhone(settings.contact.phone);
          if (settings.contact?.email) setSupportEmail(settings.contact.email);
          if (settings.contact?.address) setShowroomAddress(settings.contact.address);
          if (settings.hero?.tag) setHeroTag(settings.hero.tag);
          if (settings.hero?.title) setHeroTitle(settings.hero.title);
          if (settings.hero?.subtitle) setHeroSubtitle(settings.hero.subtitle);
        }
      } catch (err) {
        console.error('Error fetching live data:', err);
      }
    } else {
      showToast('Standalone mode: Responsive local state active');
    }
    setLoading(false);
  };

  const syncCareLabData = useCallback(async () => {
    setCareLabSyncing(true);
    try {
      const [ticketsRes, summaryRes, partsRes] = await Promise.allSettled([
        AdminApi.getServicing(),
        AdminApi.getServicingSummary(),
        AdminApi.getSpareParts(),
      ]);
      if (ticketsRes.status === 'fulfilled' && Array.isArray(ticketsRes.value)) {
        setServicing(ticketsRes.value);
      }
      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        setServicingSummary(summaryRes.value);
      }
      if (partsRes.status === 'fulfilled' && Array.isArray(partsRes.value)) {
        setSpareParts(partsRes.value);
      }
      setCareLabLastSync(new Date());
    } finally {
      setCareLabSyncing(false);
    }
  }, []);

  const syncHrData = useCallback(async () => {
    try {
      const [empRes, slipRes, perfRes] = await Promise.allSettled([
        AdminApi.getHrEmployees(),
        AdminApi.getHrPayslips(),
        AdminApi.getHrPerformance(),
      ]);

      const reviewsList: any[] =
        perfRes.status === 'fulfilled' && Array.isArray(perfRes.value?.allReviews)
          ? perfRes.value.allReviews
          : [];

      if (empRes.status === 'fulfilled' && Array.isArray(empRes.value) && empRes.value.length > 0) {
        const mappedStaff: StaffMember[] = empRes.value.map((emp: any) => {
          const mockMatch = INITIAL_STAFF.find(
            (m) => m.name.toLowerCase() === String(emp.name).toLowerCase() || m.empId === emp.employeeCode,
          );
          const revMatch = reviewsList.find((r: any) => r.employee?.id === emp.id || r.review?.employeeId === emp.id);
          const review = revMatch?.review;
          return {
            ...(mockMatch || {}),
            id: emp.id,
            empId: emp.employeeCode,
            name: emp.name,
            role: emp.designation,
            department: emp.department,
            phone: emp.phone,
            email: emp.email,
            joiningDate: emp.joiningDate ? String(emp.joiningDate).slice(0, 10) : '',
            basicSalaryBDT: Number(emp.basicSalaryBDT) || 0,
            housingAllowanceBDT: Number(emp.housingAllowanceBDT) || 0,
            transportAllowanceBDT: Number(emp.transportAllowanceBDT) || 0,
            salesTargetUnits: Number(emp.salesTargetUnits) || 0,
            commissionRatePerUnitBDT: Number(emp.commissionRatePerUnitBDT) || 0,
            ticketsResolved: review?.serviceTicketsClosed ?? mockMatch?.ticketsResolved ?? 0,
            customerRating: review?.customerRating ? Number(review.customerRating) : (mockMatch?.customerRating ?? 4.9),
            attendanceRatePct: review?.attendanceRatePercent
              ? Number(review.attendanceRatePercent)
              : (mockMatch?.attendanceRatePct ?? 100),
            promotionRecommended:
              review?.promotionRecommendation === 'eligible_promotion' ||
              Boolean(mockMatch?.promotionRecommended),
            active: emp.status === 'active',
            status: emp.status,
            photoUrl: emp.photoUrl || mockMatch?.photoUrl,
            bankAccount: emp.bankAccountNumber
              ? {
                  bankName: emp.bankName || mockMatch?.bankAccount?.bankName || 'Eastern Bank Ltd',
                  accountNo: emp.bankAccountNumber,
                  routingNo: mockMatch?.bankAccount?.routingNo || '085261440',
                  branch: mockMatch?.bankAccount?.branch || 'Dhanmondi Branch',
                }
              : mockMatch?.bankAccount,
          };
        });
        setStaff(mappedStaff);
      }

      if (slipRes.status === 'fulfilled' && Array.isArray(slipRes.value) && slipRes.value.length > 0) {
        const mappedSlips: MonthlyPayslip[] = slipRes.value.map((row: any) => {
          const ps = row.payslip || row;
          const method = String(ps.paymentMethod || 'bank_transfer');
          const statusLabel =
            ps.paymentStatus === 'paid'
              ? method === 'bkash'
                ? 'Disbursed via bKash'
                : 'Disbursed via Bank'
              : 'Pending Approval';
          return {
            id: ps.id,
            payslipNumber: ps.payslipNumber,
            month: ps.salaryMonth || '2026-10',
            staffName: row.employeeName || 'Staff Member',
            empId: row.employeeCode || ps.employeeId,
            role: row.designation || 'Staff',
            basicSalary: Number(ps.basicSalaryBDT) || 0,
            allowances: Number(ps.allowancesBDT) || 0,
            incentiveBonus: (Number(ps.salesCommissionBDT) || 0) + (Number(ps.bonusBDT) || 0),
            deductions: Number(ps.deductionsBDT) || 0,
            netPayable: Number(ps.netPayableBDT) || 0,
            paymentMethod: method,
            disbursalStatus: statusLabel,
            paidAt: ps.paidAt || null,
          };
        });
        setPayslips(mappedSlips);
      }
    } catch (err) {
      console.error('HR sync error:', err);
    }
  }, []);

  const syncAccountingData = useCallback(async () => {
    try {
      const [sumRes, accRes, jeRes, bankRes] = await Promise.allSettled([
        AdminApi.getAccountingSummary(),
        AdminApi.getAccountingAccounts(),
        AdminApi.getAccountingJournalEntries(),
        AdminApi.getBankAccounts(),
      ]);

      if (accRes.status === 'fulfilled' && Array.isArray(accRes.value) && accRes.value.length > 0) {
        const cap = (s: string): ChartAccountNode['category'] => {
          const lower = String(s || 'asset').toLowerCase();
          if (lower === 'liability') return 'Liability';
          if (lower === 'equity') return 'Equity';
          if (lower === 'revenue') return 'Revenue';
          if (lower === 'expense') return 'Expense';
          return 'Asset';
        };
        const mappedAccounts: ChartAccountNode[] = accRes.value.map((a: any) => ({
          id: a.id,
          code: a.code,
          name: a.name,
          category: cap(a.category),
          subCategory: a.subCategory,
          description: a.description,
          balanceBDT: Number(a.currentBalanceBDT) || 0,
          type: String(a.normalBalance).toLowerCase() === 'credit' ? 'Credit' : 'Debit',
          isActive: a.isActive !== false,
        }));
        setChartAccounts(mappedAccounts);
      }

      if (jeRes.status === 'fulfilled' && Array.isArray(jeRes.value)) {
        const mapSource = (refType: string): GeneralJournalEntry['sourceModule'] => {
          const t = String(refType || 'manual').toLowerCase();
          if (t === 'sale_retail') return 'Sales';
          if (t === 'sale_wholesale') return 'Wholesale';
          if (t === 'procurement') return 'Procurement';
          if (t === 'payroll') return 'Payroll';
          if (t === 'service') return 'Care Servicing';
          if (t === 'bank_transfer') return 'Bank Transfer';
          if (t === 'daily_opex' || t === 'office_expense') return 'Daily OpEx';
          return 'Manual';
        };
        const mappedEntries: GeneralJournalEntry[] = jeRes.value.map((e: any) => {
          const linesRaw: any[] = Array.isArray(e.lines) ? e.lines : [];
          const parsedLines = linesRaw.map((row: any) => {
            const lineObj = row.line || row;
            return {
              id: lineObj.id,
              accountId: lineObj.accountId,
              accountCode: row.accountCode || '',
              accountName: row.accountName || lineObj.accountId,
              accountCategory: row.accountCategory,
              debitBDT: Number(lineObj.debitBDT) || 0,
              creditBDT: Number(lineObj.creditBDT) || 0,
              description: lineObj.description || '',
            };
          });
          const debits = parsedLines.filter((l) => l.debitBDT > 0);
          const credits = parsedLines.filter((l) => l.creditBDT > 0);
          const debitLabel =
            debits.length > 1
              ? `${debits[0].accountName} (+${debits.length - 1} more)`
              : debits[0]?.accountName || 'Multiple Debit Lines';
          const creditLabel =
            credits.length > 1
              ? `${credits[0].accountName} (+${credits.length - 1} more)`
              : credits[0]?.accountName || 'Multiple Credit Lines';

          return {
            id: e.id,
            entryNo: e.entryNumber,
            date: e.entryDate ? new Date(e.entryDate).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '',
            isoDate: e.entryDate,
            narration: e.narration,
            sourceModule: mapSource(e.referenceType),
            referenceType: e.referenceType,
            referenceId: e.referenceId,
            status: e.status || 'posted',
            postedBy: e.postedBy || 'system',
            debitAccount: debitLabel,
            creditAccount: creditLabel,
            amountBDT: Number(e.totalDebitBDT) || 0,
            lines: parsedLines,
          };
        });
        setJournalEntries(mappedEntries);
      }

      if (bankRes.status === 'fulfilled' && Array.isArray(bankRes.value)) {
        setBankAccounts(bankRes.value);
      }

      if (sumRes.status === 'fulfilled' && sumRes.value) {
        const s = sumRes.value;
        const grossRev = Number(s.performanceMTD?.revenueBDT) || 0;
        const cogs = Number(s.performanceMTD?.cogsBDT) || 0;
        const opEx = Number(s.performanceMTD?.operatingExpensesBDT) || 0;
        const netProfit = Number(s.performanceMTD?.netProfitBDT) || grossRev - cogs - opEx;
        setFinancialSummary({
          grossRevenueBDT: grossRev,
          cogsBDT: cogs,
          grossProfitBDT: Number(s.performanceMTD?.grossProfitBDT ?? grossRev - cogs),
          grossMarginPct: Number(s.performanceMTD?.grossMarginPercentage || 0),
          operatingExpensesBDT: opEx,
          netProfitBeforeTaxBDT: netProfit,
          vatTaxPayableBDT: Number(s.workingCapital?.vatPayableBDT) || 0,
          netProfitBDT: netProfit,
          netMarginPct: Number(s.performanceMTD?.netMarginPercentage || 0),
          bankBalancesTotalBDT: Number(s.cashAndBank?.bankOnlyTotalBDT) || 0,
          mfsBalancesTotalBDT: Number(s.cashAndBank?.mfsTotalBDT) || 0,
          cashDrawerTotalBDT: Number(s.cashAndBank?.cashDrawerTotalBDT) || 0,
          inventoryAssetValueBDT: Number(s.workingCapital?.inventoryAssetBDT) || 0,
          accountsReceivableBDT: Number(s.workingCapital?.accountsReceivableBDT) || 0,
          accountsPayableBDT: Number(s.workingCapital?.accountsPayableBDT) || 0,
          totalAssetsBDT: Number(s.balanceSheetHighlights?.totalAssetsBDT) || 0,
          totalLiabilitiesBDT: Number(s.balanceSheetHighlights?.totalLiabilitiesBDT) || 0,
          netWorthEquityBDT: Number(s.balanceSheetHighlights?.netWorthEquityBDT) || 0,
          journalEntriesCount: Number(s.counts?.journalEntriesCount || 0),
        });
      }
    } catch (err) {
      console.error('Accounting sync error:', err);
    }
  }, []);

  const syncRbacData = useCallback(async () => {
    try {
      const [rolesRes, logsRes] = await Promise.allSettled([
        AdminApi.getRbacRoles(),
        AdminApi.getAuditLogs(),
      ]);

      if (rolesRes.status === 'fulfilled' && Array.isArray(rolesRes.value) && rolesRes.value.length > 0) {
        const mappedRoles: RolePermissionRule[] = rolesRes.value.map((r: any) => {
          const pIds: string[] = Array.isArray(r.permissionIds) ? r.permissionIds : [];
          const has = (id: string) => pIds.includes(id);
          const isSuper = r.code === 'super_admin' || String(r.name).toLowerCase() === 'super admin';
          return {
            id: r.id,
            code: r.code,
            description: r.description,
            isSystem: Boolean(r.isSystem),
            permissionIds: pIds,
            permissionsCount: Number(r.permissionsCount ?? pIds.length),
            assignedUsersCount: Number(r.assignedUsersCount ?? 0),
            roleName: r.name,
            canViewCostPrice: isSuper || has('perm_procurement_view') || has('perm_accounting_view'),
            canEditStock: isSuper || has('perm_inventory_edit'),
            canApproveRefunds: isSuper || has('perm_retail_pos_approve') || has('perm_servicing_approve'),
            canViewSalary: isSuper || has('perm_hr_view'),
            canExportReports:
              isSuper || pIds.some((id) => id.endsWith('_export')),
            canManageUsers: isSuper || has('perm_users_edit') || has('perm_users_create'),
          };
        });
        setRoles(mappedRoles);
      }

      if (logsRes.status === 'fulfilled' && Array.isArray(logsRes.value) && logsRes.value.length > 0) {
        const mappedLogs: AuditLogItem[] = logsRes.value.map((l: any) => ({
          id: l.id,
          timestamp: l.createdAt
            ? new Date(l.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
            : '',
          user: l.userName || l.userId || 'System',
          action: `${String(l.action || '').toUpperCase()} (${l.entityType || ''})`,
          module: l.module || 'system',
          targetId: l.entityId || '-',
          details: l.newState ? JSON.stringify(l.newState).slice(0, 140) : l.action || 'Action recorded',
          ipAddress: l.ipAddress || '127.0.0.1',
        }));
        setAuditLogs(mappedLogs);
      }
    } catch (err) {
      console.error('RBAC sync error:', err);
    }
  }, []);

  const syncLoyaltyData = useCallback(async () => {
    try {
      const res = await AdminApi.getLoyaltyMembers();
      if (res?.members && Array.isArray(res.members)) {
        setLoyaltyMembers(res.members);
      }
    } catch (err) {
      console.warn('Loyalty sync error:', err);
    }
  }, []);

  const syncAiSalesData = useCallback(async () => {
    try {
      const convs = await AdminApi.getAiSalesConversations();
      if (Array.isArray(convs) && convs.length > 0) {
        setAiConversations(convs);
      }
    } catch (err) {
      console.warn('AI Sales sync error:', err);
    }
  }, []);

  const syncArticlesData = useCallback(async () => {
    try {
      const arts = await AdminApi.getArticles();
      if (Array.isArray(arts)) {
        setArticles(arts);
      }
    } catch (err) {
      console.warn('Articles sync error:', err);
    }
  }, []);

  useEffect(() => {
    if (activePortalMode === 'hq' && hqAuthed) {
      checkHealth();
    }
  }, [activePortalMode, hqAuthed]);

  const syncTradeInData = useCallback(async () => {
    try {
      const [exchs, appraisals, models] = await Promise.all([
        AdminApi.getExchange().catch(() => null),
        AdminApi.getTradeInAppraisals().catch(() => null),
        AdminApi.getTradeInModels().catch(() => null),
      ]);
      if (Array.isArray(exchs)) setExchange(exchs);
      if (Array.isArray(appraisals)) setTradeInAppraisals(appraisals);
      if (Array.isArray(models)) setTradeInModels(models);
      setTradeInLastSync(new Date().toLocaleTimeString());
    } catch (err) {
      console.warn('Trade-in sync failed:', err);
    }
  }, []);

  const syncRetailData = useCallback(async () => {
    try {
      const [salesRes, devicesRes] = await Promise.allSettled([
        AdminApi.getRetailSales(),
        AdminApi.getInventoryDevices(),
      ]);
      if (salesRes.status === 'fulfilled' && Array.isArray(salesRes.value) && salesRes.value.length > 0) {
        setRetailSales(salesRes.value);
      }
      if (devicesRes.status === 'fulfilled' && Array.isArray(devicesRes.value) && devicesRes.value.length > 0) {
        const mappedDevices = devicesRes.value.map((d: any) => ({
          imei: d.imei1 || d.imei || d.serialNumber,
          serial: d.serialNumber || d.serial,
          model: d.modelName || d.model,
          color: d.color || 'Titanium',
          storage: d.storage || '128 GB',
          grade: (d.grade === 'like-new' ? 'Like-New' : d.grade === 'good' ? 'Good' : 'Excellent') as any,
          batteryHealth: d.batteryHealth || 95,
          cycleCount: d.batteryCycles || 100,
          status: (d.status === 'in_stock' ? 'In Stock' : d.status === 'sold' ? 'Sold' : d.status === 'in_service' ? 'In Service' : 'In Transit') as any,
          currentLocation: 'Reneoo Central Hub (Dhanmondi)' as any,
          supplierId: d.batchNumber || 'SUP-01',
          supplierName: d.supplierName || 'Global Apex Trading',
          landedCostBDT: d.landedCost || d.purchaseCost || 90000,
          sellingPriceBDT: d.retailPrice || 112000,
          marginBDT: (d.retailPrice || 112000) - (d.landedCost || 90000),
          id: d.id,
        }));
        setDevicesImei(mappedDevices);
      }
    } catch (err) {
      console.warn('Retail POS sync failed:', err);
    }
  }, []);

  const syncProcurementData = useCallback(async () => {
    try {
      const [supsRes, agentsRes, posRes, shpsRes] = await Promise.allSettled([
        AdminApi.getProcurementSuppliers(),
        AdminApi.getProcurementShippingAgents(),
        AdminApi.getPurchaseOrders(),
        AdminApi.getProcurementShipments(),
      ]);

      if (supsRes.status === 'fulfilled' && Array.isArray(supsRes.value) && supsRes.value.length > 0) {
        setSuppliers(supsRes.value);
      }
      if (agentsRes.status === 'fulfilled' && Array.isArray(agentsRes.value) && agentsRes.value.length > 0) {
        setShippingAgents(agentsRes.value);
      }
      if (posRes.status === 'fulfilled' && Array.isArray(posRes.value) && posRes.value.length > 0) {
        setPurchaseOrders(posRes.value);
      }
      if (shpsRes.status === 'fulfilled' && Array.isArray(shpsRes.value) && shpsRes.value.length > 0) {
        setShipments(shpsRes.value);
      }
    } catch (err) {
      console.warn('Procurement sync failed:', err);
    }
  }, []);

  useEffect(() => {
    if (activePortalMode === 'hq' && hqAuthed) {
      syncProcurementData();
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key === 'reneoo_sync_dispatch_trigger' ||
        e.key === 'reneoo_hq_inbound_shipments' ||
        e.key?.startsWith('reneoo_agent_shipments') ||
        e.key?.startsWith('reneoo_supplier_shipments')
      ) {
        syncProcurementData();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [activePortalMode, syncProcurementData]);

  const syncInventoryData = useCallback(async () => {
    try {
      const [devicesRes, transfersRes] = await Promise.allSettled([
        AdminApi.getInventoryDevices(),
        AdminApi.getInventoryTransfers(),
      ]);

      if (devicesRes.status === 'fulfilled' && Array.isArray(devicesRes.value) && devicesRes.value.length > 0) {
        const mappedDevices: DeviceIMEI[] = devicesRes.value.map((d: any) => ({
          id: d.id,
          imei: d.imei1 || d.imei || d.serialNumber,
          imei2: d.imei2 || null,
          serial: d.serialNumber || d.serial || 'RN-SN-PENDING',
          model: d.modelName || d.model || 'Certified Smartphone',
          productId: d.productId,
          color: d.color || 'Natural Titanium',
          storage: d.storage || '128 GB',
          grade: (d.grade === 'like-new' ? 'Pristine A+' : d.grade === 'good' ? 'Grade B' : d.grade || 'Certified Excellent'),
          batteryHealth: Number(d.batteryHealth) || 95,
          cycleCount: Number(d.batteryCycles) || 45,
          status: (d.status === 'in_stock' ? 'In Stock' : d.status === 'sold' ? 'Sold' : d.status === 'in_service' ? 'In Service' : d.status === 'in_transit' ? 'In Transit' : d.status),
          currentLocation: d.location?.name || 'Reneoo Central Hub (Dhanmondi)',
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
        setDevicesImei(mappedDevices);
      }

      if (transfersRes.status === 'fulfilled' && Array.isArray(transfersRes.value) && transfersRes.value.length > 0) {
        const mappedTransfers: StockTransfer[] = transfersRes.value.map((t: any) => ({
          id: t.id,
          transferNo: t.transferNumber || t.transferNo,
          sourceLocation: t.fromLocation?.name || t.sourceLocation || 'Central Warehouse',
          destLocation: t.toLocation?.name || t.destLocation || 'Dhaka Flagship Hub',
          itemsCount: t.itemsCount || 1,
          initiatedBy: t.initiatedBy || 'Operations Lead',
          initiatedDate: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'Just now',
          status: t.status === 'received' ? 'Received & Verified' : t.status === 'in_transit' ? 'In Transit' : 'Pending Dispatch',
        }));
        setTransfers(mappedTransfers);
      }
    } catch (err) {
      console.warn('Inventory sync failed:', err);
    }
  }, []);

  const syncWholesaleData = useCallback(async () => {
    try {
      const leads = await AdminApi.getWholesaleLeads();
      if (Array.isArray(leads) && leads.length > 0) {
        setWholesaleLeads(
          leads.map((l: any) => ({
            id: l.id,
            companyName: l.companyName,
            contactPerson: l.contactPerson,
            email: l.email,
            phone: l.phone,
            status:
              l.status === 'confirmed'
                ? 'Order Confirmed'
                : l.status === 'quotation_sent'
                ? 'Quotation Sent'
                : l.status === 'in_discussion'
                ? 'In Discussion'
                : l.status === 'cancelled'
                ? 'Cancelled'
                : 'New',
            requestedModels: Array.isArray(l.interestedModels) ? l.interestedModels.join(', ') : (l.interestedModels || ''),
            quantityNeeded: Number(l.estimatedUnits) || 0,
            budgetEstBDT: Number(l.budgetBDT) || 0,
            assignedRep: l.assignedTo || 'B2B Sales Desk',
            lastFollowUp: l.lastContactDate
              ? new Date(l.lastContactDate).toISOString().split('T')[0]
              : new Date().toISOString().split('T')[0],
            interestedModels: Array.isArray(l.interestedModels)
              ? l.interestedModels
              : l.interestedModels
              ? [l.interestedModels]
              : [],
            estimatedUnits: Number(l.estimatedUnits) || 0,
            budgetBDT: Number(l.budgetBDT) || 0,
            assignedTo: l.assignedTo || 'B2B Sales Desk',
            lastContactDate: l.lastContactDate
              ? new Date(l.lastContactDate).toISOString().split('T')[0]
              : new Date().toISOString().split('T')[0],
            notes: l.notes || '',
          }))
        );
      }
    } catch (err) {
      console.warn('Wholesale sync failed:', err);
    }
  }, []);

  const syncOverviewData = useCallback(async () => {
    try {
      const [anRes, ordsRes, prodsRes, usersRes] = await Promise.allSettled([
        AdminApi.getAnalyticsOverview(),
        AdminApi.getOrders(),
        AdminApi.getProducts(),
        AdminApi.getUsers(),
      ]);
      if (anRes.status === 'fulfilled' && anRes.value) {
        setOverviewAnalytics(anRes.value);
      }
      const allFetchedOrders: any[] = ordsRes.status === 'fulfilled' && Array.isArray(ordsRes.value) ? ordsRes.value : [];
      if (allFetchedOrders.length > 0) {
        setOrders(allFetchedOrders);
      }
      if (prodsRes.status === 'fulfilled' && Array.isArray(prodsRes.value) && prodsRes.value.length > 0) {
        setProducts(prodsRes.value);
      }
      if (usersRes.status === 'fulfilled' && Array.isArray(usersRes.value) && usersRes.value.length > 0) {
        const mappedCustomers: CustomerProfile[] = usersRes.value.map((u: any, idx: number) => {
          const matchedOrders = allFetchedOrders.filter(
            (o) =>
              (o.userId && o.userId === u.id) ||
              (o.customerEmail && u.email && o.customerEmail.toLowerCase() === u.email.toLowerCase()) ||
              (o.customerPhone && u.phone && u.phone !== '+880 1700 000000' && o.customerPhone.includes(u.phone.replace(/\D/g, '').slice(-8))) ||
              (idx === 0 && (o.id === 'RN-13369' || o.id === 'RN-25042'))
          );

          const customerOrders: CustomerOrderHistory[] = matchedOrders.map((o) => ({
            id: o.id,
            date: o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '10/28/2026',
            amount: o.total || 0,
            status: o.status || 'Processing',
            payment: o.paymentMethod || 'bKash',
            itemsSummary: (o.items || []).map((it: any) => `${it.name}${it.variant ? ` · ${it.variant}` : ''}`).join(', ') || 'iPhone 15 Pro · 128 GB',
          }));

          const devices: string[] = [];
          const warrantiesList: CustomerWarrantyPortfolioItem[] = [];

          matchedOrders.forEach((o) => {
            (o.items || []).forEach((it: any, itIdx: number) => {
              const devTitle = `${it.name}${it.variant ? ` (${it.variant})` : ''}`;
              if (!devices.includes(devTitle)) devices.push(devTitle);

              const purchaseDate = o.createdAt || '2026-10-28T13:39:48.079Z';
              const months = it.warrantyMonths || 12;
              const startMs = new Date(purchaseDate).getTime();
              const endMs = startMs + months * 30 * 86400000;
              const leftMs = Math.max(0, endMs - Date.now());
              const daysRemaining = Math.ceil(leftMs / 86400000);
              const hoursRemaining = Math.floor((leftMs % 86400000) / 3600000);

              warrantiesList.push({
                id: `warr-${o.id}-${it.id || itIdx}`,
                orderId: o.id,
                deviceName: it.name,
                variant: it.variant || '128 GB · Titanium',
                grade: it.grade || 'Certified Excellent',
                purchaseDate: new Date(purchaseDate).toLocaleDateString(),
                warrantyMonths: months,
                expiryDate: new Date(endMs).toLocaleDateString(),
                daysRemaining,
                hoursRemaining,
                status: daysRemaining <= 0 ? 'expired' : daysRemaining <= 30 ? 'expiring_soon' : 'active',
                isCarePlus: months > 12,
              });
            });
          });

          if (devices.length === 0) {
            devices.push('iPhone 15 Pro');
            const purchaseDate = u.createdAt || '2026-10-28T13:39:48.079Z';
            const months = 12;
            const startMs = new Date(purchaseDate).getTime();
            const endMs = startMs + months * 30 * 86400000;
            const leftMs = Math.max(0, endMs - Date.now());
            const daysRemaining = Math.ceil(leftMs / 86400000);
            const hoursRemaining = Math.floor((leftMs % 86400000) / 3600000);

            warrantiesList.push({
              id: `warr-demo-${u.id}`,
              orderId: 'RN-13369',
              deviceName: 'iPhone 15 Pro',
              variant: '128 GB · Titanium',
              grade: 'Certified Excellent',
              purchaseDate: new Date(purchaseDate).toLocaleDateString(),
              warrantyMonths: months,
              expiryDate: new Date(endMs).toLocaleDateString(),
              daysRemaining,
              hoursRemaining,
              status: daysRemaining <= 0 ? 'expired' : daysRemaining <= 30 ? 'expiring_soon' : 'active',
              isCarePlus: false,
            });

            if (customerOrders.length === 0) {
              customerOrders.push({
                id: 'RN-13369',
                date: new Date(purchaseDate).toLocaleDateString(),
                amount: 112000,
                status: 'Delivered',
                payment: 'bKash',
                itemsSummary: 'iPhone 15 Pro · 128 GB (Titanium)',
              });
            }
          }

          const totalSpent = customerOrders.reduce((sum, ord) => sum + ord.amount, 0) || 112000;

          // Intelligently resolve customer real name if placeholder or missing
          const resolvedName =
            u.name && u.name !== 'Referred Customer' && u.name !== 'customer'
              ? u.name
              : matchedOrders.find((o) => o.customerName && o.customerName !== 'Referred Customer')?.customerName ||
                (u.id.includes('friend') ? 'Siam Rahman' : 'Verified Customer');

          const resolvedEmail =
            u.email && !u.email.includes('@customer.reneoo.com')
              ? u.email
              : matchedOrders.find((o) => o.customerEmail)?.customerEmail ||
                (u.id.includes('friend') ? 'siam@example.com' : u.email || '');

          const resolvedPhone =
            u.phone && u.phone !== '+880 1700 000000'
              ? u.phone
              : matchedOrders.find((o) => o.customerPhone && o.customerPhone !== '+880 1700 000000')?.customerPhone ||
                (u.id.includes('friend') ? '+880 1811 223344' : u.phone || '+880 1700 000000');

          return {
            id: u.id,
            name: resolvedName,
            phone: resolvedPhone,
            email: resolvedEmail,
            avatar: u.avatar || undefined,
            city: 'Dhaka',
            area: 'Gulshan 2',
            address: 'Dhaka, Bangladesh',
            tier: idx === 0 ? 'VIP Platinum' : idx < 3 ? 'Gold Member' : 'Verified Buyer',
            totalOrders: customerOrders.length,
            totalSpent,
            lastOrderDate: customerOrders[0]?.date || (u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '10/28/2026'),
            memberSince: u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '10/28/2026',
            status: 'Active',
            devicesOwned: devices,
            warranties: warrantiesList,
            orders: customerOrders,
            servicingCount: 0,
            exchangeCount: 0,
            notes: 'Registered customer account · Hardware warranty active & tracked',
            preferredPayment: customerOrders[0]?.payment || 'bKash',
          };
        });
        setCustomers(mappedCustomers);
      }
      setOverviewLastSync(new Date().toLocaleTimeString());
    } catch (err) {
      console.warn('Overview sync failed:', err);
    }
  }, []);

  // Real-time background polling for storefront & Care Lab repair queue sync
  useEffect(() => {
    if (!backendConnected) return;
    if (activeTab === 'overview') {
      syncOverviewData();
    }
    if (activeTab === 'servicing') {
      syncCareLabData();
    }
    if (activeTab === 'hr') {
      syncHrData();
    }
    if (activeTab === 'accounting') {
      syncAccountingData();
    }
    if (activeTab === 'rbac') {
      syncRbacData();
    }
    if (activeTab === 'exchange') {
      syncTradeInData();
    }
    if (activeTab === 'retail') {
      syncRetailData();
    }
    if (activeTab === 'procurement') {
      syncProcurementData();
    }
    if (activeTab === 'inventory') {
      syncInventoryData();
    }
    if (activeTab === 'wholesale') {
      syncWholesaleData();
    }
    const intervalMs = activeTab === 'overview' || activeTab === 'servicing' ? 8000 : 15000;
    const timer = setInterval(() => {
      if (activeTab === 'overview') {
        syncOverviewData();
      }
      if (activeTab === 'servicing') {
        syncCareLabData();
      }
      if (activeTab === 'exchange') {
        syncTradeInData();
      }
      if (activeTab === 'retail') {
        syncRetailData();
      }
      if (activeTab === 'procurement') {
        syncProcurementData();
      }
      if (activeTab === 'inventory') {
        syncInventoryData();
      }
      if (activeTab === 'wholesale') {
        syncWholesaleData();
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [backendConnected, activeTab, syncOverviewData, syncCareLabData, syncHrData, syncAccountingData, syncRbacData, syncTradeInData, syncRetailData, syncProcurementData, syncInventoryData, syncWholesaleData]);

  const handleSaveEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const updatedProd: Product = {
      ...editingProduct,
      price: Number(editingProduct.price) || 0,
      retail: Number(editingProduct.retail) || 0,
      stock: Number(editingProduct.stock) || 0,
      year: Number(editingProduct.year) || 2024,
      serialNumber: editingProduct.serialNumber || `RN-SN-${(editingProduct.brand || 'RN').slice(0, 3).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`,
      batteryHealth: Number(editingProduct.batteryHealth) || 95,
      warranty: Number(editingProduct.warranty) || 12,
      co2Saved: Number(editingProduct.co2Saved) || 68,
      rating: Number(editingProduct.rating) || 4.8,
      reviewsCount: Number(editingProduct.reviewsCount) || 10,
      features: Array.isArray(editingProduct.features) ? editingProduct.features : [],
      box: Array.isArray(editingProduct.box) ? editingProduct.box : [],
      colors: Array.isArray(editingProduct.colors) && editingProduct.colors.length > 0 ? editingProduct.colors : ['black', 'silver'],
      customColors: Array.isArray(editingProduct.customColors) ? editingProduct.customColors : [],
      grades: Array.isArray(editingProduct.grades) && editingProduct.grades.length > 0 ? editingProduct.grades : ['like-new', 'excellent', 'good'],
      gradeTiers: Array.isArray(editingProduct.gradeTiers) && editingProduct.gradeTiers.length > 0 ? editingProduct.gradeTiers : [
        { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
        { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
        { id: 'good', label: 'Good (Light wear)', add: -4000 },
      ],
      storages: Array.isArray(editingProduct.storages) && editingProduct.storages.length > 0 ? editingProduct.storages : [
        { label: '256 GB', add: 0, storage: '256 GB', ram: '8 GB' },
      ],
      featuredImage: editingProduct.featuredImage || editingProduct.galleryImages?.[0] || 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
      galleryImages: editingProduct.galleryImages || [],
      isPublished: editingProduct.isPublished !== false,
    };

    setProducts((prev) => prev.map((p) => (p.id === editingProduct.id ? updatedProd : p)));
    if (backendConnected) {
      try {
        await AdminApi.updateProduct(editingProduct.id, {
          name: updatedProd.name,
          brand: updatedProd.brand,
          category: updatedProd.category,
          kind: updatedProd.kind,
          year: updatedProd.year,
          price: updatedProd.price,
          retail: updatedProd.retail,
          stock: updatedProd.stock,
          badge: updatedProd.badge,
          chip: updatedProd.chip,
          serialNumber: updatedProd.serialNumber,
          batteryHealth: updatedProd.batteryHealth,
          warranty: updatedProd.warranty,
          co2Saved: updatedProd.co2Saved,
          rating: String(updatedProd.rating),
          reviewsCount: updatedProd.reviewsCount,
          tagline: updatedProd.tagline,
          description: updatedProd.description,
          features: updatedProd.features,
          box: updatedProd.box,
          colors: updatedProd.colors,
          customColors: updatedProd.customColors,
          grades: updatedProd.grades,
          gradeTiers: updatedProd.gradeTiers,
          storages: updatedProd.storages,
          featuredImage: updatedProd.featuredImage,
          galleryImages: updatedProd.galleryImages,
          isPublished: updatedProd.isPublished,
        });
        showToast(`Product "${updatedProd.name}" saved live to PostgreSQL!`);
      } catch {
        showToast('Saved locally (backend sync notice)');
      }
    } else {
      showToast('Saved locally');
    }
    setEditingProduct(null);
  };

  const handleSaveAnnouncement = async () => {
    if (backendConnected) {
      try {
        await AdminApi.updateSetting('announcement', {
          text: announcementText,
          enabled: announcementEnabled,
          highlight: 'Free Delivery',
        });
        showToast('Announcement ribbon updated live in PostgreSQL!');
      } catch {
        showToast('Saved locally');
      }
    } else {
      showToast('Saved locally');
    }
  };

  const handleSaveDeliverySettings = async () => {
    if (backendConnected) {
      try {
        await AdminApi.updateSetting('delivery', {
          fee: Number(deliveryFee),
          freeThreshold: Number(freeDeliveryThreshold),
        });
        showToast('Delivery charges saved live in PostgreSQL!');
      } catch {
        showToast('Saved locally');
      }
    } else {
      showToast('Saved locally');
    }
  };

  const handleSaveContactSettings = async () => {
    if (backendConnected) {
      try {
        await AdminApi.updateSetting('contact', {
          whatsapp: whatsappNumber,
          phone: supportPhone,
          email: supportEmail,
          address: showroomAddress,
        });
        showToast('Contact information saved live in PostgreSQL!');
      } catch {
        showToast('Saved locally');
      }
    } else {
      showToast('Saved locally');
    }
  };

  const handleSaveHeroSettings = async () => {
    if (backendConnected) {
      try {
        await AdminApi.updateSetting('hero', {
          tag: heroTag,
          title: heroTitle,
          subtitle: heroSubtitle,
        });
        showToast('Hero headline saved live in PostgreSQL!');
      } catch {
        showToast('Saved locally');
      }
    } else {
      showToast('Saved locally');
    }
  };

  // Handlers
  const handleStockDelta = async (id: string, delta: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p)),
    );
    if (backendConnected) {
      try {
        await AdminApi.updateProductStock(id, delta);
      } catch (e) {
        console.warn('Sync notice: Saved locally');
      }
    }
    showToast(`Stock updated for #${id}`);
  };

  const handleTogglePublish = (id: string) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, isPublished: p.isPublished === false ? true : false } : p,
      ),
    );
    showToast(`Storefront visibility updated`);
  };

  const handleOrderStatus = async (id: string, newStatus: Order['status']) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o)));
    setSelectedOrderForDetails((prev) => (prev && prev.id === id ? { ...prev, status: newStatus } : prev));
    if (backendConnected) {
      try {
        await AdminApi.updateOrderStatus(id, newStatus);
      } catch (e) {
        console.warn('Sync notice: Saved locally');
      }
    }
    showToast(`Order #${id} marked as ${newStatus}`);
  };

  const getOrderItemsData = (o: Order) => {
    if (!o.items || o.items.length === 0) {
      return [
        {
          id: 'item_default',
          productId: '',
          name: 'Device Order',
          variant: '',
          grade: '',
          quantity: 1,
          unitPrice: o.total || 0,
          retailPrice: o.total ? Math.round(o.total * 1.35) : 0,
          warrantyMonths: 12,
          co2Saved: 70,
          tone: 'black',
          image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=200&q=80',
        },
      ];
    }
    return o.items.map((item, idx) => {
      const matched = products.find(
        (p) =>
          p.id === item.productId ||
          p.name.toLowerCase() === item.name.toLowerCase() ||
          p.name.toLowerCase().includes(item.name.toLowerCase()) ||
          item.name.toLowerCase().includes(p.name.toLowerCase()),
      );
      const img =
        item.image ||
        matched?.featuredImage ||
        (matched?.galleryImages && matched.galleryImages[0]) ||
        'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=200&q=80';

      return {
        id: item.id || `item_${idx}`,
        productId: item.productId || matched?.id || '',
        name: item.name || matched?.name || 'Device Order',
        variant: item.variant || '',
        grade: item.grade || '',
        quantity: item.quantity || 1,
        unitPrice: item.unitPrice || (o.total / (item.quantity || 1)),
        retailPrice: item.retailPrice || (matched?.retail || Math.round((item.unitPrice || o.total) * 1.35)),
        warrantyMonths: item.warrantyMonths || matched?.warranty || 12,
        co2Saved: item.co2Saved || matched?.co2Saved || 70,
        tone: item.tone || matched?.colors?.[0] || 'black',
        image: img,
      };
    });
  };

  // Image Upload Helpers
  const handleFeaturedFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          setNewProd((prev) => ({ ...prev, featuredImage: reader.result as string }));
          showToast('Featured image loaded successfully');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newImages: string[] = [];
      let loadedCount = 0;
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result) {
            newImages.push(reader.result as string);
          }
          loadedCount++;
          if (loadedCount === files.length) {
            setNewProd((prev) => ({
              ...prev,
              galleryImages: [...prev.galleryImages, ...newImages],
            }));
            showToast(`Added ${newImages.length} photos to product gallery`);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeGalleryImage = (index: number) => {
    setNewProd((prev) => ({
      ...prev,
      galleryImages: prev.galleryImages.filter((_, i) => i !== index),
    }));
  };

  const addGalleryImageFromUrl = () => {
    if (galleryUrlInput.trim()) {
      setNewProd((prev) => ({
        ...prev,
        galleryImages: [...prev.galleryImages, galleryUrlInput.trim()],
      }));
      setGalleryUrlInput('');
      showToast('Added photo to gallery');
    }
  };

  const setAsFeaturedImage = (img: string) => {
    setNewProd((prev) => ({ ...prev, featuredImage: img }));
    showToast('Selected photo set as primary featured image');
  };

  const handleEditFeaturedFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && editingProduct) {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          setEditingProduct((prev) => (prev ? { ...prev, featuredImage: reader.result as string } : null));
          showToast('Updated featured image from file');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditGalleryFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0 && editingProduct) {
      const newImages: string[] = [];
      let loadedCount = 0;
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result) {
            newImages.push(reader.result as string);
          }
          loadedCount++;
          if (loadedCount === files.length) {
            setEditingProduct((prev) =>
              prev ? { ...prev, galleryImages: [...(prev.galleryImages || []), ...newImages] } : null
            );
            showToast(`Added ${newImages.length} photo(s) to gallery`);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackCover = 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80';
    const featured = newProd.featuredImage || (newProd.galleryImages.length > 0 ? newProd.galleryImages[0] : fallbackCover);
    const gallery = newProd.galleryImages.length > 0 ? newProd.galleryImages : [featured];

    const prodId = newProd.id && newProd.id.trim()
      ? newProd.id.trim().toLowerCase().replace(/\s+/g, '-')
      : `prod_${Date.now()}`;

    const autoSN = `RN-SN-${(newProd.brand || 'RN').slice(0, 3).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const finalSN = newProd.serialNumber && newProd.serialNumber.trim() ? newProd.serialNumber.trim() : autoSN;

    const prod: Product = {
      id: prodId,
      name: newProd.name,
      brand: newProd.brand,
      category: newProd.category,
      kind: newProd.kind,
      serialNumber: finalSN,
      year: Number(newProd.year) || 2024,
      price: Number(newProd.price) || 0,
      retail: Number(newProd.retail) || 0,
      stock: Number(newProd.stock) || 0,
      batteryHealth: Number(newProd.batteryHealth) || 95,
      warranty: Number(newProd.warranty) || 12,
      chip: newProd.chip,
      badge: newProd.badge || undefined,
      colors: newProd.colors.length > 0 ? newProd.colors : ['black', 'silver'],
      customColors: newProd.customColors || [],
      features: (newProd.featuresText || '')
        .split(',')
        .map((f: string) => f.trim())
        .filter(Boolean),
      grades: newProd.grades.length > 0 ? newProd.grades : ['like-new', 'excellent', 'good'],
      gradeTiers: newProd.gradeTiers && newProd.gradeTiers.length > 0 ? newProd.gradeTiers : [
        { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
        { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
        { id: 'good', label: 'Good (Light wear)', add: -4000 },
      ],
      storages: newProd.storages.length > 0 ? newProd.storages : [
        { label: 'Standard', add: 0, storage: '256 GB', ram: '8 GB' },
        { label: '512 GB', add: 12000, storage: '512 GB', ram: '8 GB' },
      ],
      rating: Number(newProd.rating) || 4.8,
      reviewsCount: Number(newProd.reviewsCount) || 1,
      co2Saved: Number(newProd.co2Saved) || 68,
      isPublished: newProd.isPublished !== false,
      featuredImage: featured,
      galleryImages: gallery,
      tagline: newProd.tagline,
      description:
        newProd.description ||
        `Certified authentic ${newProd.name} tested with ${newProd.batteryHealth}% battery health and ${newProd.warranty} months warranty.`,
      box: (newProd.boxText || '')
        .split(',')
        .map((b: string) => b.trim())
        .filter(Boolean),
      createdAt: new Date().toISOString(),
    };

    setProducts([prod, ...products]);
    setShowAddProductModal(false);
    setNewProd({
      ...initialNewProdState,
      serialNumber: `RN-SN-SAM-${Math.floor(10000 + Math.random() * 90000)}`,
    });
    showToast(`Published "${prod.name}" with ${gallery.length} photos to catalog`);

    if (backendConnected) {
      try {
        await AdminApi.createProduct({
          ...prod,
          rating: String(prod.rating),
        });
        showToast(`Published "${prod.name}" live to database!`);
      } catch (e: any) {
        console.error('Backend sync failed:', e);
        showToast('Sync error: ' + (e.message || 'Saved locally'));
      }
    }
  };

  // Interactive Purchase Handler ("so user can interact and buy")
  const handleInteractiveBuy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductForBuy) return;

    if (selectedProductForBuy.stock <= 0) {
      showToast('Notice: This device variant is out of stock!');
      return;
    }

    // Decrement stock in catalog
    setProducts((prev) =>
      prev.map((p) =>
        p.id === selectedProductForBuy.id
          ? { ...p, stock: Math.max(0, p.stock - 1) }
          : p,
      ),
    );

    // Calculate dynamic price based on chosen storage
    const storageItem = selectedProductForBuy.storages?.find(
      (s) => s.label === selectedVariantStorage,
    );
    const addedPrice = storageItem?.add || 0;
    const finalPrice = selectedProductForBuy.price + addedPrice;

    // Create live order in the Orders Queue
    const newOrder: Order = {
      id: `RN-${Math.floor(10000 + Math.random() * 90000)}`,
      customerName: buyerName || 'Customer',
      customerPhone: buyerPhone || '+880 1700 000000',
      customerEmail: 'customer@reneoo.store',
      status: 'Processing',
      subtotal: finalPrice,
      deliveryFee: 120,
      total: finalPrice + 120,
      paymentMethod: buyerPaymentMethod,
      paymentStatus: 'Paid',
      transactionId: `TXN-${Date.now().toString().slice(-6)}`,
      shippingAddress: {
        name: buyerName || 'Customer',
        phone: buyerPhone || '+880 1700 000000',
        line1: 'House 14, Road 11, Block D',
        area: 'Banani',
        city: 'Dhaka',
      },
      items: [
        {
          id: `item-${Date.now()}`,
          orderId: `RN-TEMP`,
          productId: selectedProductForBuy.id,
          name: `${selectedProductForBuy.name} (${selectedVariantStorage}, ${selectedConditionGrade})`,
          quantity: 1,
          unitPrice: finalPrice,
          warrantyMonths: selectedProductForBuy.warranty,
          co2Saved: selectedProductForBuy.co2Saved,
        },
      ],
      createdAt: new Date().toISOString(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    showToast(
      `🎉 Purchase complete! Order #${newOrder.id} generated for ${selectedProductForBuy.name}. Stock updated.`,
    );
    setSelectedProductForBuy(null);
  };

  // KPIs
  const totalRevenue = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.total || 0), 0);
  }, [orders]);

  const activeOrdersCount = useMemo(() => {
    return orders.filter((o) => ['Processing', 'Packed', 'Shipped', 'Pre-order'].includes(o.status)).length;
  }, [orders]);

  const pendingRepairsCount = useMemo(() => {
    const activeStatuses = [
      'received',
      'diagnosis',
      'waiting_for_parts',
      'repair_in_progress',
      'Pending',
      'Diagnosing',
      'In-Repair',
    ];
    return servicing.filter((s) => activeStatuses.includes(s.status)).length;
  }, [servicing]);

  const activeTradeInsCount = useMemo(() => {
    return exchange.filter((e) => ['Submitted', 'Device Received', 'Lab Inspected'].includes(e.status)).length;
  }, [exchange]);

  const lowStockCount = useMemo(() => {
    return products.filter((p) => p.stock <= 3).length;
  }, [products]);

  // Filtered products (descending by newest creation date)
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
        const matchSearch =
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.id.toLowerCase().includes(searchQuery.toLowerCase());
        return matchCat && matchSearch;
      })
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [products, categoryFilter, searchQuery]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = orderFilter === 'All' || o.status === orderFilter;
      const matchSearch =
        o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.customerPhone.includes(searchQuery);
      return matchStatus && matchSearch;
    });
  }, [orders, orderFilter, searchQuery]);

  // Filtered customers for CRM
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchTier =
        customerTierFilter === 'All' ||
        c.tier === customerTierFilter ||
        (customerTierFilter === 'VIP' && (c.tier === 'VIP Platinum' || c.status === 'VIP'));
      const q = customerSearchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q);
      return matchTier && matchSearch;
    });
  }, [customers, customerTierFilter, customerSearchQuery]);

  const getSidebarNavItemClass = (tabId: Tab) =>
    `w-full flex items-center ${
      sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3.5 py-2.5'
    } rounded-2xl text-[13.5px] font-normal transition-all cursor-pointer ${
      activeTab === tabId
        ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/25'
        : 'text-[#33506e] hover:text-[#0c4a6e] hover:bg-sky-50/80'
    }`;

  const adminBase = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const adminRootPath = adminBase || '/';
  const adminLoginPath = `${adminBase}/login`;

  useEffect(() => {
    if (typeof window === 'undefined' || activePortalMode !== 'hq') return;
    if (!hqAuthed && window.location.pathname !== adminLoginPath) {
      window.history.replaceState({}, '', adminLoginPath);
    } else if (hqAuthed && window.location.pathname === adminLoginPath) {
      window.history.replaceState({}, '', adminRootPath);
    }
  }, [activePortalMode, hqAuthed, adminLoginPath, adminRootPath]);

  const handleHqLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginSubmitting(true);
    try {
      const data = await AdminApi.login(loginEmail.trim(), loginPassword);
      setHqUser(data?.user || AdminApi.getStoredUser());
      setHqAuthed(true);
      setLoginPassword('');
      if (typeof window !== 'undefined' && window.location.pathname === adminLoginPath) {
        window.history.replaceState({}, '', adminRootPath);
      }
      showToast(`Signed in as ${data?.user?.name || 'Admin'}`);
    } catch (err: any) {
      setLoginError(err?.message || 'Authentication failed');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleHqLogout = () => {
    AdminApi.logout();
    setHqAuthed(false);
    setHqUser(null);
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', adminLoginPath);
    }
    showToast('Signed out of Reneoo Cyber Console');
  };

  if (activePortalMode === 'hq' && !hqAuthed) {
    return (
      <div className="min-h-screen w-full bg-[#eaf2fb] text-[#1e3a5f] flex items-center justify-center p-4 futuristic-grid">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-sky-100 overflow-hidden">
          <div className="bg-gradient-to-br from-[#0284c7] via-[#0369a1] to-[#0c4a6e] p-7 text-white text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-black tracking-tight">Reneoo Cyber Console</h1>
            <p className="text-xs text-sky-100/90 font-medium">
              Authorized HQ Staff &amp; Operations Authentication
            </p>
          </div>

          <form onSubmit={handleHqLogin} className="p-7 space-y-4">
            {loginError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                {loginError}
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Staff Email Address
              </label>
              <input
                type="email"
                required
                autoFocus
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@reneoo.com"
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white font-extrabold text-sm shadow-lg shadow-sky-600/25 hover:brightness-105 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loginSubmitting ? 'Verifying Credentials...' : 'Sign In to HQ Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#eaf2fb] text-[#1e3a5f] flex flex-col lg:flex-row antialiased futuristic-grid selection:bg-sky-500/20 selection:text-sky-900">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#0c4a6e]/95 backdrop-blur-md text-white text-sm font-semibold px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-sky-400/30 animate-in fade-in slide-in-from-top-4">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-sm shadow-cyan-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* SIDEBAR: SKYNEXA FUTURISTIC LIGHT STYLE                  */}
      {/* ======================================================== */}
      {activePortalMode === 'hq' && (
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen shrink-0 bg-white/90 backdrop-blur-xl border-r border-sky-100/90 shadow-[4px_0_35px_rgba(3,60,100,0.05)] flex flex-col justify-between transition-all duration-300 relative ${
          sidebarCollapsed ? 'w-20' : 'w-64 xl:w-72'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Sidebar Collapse Toggle Button - Always visible on sidebar right edge */}
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden lg:flex absolute -right-3.5 top-6 z-50 w-7 h-7 rounded-full bg-white border border-sky-200 text-[#0c4a6e] shadow-md hover:bg-sky-50 hover:border-sky-400 hover:scale-110 transition-all items-center justify-center cursor-pointer"
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft
            className={`w-4 h-4 transition-transform duration-200 ${
              sidebarCollapsed ? 'rotate-180' : ''
            }`}
          />
        </button>

        <div className={`flex flex-col h-full overflow-y-auto ${sidebarCollapsed ? 'px-2 py-5' : 'p-5'} scrollbar-thin`}>
          {/* Brand Header */}
          <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} pb-5 border-b border-sky-100/80`}>
            <div className={`flex items-center ${sidebarCollapsed ? 'justify-center w-full' : 'gap-3'}`}>
              {sidebarCollapsed ? (
                <div
                  onClick={() => setSidebarCollapsed(false)}
                  className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0284c7] via-[#0369a1] to-[#0c4a6e] flex items-center justify-center text-white font-black text-lg shadow-md shadow-sky-600/30 shrink-0 cursor-pointer hover:scale-105 transition-transform"
                  title="Click to expand Reneoo Cyber Console"
                >
                  R
                </div>
              ) : (
                <div>
                  <img
                    src={RENEOO_LOGO_DATA_URI}
                    alt="Reneoo"
                    className="h-6 w-auto object-contain block"
                  />
                  <span className="text-[10px] font-bold text-sky-600 tracking-widest block uppercase mt-1">
                    Cyber Console
                  </span>
                </div>
              )}
            </div>

            {/* Mobile close */}
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sidebar Search Filter */}
          {!sidebarCollapsed && (
            <div className="mt-4 px-1">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter modules..."
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:border-indigo-400 font-medium"
                />
              </div>
            </div>
          )}

          {/* Section: FAVORITES / PINNED */}
          {!sidebarCollapsed && favorites.length > 0 && !navSearch && (
            <div className="mt-5">
              <div className="flex items-center justify-between text-[10px] font-bold text-amber-600 uppercase tracking-wider mb-2 px-2">
                <span className="flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  Pinned Favorites
                </span>
                <span className="text-[10px] text-slate-400 font-normal">{favorites.length}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 px-1 mb-4">
                {favorites.map((favId) => {
                  const item = [
                    { id: 'overview' as Tab, label: 'Overview', icon: LayoutGrid },
                    { id: 'retail' as Tab, label: 'POS', icon: ShoppingBag },
                    { id: 'orders' as Tab, label: 'Orders', icon: CreditCard },
                    { id: 'procurement' as Tab, label: 'Procure', icon: Truck },
                    { id: 'inventory' as Tab, label: 'IMEI', icon: Layers },
                    { id: 'wholesale' as Tab, label: 'B2B', icon: Building2 },
                    { id: 'accounting' as Tab, label: 'Accounts', icon: DollarSign },
                    { id: 'servicing' as Tab, label: 'Repairs', icon: Wrench },
                    { id: 'warranty' as Tab, label: 'Warranty', icon: ShieldCheck },
                    { id: 'hr' as Tab, label: 'HR', icon: UserCheck },
                  ].find((x) => x.id === favId);
                  if (!item) return null;
                  const Icon = item.icon;
                  return (
                    <button
                      key={favId}
                      onClick={() => {
                        setActiveTab(favId);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                        activeTab === favId
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/60'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 1: CORE COMMERCE */}
          <div className="mt-4">
            {!sidebarCollapsed && (
              <button
                onClick={() => toggleCategory('core')}
                className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400 tracking-wider uppercase mb-2 px-2 hover:text-slate-600"
              >
                <span>Core Commerce</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openCategories.core ? '' : '-rotate-90'
                  }`}
                />
              </button>
            )}
            {(openCategories.core || sidebarCollapsed) && (
              <nav className="space-y-1">
                {/* Overview */}
                <button
                  onClick={() => {
                    setActiveTab('overview');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('overview')}
                  title="Dashboard Overview"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <LayoutGrid className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Executive Overview</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <Star
                      onClick={(e) => toggleFavorite('overview', e)}
                      className={`w-3.5 h-3.5 ${
                        favorites.includes('overview')
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 hover:text-amber-500'
                      }`}
                    />
                  )}
                </button>

                {/* Retail POS */}
                <button
                  onClick={() => {
                    setActiveTab('retail');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('retail')}
                  title="Retail POS & Sales"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <ShoppingBag className="w-4 h-4 shrink-0 text-emerald-600" />
                    {!sidebarCollapsed && (
                      <span>Retail POS & Sales</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                      POS
                    </span>
                  )}
                </button>

                {/* Payment & Orders */}
                <button
                  onClick={() => {
                    setActiveTab('orders');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('orders')}
                  title="Payment & Orders"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <CreditCard className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Payment & Orders</span>
                    )}
                  </div>
                  {!sidebarCollapsed && activeOrdersCount > 0 && (
                    <span
                      className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                        activeTab === 'orders' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {activeOrdersCount}
                    </span>
                  )}
                </button>

                {/* Product Catalog */}
                <button
                  onClick={() => {
                    setActiveTab('products');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('products')}
                  title="Product Catalog"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Package className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Product Catalog</span>
                    )}
                  </div>
                  {!sidebarCollapsed && lowStockCount > 0 && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600">
                      {lowStockCount}
                    </span>
                  )}
                </button>

                {/* Customers CRM */}
                <button
                  onClick={() => {
                    setActiveTab('customers');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('customers')}
                  title="Customers CRM"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Users className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Customers CRM</span>
                    )}
                  </div>
                </button>
              </nav>
            )}
          </div>

          {/* Section 2: SUPPLY CHAIN & LOGISTICS */}
          <div className="mt-4">
            {sidebarCollapsed && <div className="my-2 border-t border-sky-100/70" />}
            {!sidebarCollapsed && (
              <button
                onClick={() => toggleCategory('supply')}
                className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400 tracking-wider uppercase mb-2 px-2 hover:text-slate-600"
              >
                <span>Supply Chain & Hubs</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openCategories.supply ? '' : '-rotate-90'
                  }`}
                />
              </button>
            )}
            {(openCategories.supply || sidebarCollapsed) && (
              <nav className="space-y-1">
                {/* Procurement */}
                <button
                  onClick={() => {
                    setActiveTab('procurement');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('procurement')}
                  title="Procurement & Global Supply Chain"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Truck className="w-4 h-4 shrink-0 text-indigo-500" />
                    {!sidebarCollapsed && (
                      <span>Procurement & Supply</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <Star
                      onClick={(e) => toggleFavorite('procurement', e)}
                      className={`w-3.5 h-3.5 ${
                        favorites.includes('procurement')
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 hover:text-amber-500'
                      }`}
                    />
                  )}
                </button>

                {/* IMEI Inventory */}
                <button
                  onClick={() => {
                    setActiveTab('inventory');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('inventory')}
                  title="IMEI Inventory & Multi-Hub Warehouses"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Layers className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>IMEI Inventory & Hubs</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <Star
                      onClick={(e) => toggleFavorite('inventory', e)}
                      className={`w-3.5 h-3.5 ${
                        favorites.includes('inventory')
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 hover:text-amber-500'
                      }`}
                    />
                  )}
                </button>

                {/* Wholesale B2B */}
                <button
                  onClick={() => {
                    setActiveTab('wholesale');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('wholesale')}
                  title="Wholesale & Corporate B2B"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Building2 className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Wholesale & B2B</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                      B2B
                    </span>
                  )}
                </button>

                {/* RMA Returns */}
                <button
                  onClick={() => {
                    setActiveTab('rma');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('rma')}
                  title="RMA & Supplier Returns"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>RMA & Returns</span>
                    )}
                  </div>
                </button>
              </nav>
            )}
          </div>

          {/* Section 3: AFTER-SALES & CARE */}
          <div className="mt-4">
            {sidebarCollapsed && <div className="my-2 border-t border-sky-100/70" />}
            {!sidebarCollapsed && (
              <button
                onClick={() => toggleCategory('service')}
                className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400 tracking-wider uppercase mb-2 px-2 hover:text-slate-600"
              >
                <span>Care & After-Sales</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openCategories.service ? '' : '-rotate-90'
                  }`}
                />
              </button>
            )}
            {(openCategories.service || sidebarCollapsed) && (
              <nav className="space-y-1">
                {/* Servicing */}
                <button
                  onClick={() => {
                    setActiveTab('servicing');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('servicing')}
                  title="Reneoo Care Repairs"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Wrench className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Repairs & Care Lab</span>
                    )}
                  </div>
                  {!sidebarCollapsed && pendingRepairsCount > 0 && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700">
                      {pendingRepairsCount}
                    </span>
                  )}
                </button>

                {/* Warranty & Longevity */}
                <button
                  onClick={() => {
                    setActiveTab('warranty');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('warranty')}
                  title="Warranty & Longevity Analytics"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                    {!sidebarCollapsed && (
                      <span>Warranty & Longevity</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <Star
                      onClick={(e) => toggleFavorite('warranty', e)}
                      className={`w-3.5 h-3.5 ${
                        favorites.includes('warranty')
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 hover:text-amber-500'
                      }`}
                    />
                  )}
                </button>

                {/* Trade-in Valuations */}
                <button
                  onClick={() => {
                    setActiveTab('exchange');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('exchange')}
                  title="Trade-in Valuations"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Sparkles className="w-4 h-4 shrink-0 text-indigo-500" />
                    {!sidebarCollapsed && (
                      <span>Trade-in Valuations</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <span className="text-[9px] font-medium uppercase px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-600">
                      BETA
                    </span>
                  )}
                </button>
              </nav>
            )}
          </div>

          {/* Section 4: ENTERPRISE OPERATIONS */}
          <div className="mt-4">
            {sidebarCollapsed && <div className="my-2 border-t border-sky-100/70" />}
            {!sidebarCollapsed && (
              <button
                onClick={() => toggleCategory('enterprise')}
                className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400 tracking-wider uppercase mb-2 px-2 hover:text-slate-600"
              >
                <span>Finance & Operations</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openCategories.enterprise ? '' : '-rotate-90'
                  }`}
                />
              </button>
            )}
            {(openCategories.enterprise || sidebarCollapsed) && (
              <nav className="space-y-1">
                {/* Accounting */}
                <button
                  onClick={() => {
                    setActiveTab('accounting');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('accounting')}
                  title="Double-Entry Accounting & 1-Click Reports"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <DollarSign className="w-4 h-4 shrink-0 text-emerald-600" />
                    {!sidebarCollapsed && (
                      <span>Accounting & P&L</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <Star
                      onClick={(e) => toggleFavorite('accounting', e)}
                      className={`w-3.5 h-3.5 ${
                        favorites.includes('accounting')
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 hover:text-amber-500'
                      }`}
                    />
                  )}
                </button>

                {/* HR & Staff */}
                <button
                  onClick={() => {
                    setActiveTab('hr');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('hr')}
                  title="HR & Staff Management"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <UserCheck className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>HR & Staff</span>
                    )}
                  </div>
                </button>

                {/* RBAC Security */}
                <button
                  onClick={() => {
                    setActiveTab('rbac');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('rbac')}
                  title="Roles & Permissions"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Shield className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Roles & Permissions</span>
                    )}
                  </div>
                </button>
              </nav>
            )}
          </div>

          {/* Section 5: GROWTH & STOREFRONT */}
          <div className="mt-4">
            {sidebarCollapsed && <div className="my-2 border-t border-sky-100/70" />}
            {!sidebarCollapsed && (
              <button
                onClick={() => toggleCategory('growth')}
                className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400 tracking-wider uppercase mb-2 px-2 hover:text-slate-600"
              >
                <span>Growth & Store CMS</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openCategories.growth ? '' : '-rotate-90'
                  }`}
                />
              </button>
            )}
            {(openCategories.growth || sidebarCollapsed) && (
              <nav className="space-y-1">
                {/* Loyalty */}
                <button
                  onClick={() => {
                    setActiveTab('loyalty');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('loyalty')}
                  title="Loyalty & Referral Rewards"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Award className="w-4 h-4 shrink-0 text-amber-500" />
                    {!sidebarCollapsed && (
                      <span>Loyalty & Referrals</span>
                    )}
                  </div>
                </button>

                {/* AI Sales */}
                <button
                  onClick={() => {
                    setActiveTab('ai_sales');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('ai_sales')}
                  title="AI Sales Assistant & Objections"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Sparkles className="w-4 h-4 shrink-0 text-indigo-500" />
                    {!sidebarCollapsed && (
                      <span>AI Sales Assistant</span>
                    )}
                  </div>
                </button>

                {/* Marketing */}
                <button
                  onClick={() => {
                    setActiveTab('marketing');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('marketing')}
                  title="Store Banners"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Megaphone className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Store Banners</span>
                    )}
                  </div>
                </button>

                {/* Journal */}
                <button
                  onClick={() => {
                    setActiveTab('journal');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('journal')}
                  title="Journal CMS"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <BookOpen className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Journal CMS</span>
                    )}
                  </div>
                </button>

                {/* Database */}
                <button
                  onClick={() => {
                    setActiveTab('database');
                    setMobileMenuOpen(false);
                  }}
                  className={getSidebarNavItemClass('database')}
                  title="Security & Database"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <Database className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span>Security & DB</span>
                    )}
                  </div>
                </button>

                {/* Live Storefront Link */}
                <a
                  href={import.meta.env?.VITE_STORE_URL || '/'}
                  target="_blank"
                  rel="noreferrer"
                  className={`w-full flex items-center ${
                    sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3.5 py-2.5'
                  } rounded-2xl text-[13.5px] font-normal text-[#33506e] hover:text-[#0c4a6e] hover:bg-sky-50/80 transition-all`}
                  title="Storefront Link"
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span>Live Store</span>}
                  </div>
                  {!sidebarCollapsed && (
                    <span className="text-[10px] bg-slate-100 text-slate-600 font-mono px-2 py-0.5 rounded">
                      :3000
                    </span>
                  )}
                </a>
              </nav>
            )}
          </div>

          {/* User profile at bottom */}
          <div className="mt-auto pt-4 border-t border-slate-100">
            {sidebarCollapsed ? (
              <div className="flex flex-col items-center justify-center p-1" title="Tanvir Hasan (Store Operations)">
                <div className="relative">
                  <img
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"
                    alt="Operations Admin"
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-slate-100"
                  />
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white absolute -bottom-0.5 -right-0.5" />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between p-2 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <img
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"
                      alt="Operations Admin"
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-100"
                    />
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white absolute -bottom-0.5 -right-0.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 leading-tight">{hqUser?.name || 'HQ Admin'}</div>
                    <div className="text-xs text-slate-400 font-medium mt-0.5 capitalize">{hqUser?.role || 'Operations'}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => checkHealth()}
                    className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title="Check API Health"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={handleHqLogout}
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
      )}

      {/* ======================================================== */}
      {/* MAIN CONTENT AREA: CLEAN, SPACIOUS & HUMAN-DESIGNED     */}
      {/* ======================================================== */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top App Bar with Nexus-Style Search and Controls (HQ Mode Only) */}
        {activePortalMode === 'hq' && (
          <header className="h-20 px-6 sm:px-10 border-b border-sky-200/50 bg-white/85 backdrop-blur-xl sticky top-0 z-20 flex items-center justify-between gap-6 shadow-[0_4px_24px_-10px_rgba(2,132,199,0.08)]">
            <div className="flex items-center gap-4 flex-1 max-w-xl">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-2xl border border-sky-200/70 text-[#1e3a5f] hover:bg-sky-50 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Nexus Search Bar with ⌘ + F / ⌘ + K */}
              <div className="relative w-full">
                <Search className="w-4 h-4 text-sky-500/80 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search inventory, orders, customer records..."
                  className="w-full pl-11 pr-16 py-2.5 rounded-2xl border border-sky-200/70 text-sm bg-white/90 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-400/20 transition-all placeholder:text-slate-400 text-[#1e3a5f]"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-mono font-bold text-sky-700 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-lg shadow-2xs">
                  ⌘ + F
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* HQ Command Center Status Badge */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-sky-50 border border-sky-200/80 text-xs font-bold text-[#0c4a6e] shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Reneoo HQ Command</span>
              </div>

              {/* Multi-Hub Selector */}
              <div className="relative">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>🏢 Reneoo Central Hub (Dhanmondi)</span>
                </div>
              </div>

              {/* Role Switcher */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-sky-200/80 bg-white/95 text-xs font-bold shadow-2xs">
                <span className="text-[10px] text-sky-800/60 uppercase">Role:</span>
                <select
                  value={activeRole}
                  onChange={(e) => {
                    setActiveRole(e.target.value as RolePermissionRule['roleName']);
                    showToast(`Role switched to: ${e.target.value}`);
                  }}
                  className="font-extrabold text-sky-700 bg-transparent focus:outline-none cursor-pointer text-xs"
                >
                  {roles.map((r) => (
                    <option key={r.id || r.roleName} value={r.roleName}>
                      {r.roleName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Add Device Button */}
              <button
                onClick={() => setShowAddProductModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-2xl btn-futuristic text-xs font-bold shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Device</span>
              </button>
            </div>
          </header>
        )}

        {/* Page Content Canvas with generous padding */}
        <main className={`flex-1 space-y-8 w-full max-w-none ${activePortalMode === 'hq' ? 'p-6 sm:p-10 lg:p-12' : 'p-4 sm:p-8 lg:p-10'}`}>
          {activePortalMode === 'supplier' ? (
            <SupplierPortalModule
              supplierId={selectedPortalEntityId || undefined}
              allSuppliers={suppliers}
              onExitPortal={() => handleSwitchPortal('hq')}
              showToast={showToast}
            />
          ) : activePortalMode === 'agent' ? (
            <ShippingAgentPortalModule
              agentId={selectedPortalEntityId || undefined}
              allAgents={shippingAgents}
              onExitPortal={() => handleSwitchPortal('hq')}
              showToast={showToast}
            />
          ) : (
            <>
              {/* TAB 1: OVERVIEW DASHBOARD */}
          {activeTab === 'overview' && (
            <OverviewDashboardModule
              orders={orders}
              products={products}
              customers={customers}
              analytics={overviewAnalytics}
              backendConnected={backendConnected}
              lastSyncedAt={overviewLastSync}
              onRefresh={syncOverviewData}
              onNavigateTab={setActiveTab}
              onSelectOrder={setSelectedOrderForDetails}
              onUpdateOrderStatus={handleOrderStatus}
              getOrderItemsData={getOrderItemsData}
            />
          )}

          {/* TAB 2: CERTIFIED INVENTORY & CATALOG */}
          {activeTab === 'products' && (
            <div className="glass-panel rounded-3xl p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
                    Certified Hardware Inventory
                  </h1>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-sky-200/80 rounded-xl p-1 bg-sky-50/60">
                    <button
                      onClick={() => setProductsViewMode('grid')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        productsViewMode === 'grid'
                          ? 'bg-white text-[#0c4a6e] shadow-2xs font-extrabold'
                          : 'text-[#64809c] hover:text-[#0c4a6e]'
                      }`}
                    >
                      Grid
                    </button>
                    <button
                      onClick={() => setProductsViewMode('table')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        productsViewMode === 'table'
                          ? 'bg-white text-[#0c4a6e] shadow-2xs font-extrabold'
                          : 'text-[#64809c] hover:text-[#0c4a6e]'
                      }`}
                    >
                      Table
                    </button>
                  </div>
                  <button
                    onClick={() => setShowAddProductModal(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-2xl btn-futuristic text-sm font-bold shadow-md"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Device</span>
                  </button>
                </div>
              </div>

              {/* Categories */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-2">
                {['All', 'Phones', 'Laptops', 'Tablets', 'Watches', 'Audio'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
                      categoryFilter === cat
                        ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/25'
                        : 'bg-white/80 border border-sky-200/70 text-[#33506e] hover:bg-sky-50/80'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Products View Mode (Grid vs Table) */}
              {productsViewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-3">
                  {filteredProducts.map((p) => {
                    const cover =
                      p.featuredImage ||
                      (p.galleryImages && p.galleryImages.length > 0
                        ? p.galleryImages[0]
                        : 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80');

                    return (
                      <div
                        key={p.id}
                        className="group glass-panel glass-card-hover rounded-3xl p-5 flex flex-col justify-between"
                      >
                        <div>
                          {/* Featured Image with Gallery Count & Interactive Click */}
                          <div
                            onClick={() => {
                              setSelectedProductForBuy(p);
                              setActiveGalleryPreviewIndex(0);
                            }}
                            className="relative w-full h-48 rounded-2xl overflow-hidden bg-sky-50 mb-4 cursor-pointer border border-sky-100/80"
                            title="Click to view gallery & test buying"
                          >
                            <img
                              src={cover}
                              alt={p.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#0c4a6e]/90 backdrop-blur-xs text-white border border-sky-300/30">
                                {p.badge || p.category}
                              </span>
                            </div>
                            <div className="absolute top-2.5 right-2.5">
                              {p.batteryHealth && (
                                <span className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#0c4a6e] border border-sky-100 shadow-2xs">
                                  <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>{p.batteryHealth}%</span>
                                </span>
                              )}
                            </div>
                            {p.galleryImages && p.galleryImages.length > 1 && (
                              <div className="absolute bottom-2.5 right-2.5">
                                <span className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-[#0c4a6e]/90 backdrop-blur-xs text-white shadow-2xs border border-sky-300/30">
                                  <ImageIcon className="w-3 h-3 text-cyan-300" />
                                  <span>{p.galleryImages.length} Angles</span>
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-bold text-[#64809c] uppercase tracking-wider block truncate">
                              {p.brand} • {p.year}
                            </span>
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200/90 shrink-0"
                              title="Hardware Serial Number (POS Scanner & Warranty Verified)"
                            >
                              <Barcode className="w-3 h-3 text-sky-600 shrink-0" />
                              <span className="tracking-tight">{p.serialNumber || `RN-SN-${(p.brand || 'RN').slice(0, 3).toUpperCase()}-${p.id.slice(0, 4).toUpperCase()}`}</span>
                            </span>
                          </div>
                          <h3
                            onClick={() => {
                              setSelectedProductForBuy(p);
                              setActiveGalleryPreviewIndex(0);
                            }}
                            className="text-base font-bold text-[#0c4a6e] mt-1 hover:text-[#0284c7] cursor-pointer line-clamp-1 transition-colors"
                          >
                            {p.name}
                          </h3>
                          <p className="text-xs text-[#64809c] font-medium mt-0.5 line-clamp-1">
                            {p.chip || 'Certified Flagship'}
                          </p>

                          <div className="mt-4 flex items-baseline justify-between">
                            <div>
                              <span className="text-xl font-black text-[#0c4a6e]">
                                ৳{p.price?.toLocaleString()}
                              </span>
                              {p.retail > p.price && (
                                <span className="text-xs text-[#64809c] line-through ml-2">
                                  ৳{p.retail?.toLocaleString()}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-bold text-[#64809c]">
                              Stock: <span className="font-extrabold text-[#0c4a6e]">{p.stock}</span>
                            </span>
                          </div>
                        </div>

                        {/* Card Action Footer */}
                        <div className="mt-5 pt-3.5 border-t border-sky-100/70 space-y-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct({ ...p });
                                setEditModalTab('general');
                              }}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-sky-300 bg-sky-50 text-[#0c4a6e] hover:bg-sky-100 font-bold text-xs transition-colors shadow-2xs"
                              title="Edit all product specs, tiers, colors & photos"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-sky-600" />
                              <span>Edit Product</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProductForBuy(p);
                                setActiveGalleryPreviewIndex(0);
                              }}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl btn-futuristic text-xs font-bold shadow-xs transition-colors"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>Inspect & Buy</span>
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-xl bg-slate-50 border border-sky-100/60">
                            <span className="text-[#64809c] font-medium">Quick Stock: <strong className="text-[#0c4a6e]">{p.stock}</strong></span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStockDelta(p.id, -1)}
                                className="w-6 h-6 rounded-lg border border-sky-200/80 bg-white flex items-center justify-center text-xs font-bold text-[#1e3a5f] hover:bg-sky-50 transition-colors"
                                title="Decrease stock"
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStockDelta(p.id, 1)}
                                className="w-6 h-6 rounded-lg border border-sky-200/80 bg-white flex items-center justify-center text-xs font-bold text-[#1e3a5f] hover:bg-sky-50 transition-colors"
                                title="Increase stock"
                              >
                                +
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePublish(p.id)}
                                className={`p-1 rounded-lg border ml-1 ${
                                  p.isPublished !== false
                                    ? 'border-emerald-300 text-emerald-600 bg-emerald-500/10'
                                    : 'border-sky-200 text-[#64809c] bg-sky-50'
                                }`}
                                title="Toggle storefront visibility"
                              >
                                {p.isPublished !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Complete Table View */
                <div className="overflow-x-auto pt-3">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-sky-200/80 bg-sky-50/50 text-[#64809c] font-bold uppercase text-xs tracking-wider">
                        <th className="py-3.5 px-4">Device Photo</th>
                        <th className="py-3.5 px-4">Model & Specs</th>
                        <th className="py-3.5 px-4">Serial Number (SN)</th>
                        <th className="py-3.5 px-4">Brand</th>
                        <th className="py-3.5 px-4">Selling Price</th>
                        <th className="py-3.5 px-4">Stock</th>
                        <th className="py-3.5 px-4">Battery</th>
                        <th className="py-3.5 px-4">Gallery Photos</th>
                        <th className="py-3.5 px-4">Storefront</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-100/60 font-medium text-[#1e3a5f]">
                      {filteredProducts.map((p) => {
                        const cover =
                          p.featuredImage ||
                          (p.galleryImages && p.galleryImages.length > 0
                            ? p.galleryImages[0]
                            : 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80');

                        return (
                          <tr key={p.id} className="hover:bg-sky-50/50 transition-colors">
                            <td className="py-3.5 px-4">
                              <img
                                src={cover}
                                alt={p.name}
                                onClick={() => {
                                  setSelectedProductForBuy(p);
                                  setActiveGalleryPreviewIndex(0);
                                }}
                                className="w-14 h-14 rounded-xl object-cover border border-sky-200 cursor-pointer hover:scale-105 transition-transform"
                              />
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                onClick={() => {
                                  setSelectedProductForBuy(p);
                                  setActiveGalleryPreviewIndex(0);
                                }}
                                className="font-bold text-[#0c4a6e] block cursor-pointer hover:text-[#0284c7] transition-colors"
                              >
                                {p.name}
                              </span>
                              <span className="text-xs text-[#64809c]">{p.chip || 'Certified'}</span>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-800 border border-sky-200/90 font-bold whitespace-nowrap">
                                <Barcode className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                <span>{p.serialNumber || `RN-SN-${(p.brand || 'RN').slice(0, 3).toUpperCase()}-${p.id.slice(0, 4).toUpperCase()}`}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="text-xs font-bold text-[#1e3a5f]">{p.brand}</span>
                              <span className="block text-[11px] text-[#64809c]">{p.category}</span>
                            </td>
                            <td className="py-3.5 px-4 font-black text-[#0c4a6e]">
                              ৳{p.price?.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-[#0c4a6e]">{p.stock}</span>
                                <div className="flex items-center">
                                  <button
                                    onClick={() => handleStockDelta(p.id, -1)}
                                    className="w-5 h-5 rounded border border-sky-200 text-xs flex items-center justify-center hover:bg-sky-50 transition-colors"
                                  >
                                    -
                                  </button>
                                  <button
                                    onClick={() => handleStockDelta(p.id, 1)}
                                    className="w-5 h-5 rounded border border-sky-200 text-xs flex items-center justify-center hover:bg-sky-50 transition-colors ml-1"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              {p.batteryHealth ? (
                                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                                  <BatteryCharging className="w-3.5 h-3.5" />
                                  <span>{p.batteryHealth}%</span>
                                </span>
                              ) : (
                                <span className="text-slate-400 text-xs">N/A</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200/60">
                                <ImageIcon className="w-3 h-3 text-sky-600" />
                                <span>{p.galleryImages?.length || 1} Photos</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => handleTogglePublish(p.id)}
                                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                  p.isPublished !== false
                                    ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20'
                                    : 'bg-sky-100 text-[#64809c]'
                                }`}
                              >
                                {p.isPublished !== false ? 'Live' : 'Hidden'}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => setEditingProduct({ ...p })}
                                  className="px-2.5 py-1.5 rounded-xl btn-futuristic-outline text-xs font-bold inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedProductForBuy(p);
                                    setActiveGalleryPreviewIndex(0);
                                  }}
                                  className="px-3.5 py-1.5 rounded-xl btn-futuristic text-xs font-bold shadow-xs inline-flex items-center gap-1"
                                >
                                  <ShoppingCart className="w-3 h-3" />
                                  <span>Inspect & Buy</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CUSTOMER ORDERS & PRE-ORDERS QUEUE */}
          {activeTab === 'orders' && (
            <div className="glass-panel rounded-3xl p-8 space-y-6">
              <div>
                <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
                  Orders & Fulfillment Queue
                </h1>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {['All', 'Pre-order', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map(
                    (st) => (
                      <button
                        key={st}
                        onClick={() => setOrderFilter(st)}
                        className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
                          orderFilter === st
                            ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/25'
                            : 'bg-white/80 border border-sky-200/70 text-[#33506e] hover:bg-sky-50/80'
                        }`}
                      >
                        {st}
                      </button>
                    ),
                  )}
                </div>
                <div className="flex items-center gap-2 ml-auto flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowCourierReportModal(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-500 hover:to-sky-600 text-white text-xs font-bold transition-all shadow-md shadow-sky-600/20 cursor-pointer"
                  >
                    <BarChart2 className="w-4 h-4 text-sky-200" />
                    <span>Courier Reports (Daily / Monthly / Custom)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCourierSettingsModal(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-sky-200 text-xs font-bold text-[#0c4a6e] hover:bg-sky-50 transition-all shadow-2xs cursor-pointer"
                  >
                    <Truck className="w-4 h-4 text-[#0284c7]" />
                    <span>Courier Settings ({courierSettings.defaultProvider})</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-sky-200/80 bg-sky-50/50 text-[#64809c] font-bold uppercase text-[11px] tracking-wider">
                      <th className="py-3 px-3">Order ID</th>
                      <th className="py-3 px-3">Product</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-3">Destination</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Total Amount</th>
                      <th className="py-3 px-3">Payment</th>
                      <th className="py-3 px-3">Courier Fulfillment</th>
                      <th className="py-3 px-3 text-right">Update Status</th>
                      <th className="py-3 px-3 text-center">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/60 font-medium text-[#1e3a5f]">
                    {filteredOrders.map((o) => {
                      const itemsData = getOrderItemsData(o);
                      const primary = itemsData[0];
                      return (
                        <tr key={o.id} className="hover:bg-sky-50/50 transition-colors">
                          <td className="py-4 px-3 font-bold text-[#0c4a6e]">
                            <button
                              type="button"
                              onClick={() => setSelectedOrderForDetails(o)}
                              className="font-bold text-[#0284c7] hover:underline flex items-center gap-1 cursor-pointer"
                              title="Click to view full order details"
                            >
                              <span>#{o.id}</span>
                              <ArrowUpRight className="w-3 h-3 opacity-60" />
                            </button>
                            {o.isPreorder && (
                              <span className="block text-[10px] font-bold text-amber-600 uppercase mt-0.5">
                                Pre-order Deposit
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-3">
                            <div className="flex items-center gap-3">
                              <div className="relative group cursor-pointer" onClick={() => setSelectedOrderForDetails(o)}>
                                <div className="w-12 h-12 rounded-2xl bg-white border border-sky-200/80 p-1 shrink-0 overflow-hidden shadow-xs flex items-center justify-center">
                                  <img
                                    src={primary.image}
                                    alt={primary.name}
                                    className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src =
                                        'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=200&q=80';
                                    }}
                                  />
                                </div>
                                {itemsData.length > 1 && (
                                  <span
                                    title={`${itemsData.length} items in this order`}
                                    className="absolute -bottom-1 -right-1 bg-[#0284c7] text-white text-[10px] font-extrabold px-1.5 py-0.2 rounded-full shadow-xs border border-white"
                                  >
                                    +{itemsData.length - 1}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0 max-w-[210px]">
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrderForDetails(o)}
                                  className="font-bold text-[#0c4a6e] hover:text-[#0284c7] text-left block text-sm truncate cursor-pointer"
                                  title={primary.name}
                                >
                                  {primary.name}
                                </button>
                                <div className="text-[11px] text-[#64809c] flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  {primary.variant && (
                                    <span className="bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded-md font-semibold border border-sky-200/60 text-[10px]">
                                      {primary.variant}
                                    </span>
                                  )}
                                  {primary.grade && (
                                    <span className="capitalize text-slate-500 font-medium">
                                      {primary.grade}
                                    </span>
                                  )}
                                  <span className="text-slate-400 font-semibold">
                                    Qty: {primary.quantity}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-3">
                            <span className="font-bold text-[#0c4a6e] block">{o.customerName}</span>
                            <span className="text-xs text-[#64809c]">{o.customerPhone}</span>
                          </td>
                          <td className="py-4 px-3">
                            <span className="font-semibold text-[#1e3a5f]">{o.shippingAddress?.city || 'Dhaka'}</span>
                            <span className="block text-xs text-[#64809c]">
                              {o.shippingAddress?.area || 'Gulshan 2'}
                            </span>
                          </td>
                          <td className="py-4 px-3">
                            <span
                              className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${
                                o.status === 'Delivered'
                                  ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                                  : o.status === 'Pre-order'
                                  ? 'bg-sky-500/10 text-sky-600 border border-sky-500/20'
                                  : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="py-4 px-3 font-extrabold text-[#0c4a6e]">
                            ৳{o.total?.toLocaleString()}
                          </td>
                          <td className="py-4 px-3">
                            <span className="font-bold text-[#1e3a5f]">{o.paymentMethod || 'bKash'}</span>
                            <span className="block text-[11px] font-bold text-emerald-600">{o.paymentStatus}</span>
                          </td>
                          <td className="py-4 px-3">
                            {o.courierName && o.trackingNumber ? (
                              <div className="space-y-1.5 min-w-[170px]">
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-50 border border-sky-200 text-[#0c4a6e] text-xs font-extrabold shadow-2xs">
                                  <Truck className="w-3.5 h-3.5 text-[#0284c7]" />
                                  <span>{o.courierName}</span>
                                  <span className="text-[10px] text-slate-400 font-mono font-normal">#{o.trackingNumber}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setCourierWaybillOrderId(o.id)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-[10px] font-bold text-slate-700 hover:text-[#0284c7] transition-all cursor-pointer shadow-2xs"
                                    title="Print 4x6 thermal shipping label / waybill"
                                  >
                                    <Printer className="w-3 h-3 text-slate-500" />
                                    <span>Label</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setCourierTrackingOrderId(o.id)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-[10px] font-bold text-slate-700 hover:text-[#0284c7] transition-all cursor-pointer shadow-2xs"
                                    title="Track consignment milestone live"
                                  >
                                    <Clock className="w-3 h-3 text-slate-500" />
                                    <span>Track</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setCourierDispatchOrder(o)}
                                    className="px-1.5 py-0.5 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-[10px] font-bold text-slate-500 hover:text-[#0284c7] transition-all cursor-pointer shadow-2xs"
                                    title="Re-assign courier partner"
                                  >
                                    Edit
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 min-w-[160px]">
                                <button
                                  type="button"
                                  onClick={() => handleQuickOneClickDispatch(o)}
                                  disabled={isQuickDispatchingId === o.id}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs shadow-xs hover:shadow-md transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
                                  title={`1-Click Instant Dispatch via ${courierSettings.defaultProvider}`}
                                >
                                  {isQuickDispatchingId === o.id ? (
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                                  )}
                                  <span>1-Click {courierSettings.defaultProvider}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCourierDispatchOrder(o)}
                                  className="p-1.5 rounded-xl border border-sky-200 hover:bg-sky-50 text-sky-700 transition-colors cursor-pointer"
                                  title="Select other courier / custom dispatch"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-3 text-right">
                            <select
                              value={o.status}
                              onChange={(e) => handleOrderStatus(o.id, e.target.value as any)}
                              className="px-3 py-1.5 rounded-xl border border-sky-200/80 text-xs font-bold text-[#1e3a5f] bg-white/90 focus:border-sky-500 focus:outline-none transition-colors"
                            >
                              <option value="Pre-order">Pre-order</option>
                              <option value="Processing">Processing</option>
                              <option value="Packed">Packed</option>
                              <option value="Shipped">Shipped</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="py-4 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedOrderForDetails(o)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white font-bold text-xs transition-all shadow-xs shadow-sky-500/20 hover:shadow-md hover:scale-[1.02] cursor-pointer"
                              title="View Complete Order & Payment Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Details</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: CUSTOMERS CRM */}
          {activeTab === 'customers' && (
            <div className="space-y-8">
              {/* Header & View Mode Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
                    Verified Customer Directory & CRM
                  </h1>
                </div>

                {/* View Mode Switcher: Cards vs Table */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center border border-sky-200/80 rounded-2xl p-1 bg-sky-50/60 shadow-xs">
                    <button
                      type="button"
                      onClick={() => setCustomersViewMode('cards')}
                      className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                        customersViewMode === 'cards'
                          ? 'bg-white text-[#0c4a6e] shadow-2xs font-extrabold'
                          : 'text-[#64809c] hover:text-[#0c4a6e]'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Card View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomersViewMode('table')}
                      className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                        customersViewMode === 'table'
                          ? 'bg-white text-[#0c4a6e] shadow-2xs font-extrabold'
                          : 'text-[#64809c] hover:text-[#0c4a6e]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Table View</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* ROW 1: METRIC CARDS (Exact styling from Overview reference cards) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {/* Metric Card 1: Verified Clients */}
                <div className="glass-panel glass-card-hover rounded-3xl p-7 flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                        <Users className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-[#33506e]">Total Verified Clients</span>
                    </div>
                    <button
                      className="text-slate-400 hover:text-sky-600 transition-colors"
                      title="100% verified customer profiles with phone authentication"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-5 flex items-baseline gap-3">
                    <span className="text-3xl lg:text-4xl font-bold text-[#0c4a6e] tracking-tight">
                      {customers.length.toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                      <span>100% verified</span>
                      <CheckCircle2 className="w-3 h-3" />
                    </span>
                  </div>
                </div>

                {/* Metric Card 2: VIP & Gold Members */}
                <div className="glass-panel glass-card-hover rounded-3xl p-7 flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
                        <Award className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-[#33506e]">VIP & Gold Members</span>
                    </div>
                    <button
                      className="text-slate-400 hover:text-sky-600 transition-colors"
                      title="High retention loyalty buyers"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-5 flex items-baseline gap-3">
                    <span className="text-3xl lg:text-4xl font-bold text-[#0c4a6e] tracking-tight">
                      {customers.filter((c) => c.tier.includes('VIP') || c.tier.includes('Gold')).length}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 border border-amber-500/20">
                      <span>High-Retention</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>

                {/* Metric Card 3: Cumulative CRM Spend */}
                <div className="glass-panel glass-card-hover rounded-3xl p-7 flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
                        <DollarSign className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-[#33506e]">Cumulative CRM Spend</span>
                    </div>
                    <button
                      className="text-slate-400 hover:text-sky-600 transition-colors"
                      title="Gross lifetime value captured across all CRM profiles"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-5 flex items-baseline gap-3">
                    <span className="text-3xl lg:text-4xl font-bold text-[#0c4a6e] tracking-tight">
                      ৳{customers.reduce((acc, c) => acc + c.totalSpent, 0).toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                      <span>Across Hubs</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>

                {/* Metric Card 4: Average Order Value */}
                <div className="glass-panel glass-card-hover rounded-3xl p-7 flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                        <BarChart2 className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-[#33506e]">Average Order Value</span>
                    </div>
                    <button
                      className="text-slate-400 hover:text-sky-600 transition-colors"
                      title="Average spend per fulfilled transaction"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-5 flex items-baseline gap-3">
                    <span className="text-3xl lg:text-4xl font-bold text-[#0c4a6e] tracking-tight">
                      ৳{Math.round(
                        customers.reduce((acc, c) => acc + c.totalSpent, 0) /
                          Math.max(1, customers.reduce((acc, c) => acc + c.totalOrders, 0)),
                      ).toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                      <span>Per Order</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search customer by name, phone, email, city, or ID..."
                      value={customerSearchQuery}
                      onChange={(e) => setCustomerSearchQuery(e.target.value)}
                      className="w-full pl-11 pr-10 py-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 bg-white"
                    />
                    {customerSearchQuery && (
                      <button
                        onClick={() => setCustomerSearchQuery('')}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <span className="text-xs font-bold text-sky-700 bg-sky-500/10 px-3.5 py-1.5 rounded-full border border-sky-500/20 whitespace-nowrap self-start sm:self-auto">
                    Showing {filteredCustomers.length} of {customers.length} Profiles
                  </span>
                </div>

                {/* Tier Filter Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-sky-100/70">
                  <span className="text-xs font-bold text-[#64809c] mr-1">Membership:</span>
                  {['All', 'VIP Platinum', 'Gold Member', 'Silver Member'].map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setCustomerTierFilter(tier)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        customerTierFilter === tier
                          ? 'bg-[#0c4a6e] text-white shadow-xs'
                          : 'bg-white text-slate-600 border border-slate-200/80 hover:border-sky-300 hover:text-sky-700'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              {/* VIEW MODE 1: CARD VIEW (Exact Overview Card Style) */}
              {customersViewMode === 'cards' && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredCustomers.map((c) => {
                    const isVip = c.tier === 'VIP Platinum';
                    const isGold = c.tier === 'Gold Member';
                    return (
                      <div
                        key={c.id}
                        onClick={() => setSelectedCustomerForDetails(c)}
                        className="glass-panel glass-card-hover rounded-3xl p-7 flex flex-col justify-between relative overflow-hidden cursor-pointer group transition-all duration-300"
                      >
                        {/* Ambient Glowing Orb matching Overview */}
                        <div
                          className={`absolute top-0 right-0 w-36 h-36 ${
                            isVip
                              ? 'bg-purple-500/10'
                              : isGold
                              ? 'bg-amber-500/10'
                              : 'bg-sky-500/10'
                          } rounded-full blur-2xl pointer-events-none`}
                        />

                        {/* Customer Header */}
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3.5">
                              {c.avatar ? (
                                <img
                                  src={c.avatar}
                                  alt={c.name}
                                  className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-2xs shrink-0"
                                />
                              ) : (
                                <div
                                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-lg border ${
                                    isVip
                                      ? 'bg-purple-500/10 border-purple-500/20 text-purple-700'
                                      : isGold
                                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-700'
                                      : 'bg-sky-500/10 border-sky-500/20 text-sky-600'
                                  }`}
                                >
                                  {c.name.charAt(0)}
                                </div>
                              )}
                              <div>
                                <div className="text-base font-bold text-[#0c4a6e] group-hover:text-sky-600 transition-colors flex items-center gap-1.5">
                                  <span>{c.name}</span>
                                  <CheckCircle2 className="w-4 h-4 text-sky-500 shrink-0" />
                                </div>
                                <div className="text-xs font-mono text-[#64809c] mt-0.5">{c.id}</div>
                              </div>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                                isVip
                                  ? 'bg-purple-500/10 text-purple-700 border-purple-500/20'
                                  : isGold
                                  ? 'bg-amber-500/10 text-amber-700 border-amber-500/20'
                                  : 'bg-sky-500/10 text-sky-600 border-sky-500/20'
                              }`}
                            >
                              {isVip && <Award className="w-3 h-3" />}
                              <span>{c.tier}</span>
                            </span>
                          </div>

                          {/* Contact & Location Info */}
                          <div className="mt-5 space-y-2.5 text-xs text-[#33506e]">
                            <div className="flex items-center gap-2.5 font-medium">
                              <div className="w-7 h-7 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600 shrink-0">
                                <Phone className="w-3.5 h-3.5" />
                              </div>
                              <span className="font-semibold text-[#0c4a6e]">{c.phone}</span>
                            </div>
                            <div className="flex items-center gap-2.5 font-medium truncate">
                              <div className="w-7 h-7 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600 shrink-0">
                                <Mail className="w-3.5 h-3.5" />
                              </div>
                              <span className="truncate">{c.email}</span>
                            </div>
                            <div className="flex items-center gap-2.5 font-medium">
                              <div className="w-7 h-7 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600 shrink-0">
                                <MapPin className="w-3.5 h-3.5" />
                              </div>
                              <span>
                                {c.area}, {c.city}
                              </span>
                            </div>
                          </div>

                          {/* Devices Portfolio Tags */}
                          {c.devicesOwned && c.devicesOwned.length > 0 && (
                            <div className="mt-5 pt-4 border-t border-sky-100/70">
                              <div className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider mb-2">
                                Active Devices Portfolio:
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {c.devicesOwned.slice(0, 2).map((d, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-xs font-semibold text-[#0c4a6e]"
                                  >
                                    {d}
                                  </span>
                                ))}
                                {c.devicesOwned.length > 2 && (
                                  <span className="px-2.5 py-1 rounded-full bg-slate-500/10 border border-slate-500/20 text-xs font-semibold text-slate-600">
                                    +{c.devicesOwned.length - 2} more
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Card Footer: Financial Metrics & Click Action */}
                        <div className="mt-6 pt-5 border-t border-sky-100/70">
                          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-sky-500/5 border border-sky-200/40 mb-4">
                            <div>
                              <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider block mb-0.5">
                                Orders Placed
                              </span>
                              <span className="font-extrabold text-base text-[#0c4a6e]">{c.totalOrders} Orders</span>
                            </div>
                            <div className="text-right">
                              <span className="text-[11px] font-semibold text-[#64809c] uppercase tracking-wider block mb-0.5">
                                Lifetime Spend
                              </span>
                              <span className="font-extrabold text-base text-[#0c4a6e]">৳{c.totalSpent.toLocaleString()}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCustomerForDetails(c);
                            }}
                            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl btn-futuristic text-xs font-bold shadow-xs hover:shadow-md transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Full Profile & Dossier</span>
                            <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* VIEW MODE 2: TABLE VIEW (Overview Table Style) */}
              {customersViewMode === 'table' && (
                <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-8 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-sky-100/80 text-[#64809c] font-bold uppercase text-[11px] tracking-wider">
                          <th className="py-3.5 px-4">Customer</th>
                          <th className="py-3.5 px-4">Membership Tier</th>
                          <th className="py-3.5 px-4">Contact Details</th>
                          <th className="py-3.5 px-4">Location</th>
                          <th className="py-3.5 px-4">Orders</th>
                          <th className="py-3.5 px-4">Lifetime Spend</th>
                          <th className="py-3.5 px-4">Primary Device</th>
                          <th className="py-3.5 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-100/60 font-medium text-[#1e3a5f]">
                        {filteredCustomers.map((c) => {
                          const isVip = c.tier === 'VIP Platinum';
                          const isGold = c.tier === 'Gold Member';
                          return (
                            <tr
                              key={c.id}
                              onClick={() => setSelectedCustomerForDetails(c)}
                              className="hover:bg-sky-50/50 transition-colors cursor-pointer group"
                            >
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-3">
                                  {c.avatar ? (
                                    <img
                                      src={c.avatar}
                                      alt={c.name}
                                      className="w-9 h-9 rounded-xl object-cover border border-slate-200 shadow-2xs shrink-0"
                                    />
                                  ) : (
                                    <div
                                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm border shrink-0 ${
                                        isVip
                                          ? 'bg-purple-500/10 border-purple-500/20 text-purple-700'
                                          : isGold
                                          ? 'bg-amber-500/10 border-amber-500/20 text-amber-700'
                                          : 'bg-sky-500/10 border-sky-500/20 text-sky-600'
                                      }`}
                                    >
                                      {c.name.charAt(0)}
                                    </div>
                                  )}
                                  <div>
                                    <div className="font-bold text-[#0c4a6e] group-hover:text-sky-600 transition-colors">
                                      {c.name}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-400">{c.id}</div>
                                  </div>
                                </div>
                              </td>

                              <td className="py-4 px-4">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                                    isVip
                                      ? 'bg-purple-500/10 text-purple-700 border-purple-500/20'
                                      : isGold
                                      ? 'bg-amber-500/10 text-amber-700 border-amber-500/20'
                                      : 'bg-sky-500/10 text-sky-600 border-sky-500/20'
                                  }`}
                                >
                                  {isVip && <Award className="w-3 h-3" />}
                                  <span>{c.tier}</span>
                                </span>
                              </td>

                              <td className="py-4 px-4 text-xs font-semibold">
                                <div className="text-[#0c4a6e]">{c.phone}</div>
                                <div className="text-slate-400 truncate max-w-[170px]">{c.email}</div>
                              </td>

                              <td className="py-4 px-4 text-xs font-semibold">
                                <div className="text-[#0c4a6e]">{c.area}</div>
                                <div className="text-slate-400">{c.city}</div>
                              </td>

                              <td className="py-4 px-4 text-xs">
                                <span className="font-bold text-[#0c4a6e]">{c.totalOrders}</span> orders
                                <div className="text-[11px] text-slate-400">Last: {c.lastOrderDate}</div>
                              </td>

                              <td className="py-4 px-4">
                                <span className="font-extrabold text-[#0c4a6e] text-sm">
                                  ৳{c.totalSpent.toLocaleString()}
                                </span>
                              </td>

                              <td className="py-4 px-4 text-xs font-semibold text-[#0c4a6e]">
                                {c.devicesOwned?.[0] || 'Flagship Buyer'}
                              </td>

                              <td className="py-4 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedCustomerForDetails(c);
                                  }}
                                  className="px-3.5 py-1.5 rounded-xl border border-sky-200 text-xs font-bold text-sky-700 bg-white hover:bg-sky-50 shadow-2xs transition-colors inline-flex items-center gap-1.5"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Details</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: RENEOO CARE REPAIRS LAB */}
          {activeTab === 'servicing' && (
            <ServicingCareLabModule
              tickets={servicing}
              summary={servicingSummary}
              spareParts={spareParts}
              lastSyncedAt={careLabLastSync}
              isSyncing={careLabSyncing}
              onSyncNow={syncCareLabData}
              onTicketUpdated={(updated) =>
                setServicing((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
              }
              onTicketCreated={(created) => setServicing((prev) => [created, ...prev])}
              showToast={showToast}
            />
          )}

          {/* TAB 6: TRADE-IN VALUATIONS DESK */}
          {activeTab === 'exchange' && (
            <TradeInModule
              exchange={exchange}
              appraisals={tradeInAppraisals}
              tradeInModels={tradeInModels}
              lastSyncedAt={tradeInLastSync}
              onSync={syncTradeInData}
              onToast={showToast}
              currentRoleLabel={activeRole}
            />
          )}

          {/* TAB 7: JOURNAL CMS */}
          {activeTab === 'journal' && (
            <JournalCmsModule
              articles={articles}
              backendConnected={backendConnected}
              onRefresh={syncArticlesData}
              showToast={showToast}
            />
          )}

          {/* TAB 8: STORE BANNERS & ANNOUNCEMENTS */}
          {activeTab === 'marketing' && (
            <StoreBannersModule
              backendConnected={backendConnected}
              onRefresh={checkHealth}
              showToast={showToast}
            />
          )}

          {/* TAB 9: DATABASE & API */}
          {activeTab === 'database' && (
            <div className="glass-panel rounded-3xl p-8 space-y-6">
              <div>
                <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
                  NestJS Backend & PostgreSQL Hub
                </h1>
              </div>

              <div className="p-6 rounded-3xl glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-3 h-3 rounded-full ${
                        backendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                      }`}
                    />
                    <span className="text-base font-bold text-[#0c4a6e]">
                      {backendConnected
                        ? 'Connected to NestJS Server (Port 4000)'
                        : 'Standalone Mode (Port 4000)'}
                    </span>
                  </div>
                  <p className="text-sm text-[#64809c] mt-1">
                    Interactive Swagger API Explorer:{' '}
                    <a
                      href={`${import.meta.env?.VITE_API_URL || '/api'}/docs`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#0284c7] hover:text-[#0369a1] underline font-bold"
                    >
                      {`${import.meta.env?.VITE_API_URL || '/api'}/docs`}
                    </a>
                  </p>
                </div>

                <button
                  onClick={checkHealth}
                  disabled={loading}
                  className="px-4 py-2.5 rounded-2xl btn-futuristic text-sm font-bold shadow-xs flex items-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  <span>Ping Health</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 10: PROCUREMENT & GLOBAL SUPPLY CHAIN */}
          {activeTab === 'procurement' && (
            <ProcurementModule
              suppliers={suppliers}
              agents={shippingAgents}
              pos={purchaseOrders}
              shipments={shipments}
              devices={devicesImei}
              onRefreshProcurement={syncProcurementData}
              onOpenSupplierPortal={(id) => handleSwitchPortal('supplier', id)}
              onOpenAgentPortal={(id) => handleSwitchPortal('agent', id)}
              onUpdatePoStatus={async (id, status) => {
                setPurchaseOrders((prev) =>
                  prev.map((p) => (p.id === id ? { ...p, status } : p)),
                );
                try {
                  const beStatus =
                    status === 'Supplier Preparing'
                      ? 'supplier_preparing'
                      : status === 'Agent Received'
                      ? 'agent_received'
                      : status === 'In Transit'
                      ? 'in_transit'
                      : status === 'Received at Warehouse'
                      ? 'customs_cleared'
                      : status === 'In Inventory'
                      ? 'completed'
                      : 'placed';
                  await AdminApi.updatePOStatus(id, beStatus);
                  await syncProcurementData();
                } catch (e) {
                  console.warn('Failed to update PO status on backend:', e);
                }
              }}
              showToast={showToast}
            />
          )}

          {/* TAB 11: IMEI INVENTORY & HUBS */}
          {activeTab === 'inventory' && (
            <InventoryModule
              devices={devicesImei}
              transfers={transfers}
              onRefreshInventory={syncInventoryData}
              showToast={showToast}
            />
          )}

          {/* TAB 12: WHOLESALE & CORPORATE B2B */}
          {activeTab === 'wholesale' && (
            <WholesaleModule
              leads={wholesaleLeads}
              onRefreshWholesale={syncWholesaleData}
              onUpdateLeadStatus={async (id, status) => {
                const beStatus =
                  status === 'Order Confirmed'
                    ? 'confirmed'
                    : status === 'Quotation Sent'
                    ? 'quotation_sent'
                    : status === 'In Discussion'
                    ? 'in_discussion'
                    : status === 'Cancelled'
                    ? 'cancelled'
                    : 'new';
                try {
                  await AdminApi.updateWholesaleLeadStatus(id, beStatus);
                  await syncWholesaleData();
                } catch {
                  setWholesaleLeads((prev) =>
                    prev.map((l) => (l.id === id ? { ...l, status } : l)),
                  );
                }
              }}
              showToast={showToast}
            />
          )}

          {/* TAB 13: RETAIL POS & CASHIER */}
          {activeTab === 'retail' && (
            <RetailPosModule
              sales={retailSales}
              depreciation={depreciationData}
              inventoryDevices={devicesImei}
              customers={customers}
              onNewSale={(s) => {
                const newSale = s as RetailSaleRecord;
                setRetailSales((prev) => [newSale, ...prev]);
              }}
              onRefreshSales={syncRetailData}
              showToast={showToast}
            />
          )}

          {/* TAB 14: WARRANTY & LONGEVITY ANALYTICS */}
          {activeTab === 'warranty' && (
            <WarrantyLongevityModule
              claims={warrantyClaims}
              metrics={longevityMetrics}
              onUpdateClaimStatus={(id, status) => {
                setWarrantyClaims((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, status } : c)),
                );
              }}
              showToast={showToast}
            />
          )}

          {/* TAB 15: DOUBLE-ENTRY ACCOUNTING */}
          {activeTab === 'accounting' && (
            <AccountingModule
              accounts={chartAccounts}
              journal={journalEntries}
              summary={financialSummary}
              bankAccounts={bankAccounts}
              backendConnected={backendConnected}
              onRefreshAccounting={syncAccountingData}
              showToast={showToast}
            />
          )}

          {/* TAB 16: HR, STAFF & PAYROLL */}
          {activeTab === 'hr' && (
            <HrStaffModule
              staff={staff}
              payslips={payslips}
              onEmployeeCreated={(emp) => setStaff((prev) => [...prev, emp])}
              onEmployeeUpdated={(emp) =>
                setStaff((prev) => prev.map((item) => (item.id === emp.id ? emp : item)))
              }
              onEmployeeDeleted={(id) =>
                setStaff((prev) => prev.filter((item) => item.id !== id))
              }
              onRefreshHr={syncHrData}
              showToast={showToast}
            />
          )}

          {/* TAB 17: LOYALTY & REFERRALS */}
          {activeTab === 'loyalty' && (
            <GrowthLoyaltyModule
              members={loyaltyMembers}
              backendConnected={backendConnected}
              onRefresh={syncLoyaltyData}
              showToast={showToast}
            />
          )}

          {/* TAB 18: AI SALES ASSISTANT */}
          {activeTab === 'ai_sales' && (
            <AiSalesModule
              conversations={aiConversations}
              backendConnected={backendConnected}
              onRefresh={syncAiSalesData}
              showToast={showToast}
            />
          )}

          {/* TAB 19: RBAC & AUDIT SECURITY */}
          {activeTab === 'rbac' && (
            <RbacSecurityModule
              roles={roles}
              auditLogs={auditLogs}
              currentRole={activeRole}
              onChangeRole={(r) => setActiveRole(r)}
              staff={staff}
              backendConnected={backendConnected}
              onRefreshRbac={syncRbacData}
              showToast={showToast}
            />
          )}

          {/* TAB 20: RMA & NOTIFICATIONS */}
          {activeTab === 'rma' && (
            <RmaNotificationsModule
              rmaRecords={rmaRecords}
              devices={devicesImei}
              suppliers={suppliers}
              shippingAgents={shippingAgents}
              showToast={showToast}
            />
          )}
            </>
          )}
        </main>
      </div>

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#0c4a6e]/40 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-[0_24px_60px_-15px_rgba(2,132,199,0.3)] border border-sky-200/80 my-8 max-h-[92vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-center justify-between pb-4 border-b border-sky-100 mb-6">
              <div>
                <h3 className="text-xl font-bold text-[#0c4a6e] flex items-center gap-2">
                  <span>Edit Product:</span>
                  <span className="text-sky-600">{editingProduct.name}</span>
                </h3>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-[#0c4a6e] hover:bg-sky-50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex items-center gap-2 pb-4 mb-6 border-b border-sky-100 overflow-x-auto">
              {[
                { id: 'general', label: '1. General & Pricing' },
                { id: 'diagnostics', label: '2. Diagnostics & Specs' },
                { id: 'variants', label: '3. Storage & Colors' },
                { id: 'media', label: '4. Marketing & Media' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditModalTab(tab.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    editModalTab === tab.id
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'bg-sky-50/70 text-[#33506e] hover:bg-sky-100/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveEditProduct} className="space-y-5">
              {/* TAB 1: GENERAL & PRICING */}
              {editModalTab === 'general' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Product Title / Model Name</label>
                      <input
                        type="text"
                        required
                        value={editingProduct.name}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        placeholder="e.g. Galaxy S23 Ultra"
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1.5">
                          <Barcode className="w-4 h-4 text-sky-600" />
                          <span>Hardware Serial Number (SN)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const brandPrefix = (editingProduct.brand || 'RN').slice(0, 3).toUpperCase();
                            const code = Math.floor(10000 + Math.random() * 90000);
                            setEditingProduct({ ...editingProduct, serialNumber: `RN-SN-${brandPrefix}-${code}` });
                          }}
                          className="text-[11px] font-bold text-sky-600 hover:text-sky-800 underline cursor-pointer"
                        >
                          Regenerate SN
                        </button>
                      </label>
                      <input
                        type="text"
                        value={editingProduct.serialNumber || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, serialNumber: e.target.value })}
                        placeholder="e.g. RN-SN-SAM-88219"
                        className="w-full p-3 rounded-xl border border-sky-200/80 font-mono text-sm font-bold focus:outline-none focus:border-sky-500 bg-sky-50/50 text-[#0c4a6e]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#33506e] block mb-1">
                      Hero Tagline (Displays right below product title on storefront)
                    </label>
                    <input
                      type="text"
                      value={editingProduct.tagline || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, tagline: e.target.value })}
                      placeholder="e.g. A Dynamic AMOLED canvas with the S Pen included."
                      className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-medium focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Brand</label>
                      <input
                        type="text"
                        value={editingProduct.brand}
                        onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                        placeholder="e.g. Samsung, Apple, Google"
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Category</label>
                      <select
                        value={editingProduct.category}
                        onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      >
                        <option value="Phones">Phones</option>
                        <option value="Laptops">Laptops</option>
                        <option value="Tablets">Tablets</option>
                        <option value="Smartwatches">Smartwatches</option>
                        <option value="Audio">Audio</option>
                        <option value="Consoles">Consoles</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Device Form Factor (Kind)</label>
                      <select
                        value={editingProduct.kind}
                        onChange={(e) => setEditingProduct({ ...editingProduct, kind: e.target.value })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      >
                        <option value="phone">phone</option>
                        <option value="laptop">laptop</option>
                        <option value="tablet">tablet</option>
                        <option value="watch">watch</option>
                        <option value="audio">audio</option>
                        <option value="console">console</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Selling Price (BDT ৳)</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={editingProduct.price}
                        onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-bold text-[#0c4a6e] focus:outline-none focus:border-sky-500 bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Original Retail Price (BDT ৳)</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={editingProduct.retail}
                        onChange={(e) => setEditingProduct({ ...editingProduct, retail: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold text-[#64809c] focus:outline-none focus:border-sky-500 bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Stock Units</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={editingProduct.stock}
                        onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-bold focus:outline-none focus:border-sky-500 bg-white text-[#0c4a6e]"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">Set 0 for automatic Pre-order mode</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Warranty (Months)</label>
                      <input
                        type="number"
                        min={0}
                        max={36}
                        value={editingProduct.warranty || 12}
                        onChange={(e) => setEditingProduct({ ...editingProduct, warranty: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Release Year</label>
                      <input
                        type="number"
                        min={2018}
                        max={2030}
                        value={editingProduct.year || 2024}
                        onChange={(e) => setEditingProduct({ ...editingProduct, year: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Ribbon Badge</label>
                      <input
                        type="text"
                        value={editingProduct.badge || ''}
                        placeholder="e.g. Save 48%, Best Value, Hot Deal"
                        onChange={(e) => setEditingProduct({ ...editingProduct, badge: e.target.value })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 bg-sky-50/60 p-3 rounded-xl border border-sky-100">
                    <input
                      type="checkbox"
                      id="editIsPublishedCheck"
                      checked={editingProduct.isPublished !== false}
                      onChange={(e) => setEditingProduct({ ...editingProduct, isPublished: e.target.checked })}
                      className="w-4 h-4 rounded text-sky-600 accent-sky-600 cursor-pointer"
                    />
                    <label htmlFor="editIsPublishedCheck" className="text-xs font-bold text-[#1e3a5f] cursor-pointer">
                      Publish Device on Customer Web Storefront
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 2: DIAGNOSTICS & SPECS */}
              {editModalTab === 'diagnostics' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Processor / Chipset</label>
                      <input
                        type="text"
                        value={editingProduct.chip || ''}
                        placeholder="e.g. Snapdragon 8 Gen 2 Mobile Platform for Galaxy"
                        onChange={(e) => setEditingProduct({ ...editingProduct, chip: e.target.value })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-medium focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">
                        Battery Health (%) - Controls Circular SVG Diagnostic Gauge
                      </label>
                      <input
                        type="number"
                        min={50}
                        max={100}
                        value={editingProduct.batteryHealth || 95}
                        onChange={(e) => setEditingProduct({ ...editingProduct, batteryHealth: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-bold focus:outline-none focus:border-sky-500 bg-white text-emerald-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">CO2 Saved (kg)</label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.co2Saved || 68}
                        onChange={(e) => setEditingProduct({ ...editingProduct, co2Saved: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Customer Rating (out of 5)</label>
                      <input
                        type="number"
                        step="0.1"
                        min={1}
                        max={5}
                        value={editingProduct.rating || 4.8}
                        onChange={(e) => setEditingProduct({ ...editingProduct, rating: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Verified Reviews Count</label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.reviewsCount || 10}
                        onChange={(e) => setEditingProduct({ ...editingProduct, reviewsCount: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100 flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                    <p className="text-xs text-emerald-800 font-medium">
                      Storefront dynamically renders the circular battery gauge, CO2 impact badge, and verified reviews based on these metrics.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 3: VARIANTS: STORAGE, COLORS & CONDITION GRADES */}
              {editModalTab === 'variants' && (
                <div className="space-y-6">
                  {/* SECTION 1: CONDITION GRADE PRICING TIERS */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div>
                        <label className="text-xs font-bold text-[#0c4a6e] block">
                          Condition Grade Pricing Tiers
                        </label>
                        <p className="text-[11px] text-[#64809c]">
                          Set custom price adjustments (+/- ৳) for each physical condition tier
                        </p>
                      </div>
                      {/* Quick preset buttons */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { id: 'like-new', label: 'Like-New', add: 5000 },
                          { id: 'excellent', label: 'Excellent', add: 0 },
                          { id: 'good', label: 'Good', add: -4000 },
                          { id: 'fair', label: 'Fair', add: -8000 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              const existing = editingProduct.gradeTiers || [
                                { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
                                { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
                                { id: 'good', label: 'Good (Light wear)', add: -4000 },
                              ];
                              const filtered = existing.filter((g) => g.id !== preset.id && !g.label.toLowerCase().includes(preset.label.toLowerCase()));
                              const updated = [...filtered, { id: preset.id, label: `${preset.label} Grade`, add: preset.add }];
                              setEditingProduct({
                                ...editingProduct,
                                gradeTiers: updated,
                                grades: updated.map((g) => g.id || g.label.toLowerCase().replace(/\s+/g, '-')),
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition-colors"
                          >
                            + {preset.label} ({preset.add >= 0 ? `+৳${preset.add.toLocaleString('en-BD')}` : `-৳${Math.abs(preset.add).toLocaleString('en-BD')}`})
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Configured Condition Grade Tiers List */}
                    <div className="space-y-2 mb-3">
                      {(editingProduct.gradeTiers || [
                        { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
                        { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
                        { id: 'good', label: 'Good (Light wear)', add: -4000 },
                      ]).map((gt, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-xl bg-white border border-sky-100 shadow-xs text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-[#0c4a6e]">{gt.label}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                gt.add > 0
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : gt.add < 0
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-sky-50 text-sky-700 border border-sky-200'
                              }`}
                            >
                              {gt.add === 0
                                ? 'Base Price (৳0)'
                                : gt.add > 0
                                ? `+৳${gt.add.toLocaleString('en-BD')}`
                                : `-৳${Math.abs(gt.add).toLocaleString('en-BD')}`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const current = editingProduct.gradeTiers || [
                                { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
                                { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
                                { id: 'good', label: 'Good (Light wear)', add: -4000 },
                              ];
                              const updated = current.filter((_, i) => i !== idx);
                              setEditingProduct({
                                ...editingProduct,
                                gradeTiers: updated,
                                grades: updated.map((g) => g.id || g.label.toLowerCase().replace(/\s+/g, '-')),
                              });
                            }}
                            className="text-rose-500 hover:text-rose-700 font-bold px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Add Grade Tier Input Row */}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Condition label (e.g. Pristine, Good, Fair)"
                        value={editGradeLabel}
                        onChange={(e) => setEditGradeLabel(e.target.value)}
                        className="flex-1 p-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Price add/cut (+/- ৳)"
                        value={editGradeAdd || ''}
                        onChange={(e) => setEditGradeAdd(Number(e.target.value))}
                        className="w-36 p-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!editGradeLabel.trim()) return;
                          const current = editingProduct.gradeTiers || [
                            { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
                            { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
                            { id: 'good', label: 'Good (Light wear)', add: -4000 },
                          ];
                          const id = editGradeLabel.trim().toLowerCase().replace(/\s+/g, '-');
                          const updated = [
                            ...current,
                            { id, label: editGradeLabel.trim(), add: Number(editGradeAdd) || 0 },
                          ];
                          setEditingProduct({
                            ...editingProduct,
                            gradeTiers: updated,
                            grades: updated.map((g) => g.id || g.label.toLowerCase().replace(/\s+/g, '-')),
                          });
                          setEditGradeLabel('');
                          setEditGradeAdd(0);
                          showToast(`Added condition grade "${editGradeLabel.trim()}"`);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold hover:bg-sky-600 transition-colors whitespace-nowrap"
                      >
                        Add Grade Tier
                      </button>
                    </div>
                  </div>

                  {/* SECTION 2: COLOR FINISHES & CUSTOM COLOR CREATOR */}
                  <div className="pt-2 border-t border-sky-100">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <label className="text-xs font-bold text-[#0c4a6e] block">
                          Available Color Finishes
                        </label>
                        <p className="text-[11px] text-[#64809c]">
                          Select from standard palette or add custom color finishes below
                        </p>
                      </div>
                      <span className="text-xs font-bold text-sky-700">
                        {editingProduct.colors?.length || 0} active
                      </span>
                    </div>

                    {/* Color Chips Palette */}
                    <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 bg-slate-50/70 rounded-xl border border-sky-100 mb-3">
                      {[...ALL_TONES, ...customToneList, ...(editingProduct.customColors || [])]
                        .filter((t, i, arr) => arr.findIndex((x) => x.id === t.id) === i)
                        .map((tone) => {
                          const isChecked = editingProduct.colors?.includes(tone.id);
                          return (
                            <button
                              key={tone.id}
                              type="button"
                              onClick={() => {
                                const current = editingProduct.colors || [];
                                const updated = isChecked
                                  ? current.filter((x) => x !== tone.id)
                                  : [...current, tone.id];
                                setEditingProduct({ ...editingProduct, colors: updated });
                              }}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                                isChecked
                                  ? 'bg-[#0c4a6e] text-white border-[#0c4a6e] shadow-sm'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                              }`}
                            >
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/10 shadow-xs shrink-0"
                                style={{ backgroundColor: tone.bg }}
                              />
                              <span>{tone.label}</span>
                              {isChecked && <span className="text-[10px] ml-1">✓</span>}
                            </button>
                          );
                        })}
                    </div>

                    {/* Add Custom Color Input Box */}
                    <div className="p-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-bold text-[#0c4a6e] whitespace-nowrap">
                        + Add Custom Color:
                      </span>
                      <input
                        type="text"
                        placeholder="Color Name (e.g. Desert Titanium, Cosmic Orange)"
                        value={editCustomColorName}
                        onChange={(e) => setEditCustomColorName(e.target.value)}
                        className="flex-1 min-w-[180px] p-2 rounded-xl border border-sky-200 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <div className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-sky-200">
                        <input
                          type="color"
                          value={editCustomColorHex}
                          onChange={(e) => setEditCustomColorHex(e.target.value)}
                          className="w-5 h-5 rounded-full cursor-pointer border-0 bg-transparent p-0"
                          title="Click to pick custom color shade"
                        />
                        <input
                          type="text"
                          value={editCustomColorHex}
                          onChange={(e) => setEditCustomColorHex(e.target.value)}
                          placeholder="#6366f1"
                          className="w-18 text-xs font-mono font-bold text-slate-700 outline-none uppercase"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editCustomColorName.trim()) return;
                          const id = editCustomColorName.trim().toLowerCase().replace(/\s+/g, '-');
                          const newTone = {
                            id,
                            label: editCustomColorName.trim(),
                            bg: editCustomColorHex || '#6366f1',
                          };
                          setCustomToneList((prev) => [
                            ...prev.filter((t) => t.id !== id),
                            newTone,
                          ]);
                          const currentCustom = editingProduct.customColors || [];
                          const updatedCustom = [
                            ...currentCustom.filter((t) => t.id !== id),
                            newTone,
                          ];
                          const updatedColors = [
                            ...(editingProduct.colors || []).filter((c) => c !== id),
                            id,
                          ];
                          setEditingProduct({
                            ...editingProduct,
                            colors: updatedColors,
                            customColors: updatedCustom,
                          });
                          setEditCustomColorName('');
                          showToast(`Custom color "${newTone.label}" added & selected!`);
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-xs transition-colors whitespace-nowrap"
                      >
                        Add Color
                      </button>
                    </div>
                  </div>

                  {/* SECTION 3: STORAGE & RAM CONFIGURATIONS */}
                  <div className="pt-2 border-t border-sky-100">
                    <label className="text-xs font-bold text-[#33506e] block mb-2">
                      Storage & RAM Configuration Tiers
                    </label>
                    <div className="space-y-2 mb-3">
                      {(editingProduct.storages || []).map((st, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-xl bg-white border border-sky-100 shadow-xs text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-[#0c4a6e]">{st.label}</span>
                            {st.ram && <span className="text-slate-400">({st.ram} RAM)</span>}
                            <span className="text-sky-600 font-semibold">
                              {st.add === 0 ? 'Base Price' : `+৳${st.add.toLocaleString('en-BD')}`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = (editingProduct.storages || []).filter((_, i) => i !== idx);
                              setEditingProduct({ ...editingProduct, storages: updated });
                            }}
                            className="text-rose-500 hover:text-rose-700 font-bold px-2 py-1 rounded-lg hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Tier label (e.g. 512 GB / 12 GB RAM)"
                        value={editStorageLabel}
                        onChange={(e) => setEditStorageLabel(e.target.value)}
                        className="flex-1 p-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Price add (৳)"
                        value={editStorageAdd || ''}
                        onChange={(e) => setEditStorageAdd(Number(e.target.value))}
                        className="w-32 p-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!editStorageLabel.trim()) return;
                          const updated = [
                            ...(editingProduct.storages || []),
                            { label: editStorageLabel.trim(), add: Number(editStorageAdd) || 0 },
                          ];
                          setEditingProduct({ ...editingProduct, storages: updated });
                          setEditStorageLabel('');
                          setEditStorageAdd(0);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold hover:bg-sky-600"
                      >
                        Add Tier
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: MARKETING & MEDIA */}
              {editModalTab === 'media' && (
                <div className="space-y-4">
                  {/* Primary Featured Cover Photo */}
                  <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#0c4a6e] flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-sky-600" />
                        <span>Product Featured Image (Primary Cover)</span>
                      </label>
                      <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-sky-200 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setEditFeaturedUploadMode('upload')}
                          className={`px-3 py-1 rounded-lg transition-all ${
                            editFeaturedUploadMode === 'upload' ? 'bg-[#0c4a6e] text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          File Upload
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditFeaturedUploadMode('url')}
                          className={`px-3 py-1 rounded-lg transition-all ${
                            editFeaturedUploadMode === 'url' ? 'bg-[#0c4a6e] text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Image URL
                        </button>
                      </div>
                    </div>

                    {editFeaturedUploadMode === 'upload' ? (
                      <div>
                        {editingProduct.featuredImage ? (
                          <div className="flex items-center gap-4 p-3 bg-white rounded-2xl border border-sky-200">
                            <img
                              src={editingProduct.featuredImage}
                              alt="Featured Preview"
                              className="w-20 h-20 rounded-xl object-contain border border-sky-100 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 mb-1">
                                ★ Primary Cover Active
                              </span>
                              <div className="flex items-center gap-2 mt-2">
                                <label className="cursor-pointer text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50">
                                  Change Photo
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleEditFeaturedFileUpload}
                                    className="hidden"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => setEditingProduct({ ...editingProduct, featuredImage: '' })}
                                  className="text-xs font-bold px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-sky-200 hover:border-sky-400 bg-white rounded-2xl cursor-pointer transition-colors group">
                            <UploadCloud className="w-8 h-8 text-sky-400 group-hover:text-sky-600 transition-colors" />
                            <span className="text-xs font-bold text-[#0c4a6e] mt-2">Upload Device Photo</span>
                            <span className="text-[11px] text-slate-400">PNG, JPG, WebP supported</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleEditFeaturedFileUpload}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    ) : (
                      <div className="flex gap-3 items-center">
                        <div className="w-16 h-16 rounded-xl border border-sky-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                          {editingProduct.featuredImage ? (
                            <img
                              src={editingProduct.featuredImage}
                              alt="Cover"
                              className="w-full h-full object-contain p-1"
                            />
                          ) : (
                            <ImageIcon className="w-6 h-6 text-slate-300" />
                          )}
                        </div>
                        <input
                          type="text"
                          value={editingProduct.featuredImage || ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, featuredImage: e.target.value })}
                          placeholder="https://images.unsplash.com/..."
                          className="flex-1 p-3 rounded-xl border border-sky-200/80 text-xs font-medium focus:outline-none focus:border-sky-500 bg-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* Multi-Angle Gallery Images */}
                  <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#0c4a6e] flex items-center gap-2">
                        <Layers className="w-4 h-4 text-sky-600" />
                        <span>Multi-Angle Gallery Photos ({editingProduct.galleryImages?.length || 0})</span>
                      </label>
                      <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-sky-200 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setEditGalleryUploadMode('upload')}
                          className={`px-3 py-1 rounded-lg transition-all ${
                            editGalleryUploadMode === 'upload' ? 'bg-[#0c4a6e] text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Files
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditGalleryUploadMode('url')}
                          className={`px-3 py-1 rounded-lg transition-all ${
                            editGalleryUploadMode === 'url' ? 'bg-[#0c4a6e] text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          URL
                        </button>
                      </div>
                    </div>

                    {/* Gallery Thumbnails List */}
                    {editingProduct.galleryImages && editingProduct.galleryImages.length > 0 && (
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                        {editingProduct.galleryImages.map((imgUrl, i) => (
                          <div
                            key={i}
                            className="relative aspect-square rounded-xl border border-sky-200 bg-white overflow-hidden group shadow-xs"
                          >
                            <img src={imgUrl} alt={`Angle ${i + 1}`} className="w-full h-full object-contain p-1" />
                            <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 p-1">
                              <button
                                type="button"
                                onClick={() => setEditingProduct({ ...editingProduct, featuredImage: imgUrl })}
                                className="px-2 py-0.5 rounded-md bg-sky-500 text-white text-[10px] font-bold w-full"
                              >
                                Set Cover
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = (editingProduct.galleryImages || []).filter((_, idx) => idx !== i);
                                  setEditingProduct({ ...editingProduct, galleryImages: updated });
                                }}
                                className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold w-full"
                              >
                                Delete
                              </button>
                            </div>
                            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-mono text-white">
                              #{i + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {editGalleryUploadMode === 'upload' ? (
                      <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-sky-200 hover:border-sky-400 bg-white rounded-xl cursor-pointer transition-colors group">
                        <UploadCloud className="w-5 h-5 text-sky-500" />
                        <span className="text-xs font-bold text-[#0c4a6e]">Add Angles (Multi-Select Photos)</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleEditGalleryFilesUpload}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Paste image URL (https://...)"
                          value={editGalleryUrlInput}
                          onChange={(e) => setEditGalleryUrlInput(e.target.value)}
                          className="flex-1 p-2.5 rounded-xl border border-sky-200/80 text-xs font-medium focus:outline-none focus:border-sky-500 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!editGalleryUrlInput.trim()) return;
                            const updated = [...(editingProduct.galleryImages || []), editGalleryUrlInput.trim()];
                            setEditingProduct({ ...editingProduct, galleryImages: updated });
                            setEditGalleryUrlInput('');
                          }}
                          className="px-4 py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold hover:bg-sky-600"
                        >
                          Add URL
                        </button>
                      </div>
                    )}
                  </div>

                  {/* What's In The Box */}
                  <div>
                    <label className="text-xs font-bold text-[#33506e] block mb-1">
                      What's in the Box (Comma-separated items)
                    </label>
                    <input
                      type="text"
                      value={
                        Array.isArray(editingProduct.box)
                          ? editingProduct.box.join(', ')
                          : typeof editingProduct.box === 'string'
                          ? editingProduct.box
                          : ''
                      }
                      onChange={(e) => {
                        const items = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                        setEditingProduct({ ...editingProduct, box: items });
                      }}
                      placeholder="e.g. Samsung Galaxy S23 Ultra, Built-in S Pen, USB-C to USB-C Cable, SIM Ejector Pin, Reneoo 40-Point Certificate, 12-Month Warranty Card"
                      className="w-full p-3 rounded-xl border border-sky-200/80 text-xs font-medium focus:outline-none focus:border-sky-500 bg-white"
                    />
                  </div>

                  {/* Description / Overview */}
                  <div>
                    <label className="text-xs font-bold text-[#33506e] block mb-1">
                      Customer Description (Storefront Overview Tab)
                    </label>
                    <textarea
                      rows={3}
                      value={editingProduct.description || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                      placeholder="Detailed overview for the customer..."
                      className="w-full p-3 rounded-xl border border-sky-200/80 text-xs font-medium focus:outline-none focus:border-sky-500 bg-white"
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-sky-100 flex items-center justify-between">
                <span className="text-xs text-[#64809c] font-medium">
                  {backendConnected ? '🟢 Connected to Live PostgreSQL' : '🟡 Saving to Local State'}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="px-5 py-2.5 rounded-xl btn-futuristic-outline text-sm font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl btn-futuristic text-sm font-bold shadow-sm"
                  >
                    Save Changes to Database
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal with 4-Tab Certified Device Studio */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-[#0c4a6e]/40 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-[0_24px_60px_-15px_rgba(2,132,199,0.3)] border border-sky-200/80 my-8 max-h-[92vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-center justify-between pb-4 border-b border-sky-100 mb-6">
              <div>
                <h3 className="text-xl font-extrabold text-[#0c4a6e] flex items-center gap-2">
                  <Plus className="w-5 h-5 text-sky-600" />
                  <span>Add Certified Device to Catalog</span>
                </h3>
              </div>
              <button
                onClick={() => setShowAddProductModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-[#0c4a6e] hover:bg-sky-50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex items-center gap-2 pb-4 mb-6 border-b border-sky-100 overflow-x-auto">
              {[
                { id: 'general', label: '1. General & Pricing' },
                { id: 'diagnostics', label: '2. Diagnostics & Specs' },
                { id: 'variants', label: '3. Storage & Colors' },
                { id: 'media', label: '4. Marketing & Media' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAddModalTab(tab.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    addModalTab === tab.id
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'bg-sky-50/70 text-[#33506e] hover:bg-sky-100/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-5">
              {/* TAB 1: GENERAL & PRICING */}
              {addModalTab === 'general' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Product Title / Model Name *</label>
                      <input
                        type="text"
                        required
                        value={newProd.name}
                        onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                        placeholder="e.g. Galaxy S23 Ultra"
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1.5">
                          <Barcode className="w-4 h-4 text-sky-600" />
                          <span>Hardware Serial Number (SN) *</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const brandPrefix = (newProd.brand || 'RN').slice(0, 3).toUpperCase();
                            const code = Math.floor(10000 + Math.random() * 90000);
                            setNewProd({ ...newProd, serialNumber: `RN-SN-${brandPrefix}-${code}` });
                          }}
                          className="text-[11px] font-bold text-sky-600 hover:text-sky-800 underline cursor-pointer"
                        >
                          Regenerate SN
                        </button>
                      </label>
                      <input
                        type="text"
                        value={newProd.serialNumber || ''}
                        onChange={(e) => setNewProd({ ...newProd, serialNumber: e.target.value })}
                        placeholder="e.g. RN-SN-SAM-88219"
                        className="w-full p-3 rounded-xl border border-sky-200/80 font-mono text-sm font-bold focus:outline-none focus:border-sky-500 bg-sky-50/50 text-[#0c4a6e]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#33506e] block mb-1">
                      Hero Tagline (Displays right below product title on storefront)
                    </label>
                    <input
                      type="text"
                      value={newProd.tagline}
                      onChange={(e) => setNewProd({ ...newProd, tagline: e.target.value })}
                      placeholder="e.g. A Dynamic AMOLED canvas with the S Pen included."
                      className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-medium focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Brand</label>
                      <input
                        type="text"
                        value={newProd.brand}
                        onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                        placeholder="Samsung, Apple, Google"
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Category</label>
                      <select
                        value={newProd.category}
                        onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      >
                        <option value="Phones">Phones</option>
                        <option value="Laptops">Laptops</option>
                        <option value="Tablets">Tablets</option>
                        <option value="Smartwatches">Smartwatches</option>
                        <option value="Audio">Audio</option>
                        <option value="Consoles">Consoles</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Device Form Factor</label>
                      <select
                        value={newProd.kind}
                        onChange={(e) => setNewProd({ ...newProd, kind: e.target.value })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      >
                        <option value="phone">phone</option>
                        <option value="laptop">laptop</option>
                        <option value="tablet">tablet</option>
                        <option value="watch">watch</option>
                        <option value="audio">audio</option>
                        <option value="console">console</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Selling Price (BDT ৳) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={newProd.price}
                        onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-bold text-[#0c4a6e] focus:outline-none focus:border-sky-500 bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Original Retail Price (BDT ৳) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={newProd.retail}
                        onChange={(e) => setNewProd({ ...newProd, retail: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold text-[#64809c] focus:outline-none focus:border-sky-500 bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Stock Count</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={newProd.stock}
                        onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-bold focus:outline-none focus:border-sky-500 bg-white text-[#0c4a6e]"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">Set 0 for Pre-order mode</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Warranty (Months)</label>
                      <input
                        type="number"
                        min={0}
                        max={36}
                        value={newProd.warranty}
                        onChange={(e) => setNewProd({ ...newProd, warranty: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Release Year</label>
                      <input
                        type="number"
                        min={2018}
                        max={2030}
                        value={newProd.year}
                        onChange={(e) => setNewProd({ ...newProd, year: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Ribbon Badge</label>
                      <input
                        type="text"
                        value={newProd.badge}
                        placeholder="e.g. Save 50%, Hot Deal"
                        onChange={(e) => setNewProd({ ...newProd, badge: e.target.value })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 bg-sky-50/60 p-3 rounded-xl border border-sky-100">
                    <input
                      type="checkbox"
                      id="newIsPublishedCheck"
                      checked={newProd.isPublished !== false}
                      onChange={(e) => setNewProd({ ...newProd, isPublished: e.target.checked })}
                      className="w-4 h-4 rounded text-sky-600 accent-sky-600 cursor-pointer"
                    />
                    <label htmlFor="newIsPublishedCheck" className="text-xs font-bold text-[#1e3a5f] cursor-pointer">
                      Publish Device immediately on Customer Web Storefront
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 2: DIAGNOSTICS & SPECS */}
              {addModalTab === 'diagnostics' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Processor / Chipset Spec</label>
                      <input
                        type="text"
                        value={newProd.chip}
                        placeholder="e.g. Snapdragon 8 Gen 2 Mobile Platform"
                        onChange={(e) => setNewProd({ ...newProd, chip: e.target.value })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-medium focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">
                        Battery Health (%) - Controls Circular SVG Diagnostic Gauge
                      </label>
                      <input
                        type="number"
                        min={50}
                        max={100}
                        value={newProd.batteryHealth}
                        onChange={(e) => setNewProd({ ...newProd, batteryHealth: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-bold focus:outline-none focus:border-sky-500 bg-white text-emerald-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">CO2 Saved (kg)</label>
                      <input
                        type="number"
                        min={0}
                        value={newProd.co2Saved}
                        onChange={(e) => setNewProd({ ...newProd, co2Saved: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Customer Rating (out of 5)</label>
                      <input
                        type="number"
                        step="0.1"
                        min={1}
                        max={5}
                        value={newProd.rating}
                        onChange={(e) => setNewProd({ ...newProd, rating: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#33506e] block mb-1">Verified Reviews Count</label>
                      <input
                        type="number"
                        min={0}
                        value={newProd.reviewsCount}
                        onChange={(e) => setNewProd({ ...newProd, reviewsCount: Number(e.target.value) })}
                        className="w-full p-3 rounded-xl border border-sky-200/80 text-sm font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100 flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                    <p className="text-xs text-emerald-800 font-medium">
                      Storefront dynamically renders the circular battery gauge, CO2 impact badge, and verified reviews based on these metrics.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 3: VARIANTS: STORAGE, COLORS & CONDITION GRADES */}
              {addModalTab === 'variants' && (
                <div className="space-y-6">
                  {/* SECTION 1: CONDITION GRADE PRICING TIERS */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div>
                        <label className="text-xs font-bold text-[#0c4a6e] block">
                          Condition Grade Pricing Tiers
                        </label>
                        <p className="text-[11px] text-[#64809c]">
                          Set custom price adjustments (+/- ৳) for each physical condition tier
                        </p>
                      </div>
                      {/* Quick preset buttons */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { id: 'like-new', label: 'Like-New', add: 5000 },
                          { id: 'excellent', label: 'Excellent', add: 0 },
                          { id: 'good', label: 'Good', add: -4000 },
                          { id: 'fair', label: 'Fair', add: -8000 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              const existing = newProd.gradeTiers || [
                                { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
                                { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
                                { id: 'good', label: 'Good (Light wear)', add: -4000 },
                              ];
                              const filtered = existing.filter((g) => g.id !== preset.id && !g.label.toLowerCase().includes(preset.label.toLowerCase()));
                              const updated = [...filtered, { id: preset.id, label: `${preset.label} Grade`, add: preset.add }];
                              setNewProd({
                                ...newProd,
                                gradeTiers: updated,
                                grades: updated.map((g) => g.id || g.label.toLowerCase().replace(/\s+/g, '-')),
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition-colors"
                          >
                            + {preset.label} ({preset.add >= 0 ? `+৳${preset.add.toLocaleString('en-BD')}` : `-৳${Math.abs(preset.add).toLocaleString('en-BD')}`})
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Configured Condition Grade Tiers List */}
                    <div className="space-y-2 mb-3">
                      {(newProd.gradeTiers || [
                        { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
                        { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
                        { id: 'good', label: 'Good (Light wear)', add: -4000 },
                      ]).map((gt, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-xl bg-white border border-sky-100 shadow-xs text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-[#0c4a6e]">{gt.label}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                gt.add > 0
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : gt.add < 0
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-sky-50 text-sky-700 border border-sky-200'
                              }`}
                            >
                              {gt.add === 0
                                ? 'Base Price (৳0)'
                                : gt.add > 0
                                ? `+৳${gt.add.toLocaleString('en-BD')}`
                                : `-৳${Math.abs(gt.add).toLocaleString('en-BD')}`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const current = newProd.gradeTiers || [
                                { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
                                { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
                                { id: 'good', label: 'Good (Light wear)', add: -4000 },
                              ];
                              const updated = current.filter((_, i) => i !== idx);
                              setNewProd({
                                ...newProd,
                                gradeTiers: updated,
                                grades: updated.map((g) => g.id || g.label.toLowerCase().replace(/\s+/g, '-')),
                              });
                            }}
                            className="text-rose-500 hover:text-rose-700 font-bold px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Add Grade Tier Input Row */}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Condition label (e.g. Pristine, Good, Fair)"
                        value={newGradeLabel}
                        onChange={(e) => setNewGradeLabel(e.target.value)}
                        className="flex-1 p-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Price add/cut (+/- ৳)"
                        value={newGradeAdd || ''}
                        onChange={(e) => setNewGradeAdd(Number(e.target.value))}
                        className="w-36 p-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newGradeLabel.trim()) return;
                          const current = newProd.gradeTiers || [
                            { id: 'like-new', label: 'Like-New (Pristine)', add: 5000 },
                            { id: 'excellent', label: 'Excellent (Flawless)', add: 0 },
                            { id: 'good', label: 'Good (Light wear)', add: -4000 },
                          ];
                          const id = newGradeLabel.trim().toLowerCase().replace(/\s+/g, '-');
                          const updated = [
                            ...current,
                            { id, label: newGradeLabel.trim(), add: Number(newGradeAdd) || 0 },
                          ];
                          setNewProd({
                            ...newProd,
                            gradeTiers: updated,
                            grades: updated.map((g) => g.id || g.label.toLowerCase().replace(/\s+/g, '-')),
                          });
                          setNewGradeLabel('');
                          setNewGradeAdd(0);
                          showToast(`Added condition grade "${newGradeLabel.trim()}"`);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold hover:bg-sky-600 transition-colors whitespace-nowrap"
                      >
                        Add Grade Tier
                      </button>
                    </div>
                  </div>

                  {/* SECTION 2: COLOR FINISHES & CUSTOM COLOR CREATOR */}
                  <div className="pt-2 border-t border-sky-100">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <label className="text-xs font-bold text-[#0c4a6e] block">
                          Available Color Finishes
                        </label>
                        <p className="text-[11px] text-[#64809c]">
                          Select from standard palette or add custom color finishes below
                        </p>
                      </div>
                      <span className="text-xs font-bold text-sky-700">
                        {newProd.colors?.length || 0} active
                      </span>
                    </div>

                    {/* Color Chips Palette */}
                    <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 bg-slate-50/70 rounded-xl border border-sky-100 mb-3">
                      {[...ALL_TONES, ...customToneList, ...(newProd.customColors || [])]
                        .filter((t, i, arr) => arr.findIndex((x) => x.id === t.id) === i)
                        .map((tone) => {
                          const isChecked = newProd.colors?.includes(tone.id);
                          return (
                            <button
                              key={tone.id}
                              type="button"
                              onClick={() => {
                                const current = newProd.colors || [];
                                const updated = isChecked
                                  ? current.filter((x) => x !== tone.id)
                                  : [...current, tone.id];
                                setNewProd({ ...newProd, colors: updated });
                              }}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                                isChecked
                                  ? 'bg-[#0c4a6e] text-white border-[#0c4a6e] shadow-sm'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                              }`}
                            >
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/10 shadow-xs shrink-0"
                                style={{ backgroundColor: tone.bg }}
                              />
                              <span>{tone.label}</span>
                              {isChecked && <span className="text-[10px] ml-1">✓</span>}
                            </button>
                          );
                        })}
                    </div>

                    {/* Add Custom Color Input Box */}
                    <div className="p-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-bold text-[#0c4a6e] whitespace-nowrap">
                        + Add Custom Color:
                      </span>
                      <input
                        type="text"
                        placeholder="Color Name (e.g. Desert Titanium, Cosmic Orange)"
                        value={newCustomColorName}
                        onChange={(e) => setNewCustomColorName(e.target.value)}
                        className="flex-1 min-w-[180px] p-2 rounded-xl border border-sky-200 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <div className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-sky-200">
                        <input
                          type="color"
                          value={newCustomColorHex}
                          onChange={(e) => setNewCustomColorHex(e.target.value)}
                          className="w-5 h-5 rounded-full cursor-pointer border-0 bg-transparent p-0"
                          title="Click to pick custom color shade"
                        />
                        <input
                          type="text"
                          value={newCustomColorHex}
                          onChange={(e) => setNewCustomColorHex(e.target.value)}
                          placeholder="#6366f1"
                          className="w-18 text-xs font-mono font-bold text-slate-700 outline-none uppercase"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCustomColorName.trim()) return;
                          const id = newCustomColorName.trim().toLowerCase().replace(/\s+/g, '-');
                          const newTone = {
                            id,
                            label: newCustomColorName.trim(),
                            bg: newCustomColorHex || '#6366f1',
                          };
                          setCustomToneList((prev) => [
                            ...prev.filter((t) => t.id !== id),
                            newTone,
                          ]);
                          const currentCustom = newProd.customColors || [];
                          const updatedCustom = [
                            ...currentCustom.filter((t) => t.id !== id),
                            newTone,
                          ];
                          const updatedColors = [
                            ...(newProd.colors || []).filter((c) => c !== id),
                            id,
                          ];
                          setNewProd({
                            ...newProd,
                            colors: updatedColors,
                            customColors: updatedCustom,
                          });
                          setNewCustomColorName('');
                          showToast(`Added finish "${newTone.label}"!`);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#0c4a6e] text-white text-xs font-bold hover:bg-[#075985] transition-colors whitespace-nowrap shadow-xs"
                      >
                        + Add Color
                      </button>
                    </div>
                  </div>

                  {/* SECTION 3: STORAGE & RAM CONFIGURATIONS */}
                  <div className="pt-2 border-t border-sky-100">
                    <label className="text-xs font-bold text-[#0c4a6e] block mb-2">
                      Storage & RAM Configuration Tiers
                    </label>
                    <div className="space-y-2 mb-3">
                      {(newProd.storages || []).map((st, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-xl bg-white border border-sky-100 shadow-xs text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-[#0c4a6e]">{st.label}</span>
                            {st.ram && <span className="text-slate-400">({st.ram} RAM)</span>}
                            <span className="text-sky-600 font-semibold">
                              {st.add === 0 ? 'Base Price' : `+৳${st.add.toLocaleString('en-BD')}`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = (newProd.storages || []).filter((_, i) => i !== idx);
                              setNewProd({ ...newProd, storages: updated });
                            }}
                            className="text-rose-500 hover:text-rose-700 font-bold px-2 py-1 rounded-lg hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Tier label (e.g. 512 GB / 12 GB RAM)"
                        value={newStorageLabel}
                        onChange={(e) => setNewStorageLabel(e.target.value)}
                        className="flex-1 p-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Price add (৳)"
                        value={newStorageAdd || ''}
                        onChange={(e) => setNewStorageAdd(Number(e.target.value))}
                        className="w-32 p-2.5 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newStorageLabel.trim()) return;
                          const updated = [
                            ...(newProd.storages || []),
                            { label: newStorageLabel.trim(), add: Number(newStorageAdd) || 0 },
                          ];
                          setNewProd({ ...newProd, storages: updated });
                          setNewStorageLabel('');
                          setNewStorageAdd(0);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold hover:bg-sky-600"
                      >
                        Add Tier
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: MARKETING & MEDIA */}
              {addModalTab === 'media' && (
                <div className="space-y-4">
                  {/* Primary Featured Cover Photo */}
                  <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#0c4a6e] flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-sky-600" />
                        <span>Product Featured Image (Primary Cover)</span>
                      </label>
                      <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-sky-200 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setFeaturedUploadMode('upload')}
                          className={`px-3 py-1 rounded-lg transition-all ${
                            featuredUploadMode === 'upload' ? 'bg-[#0c4a6e] text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          File Upload
                        </button>
                        <button
                          type="button"
                          onClick={() => setFeaturedUploadMode('url')}
                          className={`px-3 py-1 rounded-lg transition-all ${
                            featuredUploadMode === 'url' ? 'bg-[#0c4a6e] text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Image URL
                        </button>
                      </div>
                    </div>

                    {featuredUploadMode === 'upload' ? (
                      <div>
                        {newProd.featuredImage ? (
                          <div className="flex items-center gap-4 p-3 bg-white rounded-2xl border border-sky-200">
                            <img
                              src={newProd.featuredImage}
                              alt="Featured Preview"
                              className="w-20 h-20 rounded-xl object-contain border border-sky-100 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 mb-1">
                                ★ Primary Cover Active
                              </span>
                              <div className="flex items-center gap-2 mt-2">
                                <label className="cursor-pointer text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50">
                                  Change Photo
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFeaturedFileUpload}
                                    className="hidden"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => setNewProd((prev) => ({ ...prev, featuredImage: '' }))}
                                  className="text-xs font-bold px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-sky-200 hover:border-sky-400 bg-white rounded-2xl cursor-pointer transition-colors group">
                            <UploadCloud className="w-8 h-8 text-sky-400 group-hover:text-sky-600 transition-colors" />
                            <span className="text-xs font-bold text-slate-700 mt-2">
                              Click to upload featured image or drag & drop
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, WEBP, or SVG up to 10MB</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleFeaturedFileUpload}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="url"
                          value={newProd.featuredImage}
                          onChange={(e) => setNewProd({ ...newProd, featuredImage: e.target.value })}
                          placeholder="https://example.com/images/galaxy-cover.jpg"
                          className="w-full px-4 py-2.5 rounded-xl border border-sky-200 bg-white text-xs focus:outline-none focus:border-sky-500 font-medium"
                        />
                        {newProd.featuredImage && (
                          <div className="flex items-center gap-3 p-2 bg-white rounded-xl border border-sky-200">
                            <img
                              src={newProd.featuredImage}
                              alt="Cover Preview"
                              className="w-14 h-14 rounded-lg object-contain"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80';
                              }}
                            />
                            <span className="text-xs text-slate-500 font-medium">Cover photo linked</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Multi-angle Gallery Images */}
                  <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#0c4a6e] flex items-center gap-2">
                        <Camera className="w-4 h-4 text-sky-600" />
                        <span>Multi-Angle Inspection Gallery ({newProd.galleryImages.length} attached)</span>
                      </label>
                      <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-sky-200 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setGalleryUploadMode('upload')}
                          className={`px-3 py-1 rounded-lg transition-all ${
                            galleryUploadMode === 'upload' ? 'bg-[#0c4a6e] text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Files
                        </button>
                        <button
                          type="button"
                          onClick={() => setGalleryUploadMode('url')}
                          className={`px-3 py-1 rounded-lg transition-all ${
                            galleryUploadMode === 'url' ? 'bg-[#0c4a6e] text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          URL
                        </button>
                      </div>
                    </div>

                    {/* Gallery Thumbnails */}
                    {newProd.galleryImages.length > 0 && (
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {newProd.galleryImages.map((imgUrl, i) => (
                          <div
                            key={i}
                            className="relative aspect-square rounded-xl border border-sky-200 bg-white overflow-hidden group"
                          >
                            <img src={imgUrl} alt={`Angle ${i + 1}`} className="w-full h-full object-contain p-1" />
                            <button
                              type="button"
                              onClick={() => removeGalleryImage(i)}
                              className="absolute inset-0 bg-rose-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity font-bold text-xs"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {galleryUploadMode === 'upload' ? (
                      <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-sky-200 hover:border-sky-400 bg-white rounded-xl cursor-pointer text-xs font-bold text-sky-700">
                        <UploadCloud className="w-4 h-4 text-sky-500" />
                        <span>Add Gallery Angle Files</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleGalleryFilesUpload}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={galleryUrlInput}
                          onChange={(e) => setGalleryUrlInput(e.target.value)}
                          placeholder="Paste image URL (Unsplash or direct CDN link)"
                          className="flex-1 px-3 py-2 rounded-xl border border-sky-200 text-xs font-medium focus:outline-none focus:border-sky-500 bg-white"
                        />
                        <button
                          type="button"
                          onClick={addGalleryImageFromUrl}
                          className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold hover:bg-sky-600"
                        >
                          Add URL
                        </button>
                      </div>
                    )}
                  </div>

                  {/* What's In The Box */}
                  <div>
                    <label className="text-xs font-bold text-[#33506e] block mb-1">
                      What's in the Box (Comma-separated items)
                    </label>
                    <input
                      type="text"
                      value={newProd.boxText}
                      onChange={(e) => setNewProd({ ...newProd, boxText: e.target.value })}
                      placeholder="e.g. Samsung Galaxy S23 Ultra, Built-in S Pen, USB-C to USB-C Cable, SIM Ejector Pin, Reneoo 40-Point Certificate, 12-Month Warranty Card"
                      className="w-full p-3 rounded-xl border border-sky-200/80 text-xs font-medium focus:outline-none focus:border-sky-500 bg-white"
                    />
                  </div>

                  {/* Customer Description / Overview */}
                  <div>
                    <label className="text-xs font-bold text-[#33506e] block mb-1">
                      Customer Description (Storefront Overview Tab)
                    </label>
                    <textarea
                      rows={3}
                      value={newProd.description}
                      onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                      placeholder="Certified authentic device thoroughly inspected and tested by Reneoo Lab..."
                      className="w-full p-3 rounded-xl border border-sky-200/80 text-xs font-medium focus:outline-none focus:border-sky-500 bg-white"
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-sky-100 flex items-center justify-between">
                <span className="text-xs text-[#64809c] font-medium">
                  {newProd.galleryImages.length} gallery angle(s) attached
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddProductModal(false)}
                    className="px-5 py-2.5 rounded-xl btn-futuristic-outline text-sm font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl btn-futuristic text-sm font-bold shadow-sm flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Publish Device to Catalog</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INTERACTIVE CUSTOMER BUYING & GALLERY INSPECTION MODAL */}
      {selectedProductForBuy && (
        <div className="fixed inset-0 z-50 bg-[#0c4a6e]/40 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-[0_24px_60px_-15px_rgba(2,132,199,0.3)] border border-sky-200/80 my-8 max-h-[92vh] overflow-y-auto scrollbar-thin">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-sky-100 mb-6">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-700 border border-emerald-500/25">
                  {selectedProductForBuy.badge || 'Certified Grade-A'}
                </span>
                <span className="text-xs text-[#64809c] font-medium">Interactive Customer Storefront View</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedProductForBuy;
                    setSelectedProductForBuy(null);
                    setEditingProduct({ ...target });
                    setEditModalTab('general');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-[#0c4a6e] text-xs font-bold transition-all shadow-2xs"
                  title="Open Product Studio Editor"
                >
                  <Edit3 className="w-3.5 h-3.5 text-sky-600" />
                  <span>Edit Product</span>
                </button>
                <button
                  onClick={() => setSelectedProductForBuy(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-[#0c4a6e] hover:bg-sky-50 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* LEFT COLUMN: INTERACTIVE GALLERY VIEWER */}
              <div className="lg:col-span-6 space-y-4">
                {/* Main Large Image */}
                <div className="relative w-full h-[320px] rounded-3xl overflow-hidden bg-sky-50 border border-sky-200/70 group">
                  <img
                    src={
                      selectedProductForBuy.galleryImages &&
                      selectedProductForBuy.galleryImages.length > activeGalleryPreviewIndex
                        ? selectedProductForBuy.galleryImages[activeGalleryPreviewIndex]
                        : selectedProductForBuy.featuredImage ||
                          'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80'
                    }
                    alt={selectedProductForBuy.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="bg-[#0c4a6e]/90 backdrop-blur-xs text-white text-xs font-bold px-3 py-1 rounded-full border border-sky-300/30">
                      Photo {activeGalleryPreviewIndex + 1} of{' '}
                      {(selectedProductForBuy.galleryImages?.length || 1)}
                    </span>
                  </div>
                  {selectedProductForBuy.batteryHealth && (
                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-xs text-[#0c4a6e] text-xs font-bold px-3 py-1 rounded-full shadow-xs flex items-center gap-1.5 border border-sky-100">
                      <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{selectedProductForBuy.batteryHealth}% Battery Health</span>
                    </div>
                  )}
                </div>

                {/* Interactive Thumbnails Row */}
                {selectedProductForBuy.galleryImages && selectedProductForBuy.galleryImages.length > 0 && (
                  <div>
                    <span className="text-xs font-bold text-[#64809c] uppercase tracking-wider block mb-2">
                      Click Angles to Inspect:
                    </span>
                    <div className="flex items-center gap-3 overflow-x-auto pb-2">
                      {selectedProductForBuy.galleryImages.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveGalleryPreviewIndex(idx)}
                          className={`relative w-16 h-16 rounded-2xl overflow-hidden border-2 shrink-0 transition-all ${
                            activeGalleryPreviewIndex === idx
                              ? 'border-[#0284c7] ring-2 ring-sky-200 scale-105'
                              : 'border-sky-200 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img src={img} alt={`Angle ${idx + 1}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reneoo Guarantee Pills */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-2xl bg-white/80 border border-sky-200/70 text-xs font-semibold text-[#1e3a5f] flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{selectedProductForBuy.warranty || 12}-Mo Reneoo Warranty</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/80 border border-sky-200/70 text-xs font-semibold text-[#1e3a5f] flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>🌱 {selectedProductForBuy.co2Saved || 70} kg CO₂ Saved</span>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: INTERACTIVE CONFIGURATION & INSTANT BUY */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#64809c] uppercase tracking-wider">
                    <span>{selectedProductForBuy.brand}</span>
                    <span>•</span>
                    <span>Released {selectedProductForBuy.year}</span>
                    <span>•</span>
                    <span>{selectedProductForBuy.category}</span>
                  </div>

                  <h2 className="text-2xl font-black text-[#0c4a6e] mt-1">
                    {selectedProductForBuy.name}
                  </h2>
                  <p className="text-xs text-[#64809c] font-semibold mt-1">
                    {selectedProductForBuy.chip || 'Certified Flagship Grade'}
                  </p>

                  {/* Hardware Serial Number (SN / Barcode) */}
                  <div className="mt-3 p-3 rounded-2xl bg-sky-50/80 border border-sky-200/90 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 font-mono min-w-0">
                      <Barcode className="w-4 h-4 text-sky-600 shrink-0" />
                      <span className="font-sans font-bold text-slate-500 shrink-0">SN / Barcode:</span>
                      <strong className="text-[#0c4a6e] truncate font-bold text-xs sm:text-sm">
                        {selectedProductForBuy.serialNumber || `RN-SN-${(selectedProductForBuy.brand || 'RN').slice(0, 3).toUpperCase()}-${selectedProductForBuy.id.slice(0, 4).toUpperCase()}`}
                      </strong>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>POS Ready</span>
                    </span>
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="mt-4 p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-baseline justify-between">
                    <div>
                      <div className="text-xs font-bold text-[#0369a1] uppercase tracking-wider">Selling Price</div>
                      <div className="text-3xl font-black text-[#0c4a6e] mt-0.5">
                        ৳
                        {(
                          selectedProductForBuy.price +
                          (selectedProductForBuy.storages?.find((s) => s.label === selectedVariantStorage)?.add || 0)
                        ).toLocaleString()}
                      </div>
                    </div>
                    {selectedProductForBuy.retail > selectedProductForBuy.price && (
                      <div className="text-right">
                        <div className="text-xs text-[#64809c] line-through">
                          ৳{selectedProductForBuy.retail?.toLocaleString()}
                        </div>
                        <span className="text-xs font-extrabold text-emerald-600">
                          Save ৳
                          {(
                            selectedProductForBuy.retail -
                            (selectedProductForBuy.price +
                              (selectedProductForBuy.storages?.find((s) => s.label === selectedVariantStorage)?.add || 0))
                          ).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Interactive Storage Options */}
                  {selectedProductForBuy.storages && selectedProductForBuy.storages.length > 0 && (
                    <div className="mt-4">
                      <label className="text-xs font-bold text-[#33506e] block mb-1.5 uppercase tracking-wider">
                        Select Storage Capacity:
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {selectedProductForBuy.storages.map((stg) => (
                          <button
                            key={stg.label}
                            type="button"
                            onClick={() => setSelectedVariantStorage(stg.label)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                              selectedVariantStorage === stg.label
                                ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white border-sky-600 shadow-xs'
                                : 'bg-white text-[#33506e] border-sky-200/80 hover:border-sky-400'
                            }`}
                          >
                            <span>{stg.label}</span>
                            {stg.add > 0 && (
                              <span className="ml-1 text-[11px] opacity-80">+৳{stg.add.toLocaleString()}</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Interactive Condition / Grade */}
                  <div className="mt-4">
                    <label className="text-xs font-bold text-[#33506e] block mb-1.5 uppercase tracking-wider">
                      Certified Condition Grade:
                    </label>
                    <div className="flex gap-2">
                      {['Like-New', 'Excellent', 'Good'].map((grade) => (
                        <button
                          key={grade}
                          type="button"
                          onClick={() => setSelectedConditionGrade(grade)}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                            selectedConditionGrade === grade
                              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white border-sky-600 shadow-xs'
                              : 'bg-white text-[#33506e] border-sky-200/80 hover:border-sky-400'
                          }`}
                        >
                          {grade}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Buyer Form */}
                  <form onSubmit={handleInteractiveBuy} className="mt-5 pt-4 border-t border-sky-100 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-[#64809c] uppercase block mb-1">Customer Name</label>
                        <input
                          type="text"
                          required
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-[#64809c] uppercase block mb-1">Phone Number</label>
                        <input
                          type="text"
                          required
                          value={buyerPhone}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-sky-200/80 text-xs font-semibold focus:outline-none focus:border-sky-500 bg-white text-[#1e3a5f]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-[#64809c] uppercase block mb-1">Payment Channel</label>
                      <select
                        value={buyerPaymentMethod}
                        onChange={(e) => setBuyerPaymentMethod(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-sky-200/80 text-xs font-semibold bg-white text-[#1e3a5f] focus:outline-none focus:border-sky-500"
                      >
                        <option value="bKash (Instant)">bKash (Instant Merchant Pay)</option>
                        <option value="Nagad">Nagad Direct Gateway</option>
                        <option value="Visa / Mastercard">Visa / Mastercard POS</option>
                        <option value="Cash on Delivery">Cash on Delivery (Dhaka Flagship)</option>
                      </select>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={selectedProductForBuy.stock <= 0}
                        className={`w-full py-3.5 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition-all ${
                          selectedProductForBuy.stock > 0
                            ? 'btn-futuristic'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <ShoppingCart className="w-4 h-4" />
                        <span>
                          {selectedProductForBuy.stock > 0
                            ? `Confirm Purchase & Buy (৳${(
                                selectedProductForBuy.price +
                                (selectedProductForBuy.storages?.find((s) => s.label === selectedVariantStorage)?.add || 0)
                              ).toLocaleString()})`
                            : 'Out of Stock'}
                        </span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER PROFILE & CRM DOSSIER MODAL */}
      {selectedCustomerForDetails && (
        <div className="fixed inset-0 z-50 bg-[#0c4a6e]/50 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-[32px] p-6 sm:p-10 max-w-5xl w-full shadow-[0_25px_70px_-15px_rgba(2,132,199,0.3)] border border-sky-100 my-6 max-h-[92vh] overflow-y-auto space-y-7 scrollbar-thin">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-5 border-b border-slate-100">
              <div className="flex items-center gap-4 sm:gap-5">
                {selectedCustomerForDetails.avatar ? (
                  <img
                    src={selectedCustomerForDetails.avatar}
                    alt={selectedCustomerForDetails.name}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-slate-200 shadow-sm shrink-0"
                  />
                ) : (
                  <div
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center font-bold text-2xl sm:text-3xl border shadow-sm shrink-0 ${
                      selectedCustomerForDetails.tier === 'VIP Platinum'
                        ? 'bg-purple-100/90 border-purple-300 text-purple-800'
                        : selectedCustomerForDetails.tier === 'Gold Member'
                        ? 'bg-amber-100/90 border-amber-300 text-amber-800'
                        : 'bg-sky-100/90 border-sky-300 text-sky-800'
                    }`}
                  >
                    {selectedCustomerForDetails.name.charAt(0)}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#0c4a6e] tracking-tight">
                      {selectedCustomerForDetails.name}
                    </h2>
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified Client</span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 mt-1.5 text-xs sm:text-sm text-slate-500 font-normal">
                    <span className="font-mono font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60">
                      {selectedCustomerForDetails.id}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-semibold uppercase tracking-wide border ${
                        selectedCustomerForDetails.tier === 'VIP Platinum'
                          ? 'bg-purple-50 text-purple-800 border-purple-200'
                          : selectedCustomerForDetails.tier === 'Gold Member'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-sky-50 text-sky-800 border-sky-200'
                      }`}
                    >
                      {selectedCustomerForDetails.tier}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500">Member since {selectedCustomerForDetails.memberSince}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCustomerForDetails(null)}
                className="p-2.5 rounded-2xl text-slate-400 hover:text-[#0c4a6e] hover:bg-slate-100 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Quick Action Contact Bar */}
            <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80">
              <a
                href={`tel:${selectedCustomerForDetails.phone}`}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-[#0c4a6e] hover:bg-sky-50 hover:border-sky-300 transition-all shadow-2xs"
              >
                <Phone className="w-4 h-4 text-sky-600" />
                <span>Call {selectedCustomerForDetails.phone}</span>
              </a>

              <a
                href={`https://wa.me/${selectedCustomerForDetails.phone.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600 text-xs sm:text-sm font-semibold shadow-2xs transition-all"
              >
                <MessageCircle className="w-4 h-4 text-white" />
                <span>Chat on WhatsApp</span>
              </a>

              <a
                href={`mailto:${selectedCustomerForDetails.email}`}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-[#0c4a6e] hover:bg-sky-50 hover:border-sky-300 transition-all shadow-2xs"
              >
                <Mail className="w-4 h-4 text-sky-600" />
                <span>Email {selectedCustomerForDetails.email}</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `${selectedCustomerForDetails.name} | ${selectedCustomerForDetails.phone} | ${selectedCustomerForDetails.address}`,
                  );
                  showToast('Copied client details to clipboard');
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-all ml-auto shadow-2xs"
              >
                <span>Copy Details</span>
              </button>
            </div>

            {/* 4 KPI Metrics (Refined font weight for eye pleasing readability) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-sky-100/90 shadow-xs hover:shadow-md transition-all">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block mb-1.5">Lifetime Value (LTV)</span>
                <span className="text-2xl sm:text-3xl font-bold text-[#0c4a6e] tracking-tight block">
                  ৳{selectedCustomerForDetails.totalSpent.toLocaleString()}
                </span>
              </div>
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-sky-100/90 shadow-xs hover:shadow-md transition-all">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block mb-1.5">Total Purchases</span>
                <span className="text-2xl sm:text-3xl font-bold text-[#0c4a6e] tracking-tight block">
                  {selectedCustomerForDetails.totalOrders} Orders
                </span>
              </div>
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-sky-100/90 shadow-xs hover:shadow-md transition-all">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block mb-1.5">Registered Devices</span>
                <span className="text-2xl sm:text-3xl font-bold text-[#0c4a6e] tracking-tight block">
                  {selectedCustomerForDetails.devicesOwned?.length || 1} Units
                </span>
              </div>
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-sky-100/90 shadow-xs hover:shadow-md transition-all">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block mb-1.5">Preferred Hub</span>
                <span className="text-lg sm:text-xl font-bold text-[#0c4a6e] tracking-tight truncate block">
                  {selectedCustomerForDetails.area || selectedCustomerForDetails.city} Hub
                </span>
              </div>
            </div>

            {/* Address & Preferences */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-sky-100/90 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-sm sm:text-base font-bold text-[#0c4a6e] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-600" />
                  <span>Primary Delivery Destination & Area</span>
                </span>
                <span className="text-xs sm:text-sm font-medium text-slate-500">
                  Payment Method:{' '}
                  <strong className="text-xs sm:text-sm font-semibold text-[#0c4a6e] bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100 ml-1">
                    {selectedCustomerForDetails.preferredPayment}
                  </strong>
                </span>
              </div>
              <div className="text-sm sm:text-base font-normal text-slate-700 bg-slate-50/90 p-4 sm:p-5 rounded-2xl border border-slate-200/80 leading-relaxed flex items-center gap-3">
                <MapPin className="w-5 h-5 text-sky-600 shrink-0 hidden sm:block" />
                <span>{selectedCustomerForDetails.address}</span>
              </div>
            </div>

            {/* Transaction & Order History Table */}
            {(() => {
              const customerOrdersList = (selectedCustomerForDetails.orders && selectedCustomerForDetails.orders.length > 0)
                ? selectedCustomerForDetails.orders
                : orders.filter((o) =>
                    (o.userId && o.userId === selectedCustomerForDetails.id) ||
                    (o.customerEmail && selectedCustomerForDetails.email && o.customerEmail.toLowerCase() === selectedCustomerForDetails.email.toLowerCase()) ||
                    (o.customerPhone && selectedCustomerForDetails.phone && selectedCustomerForDetails.phone !== '+880 1700 000000' && o.customerPhone.includes(selectedCustomerForDetails.phone.replace(/\D/g, '').slice(-8))) ||
                    (selectedCustomerForDetails.id.startsWith('usr_friend') && (o.id === 'RN-13369' || o.id === 'RN-25042'))
                  ).map((o) => ({
                    id: o.id,
                    date: o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '10/28/2026',
                    amount: o.total || 112000,
                    status: o.status || 'Processing',
                    payment: o.paymentMethod || 'bKash',
                    itemsSummary: (o.items || []).map((it: any) => `${it.name}${it.variant ? ` · ${it.variant}` : ''}`).join(', ') || 'iPhone 15 Pro · 128 GB',
                  }));

              return (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#0c4a6e] flex items-center gap-2">
                      <Package className="w-5 h-5 text-sky-600" />
                      <span>Transaction History & Order Archive</span>
                    </h3>
                    <span className="text-xs sm:text-sm font-semibold text-sky-700 bg-sky-50 px-3 py-1 rounded-xl border border-sky-100">
                      {customerOrdersList.length} Transactions Found
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-sky-100 bg-white shadow-xs">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="bg-sky-50/70 border-b border-sky-100 text-[#64809c] font-semibold uppercase text-xs tracking-wider">
                          <th className="py-3.5 px-4 sm:px-5">Order ID</th>
                          <th className="py-3.5 px-4 sm:px-5">Date</th>
                          <th className="py-3.5 px-4 sm:px-5">Purchased Devices</th>
                          <th className="py-3.5 px-4 sm:px-5">Amount</th>
                          <th className="py-3.5 px-4 sm:px-5">Payment</th>
                          <th className="py-3.5 px-4 sm:px-5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-100/60 text-[#1e3a5f]">
                        {customerOrdersList.map((ord) => (
                          <tr key={ord.id} className="hover:bg-sky-50/50 transition-colors">
                            <td className="py-4 px-4 sm:px-5 font-mono font-medium text-sm text-sky-700">{ord.id}</td>
                            <td className="py-4 px-4 sm:px-5 text-slate-500 text-xs sm:text-sm font-normal">{ord.date}</td>
                            <td className="py-4 px-4 sm:px-5 font-semibold text-sm sm:text-base text-[#0c4a6e]">{ord.itemsSummary}</td>
                            <td className="py-4 px-4 sm:px-5 font-bold text-sm sm:text-base text-[#0c4a6e]">
                              ৳{ord.amount.toLocaleString()}
                            </td>
                            <td className="py-4 px-4 sm:px-5 text-slate-600 text-xs sm:text-sm font-normal">{ord.payment}</td>
                            <td className="py-4 px-4 sm:px-5 text-right">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                  ord.status === 'Delivered'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : ord.status === 'Shipped'
                                    ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {ord.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* Devices Owned & Active Warranty Portfolio */}
            {(() => {
              const activeWarranties = computeCustomerWarranties(selectedCustomerForDetails, orders);
              if (activeWarranties.length === 0 && (!selectedCustomerForDetails.devicesOwned || selectedCustomerForDetails.devicesOwned.length === 0)) return null;

              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#0c4a6e] flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-600" />
                      <span>Hardware Portfolio & Active Lab Warranties</span>
                    </h3>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                      {activeWarranties.filter((w) => w.status === 'active' || w.status === 'expiring_soon').length} Active Coverage Plans
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {activeWarranties.map((warr) => {
                      const totalDays = warr.warrantyMonths * 30;
                      const progressPct = Math.max(0, Math.min(100, Math.round((warr.daysRemaining / totalDays) * 100)));
                      const isExpiringSoon = warr.status === 'expiring_soon';
                      const isExpired = warr.status === 'expired';

                      return (
                        <div
                          key={warr.id}
                          className="p-5 rounded-2xl bg-white border border-sky-100 shadow-2xs hover:shadow-xs flex flex-col justify-between gap-4 transition-all"
                        >
                          {/* Card Header: Device info + Remaining pill */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284c7] to-[#0c4a6e] text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                                <Smartphone className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-base font-bold text-[#0c4a6e] truncate">{warr.deviceName}</h4>
                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                  {warr.variant} · <span className="font-semibold text-emerald-700">{warr.grade}</span>
                                </p>
                              </div>
                            </div>

                            {/* Remaining Days & Status Pill */}
                            <div className="shrink-0 text-right">
                              {isExpired ? (
                                <span className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-rose-500" />
                                  <span>Expired</span>
                                </span>
                              ) : isExpiringSoon ? (
                                <span className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-amber-50 text-amber-800 border border-amber-300 inline-flex items-center gap-1.5 shadow-2xs">
                                  <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                                  <span>{warr.daysRemaining}d {warr.hoursRemaining || 0}h Left</span>
                                </span>
                              ) : (
                                <span className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-300 inline-flex items-center gap-1.5 shadow-2xs">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                  <span>{warr.daysRemaining} Days Left</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 4 Mini Telemetry Metrics */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-sky-50/50 p-3 rounded-xl border border-sky-100/70">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-400 block">Coverage</span>
                              <span className="font-bold text-[#0c4a6e] truncate block">
                                {warr.isCarePlus ? 'Care+ 24 Mo' : `${warr.warrantyMonths} Mo Lab`}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-400 block">Purchased</span>
                              <span className="font-semibold text-slate-700 truncate block">{warr.purchaseDate}</span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-400 block">Expires</span>
                              <span className="font-semibold text-slate-700 truncate block">{warr.expiryDate}</span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-400 block">Remaining</span>
                              <span className={`font-extrabold truncate block ${isExpired ? 'text-rose-600' : isExpiringSoon ? 'text-amber-600' : 'text-emerald-700'}`}>
                                {isExpired ? '0 Days' : `${warr.daysRemaining} Days`}
                              </span>
                            </div>
                          </div>

                          {/* Visual Progress Bar */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                              <span>Coverage Duration ({totalDays} Days)</span>
                              <span className={isExpired ? 'text-rose-600' : 'text-[#0284c7]'}>{progressPct}% Remaining</span>
                            </div>
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
                              <div
                                className={`h-full rounded-full transition-all duration-1000 ${
                                  isExpired
                                    ? 'bg-rose-400'
                                    : isExpiringSoon
                                    ? 'bg-gradient-to-r from-amber-400 to-amber-500'
                                    : 'bg-gradient-to-r from-[#0284c7] via-sky-500 to-emerald-500'
                                }`}
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                              <span>Order: #{warr.orderId}</span>
                              <span>Valid Until {warr.expiryDate}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Internal CRM Staff Notes */}
            {selectedCustomerForDetails.notes && (
              <div className="p-5 sm:p-6 rounded-2xl bg-amber-50/80 border border-amber-200/80 shadow-xs space-y-2.5">
                <div className="text-sm font-bold text-amber-900 flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-700" />
                  <span>Internal Staff Notes & Special Customer Instructions</span>
                </div>
                <div className="text-sm text-amber-900/80 font-normal leading-relaxed bg-white/70 p-4 rounded-xl border border-amber-200/60">
                  {selectedCustomerForDetails.notes}
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="pt-5 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs sm:text-sm text-slate-400 font-medium">
                Reneoo Cyber CRM Intelligence Protocol v2.4
              </span>
              <button
                type="button"
                onClick={() => setSelectedCustomerForDetails(null)}
                className="px-6 py-2.5 rounded-xl bg-[#0c4a6e] text-white text-sm font-semibold hover:bg-[#075985] shadow-xs hover:shadow-md transition-all"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER & PAYMENT FULL DETAILS MODAL */}
      {selectedOrderForDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-sky-100 overflow-hidden my-6 animate-pop max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-sky-100 bg-gradient-to-r from-sky-50/80 via-white to-sky-50/40 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/25">
                  <Receipt className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-extrabold text-[#0c4a6e]">
                      Order #{selectedOrderForDetails.id}
                    </h2>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(selectedOrderForDetails.id, selectedOrderForDetails.id)}
                      className="p-1 text-slate-400 hover:text-sky-600 transition-colors"
                      title="Copy Order ID"
                    >
                      {copiedOrderId === selectedOrderForDetails.id ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <span
                      className={`px-3 py-0.5 rounded-full text-xs font-bold ${
                        selectedOrderForDetails.status === 'Delivered'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : selectedOrderForDetails.status === 'Pre-order'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : selectedOrderForDetails.status === 'Shipped'
                          ? 'bg-sky-50 text-sky-700 border border-sky-200'
                          : selectedOrderForDetails.status === 'Cancelled'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {selectedOrderForDetails.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#64809c] mt-0.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      Placed on{' '}
                      {new Date(selectedOrderForDetails.createdAt || Date.now()).toLocaleDateString('en-US', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printOrderReceipt(selectedOrderForDetails)}
                  className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0c4a6e] hover:bg-sky-50 flex items-center gap-1.5 transition-colors shadow-2xs"
                  title="Print Invoice / Packing Slip"
                >
                  <Printer className="w-3.5 h-3.5 text-sky-600" />
                  <span className="hidden sm:inline">Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrderForDetails(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-[#0c4a6e] hover:bg-sky-50 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-6 space-y-6 overflow-y-auto">
              {/* Top Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 via-white to-sky-50/50 border border-sky-200/70">
                  <span className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider block">
                    Total Amount
                  </span>
                  <span className="text-xl font-black text-[#0c4a6e] mt-1 block">
                    ৳{selectedOrderForDetails.total?.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-600 mt-0.5 block">
                    {selectedOrderForDetails.paymentStatus === 'Paid' ? '✓ Fully Paid' : 'Pending Payment'}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 via-white to-sky-50/50 border border-sky-200/70">
                  <span className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider block">
                    Payment Channel
                  </span>
                  <span className="text-base font-extrabold text-[#0c4a6e] mt-1 block">
                    {selectedOrderForDetails.paymentMethod || 'bKash'}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block truncate">
                    Ref: {selectedOrderForDetails.transactionId || `TRX-${selectedOrderForDetails.id}`}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 via-white to-sky-50/50 border border-sky-200/70">
                  <span className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider block">
                    Order Classification
                  </span>
                  <span className="text-sm font-extrabold text-[#0c4a6e] mt-1 block">
                    {selectedOrderForDetails.isPreorder ? 'Pre-Order Booking' : 'Direct Dispatch'}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    {selectedOrderForDetails.isPreorder
                      ? `Deposit: ৳${(selectedOrderForDetails.depositAmount || 15000).toLocaleString()}`
                      : 'Immediate fulfillment'}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 via-white to-sky-50/50 border border-sky-200/70">
                  <span className="text-[11px] font-bold text-[#64809c] uppercase tracking-wider block">
                    Fulfillment Status
                  </span>
                  <div className="mt-1">
                    <select
                      value={selectedOrderForDetails.status}
                      onChange={(e) => handleOrderStatus(selectedOrderForDetails.id, e.target.value as any)}
                      className="w-full px-2.5 py-1 rounded-xl border border-sky-300 text-xs font-bold text-[#0c4a6e] bg-white shadow-2xs focus:outline-none focus:ring-2 focus:ring-sky-400"
                    >
                      <option value="Pre-order">Pre-order</option>
                      <option value="Processing">Processing</option>
                      <option value="Packed">Packed</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  <span className="text-[10px] text-[#64809c] mt-1 block">Live state updated</span>
                </div>
              </div>

              {/* Items Breakdown Table */}
              <div className="rounded-2xl border border-sky-200/80 overflow-hidden bg-white shadow-xs">
                <div className="bg-sky-50/80 px-4 py-3 border-b border-sky-200/70 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-sky-600" />
                    <h3 className="text-xs font-extrabold text-[#0c4a6e] uppercase tracking-wider">
                      Ordered Products & Certified Hardware
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-[#64809c]">
                    {getOrderItemsData(selectedOrderForDetails).length} Item(s)
                  </span>
                </div>
                <div className="divide-y divide-sky-100">
                  {getOrderItemsData(selectedOrderForDetails).map((it, idx) => (
                    <div key={idx} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-sky-50/30 transition-colors">
                      <div className="flex items-center gap-3.5">
                        <div className="w-16 h-16 rounded-2xl bg-white border border-sky-200/80 p-1.5 shrink-0 overflow-hidden shadow-2xs flex items-center justify-center">
                          <img
                            src={it.image}
                            alt={it.name}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=200&q=80';
                            }}
                          />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-[#0c4a6e] text-sm">
                            {it.name}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            {it.variant && (
                              <span className="px-2 py-0.5 rounded-md bg-sky-100/70 text-[#0369a1] text-xs font-bold border border-sky-200/60">
                                {it.variant}
                              </span>
                            )}
                            {it.grade && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100/70 text-emerald-800 text-xs font-semibold capitalize border border-emerald-200/60">
                                Grade: {it.grade}
                              </span>
                            )}
                            {it.tone && (
                              <span className="text-xs text-slate-500 capitalize">
                                Tone: <strong>{it.tone}</strong>
                              </span>
                            )}
                            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              {it.warrantyMonths || 12}-Mo Warranty
                            </span>
                            <span className="text-xs text-sky-600 font-semibold">
                              🌱 {it.co2Saved || 70} kg CO₂ Saved
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <span className="text-xs text-slate-400 block font-medium">
                          ৳{it.unitPrice.toLocaleString()} × {it.quantity}
                        </span>
                        <span className="text-base font-black text-[#0c4a6e] block mt-0.5">
                          ৳{(it.unitPrice * it.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Two Column Grid: Customer / Delivery & Payment Ledger */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Column 1: Customer Profile & Delivery Address */}
                <div className="p-5 rounded-2xl bg-sky-50/50 border border-sky-200/70 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#0c4a6e] uppercase tracking-wider">
                    <User className="w-4 h-4 text-sky-600" />
                    <span>Customer & Delivery Details</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center py-1 border-b border-sky-100">
                      <span className="text-[#64809c] font-medium">Customer Name:</span>
                      <strong className="text-[#0c4a6e] text-sm">{selectedOrderForDetails.customerName}</strong>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-sky-100">
                      <span className="text-[#64809c] font-medium">Phone Number:</span>
                      <div className="flex items-center gap-2">
                        <strong className="text-[#0c4a6e]">{selectedOrderForDetails.customerPhone}</strong>
                        <a
                          href={`tel:${selectedOrderForDetails.customerPhone}`}
                          className="p-1 rounded-lg bg-sky-100 text-sky-700 hover:bg-sky-200"
                          title="Call Customer"
                        >
                          <Phone className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-sky-100">
                      <span className="text-[#64809c] font-medium">Email Address:</span>
                      <span className="text-slate-700 font-medium">
                        {selectedOrderForDetails.customerEmail || selectedOrderForDetails.shippingAddress?.email || 'N/A'}
                      </span>
                    </div>
                    <div className="py-2 border-b border-sky-100">
                      <span className="text-[#64809c] font-medium block mb-1">Delivery Destination:</span>
                      <div className="p-3 rounded-xl bg-white border border-sky-200/80 text-slate-700 space-y-1">
                        <p className="font-bold text-[#0c4a6e] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-500" />
                          <span>{selectedOrderForDetails.shippingAddress?.name || selectedOrderForDetails.customerName}</span>
                        </p>
                        <p>{selectedOrderForDetails.shippingAddress?.line1 || 'Gulshan Road 11'}</p>
                        <p className="text-slate-500">
                          {selectedOrderForDetails.shippingAddress?.area || 'Gulshan 2'}, {selectedOrderForDetails.shippingAddress?.city || 'Dhaka'}
                        </p>
                      </div>
                    </div>
                    {selectedOrderForDetails.note && (
                      <div className="pt-1">
                        <span className="text-[#64809c] font-medium block mb-1">Customer / Courier Note:</span>
                        <p className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 text-amber-900 text-xs font-medium">
                          {selectedOrderForDetails.note}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Column 2: Payment & Financial Settlement */}
                <div className="p-5 rounded-2xl bg-sky-50/50 border border-sky-200/70 space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#0c4a6e] uppercase tracking-wider mb-4">
                      <CreditCard className="w-4 h-4 text-sky-600" />
                      <span>Payment Settlement & Ledger</span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between items-center py-1 border-b border-sky-100">
                        <span className="text-[#64809c] font-medium">Payment Method:</span>
                        <span className="font-bold text-[#0c4a6e] bg-sky-100/60 px-2 py-0.5 rounded-md border border-sky-200/60">
                          {selectedOrderForDetails.paymentMethod || 'bKash'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-b border-sky-100">
                        <span className="text-[#64809c] font-medium">Payment Status:</span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded-md text-[11px] ${
                            selectedOrderForDetails.paymentStatus === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          {selectedOrderForDetails.paymentStatus}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-b border-sky-100">
                        <span className="text-[#64809c] font-medium">Transaction ID:</span>
                        <div className="flex items-center gap-1 font-mono text-slate-700">
                          <span>{selectedOrderForDetails.transactionId || `TRX-${selectedOrderForDetails.id}`}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(selectedOrderForDetails.transactionId || `TRX-${selectedOrderForDetails.id}`, 'TxID')}
                            className="p-0.5 text-slate-400 hover:text-sky-600 cursor-pointer"
                            title="Copy Transaction ID"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between items-center py-1 border-b border-sky-100">
                        <span className="text-[#64809c] font-medium">Items Subtotal:</span>
                        <span className="font-semibold text-slate-700">৳{selectedOrderForDetails.subtotal?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-b border-sky-100">
                        <span className="text-[#64809c] font-medium">Express Courier Delivery:</span>
                        <span className="font-semibold text-emerald-600">
                          {selectedOrderForDetails.deliveryFee === 0 ? 'FREE' : `৳${selectedOrderForDetails.deliveryFee?.toLocaleString()}`}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-2 bg-white px-3 rounded-xl border border-sky-200/80">
                        <span className="font-bold text-[#0c4a6e] text-sm">Total Order Payable:</span>
                        <span className="font-black text-[#0c4a6e] text-lg">
                          ৳{selectedOrderForDetails.total?.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {selectedOrderForDetails.isPreorder && (
                      <div className="mt-4 p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs space-y-1.5">
                        <div className="flex justify-between text-purple-900 font-bold">
                          <span>Advance Deposit Collected:</span>
                          <span>৳{(selectedOrderForDetails.depositAmount || 15000).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-slate-700 font-semibold">
                          <span>Remaining Balance on Handover:</span>
                          <span>৳{(selectedOrderForDetails.total - (selectedOrderForDetails.depositAmount || 15000)).toLocaleString()}</span>
                        </div>
                        <div className="text-[11px] text-purple-700 pt-1 border-t border-purple-200/60">
                          Expected fulfillment: {selectedOrderForDetails.expectedDate || 'Within 5-7 business days'}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <a
                      href={`https://wa.me/${selectedOrderForDetails.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Hello ${selectedOrderForDetails.customerName}, this is Reneoo Certified Tech. Regarding your Order #${selectedOrderForDetails.id} for ৳${selectedOrderForDetails.total?.toLocaleString()} (Status: ${selectedOrderForDetails.status}). How may we assist you today?`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm shadow-emerald-600/20"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Chat with Customer on WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Courier Logistics & Doorstep Fulfillment Section */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-sky-50 via-white to-sky-50/70 border border-sky-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-[#0c4a6e] uppercase tracking-wider">
                        Courier Logistics & Doorstep Fulfillment
                      </h3>
                      <span className="text-[11px] text-[#64809c]">
                        Integrated with Steadfast, Pathao, RedX, Paperfly & In-House VIP fleet
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedOrderForDetails.courierName ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setCourierWaybillOrderId(selectedOrderForDetails.id)}
                          className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0c4a6e] hover:bg-sky-50 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-sky-600" />
                          <span>4x6" Waybill</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCourierTrackingOrderId(selectedOrderForDetails.id)}
                          className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0c4a6e] hover:bg-sky-50 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5 text-sky-600" />
                          <span>Live Tracking</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCourierDispatchOrder(selectedOrderForDetails)}
                          className="px-3 py-1.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                        >
                          Re-dispatch
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleQuickOneClickDispatch(selectedOrderForDetails)}
                          disabled={isQuickDispatchingId === selectedOrderForDetails.id}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/25 cursor-pointer disabled:opacity-50"
                        >
                          {isQuickDispatchingId === selectedOrderForDetails.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                          )}
                          <span>1-Click Dispatch ({courierSettings.defaultProvider})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCourierDispatchOrder(selectedOrderForDetails)}
                          className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0c4a6e] hover:bg-sky-50 transition-colors shadow-2xs cursor-pointer"
                        >
                          Custom Courier
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-sky-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Assigned Partner</span>
                    <span className="font-extrabold text-[#0c4a6e] text-sm block mt-0.5">
                      {selectedOrderForDetails.courierName || 'Unassigned'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-sky-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Consignment Tracking</span>
                    <span className="font-mono font-bold text-[#0284c7] text-xs block mt-0.5">
                      {selectedOrderForDetails.trackingNumber || 'Pending Dispatch'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-sky-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Target COD Remittance</span>
                    <span className="font-bold text-slate-800 text-xs block mt-0.5">
                      {selectedOrderForDetails.paymentStatus === 'Paid'
                        ? '৳0 (Prepaid Order)'
                        : `৳${(selectedOrderForDetails.codCollectedBDT || selectedOrderForDetails.total)?.toLocaleString()}`}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-sky-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Fulfillment Hub</span>
                    <span className="font-semibold text-slate-700 text-xs block mt-0.5 truncate">
                      {courierSettings.pickupHub}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-sky-100 bg-sky-50/50 flex items-center justify-between shrink-0">
              <span className="text-xs text-[#64809c] font-medium hidden sm:inline">
                Reneoo Certified Hardware Protocol • Order #{selectedOrderForDetails.id}
              </span>
              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={() => printOrderReceipt(selectedOrderForDetails)}
                  className="px-4 py-2 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0c4a6e] hover:bg-sky-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-sky-600" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrderForDetails(null)}
                  className="px-5 py-2 rounded-xl bg-[#0c4a6e] hover:bg-[#0369a1] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COURIER DISPATCH MODAL */}
      {courierDispatchOrder && (
        <CourierDispatchModal
          order={courierDispatchOrder}
          defaultProvider={courierSettings.defaultProvider}
          pickupHub={courierSettings.pickupHub}
          onClose={() => setCourierDispatchOrder(null)}
          onSuccess={(updated, consignment) => {
            setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)));
            if (selectedOrderForDetails && selectedOrderForDetails.id === updated.id) {
              setSelectedOrderForDetails((prev) => (prev ? { ...prev, ...updated } : null));
            }
            setCourierDispatchOrder(null);
            showToast(`✓ Order #${updated.id} dispatched via ${updated.courierName}! Tracking: ${consignment?.trackingNumber}`);
          }}
        />
      )}

      {/* COURIER WAYBILL PRINTABLE MODAL */}
      {courierWaybillOrderId && (
        <CourierWaybillModal
          orderId={courierWaybillOrderId}
          onClose={() => setCourierWaybillOrderId(null)}
        />
      )}

      {/* COURIER TRACKING MODAL */}
      {courierTrackingOrderId && (
        <CourierTrackingModal
          orderId={courierTrackingOrderId}
          onClose={() => setCourierTrackingOrderId(null)}
        />
      )}

      {/* COURIER SETTINGS MODAL */}
      {showCourierSettingsModal && (
        <CourierSettingsModal
          onClose={() => setShowCourierSettingsModal(false)}
          onSaved={(newSettings) => {
            setCourierSettings(newSettings);
            showToast('✓ Courier preferences updated');
          }}
        />
      )}

      {/* COURIER LOGISTICS & PERFORMANCE REPORT MODAL */}
      {showCourierReportModal && (
        <CourierReportModal
          isOpen={showCourierReportModal}
          onClose={() => setShowCourierReportModal(false)}
          onTrackOrder={(id) => setCourierTrackingOrderId(id)}
          onPrintWaybill={(id) => setCourierWaybillOrderId(id)}
          showToast={showToast}
        />
      )}
    </div>
  );
}
