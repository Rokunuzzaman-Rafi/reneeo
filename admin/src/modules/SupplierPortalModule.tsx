import React, { useState, useEffect } from 'react';
import {
  Package,
  Truck,
  Plus,
  RefreshCw,
  Copy,
  Check,
  Send,
  MapPin,
  Globe,
  LogOut,
  Upload,
  Search,
  CheckCircle2,
  Clock,
  Plane,
  X,
  Smartphone,
  Image as ImageIcon,
  PlusCircle,
  Pencil,
  Trash2,
  AlertTriangle,
  ShieldCheck,
  Lock,
  ArrowRight,
  ExternalLink,
  FileText,
  CheckCheck,
  Key,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import { Supplier } from '../types';
import { AdminApi } from '../api';
import {
  isPartnerAuthenticated,
  setPartnerAuthenticated,
  verifyPartnerPassword,
  generateUniquePartnerPassword,
  setPartnerPassword,
} from '../utils/partnerAuth';

const DEFAULT_SHIPPING_AGENTS = [
  {
    id: 'agent_skyline',
    name: 'Skyline Express Freight & Customs Clearing Ltd',
    code: 'AGT-SKYLINE',
    clearingPort: 'Dhaka Airport Cargo (DAC)',
    contactPerson: 'Md. Nazrul Islam (Customs Clearing C&F Lead)',
    phone: '+880 1711 667788',
    email: 'customs@skylinebd.com',
  },
  {
    id: 'agent_fastwing',
    name: 'FastWing Express Logistics BD',
    code: 'AGT-FASTWING',
    clearingPort: 'Dhaka Airport Cargo (DAC)',
    contactPerson: 'Kamal Hossain (Air Freight Manager)',
    phone: '+880 1711 908877',
    email: 'ops@fastwingbd.com',
  },
  {
    id: 'agent_bengal',
    name: 'Bengal Cargo & Clearing Agency',
    code: 'AGT-BENGAL',
    clearingPort: 'Chattogram Sea Port (CTG)',
    contactPerson: 'Rafiqul Islam (Customs Agent)',
    phone: '+880 1819 334455',
    email: 'customs@bengalcargo.com.bd',
  },
];

const PRESET_PRODUCT_IMAGES = [
  {
    name: 'iPhone 15 Pro Max',
    image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80',
    model: 'iPhone 15 Pro Max',
    brand: 'Apple',
    color: 'Natural Titanium',
  },
  {
    name: 'iPhone 14 Pro Max',
    image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=400&q=80',
    model: 'iPhone 14 Pro Max',
    brand: 'Apple',
    color: 'Space Black',
  },
  {
    name: 'Galaxy S24 Ultra',
    image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=400&q=80',
    model: 'Samsung Galaxy S24 Ultra',
    brand: 'Samsung',
    color: 'Titanium Gray',
  },
  {
    name: 'MacBook Pro 14"',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&q=80',
    model: 'MacBook Pro 14" M3',
    brand: 'Apple',
    color: 'Space Gray',
  },
];

interface SupplierProduct {
  id: string;
  model: string;
  brand: string;
  storage: string;
  color: string;
  grade: 'Pristine A+' | 'Excellent A' | 'Good B';
  image: string;
  imeiOrSerial: string;
  unitPriceUSD: number;
  units: number;
  uploadedAt: string;
  status: 'Ready for Dispatch' | 'In Transit to Agent' | 'At Station' | 'Delivered to HQ Hub';
}

const DEFAULT_PRODUCTS_PER_SUPPLIER: Record<string, SupplierProduct[]> = {
  sup_apex_dxb: [
    {
      id: 'sp_101',
      model: 'iPhone 15 Pro Max',
      brand: 'Apple',
      storage: '256GB',
      color: 'Natural Titanium',
      grade: 'Pristine A+',
      image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80',
      imeiOrSerial: '354891092837401',
      unitPriceUSD: 840,
      units: 25,
      uploadedAt: '2026-11-20',
      status: 'Ready for Dispatch',
    },
    {
      id: 'sp_102',
      model: 'iPhone 15 Pro',
      brand: 'Apple',
      storage: '128GB',
      color: 'Blue Titanium',
      grade: 'Pristine A+',
      image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80',
      imeiOrSerial: '354891092837422',
      unitPriceUSD: 720,
      units: 20,
      uploadedAt: '2026-11-20',
      status: 'Ready for Dispatch',
    },
    {
      id: 'sp_103',
      model: 'iPhone 14 Pro Max',
      brand: 'Apple',
      storage: '256GB',
      color: 'Space Black',
      grade: 'Excellent A',
      image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=400&q=80',
      imeiOrSerial: '359182049182740',
      unitPriceUSD: 660,
      units: 30,
      uploadedAt: '2026-11-18',
      status: 'In Transit to Agent',
    },
  ],
  sup_hk_tech: [
    {
      id: 'sp_201',
      model: 'Samsung Galaxy S24 Ultra',
      brand: 'Samsung',
      storage: '512GB',
      color: 'Titanium Gray',
      grade: 'Pristine A+',
      image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=400&q=80',
      imeiOrSerial: '358291039482910',
      unitPriceUSD: 790,
      units: 15,
      uploadedAt: '2026-11-17',
      status: 'Ready for Dispatch',
    },
    {
      id: 'sp_202',
      model: 'MacBook Pro 14" M3',
      brand: 'Apple',
      storage: '512GB SSD',
      color: 'Space Gray',
      grade: 'Pristine A+',
      image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&q=80',
      imeiOrSerial: 'C02G9182MD6R',
      unitPriceUSD: 1250,
      units: 10,
      uploadedAt: '2026-11-15',
      status: 'Delivered to HQ Hub',
    },
  ],
  sup_usa_mce: [
    {
      id: 'sp_301',
      model: 'Google Pixel 8 Pro',
      brand: 'Google',
      storage: '128GB',
      color: 'Obsidian',
      grade: 'Pristine A+',
      image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=400&q=80',
      imeiOrSerial: '356782910482918',
      unitPriceUSD: 590,
      units: 18,
      uploadedAt: '2026-11-19',
      status: 'Ready for Dispatch',
    },
  ],
  sup_jpn_tokyo: [
    {
      id: 'sp_401',
      model: 'Sony Xperia 1 V',
      brand: 'Sony',
      storage: '256GB',
      color: 'Black',
      grade: 'Excellent A',
      image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80',
      imeiOrSerial: '358912049182736',
      unitPriceUSD: 680,
      units: 12,
      uploadedAt: '2026-11-20',
      status: 'Ready for Dispatch',
    },
  ],
};

const getInitialProductsForSupplier = (supId: string): SupplierProduct[] => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(`reneoo_products_${supId}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        /* fallback */
      }
    }
  }
  return (
    DEFAULT_PRODUCTS_PER_SUPPLIER[supId] || [
      {
        id: `sp_${supId}_1`,
        model: 'iPhone 15 Pro Max',
        brand: 'Apple',
        storage: '256GB',
        color: 'Natural Titanium',
        grade: 'Pristine A+',
        image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80',
        imeiOrSerial: '354891092837401',
        unitPriceUSD: 850,
        units: 10,
        uploadedAt: new Date().toISOString().split('T')[0],
        status: 'Ready for Dispatch',
      },
    ]
  );
};

interface Props {
  supplierId?: string;
  allSuppliers: Supplier[];
  onExitPortal: () => void;
  showToast: (msg: string) => void;
}

export function SupplierPortalModule({
  supplierId,
  allSuppliers,
  onExitPortal,
  showToast,
}: Props) {
  const [activeSupplierId, setActiveSupplierId] = useState<string>(
    supplierId || allSuppliers[0]?.id || ''
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [portalData, setPortalData] = useState<any>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Partner Access Password Authentication
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    isPartnerAuthenticated(activeSupplierId)
  );
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');
  const [showPasswordText, setShowPasswordText] = useState<boolean>(false);

  useEffect(() => {
    setIsAuthenticated(isPartnerAuthenticated(activeSupplierId));
    setPasswordInput('');
    setPasswordError('');
  }, [activeSupplierId]);

  const handlePartnerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim()) {
      setPasswordError('Please enter your portal password');
      return;
    }
    const sup = portalData?.supplier || allSuppliers.find((s) => s.id === activeSupplierId);
    const valid = verifyPartnerPassword('supplier', activeSupplierId, passwordInput, sup?.name);
    if (valid) {
      setPartnerAuthenticated(activeSupplierId, true);
      setIsAuthenticated(true);
      setPasswordError('');
      showToast(`Welcome! Authenticated for ${sup?.name || 'Supplier Portal'}.`);
    } else {
      setPasswordError('Incorrect portal password. Please contact Reneoo HQ to retrieve your access key.');
    }
  };

  const handlePartnerLogout = () => {
    setPartnerAuthenticated(activeSupplierId, false);
    setIsAuthenticated(false);
    setPasswordInput('');
    showToast('Logged out of Supplier Portal.');
  };

  // Active Tab
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'shipments'>('orders');

  // Supplier Products List (strictly isolated per partner company)
  const [products, setProducts] = useState<SupplierProduct[]>(() =>
    getInitialProductsForSupplier(activeSupplierId)
  );

  useEffect(() => {
    if (activeSupplierId) {
      setProducts(getInitialProductsForSupplier(activeSupplierId));
    }
  }, [activeSupplierId]);

  const updateSupplierProducts = (updater: (prev: SupplierProduct[]) => SupplierProduct[]) => {
    setProducts((prev) => {
      const next = updater(prev);
      if (typeof window !== 'undefined' && activeSupplierId) {
        localStorage.setItem(`reneoo_products_${activeSupplierId}`, JSON.stringify(next));
      }
      return next;
    });
  };
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [gradeFilter, setGradeFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Upload Product Modal
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [uploadMode, setUploadMode] = useState<'single' | 'bulk'>('single');
  const [newModel, setNewModel] = useState<string>('iPhone 15 Pro Max');
  const [newBrand, setNewBrand] = useState<string>('Apple');
  const [newStorage, setNewStorage] = useState<string>('256GB');
  const [newColor, setNewColor] = useState<string>('Natural Titanium');
  const [newGrade, setNewGrade] = useState<'Pristine A+' | 'Excellent A' | 'Good B'>('Pristine A+');
  const [newImei, setNewImei] = useState<string>('');
  const [newPrice, setNewPrice] = useState<number>(850);
  const [newUnits, setNewUnits] = useState<number>(10);
  const [bulkInput, setBulkInput] = useState<string>('');
  const [newImage, setNewImage] = useState<string>('');
  const [imageFileName, setImageFileName] = useState<string>('');

  // Edit & Delete Product Modal states
  const [editingProduct, setEditingProduct] = useState<SupplierProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<SupplierProduct | null>(null);
  const [editImageFileName, setEditImageFileName] = useState<string>('');

  // Shipping Agents & Add Agent Modal
  const [customAgents, setCustomAgents] = useState<any[]>(DEFAULT_SHIPPING_AGENTS);
  const [showAddAgentModal, setShowAddAgentModal] = useState<boolean>(false);
  const [newAgentName, setNewAgentName] = useState<string>('');
  const [newAgentPort, setNewAgentPort] = useState<string>('Dhaka Airport Cargo (DAC)');
  const [newAgentContact, setNewAgentContact] = useState<string>('');
  const [newAgentPhone, setNewAgentPhone] = useState<string>('');
  const [newAgentEmail, setNewAgentEmail] = useState<string>('');
  const [isCreatingAgent, setIsCreatingAgent] = useState<boolean>(false);

  // Dispatch Consignment Batch Modal Form
  const [showDispatchModal, setShowDispatchModal] = useState<boolean>(false);
  const [selectedProductForDispatch, setSelectedProductForDispatch] = useState<string>('');
  const [dispatchPoId, setDispatchPoId] = useState<string>('');
  const [dispatchAgentId, setDispatchAgentId] = useState<string>('');
  const [dispatchAwb, setDispatchAwb] = useState<string>('');
  const [dispatchUnits, setDispatchUnits] = useState<number>(45);
  const [dispatchMode, setDispatchMode] = useState<string>('air');
  const [dispatchNotes, setDispatchNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Dispatch Summary Modal
  const [showDispatchSummaryModal, setShowDispatchSummaryModal] = useState<boolean>(false);
  const [lastDispatchedSummary, setLastDispatchedSummary] = useState<any>(null);
  const [copiedSummaryAwb, setCopiedSummaryAwb] = useState<boolean>(false);

  const fetchPortal = async (supId: string) => {
    if (!supId) return;
    setLoading(true);
    try {
      const data = await AdminApi.getSupplierPortalData(supId);

      // Merge locally stored supplier shipments
      let localShipments: any[] = [];
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem(`reneoo_supplier_shipments_${supId}`);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) localShipments = parsed;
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
      if (data.purchaseOrders?.length > 0 && !dispatchPoId) {
        setDispatchPoId(data.purchaseOrders[0].id);
      }
      if (data.availableAgents?.length > 0 && !dispatchAgentId) {
        setDispatchAgentId(data.availableAgents[0].id);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to load supplier portal data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeSupplierId) {
      fetchPortal(activeSupplierId);
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key === `reneoo_supplier_shipments_${activeSupplierId}` ||
        e.key === 'reneoo_sync_dispatch_trigger'
      ) {
        fetchPortal(activeSupplierId);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [activeSupplierId]);

  const handleCopyPortalLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?portal=supplier&id=${activeSupplierId}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    showToast('Direct Supplier Portal link copied to clipboard!');
  };

  // Image Upload File Handler
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('Image file size should be less than 5MB');
        return;
      }
      setImageFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setNewImage(reader.result);
          showToast('Product image uploaded successfully!');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Edit Product Image File Handler
  const handleEditImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('Image file size should be less than 5MB');
        return;
      }
      setEditImageFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string' && editingProduct) {
          setEditingProduct({ ...editingProduct, image: reader.result });
          showToast('Updated product image preview!');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Update Product Handler
  const handleUpdateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.model.trim()) {
      showToast('Please enter a product model');
      return;
    }
    updateSupplierProducts((prev) =>
      prev.map((p) => (p.id === editingProduct.id ? editingProduct : p))
    );
    showToast(`Updated "${editingProduct.model}" successfully!`);
    setEditingProduct(null);
    setEditImageFileName('');
  };

  // Confirm Delete Product Handler
  const handleConfirmDeleteProduct = () => {
    if (!deletingProduct) return;
    updateSupplierProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
    showToast(`Deleted "${deletingProduct.model}" from catalog.`);
    setDeletingProduct(null);
  };

  // Create Shipping Agent Handler
  const handleCreateShippingAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgentName.trim()) {
      showToast('Please enter shipping agent name');
      return;
    }
    setIsCreatingAgent(true);
    const code = 'AGT-' + newAgentName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 7).toUpperCase();
    const newAgentId = `agent_${Date.now()}`;
    const newAgentObj = {
      id: newAgentId,
      name: newAgentName.trim(),
      code,
      clearingPort: newAgentPort,
      contactPerson: newAgentContact.trim() || 'Customs C&F Lead',
      phone: newAgentPhone.trim() || '+880 1711 000000',
      email: newAgentEmail.trim() || `ops@${newAgentName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      isActive: true,
    };

    try {
      await AdminApi.createProcurementShippingAgent({
        name: newAgentObj.name,
        code: newAgentObj.code,
        contactPerson: newAgentObj.contactPerson,
        phone: newAgentObj.phone,
        email: newAgentObj.email,
        mode: newAgentPort.includes('Chattogram') ? 'sea_cargo' : 'air_cargo',
      });
    } catch (err: any) {
      console.warn('Backend sync note for shipping agent:', err?.message || err);
    }

    setCustomAgents((prev) => [newAgentObj, ...prev]);
    if (portalData) {
      setPortalData((prev: any) => ({
        ...prev,
        availableAgents: [newAgentObj, ...(prev?.availableAgents || [])],
      }));
    }
    const agentPassword = generateUniquePartnerPassword('agent', newAgentName);
    setPartnerPassword(newAgentId, agentPassword);
    setPartnerPassword(newAgentObj.code, agentPassword);
    setDispatchAgentId(newAgentId);
    setShowAddAgentModal(false);
    setNewAgentName('');
    setNewAgentContact('');
    setNewAgentPhone('');
    setNewAgentEmail('');
    setIsCreatingAgent(false);
    showToast(`Shipping Agent "${newAgentObj.name}" added! Unique Password: ${agentPassword}`);
  };

  // Add Product (Single or Bulk)
  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultImage =
      newImage ||
      (newBrand.toLowerCase().includes('samsung')
        ? 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=400&q=80'
        : newModel.toLowerCase().includes('macbook')
        ? 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&q=80'
        : 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80');

    if (uploadMode === 'single') {
      if (!newModel.trim()) {
        showToast('Please enter a product model');
        return;
      }
      const newProd: SupplierProduct = {
        id: `sp_${Date.now()}`,
        model: newModel.trim(),
        brand: newBrand.trim(),
        storage: newStorage.trim(),
        color: newColor.trim(),
        grade: newGrade,
        image: defaultImage,
        imeiOrSerial: newImei.trim() || `354${Math.floor(100000000000 + Math.random() * 900000000000)}`,
        unitPriceUSD: Number(newPrice) || 0,
        units: Number(newUnits) || 1,
        uploadedAt: new Date().toISOString().split('T')[0],
        status: 'Ready for Dispatch',
      };
      updateSupplierProducts((prev) => [newProd, ...prev]);
      showToast(`Uploaded ${newUnits} units of ${newModel}!`);
    } else {
      const lines = bulkInput
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) {
        showToast('Please paste at least one line of product serials');
        return;
      }
      const newBatch: SupplierProduct[] = lines.map((line, idx) => {
        const parts = line.split(',').map((p) => p.trim());
        const imei = parts[0] || `354${Math.floor(100000000000 + Math.random() * 900000000000)}`;
        const model = parts[1] || newModel;
        const grade = (parts[2] as any) || newGrade;
        const price = parts[3] ? Number(parts[3]) : newPrice;
        return {
          id: `sp_${Date.now()}_${idx}`,
          model,
          brand: newBrand,
          storage: newStorage,
          color: newColor,
          grade,
          image: defaultImage,
          imeiOrSerial: imei,
          unitPriceUSD: price,
          units: 1,
          uploadedAt: new Date().toISOString().split('T')[0],
          status: 'Ready for Dispatch',
        };
      });
      updateSupplierProducts((prev) => [...newBatch, ...prev]);
      showToast(`Uploaded ${newBatch.length} product units successfully!`);
    }

    setShowUploadModal(false);
    setNewImage('');
    setImageFileName('');
    setNewImei('');
    setBulkInput('');
  };

  const supplier = portalData?.supplier || allSuppliers.find((s) => s.id === activeSupplierId);
  const purchaseOrders = portalData?.purchaseOrders || [];
  const shipments = portalData?.shipments || [];
  const backendAgents = portalData?.availableAgents || [];
  const availableAgents = backendAgents.length > 0 ? backendAgents : customAgents;

  useEffect(() => {
    if (!dispatchAgentId && availableAgents.length > 0) {
      setDispatchAgentId(availableAgents[0].id);
    }
  }, [availableAgents, dispatchAgentId]);

  useEffect(() => {
    if (!selectedProductForDispatch && products.length > 0) {
      const readyProd = products.find((p) => p.status === 'Ready for Dispatch') || products[0];
      if (readyProd) {
        setSelectedProductForDispatch(readyProd.id);
        setDispatchUnits(readyProd.units);
      }
    }
  }, [products, selectedProductForDispatch]);

  const handleDispatchBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchAgentId) {
      showToast('Please select a shipping agent');
      return;
    }
    if (dispatchUnits <= 0) {
      showToast('Please enter a valid number of units');
      return;
    }

    const targetProduct =
      products.find((p) => p.id === selectedProductForDispatch) ||
      products.find((p) => p.status === 'Ready for Dispatch') ||
      products[0];

    const targetAgent =
      availableAgents.find((ag: any) => ag.id === dispatchAgentId) || availableAgents[0];

    const finalAwb =
      dispatchAwb.trim() ||
      `AWB-DXB-${Math.floor(1000000 + Math.random() * 9000000)}-DAC`;

    const shipmentId = `shp_${Date.now()}`;
    const shipmentNumber = `SHP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const consignmentObj = {
      id: shipmentId,
      shipmentNumber,
      poNumber: dispatchPoId
        ? purchaseOrders.find((p: any) => p.id === dispatchPoId)?.poNumber || 'PO-2026-REF'
        : 'PO-2026-REF',
      poId: dispatchPoId || undefined,
      shippingAgentId: dispatchAgentId,
      shippingAgentName: targetAgent?.name || 'Skyline Express Freight & Customs Clearing Ltd',
      clearingPort: targetAgent?.clearingPort || 'Dhaka Airport Cargo (DAC)',
      agentContact: targetAgent?.contactPerson || 'Customs C&F Lead',
      agentPhone: targetAgent?.phone || '+880 1711 667788',
      agentEmail: targetAgent?.email || 'customs@agent.com',
      trackingAirwayBill: finalAwb,
      mode: dispatchMode,
      status: 'dispatched_by_supplier',
      totalUnitsInShipment: Number(dispatchUnits),
      supplierId: activeSupplierId,
      supplierName: supplier?.name || 'Global Refurbished Supplier',
      supplierCity: supplier?.city || 'Dubai',
      supplierCountry: supplier?.country || 'UAE',
      productModel: targetProduct ? targetProduct.model : 'Refurbished Handset Devices',
      productImage:
        targetProduct?.image ||
        'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80',
      productGrade: targetProduct?.grade || 'Pristine A+',
      productSpecs: targetProduct
        ? `${targetProduct.brand} • ${targetProduct.storage} • ${targetProduct.color}`
        : 'Certified Refurbished Hardware',
      unitPriceUSD: targetProduct?.unitPriceUSD || 840,
      totalValueUSD: (targetProduct?.unitPriceUSD || 840) * Number(dispatchUnits),
      dispatchedAt: new Date().toISOString(),
      notes:
        dispatchNotes ||
        `Supplier dispatch: ${dispatchUnits} units of ${targetProduct?.model || 'handsets'} to ${targetAgent?.name || 'agent'}`,
      customsDutyChargeBDT: 0,
      clearingChargeBDT: 0,
    };

    setIsSubmitting(true);
    try {
      // 1. Send to backend procurement API
      await AdminApi.supplierDispatchConsignment({
        supplierId: activeSupplierId,
        poId: dispatchPoId || (purchaseOrders[0]?.id ?? 'po_direct'),
        shippingAgentId: dispatchAgentId,
        trackingAirwayBill: finalAwb,
        mode: dispatchMode,
        quantitySent: Number(dispatchUnits),
        notes: `${targetProduct?.model || 'Handset'}: ${dispatchUnits} units dispatched. ${dispatchNotes || ''}`,
      }).catch((err) => {
        console.warn('Backend consignment dispatch note:', err?.message || err);
      });

      // 2. Cross-portal sync: Immediately send to Shipping Agent portal
      if (typeof window !== 'undefined') {
        try {
          const agentKey = `reneoo_agent_shipments_${dispatchAgentId}`;
          const existingAgentShipments = JSON.parse(localStorage.getItem(agentKey) || '[]');
          localStorage.setItem(agentKey, JSON.stringify([consignmentObj, ...existingAgentShipments]));

          // If targetAgent has a code or id, also ensure it's saved under those keys
          if (targetAgent?.code && targetAgent.code !== dispatchAgentId) {
            const codeKey = `reneoo_agent_shipments_${targetAgent.code}`;
            const existingCodeShipments = JSON.parse(localStorage.getItem(codeKey) || '[]');
            localStorage.setItem(codeKey, JSON.stringify([consignmentObj, ...existingCodeShipments]));
          }
          if (targetAgent?.id && targetAgent.id !== dispatchAgentId) {
            const idKey = `reneoo_agent_shipments_${targetAgent.id}`;
            const existingIdShipments = JSON.parse(localStorage.getItem(idKey) || '[]');
            localStorage.setItem(idKey, JSON.stringify([consignmentObj, ...existingIdShipments]));
          }

          const supKey = `reneoo_supplier_shipments_${activeSupplierId}`;
          const existingSupShipments = JSON.parse(localStorage.getItem(supKey) || '[]');
          localStorage.setItem(supKey, JSON.stringify([consignmentObj, ...existingSupShipments]));

          // Sync to Main HQ Inbound Pipeline
          const hqKey = 'reneoo_hq_inbound_shipments';
          const existingHqShipments = JSON.parse(localStorage.getItem(hqKey) || '[]');
          localStorage.setItem(
            hqKey,
            JSON.stringify([
              consignmentObj,
              ...existingHqShipments.filter((x: any) => x.id !== consignmentObj.id),
            ])
          );

          // Trigger cross-tab sync and same-window custom event
          localStorage.setItem('reneoo_sync_dispatch_trigger', Date.now().toString());
          window.dispatchEvent(
            new CustomEvent('reneoo_portal_sync', {
              detail: { type: 'dispatch', agentId: dispatchAgentId, consignment: consignmentObj },
            })
          );
        } catch (e) {
          console.warn('Storage sync note:', e);
        }
      }

      // 3. Update products catalog statuses
      if (targetProduct) {
        updateSupplierProducts((prev) =>
          prev.map((p) => {
            if (p.id === targetProduct.id) {
              const remaining = Math.max(0, p.units - Number(dispatchUnits));
              if (remaining === 0) {
                return { ...p, status: 'In Transit to Agent' };
              }
              return { ...p, units: remaining };
            }
            return p;
          })
        );
      }

      // 4. Update local portalData shipments
      setPortalData((prev: any) => ({
        ...prev,
        shipments: [consignmentObj, ...(prev?.shipments || [])],
      }));

      // 5. Open Dispatch Summary Modal
      setLastDispatchedSummary(consignmentObj);
      setShowDispatchModal(false);
      setShowDispatchSummaryModal(true);
      setDispatchNotes('');
      setDispatchAwb('');
      showToast(
        `Consignment ${finalAwb} dispatched! Successfully sent to ${targetAgent?.name || 'Shipping Agent'}.`
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to dispatch shipment');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.imeiOrSerial.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGrade = gradeFilter === 'All' || p.grade === gradeFilter;
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    return matchesSearch && matchesGrade && matchesStatus;
  });

  // Calculate totals
  const totalUploadedUnits = products.reduce((acc, p) => acc + p.units, 0);
  const readyUnits = products.filter((p) => p.status === 'Ready for Dispatch').reduce((acc, p) => acc + p.units, 0);
  const inTransitUnits = products.filter((p) => p.status === 'In Transit to Agent').reduce((acc, p) => acc + p.units, 0);
  const deliveredUnits = products.filter((p) => p.status === 'Delivered to HQ Hub').reduce((acc, p) => acc + p.units, 0);

  if (!isAuthenticated) {
    const currentSupplier = portalData?.supplier || allSuppliers.find((s) => s.id === activeSupplierId) || allSuppliers[0];
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-sky-100 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="bg-gradient-to-r from-sky-950 via-[#0c4a6e] to-[#0369a1] text-white p-7 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-sky-400/10 rounded-full blur-2xl pointer-events-none" />
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 mx-auto mb-3 shadow-inner">
              <Lock className="w-7 h-7 text-sky-300" />
            </div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-sky-200 bg-white/15 px-3 py-1 rounded-full border border-white/20">
              Private Supplier Portal
            </span>
            <h2 className="text-xl font-black text-white mt-2">
              {currentSupplier?.name || 'Certified Hardware Supplier'}
            </h2>
            <p className="text-xs text-sky-200/90 mt-1">
              {currentSupplier?.city || 'Dubai'}, {currentSupplier?.country || 'UAE'} • Code: {currentSupplier?.code || 'SUP-DXB'}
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
                <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPasswordText ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  placeholder="Enter unique password (e.g. RN-SUP-...)"
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 text-sm font-mono font-semibold bg-white text-slate-900 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordText(!showPasswordText)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#075985] text-white text-sm font-bold shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Unlock Supplier Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 flex items-center justify-between text-center">
              <span className="text-[11px] text-slate-400">
                Private &amp; Confidential
              </span>
              <button
                type="button"
                onClick={onExitPortal}
                className="text-[11px] font-bold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
              >
                Return to HQ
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
      <div className="bg-gradient-to-r from-sky-900 via-[#0c4a6e] to-[#0369a1] text-white rounded-3xl p-6 sm:p-7 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-xs shrink-0">
              <Globe className="w-7 h-7 text-sky-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-sky-400/20 text-sky-200 border border-sky-300/30">
                  Supplier Portal
                </span>
                <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/15 border border-white/20 font-bold">
                  {supplier?.code || 'SUP-DXB'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {supplier?.name || 'Global Refurbished Supplier'}
              </h1>
              <p className="text-sm text-sky-200/90 font-medium flex items-center gap-2 mt-1.5 flex-wrap">
                <MapPin className="w-4 h-4 text-rose-300 shrink-0" />
                <span>{supplier?.city || 'Dubai'}, {supplier?.country || 'UAE'}</span>
                <span>•</span>
                <span>Currency: <strong>{supplier?.currency || 'USD'}</strong></span>
                <span>•</span>
                <span>Contact: {supplier?.contactPerson || 'Logistics Lead'}</span>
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

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-sky-200 font-semibold">
              <Lock className="w-3.5 h-3.5 text-sky-300" />
              <span>Private Partner Session</span>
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

      {/* Product-Focused Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wide">
              Total Uploaded
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <span className="text-3xl font-extrabold text-slate-900 block">
            {totalUploadedUnits}
          </span>
          <span className="text-xs text-slate-500 font-medium mt-1 block">
            Handset units cataloged
          </span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wide">
              Ready for Dispatch
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <span className="text-3xl font-extrabold text-amber-600 block">
            {readyUnits}
          </span>
          <span className="text-xs text-slate-500 font-medium mt-1 block">
            In supplier warehouse
          </span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wide">
              In Transit to Agent
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Plane className="w-4 h-4" />
            </div>
          </div>
          <span className="text-3xl font-extrabold text-blue-600 block">
            {inTransitUnits}
          </span>
          <span className="text-xs text-slate-500 font-medium mt-1 block">
            Dispatched to C&amp;F agent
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
            {deliveredUnits}
          </span>
          <span className="text-xs text-slate-500 font-medium mt-1 block">
            At Dhanmondi Central Hub
          </span>
        </div>
      </div>

      {/* Main Product Management Workspace */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Navigation & Action Bar */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/70">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#0c4a6e] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Purchase Orders ({purchaseOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-[#0c4a6e] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Products Catalog ({products.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('shipments')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'shipments'
                  ? 'bg-[#0c4a6e] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>Shipments ({shipments.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => fetchPortal(activeSupplierId)}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 shadow-2xs transition-all cursor-pointer"
              title="Refresh incoming purchase orders & shipments"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-sky-600' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddAgentModal(true)}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold border border-slate-200 shadow-2xs transition-all cursor-pointer"
              title="Add a new shipping forwarding agent"
            >
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>+ Add Agent</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUploadMode('single');
                setShowUploadModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Upload Products</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const readyProd = products.find((p) => p.status === 'Ready for Dispatch') || products[0];
                if (readyProd) {
                  setSelectedProductForDispatch(readyProd.id);
                  setDispatchUnits(readyProd.units);
                }
                setShowDispatchModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Dispatch to Agent</span>
            </button>
          </div>
        </div>

        {/* TAB 0: INCOMING PURCHASE ORDERS FROM HQ */}
        {activeTab === 'orders' && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-sky-600" />
                  <span>Incoming Purchase Orders from Reneoo HQ ({purchaseOrders.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review HQ purchase orders and dispatch units directly to your assigned shipping agent.
                </p>
              </div>
            </div>

            {purchaseOrders.length === 0 ? (
              <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl space-y-2">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-600">No purchase orders issued to this supplier yet.</p>
                <p className="text-xs text-slate-400">
                  When Reneoo HQ issues a Purchase Order for {supplier?.name || 'this supplier'}, it will appear here immediately.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {purchaseOrders.map((po: any) => {
                  const totalUnits = Number(po.totalUnits) || 0;
                  const shippedUnits = Number(po.shippedUnits) || 0;
                  const remainingUnits = Math.max(0, totalUnits - shippedUnits);
                  const pct = totalUnits > 0 ? Math.min(100, Math.round((shippedUnits / totalUnits) * 100)) : 0;
                  const items: any[] = Array.isArray(po.items) ? po.items : [];
                  const isCompleted = po.status === 'completed' || remainingUnits === 0;

                  return (
                    <div
                      key={po.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-sky-300 transition-all shadow-2xs space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-mono font-black text-base text-[#0c4a6e]">
                              {po.poNumber}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                                isCompleted
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {isCompleted ? 'Fulfilled' : po.status === 'placed' ? 'New Order • Action Required' : po.status}
                            </span>
                            <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg">
                              {po.currency || 'USD'} @ ৳{po.exchangeRate || 122.5}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-3 flex-wrap">
                            <span>Issued: {po.createdAt ? new Date(po.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : 'Recent'}</span>
                            {po.expectedDeliveryDate && (
                              <span>
                                &bull; Expected Arrival: <strong className="text-slate-700">{new Date(po.expectedDeliveryDate).toLocaleDateString('en-GB', { dateStyle: 'medium' })}</strong>
                              </span>
                            )}
                            <span>
                              &bull; Total Value: <strong className="font-mono text-slate-900">{po.currency} {Number(po.subtotal || 0).toLocaleString()}</strong> (৳{Number(po.subtotalBDT || 0).toLocaleString('en-IN')})
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          {!isCompleted && (
                            <button
                              type="button"
                              onClick={() => {
                                setDispatchPoId(po.id);
                                setDispatchUnits(remainingUnits > 0 ? remainingUnits : totalUnits);
                                const summaryModel = items[0]?.modelName ? `${items[0].modelName} (${remainingUnits} units)` : `${po.poNumber}`;
                                setDispatchNotes(`Fulfilling ${po.poNumber}: ${summaryModel}`);
                                setShowDispatchModal(true);
                              }}
                              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Supply to Shipping Agent ({remainingUnits} Left)</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Ordered Line Items */}
                      {items.length > 0 && (
                        <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70 space-y-2">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Ordered Line Items &amp; Specifications
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {items.map((it: any) => (
                              <div
                                key={it.id}
                                className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200/60 text-xs"
                              >
                                <div>
                                  <div className="font-bold text-slate-900">{it.modelName}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {it.storage} &bull; {it.color} &bull; Grade: {it.grade}
                                  </div>
                                </div>
                                <div className="text-right font-mono">
                                  <div className="font-bold text-[#0c4a6e]">{it.quantityOrdered} Units</div>
                                  <div className="text-[11px] text-slate-400">
                                    {po.currency} {Number(it.unitPrice || 0).toLocaleString()}/unit
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Fulfillment Bar & Notes */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                            <span>Dispatch Progress: {shippedUnits} / {totalUnits} Units Sent to Agent</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${isCompleted ? 'bg-emerald-500' : 'bg-sky-600'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        {po.notes && (
                          <div className="text-[11px] text-slate-500 bg-sky-50/70 border border-sky-100 px-3 py-1.5 rounded-xl max-w-md">
                            <strong className="text-sky-900">HQ Note:</strong> {po.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: UPLOADED PRODUCTS CATALOG */}
        {activeTab === 'products' && (
          <div className="p-5 sm:p-6 space-y-5">
            {/* Search & Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search products by model, brand, or IMEI..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-500 uppercase">Grade:</span>
                  <select
                    value={gradeFilter}
                    onChange={(e) => setGradeFilter(e.target.value)}
                    className="text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
                  >
                    <option value="All">All Grades</option>
                    <option value="Pristine A+">Pristine A+</option>
                    <option value="Excellent A">Excellent A</option>
                    <option value="Good B">Good B</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-500 uppercase">Status:</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Ready for Dispatch">Ready for Dispatch</option>
                    <option value="In Transit to Agent">In Transit to Agent</option>
                    <option value="At Station">At Station</option>
                    <option value="Delivered to HQ Hub">Delivered to HQ Hub</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Products Table with Images */}
            {filteredProducts.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-base font-bold text-slate-700">No products match your filters</p>
                <p className="text-sm text-slate-500 mt-1">
                  Click "Upload Products" above to add handset inventory.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-xs">
                    <tr>
                      <th className="py-3.5 px-4">Product Details</th>
                      <th className="py-3.5 px-4">Grade</th>
                      <th className="py-3.5 px-4">IMEI / Serial</th>
                      <th className="py-3.5 px-4">Unit Price</th>
                      <th className="py-3.5 px-4">Units</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {filteredProducts.map((p) => {
                      const isReady = p.status === 'Ready for Dispatch';
                      const isInTransit = p.status === 'In Transit to Agent';
                      const isAtStation = p.status === 'At Station';
                      const isDelivered = p.status === 'Delivered to HQ Hub';

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.image}
                                alt={p.model}
                                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border border-slate-200 shadow-2xs shrink-0 bg-white"
                              />
                              <div>
                                <span className="font-bold text-slate-900 block text-base leading-snug">
                                  {p.model}
                                </span>
                                <span className="text-xs text-slate-500 font-medium">
                                  {p.brand} • {p.storage} • {p.color}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-3 py-1 rounded-lg text-xs font-bold inline-block ${
                                p.grade === 'Pristine A+'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : p.grade === 'Excellent A'
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {p.grade}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-slate-700 text-xs sm:text-sm">
                            {p.imeiOrSerial}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#0c4a6e] text-base">
                            ${p.unitPriceUSD}
                          </td>
                          <td className="py-3.5 px-4 font-extrabold text-slate-900 text-base">
                            {p.units}
                          </td>
                          <td className="py-3.5 px-4">
                            {isReady && (
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                Ready for Dispatch
                              </span>
                            )}
                            {isInTransit && (
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                In Transit to Agent
                              </span>
                            )}
                            {isAtStation && (
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                At Station
                              </span>
                            )}
                            {isDelivered && (
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Delivered to Hub
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isReady && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedProductForDispatch(p.id);
                                    setDispatchUnits(p.units);
                                    setShowDispatchModal(true);
                                  }}
                                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
                                  title={`Dispatch ${p.model} to shipping agent`}
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Dispatch</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct({ ...p });
                                  setEditImageFileName('');
                                }}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 transition-colors cursor-pointer"
                                title={`Edit ${p.model}`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingProduct(p)}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                                title={`Delete ${p.model}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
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

        {/* TAB 2: SHIPMENTS DISPATCHED */}
        {activeTab === 'shipments' && (
          <div className="p-5 sm:p-6 space-y-5">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-sky-600" />
              <span>Consignment Shipments ({shipments.length})</span>
            </h3>

            {shipments.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                <Truck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-base font-bold text-slate-700">No shipments created yet</p>
                <p className="text-sm text-slate-500 mt-1">
                  Click "Dispatch to Agent" to send products to the shipping agent.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {shipments.map((shp: any) => {
                  const totalUnits = Number(shp.totalUnitsInShipment) || 50;
                  const defaultImg =
                    shp.notes?.toLowerCase().includes('samsung')
                      ? 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=400&q=80'
                      : 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=400&q=80';

                  return (
                    <div
                      key={shp.id}
                      className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:shadow-md transition-all space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-sm font-extrabold text-[#0c4a6e]">
                            {shp.shipmentNumber}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg font-mono text-xs font-bold bg-sky-100 text-sky-800">
                            AWB: {shp.trackingAirwayBill || 'PENDING'}
                          </span>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          {shp.status === 'dispatched_by_supplier'
                            ? 'In Transit to Agent'
                            : shp.status === 'agent_received'
                            ? 'At Airport Station'
                            : shp.status === 'on_going_warehouse'
                            ? 'En Route to Dhanmondi Hub'
                            : shp.status === 'verified_and_stocked'
                            ? 'Delivered to HQ Hub'
                            : shp.status}
                        </span>
                      </div>

                      {/* Product Preview & Units */}
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center gap-3">
                        <img
                          src={shp.productImage || defaultImg}
                          alt="Shipment Product"
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                        />
                        <div className="flex-1">
                          <h4 className="font-bold text-slate-900 text-sm">
                            {shp.productModel || shp.notes || 'Refurbished Handsets Consignment'}
                          </h4>
                          {shp.productSpecs && (
                            <p className="text-xs text-slate-500 font-medium">{shp.productSpecs}</p>
                          )}
                          <div className="flex items-center justify-between mt-1 text-xs text-slate-600">
                            <span>
                              Dispatched: <strong>{totalUnits} Units</strong>
                              {shp.totalValueUSD && (
                                <span className="text-emerald-700 font-bold ml-1.5">
                                  (${Number(shp.totalValueUSD).toLocaleString()} USD)
                                </span>
                              )}
                            </span>
                            <span className="text-sky-700 font-bold">
                              {shp.mode === 'air' ? 'Air Cargo' : 'Sea Freight'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-sm text-slate-700 bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                        <span className="font-medium text-xs text-slate-500 uppercase">Destination Agent:</span>
                        <strong className="text-slate-900 text-xs sm:text-sm font-bold truncate ml-2">
                          {shp.shippingAgentName ||
                            availableAgents.find((a: any) => a.id === shp.shippingAgentId)?.name ||
                            shp.shippingAgentId}
                        </strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL 1: UPLOAD PRODUCTS */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowUploadModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-sky-50 to-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0284c7] text-white flex items-center justify-center font-bold">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#0c4a6e] text-xl">Upload Products</h3>
                  <p className="text-xs text-slate-500 font-medium">Add new hardware inventory units with product photos</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setUploadMode('single')}
                  className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all cursor-pointer ${
                    uploadMode === 'single' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Single Product Entry
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('bulk')}
                  className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all cursor-pointer ${
                    uploadMode === 'bulk' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Bulk / Serial List
                </button>
              </div>

              <form onSubmit={handleAddProduct} className="space-y-4">
                {uploadMode === 'single' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Product Image Upload Section */}
                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-sky-600" />
                          <span>Product Image (Photo Upload)</span>
                        </label>
                        {newImage && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewImage('');
                              setImageFileName('');
                            }}
                            className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>

                      {newImage ? (
                        <div className="flex items-center gap-3.5 p-3 bg-sky-50/60 border border-sky-200 rounded-2xl">
                          <img
                            src={newImage}
                            alt="Product preview"
                            className="w-16 h-16 object-cover rounded-xl border border-sky-300 shadow-2xs shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {imageFileName || 'Uploaded device image'}
                            </p>
                            <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
                              <Check className="w-3.5 h-3.5" />
                              <span>Ready to attach to product listing</span>
                            </p>
                            <label className="inline-block mt-1 text-xs font-bold text-sky-700 hover:text-sky-900 cursor-pointer hover:underline">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageFileChange}
                                className="hidden"
                              />
                              Replace with another photo
                            </label>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-sky-300 hover:border-sky-500 bg-sky-50/40 hover:bg-sky-50/80 rounded-2xl cursor-pointer transition-all group">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleImageFileChange}
                              className="hidden"
                            />
                            <div className="w-10 h-10 rounded-xl bg-sky-100 group-hover:bg-sky-200 text-sky-700 flex items-center justify-center mb-1.5 transition-colors">
                              <Upload className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-bold text-slate-800 group-hover:text-sky-900">
                              Click or browse to upload device photo
                            </span>
                            <span className="text-[11px] text-slate-500 mt-0.5">
                              Supports PNG, JPG, WebP (Instant local preview)
                            </span>
                          </label>

                          {/* Quick Preset Buttons */}
                          <div>
                            <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
                              Or select standard device catalog photo:
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {PRESET_PRODUCT_IMAGES.map((preset) => (
                                <button
                                  key={preset.name}
                                  type="button"
                                  onClick={() => {
                                    setNewImage(preset.image);
                                    setImageFileName(preset.name);
                                    setNewModel(preset.model);
                                    setNewBrand(preset.brand);
                                    setNewColor(preset.color);
                                  }}
                                  className="flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 hover:border-sky-400 bg-white hover:bg-sky-50/50 transition-all text-left cursor-pointer"
                                >
                                  <img
                                    src={preset.image}
                                    alt={preset.name}
                                    className="w-8 h-8 rounded-lg object-cover shrink-0"
                                  />
                                  <span className="text-[11px] font-bold text-slate-700 leading-tight truncate">
                                    {preset.name}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Product Model Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newModel}
                        onChange={(e) => setNewModel(e.target.value)}
                        placeholder="e.g. iPhone 15 Pro Max"
                        className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Brand</label>
                      <input
                        type="text"
                        value={newBrand}
                        onChange={(e) => setNewBrand(e.target.value)}
                        placeholder="e.g. Apple"
                        className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Storage</label>
                      <input
                        type="text"
                        value={newStorage}
                        onChange={(e) => setNewStorage(e.target.value)}
                        placeholder="e.g. 256GB"
                        className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Color</label>
                      <input
                        type="text"
                        value={newColor}
                        onChange={(e) => setNewColor(e.target.value)}
                        placeholder="e.g. Natural Titanium"
                        className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Grade</label>
                      <select
                        value={newGrade}
                        onChange={(e) => setNewGrade(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                      >
                        <option value="Pristine A+">Pristine A+</option>
                        <option value="Excellent A">Excellent A</option>
                        <option value="Good B">Good B</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Quantity (Units)
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={newUnits}
                        onChange={(e) => setNewUnits(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Unit Price (USD)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newPrice}
                        onChange={(e) => setNewPrice(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm font-bold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        IMEI / Serial Number (Optional)
                      </label>
                      <input
                        type="text"
                        value={newImei}
                        onChange={(e) => setNewImei(e.target.value)}
                        placeholder="e.g. 354891092837401 (Auto-generated if empty)"
                        className="w-full px-3.5 py-2.5 text-sm font-mono font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Paste IMEI / Serial List (One per line)
                      </label>
                      <textarea
                        rows={6}
                        required
                        value={bulkInput}
                        onChange={(e) => setBulkInput(e.target.value)}
                        placeholder={`354891092837401, iPhone 15 Pro Max, Pristine A+, 850\n354891092837402, iPhone 15 Pro Max, Pristine A+, 850`}
                        className="w-full px-3.5 py-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                      <span className="text-xs text-slate-500 mt-1 block">
                        Format: IMEI, Model, Grade, UnitPrice
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl shadow-xs cursor-pointer"
                  >
                    Upload Product
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: DISPATCH TO SHIPPING AGENT */}
      {showDispatchModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowDispatchModal(false)}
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
                  <h3 className="font-extrabold text-[#0c4a6e] text-xl">Dispatch to Agent</h3>
                  <p className="text-xs text-slate-500 font-medium">Send product consignment to forwarding agent</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDispatchModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDispatchBatch} className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* 1. SELECT PRODUCT TO DISPATCH */}
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1.5 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-sky-600" />
                    <span>Select Product to Dispatch *</span>
                  </label>
                  <select
                    value={selectedProductForDispatch}
                    onChange={(e) => {
                      const prodId = e.target.value;
                      setSelectedProductForDispatch(prodId);
                      const found = products.find((p) => p.id === prodId);
                      if (found) {
                        setDispatchUnits(found.units);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.model} ({p.storage} {p.color}) — {p.units} units ({p.grade}) — ${p.unitPriceUSD} USD
                      </option>
                    ))}
                  </select>

                  {/* Selected Product Preview Card */}
                  {(() => {
                    const activeProd =
                      products.find((p) => p.id === selectedProductForDispatch) || products[0];
                    if (!activeProd) return null;
                    return (
                      <div className="mt-2.5 flex items-center gap-3.5 p-3 bg-sky-50/70 border border-sky-200 rounded-2xl">
                        <img
                          src={activeProd.image}
                          alt={activeProd.model}
                          className="w-14 h-14 object-cover rounded-xl border border-sky-300 shadow-2xs shrink-0 bg-white"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="font-bold text-slate-900 text-sm truncate">
                              {activeProd.model}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {activeProd.grade}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-medium">
                            {activeProd.brand} • {activeProd.storage} • {activeProd.color} • Available: <strong>{activeProd.units} units</strong>
                          </p>
                          <p className="text-xs font-bold text-[#0c4a6e] mt-0.5">
                            Unit Price: ${activeProd.unitPriceUSD} USD
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 2. SELECT SHIPPING AGENT */}
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-emerald-600" />
                      <span>Destination Shipping Agent *</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAddAgentModal(true)}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Add Shipping Agent</span>
                    </button>
                  </div>
                  <select
                    value={dispatchAgentId}
                    onChange={(e) => setDispatchAgentId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    {availableAgents.map((ag: any) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name} ({ag.clearingPort || 'Dhaka Station'}) — {ag.contactPerson || 'C&F Lead'}
                      </option>
                    ))}
                  </select>
                  {availableAgents.length === 0 && (
                    <p className="text-xs text-rose-500 mt-1 font-medium">
                      No shipping agent available. Click "+ Add Shipping Agent" above to create one.
                    </p>
                  )}
                </div>

                {/* 3. AWB & FREIGHT MODE */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Airway Bill / Tracking (AWB)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. AWB-EK582-9901"
                    value={dispatchAwb}
                    onChange={(e) => setDispatchAwb(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 text-sm font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Freight Mode</label>
                  <select
                    value={dispatchMode}
                    onChange={(e) => setDispatchMode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="air">Air Cargo</option>
                    <option value="sea">Sea Freight</option>
                  </select>
                </div>

                {/* 4. TOTAL UNITS IN CONSIGNMENT */}
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">
                      Total Units in Consignment *
                    </label>
                    <span className="text-xs font-medium text-emerald-700">
                      Unlimited quantity allowed
                    </span>
                  </div>
                  <input
                    type="number"
                    min="1"
                    required
                    value={dispatchUnits}
                    onChange={(e) => setDispatchUnits(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-lg font-extrabold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* 5. LIVE CONSIGNMENT VALUATION */}
                {(() => {
                  const sel = products.find((p) => p.id === selectedProductForDispatch) || products[0];
                  if (!sel || dispatchUnits <= 0) return null;
                  const totalVal = dispatchUnits * sel.unitPriceUSD;
                  return (
                    <div className="sm:col-span-2 bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-bold text-emerald-900">
                        Consignment Valuation:
                      </span>
                      <span className="font-extrabold text-emerald-800 text-sm sm:text-base">
                        {dispatchUnits} units × ${sel.unitPriceUSD} = ${totalVal.toLocaleString()} USD
                      </span>
                    </div>
                  );
                })()}

                {/* 6. NOTES */}
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Notes (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 25 units packed in secure anti-static boxes."
                    value={dispatchNotes}
                    onChange={(e) => setDispatchNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowDispatchModal(false)}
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
                      <span>Dispatching to Agent...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Confirm &amp; Dispatch {dispatchUnits} Units</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONSIGNMENT DISPATCH SUMMARY & AGENT PORTAL RECEIPT */}
      {showDispatchSummaryModal && lastDispatchedSummary && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => {
            setShowDispatchSummaryModal(false);
            setLastDispatchedSummary(null);
          }}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-emerald-600 to-teal-700 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-xs">
                    <CheckCircle2 className="w-7 h-7 text-emerald-200" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-white/20 text-emerald-100 border border-white/20">
                        Consignment Dispatched
                      </span>
                      <span className="text-xs font-semibold text-emerald-100">
                        {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-2xl text-white tracking-tight">
                      Dispatch Summary Receipt
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowDispatchSummaryModal(false);
                    setLastDispatchedSummary(null);
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* Live Sync Notice */}
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs sm:text-sm font-bold text-emerald-900">
                    Received in Shipping Agent Portal ({lastDispatchedSummary.shippingAgentName})
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-700 bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                  LIVE SYNCED
                </span>
              </div>

              {/* AWB Tracking Header Card */}
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                    Airway Bill / Tracking (AWB)
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-base sm:text-lg font-extrabold text-[#0c4a6e]">
                      {lastDispatchedSummary.trackingAirwayBill}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(lastDispatchedSummary.trackingAirwayBill);
                        setCopiedSummaryAwb(true);
                        setTimeout(() => setCopiedSummaryAwb(false), 2000);
                        showToast('AWB copied to clipboard!');
                      }}
                      className="p-1 rounded-md text-slate-500 hover:text-sky-700 hover:bg-slate-200 transition-colors cursor-pointer"
                      title="Copy AWB Tracking Number"
                    >
                      {copiedSummaryAwb ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                    Freight Mode
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-sky-100 text-sky-800 mt-1">
                    <Plane className="w-3.5 h-3.5" />
                    <span>{lastDispatchedSummary.mode === 'sea' ? 'Sea Freight' : 'Air Cargo'}</span>
                  </span>
                </div>
              </div>

              {/* Dispatched Product Breakdown Card */}
              <div className="border border-slate-200 rounded-2xl p-4 sm:p-5 bg-white shadow-2xs space-y-4">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                  Dispatched Product Items
                </span>

                <div className="flex items-start sm:items-center gap-4">
                  <img
                    src={lastDispatchedSummary.productImage}
                    alt={lastDispatchedSummary.productModel}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-slate-200 shadow-2xs shrink-0 bg-white"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-extrabold text-slate-900 text-base sm:text-lg">
                        {lastDispatchedSummary.productModel}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {lastDispatchedSummary.productGrade}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      {lastDispatchedSummary.productSpecs}
                    </p>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs sm:text-sm">
                      <span className="text-slate-600 font-medium">
                        Dispatched: <strong className="text-slate-900">{lastDispatchedSummary.totalUnitsInShipment} Units</strong>
                      </span>
                      <span className="font-extrabold text-emerald-700 text-sm sm:text-base">
                        Total Value: ${Number(lastDispatchedSummary.totalValueUSD).toLocaleString()} USD
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Assigned Shipping Agent Card */}
              <div className="border border-slate-200 rounded-2xl p-4 sm:p-5 bg-slate-50/80 space-y-2.5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                  Forwarding / Clearing Agent
                </span>
                <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                      {lastDispatchedSummary.shippingAgentName}
                    </h4>
                    <p className="text-xs text-slate-600 font-medium flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>Station: {lastDispatchedSummary.clearingPort}</span>
                      <span>•</span>
                      <span>Contact: {lastDispatchedSummary.agentContact} ({lastDispatchedSummary.agentPhone})</span>
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
                    Flight Dispatched
                  </span>
                </div>
              </div>

              {/* 4-Stage Progress Tracker */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                  Logistics Progression
                </span>
                <div className="grid grid-cols-4 gap-2 text-center pt-2">
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-emerald-500" />
                    <span className="text-[11px] font-bold text-emerald-700 block">1. Dispatched</span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-sky-400 animate-pulse" />
                    <span className="text-[11px] font-bold text-sky-700 block">2. Agent Intake</span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-slate-200" />
                    <span className="text-[11px] font-medium text-slate-400 block">3. Customs</span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-slate-200" />
                    <span className="text-[11px] font-medium text-slate-400 block">4. Hub Arrival</span>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowDispatchSummaryModal(false);
                    setLastDispatchedSummary(null);
                    setActiveTab('shipments');
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-sm font-bold border border-sky-200 transition-colors cursor-pointer"
                >
                  <Truck className="w-4 h-4 text-sky-600" />
                  <span>View in Shipments Tab</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowDispatchSummaryModal(false);
                    setLastDispatchedSummary(null);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD SHIPPING AGENT */}
      {showAddAgentModal && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowAddAgentModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 bg-gradient-to-r from-emerald-50 to-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#0c4a6e] text-lg">Add Shipping Agent</h3>
                  <p className="text-xs text-slate-500 font-medium">Add forwarding / C&amp;F clearing partner</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddAgentModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateShippingAgent} className="p-5 space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Shipping Agency Name *
                </label>
                <input
                  type="text"
                  required
                  value={newAgentName}
                  onChange={(e) => setNewAgentName(e.target.value)}
                  placeholder="e.g. Skyline Express Freight Ltd"
                  className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Clearing Port / Station *
                </label>
                <select
                  value={newAgentPort}
                  onChange={(e) => setNewAgentPort(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="Dhaka Airport Cargo (DAC)">Dhaka Airport Cargo (DAC) - Air Freight</option>
                  <option value="Chattogram Sea Port (CTG)">Chattogram Sea Port (CTG) - Sea Cargo</option>
                  <option value="Benapole Land Port">Benapole Land Port</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Contact Person Name
                </label>
                <input
                  type="text"
                  value={newAgentContact}
                  onChange={(e) => setNewAgentContact(e.target.value)}
                  placeholder="e.g. Md. Nazrul Islam (C&F Lead)"
                  className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={newAgentPhone}
                    onChange={(e) => setNewAgentPhone(e.target.value)}
                    placeholder="e.g. +880 1711 000000"
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={newAgentEmail}
                    onChange={(e) => setNewAgentEmail(e.target.value)}
                    placeholder="e.g. ops@agent.com"
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddAgentModal(false)}
                  className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingAgent}
                  className="px-5 py-2 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  {isCreatingAgent ? 'Saving...' : 'Add & Select Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: EDIT PRODUCT */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-sky-50 to-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#0c4a6e] text-xl">Edit Product</h3>
                  <p className="text-xs text-slate-500 font-medium">Update hardware details, photo, or status</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateProduct} className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Photo Update */}
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1.5 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-sky-600" />
                    <span>Product Device Photo</span>
                  </label>
                  <div className="flex items-center gap-3.5 p-3 bg-sky-50/60 border border-sky-200 rounded-2xl">
                    <img
                      src={editingProduct.image}
                      alt={editingProduct.model}
                      className="w-16 h-16 object-cover rounded-xl border border-sky-300 shadow-2xs shrink-0 bg-white"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {editImageFileName || 'Current product photo'}
                      </p>
                      <label className="inline-block mt-1 text-xs font-bold text-sky-700 hover:text-sky-900 cursor-pointer hover:underline">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleEditImageFileChange}
                          className="hidden"
                        />
                        Upload new photo
                      </label>
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        {PRESET_PRODUCT_IMAGES.map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => {
                              setEditingProduct({
                                ...editingProduct,
                                image: preset.image,
                              });
                              setEditImageFileName(preset.name);
                            }}
                            className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white hover:bg-sky-100 border border-slate-200 text-slate-700 cursor-pointer"
                          >
                            {preset.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Product Model Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.model}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, model: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Brand</label>
                  <input
                    type="text"
                    value={editingProduct.brand}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, brand: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Storage</label>
                  <input
                    type="text"
                    value={editingProduct.storage}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, storage: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Color</label>
                  <input
                    type="text"
                    value={editingProduct.color}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, color: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Grade</label>
                  <select
                    value={editingProduct.grade}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        grade: e.target.value as any,
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="Pristine A+">Pristine A+</option>
                    <option value="Excellent A">Excellent A</option>
                    <option value="Good B">Good B</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Quantity (Units) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingProduct.units}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        units: Number(e.target.value) || 1,
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Unit Price (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingProduct.unitPriceUSD}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        unitPriceUSD: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-bold text-[#0c4a6e] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    IMEI / Serial Number
                  </label>
                  <input
                    type="text"
                    value={editingProduct.imeiOrSerial}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        imeiOrSerial: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-mono font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Status</label>
                  <select
                    value={editingProduct.status}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        status: e.target.value as any,
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="Ready for Dispatch">Ready for Dispatch</option>
                    <option value="In Transit to Agent">In Transit to Agent</option>
                    <option value="At Station">At Station</option>
                    <option value="Delivered to HQ Hub">Delivered to HQ Hub</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: DELETE PRODUCT CONFIRMATION */}
      {deletingProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setDeletingProduct(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 bg-gradient-to-r from-rose-50 to-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-rose-900 text-lg">Delete Product</h3>
                  <p className="text-xs text-slate-500 font-medium">Remove item from catalog</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <img
                  src={deletingProduct.image}
                  alt={deletingProduct.model}
                  className="w-14 h-14 object-cover rounded-xl border border-slate-200 shrink-0 bg-white"
                />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{deletingProduct.model}</h4>
                  <p className="text-xs text-slate-500">
                    {deletingProduct.brand} • {deletingProduct.storage} • {deletingProduct.color}
                  </p>
                  <p className="text-xs font-semibold text-slate-700 mt-1">
                    {deletingProduct.units} Units • ${deletingProduct.unitPriceUSD} USD
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <p className="text-xs text-rose-800 font-medium leading-relaxed">
                  Are you sure you want to delete this product? It will be removed from your active supplier inventory catalog immediately.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeletingProduct(null)}
                  className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteProduct}
                  className="px-5 py-2 text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Product</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
