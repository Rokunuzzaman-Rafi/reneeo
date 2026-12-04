import React, { useState, useEffect } from 'react';
import {
  Truck,
  CheckCircle2,
  Clock,
  Printer,
  ExternalLink,
  X,
  Copy,
  Check,
  MapPin,
  Phone,
  ShieldCheck,
  AlertCircle,
  QrCode,
  Barcode,
  Settings,
  ChevronRight,
  Package,
  Zap,
  ArrowRight,
  RefreshCw,
  Sliders,
  DollarSign,
  User,
  Key,
  Lock,
  Globe,
  Radio,
} from 'lucide-react';
import { Order } from '../data';
import { AdminApi } from '../api';

// Provider options supported
export interface CourierSettingsData {
  defaultProvider: string;
  pickupHub: string;
  pickupAddress: string;
  pickupPhone: string;
  autoDispatchOnPack?: boolean;
  steadfast?: {
    apiKey: string;
    secretKey: string;
    liveMode: boolean;
    autoCreateConsignment?: boolean;
  };
  pathao?: {
    clientId: string;
    clientSecret: string;
    username?: string;
    password?: string;
    storeId: string;
    liveMode: boolean;
    defaultDeliveryType?: string;
  };
  redx?: {
    apiToken: string;
    pickupStore: string;
    deliveryAreaId?: number;
    liveMode: boolean;
  };
  paperfly?: {
    username: string;
    password: string;
    key?: string;
    maxWeight?: number;
    liveMode: boolean;
  };
  inHouse?: {
    riderFleetCount: number;
    sameDayCutoff: string;
    requireHandoverOtp: boolean;
    riders?: Array<{ id: string; name: string; phone: string; vehicle: string }>;
  };
}

export const COURIER_PROVIDERS = [
  {
    id: 'Steadfast',
    name: 'Steadfast Courier',
    tagline: 'Best nationwide COD coverage & 24h Dhaka delivery',
    badge: 'Popular & Recommended',
    badgeColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    iconColor: 'from-emerald-500 to-teal-600',
    codFee: '1%',
    coverage: '64 Districts Doorstep',
  },
  {
    id: 'Pathao',
    name: 'Pathao Logistics',
    tagline: 'Same-day express delivery in Dhaka & Chittagong',
    badge: 'Fast Urban',
    badgeColor: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
    iconColor: 'from-rose-500 to-red-600',
    codFee: '1%',
    coverage: 'Metro & Sub-urban',
  },
  {
    id: 'RedX',
    name: 'RedX Delivery',
    tagline: 'Tech-enabled parcel delivery with real-time GPS tracking',
    badge: 'Reliable',
    badgeColor: 'bg-red-500/10 text-red-600 border-red-500/20',
    iconColor: 'from-red-500 to-amber-600',
    codFee: '1%',
    coverage: 'Nationwide',
  },
  {
    id: 'Paperfly',
    name: 'Paperfly Go',
    tagline: 'Deep union-level doorstep delivery across Bangladesh',
    badge: 'Deep Rural',
    badgeColor: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    iconColor: 'from-blue-500 to-cyan-600',
    codFee: '1.5%',
    coverage: '4500+ Unions',
  },
  {
    id: 'In-House Express',
    name: 'Reneoo In-House VIP Fleet',
    tagline: 'White-glove 3-hour doorstep delivery with technician setup',
    badge: 'Flagship Service',
    badgeColor: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
    iconColor: 'from-purple-600 to-indigo-600',
    codFee: '0%',
    coverage: 'Dhaka City Only',
  },
];

/* =========================================================================
   1. 1-CLICK COURIER DISPATCH MODAL
   ========================================================================= */

interface CourierDispatchModalProps {
  order: Order;
  onClose: () => void;
  onSuccess: (updatedOrder: Order, consignment: any) => void;
  defaultProvider?: string;
  pickupHub?: string;
}

export const CourierDispatchModal: React.FC<CourierDispatchModalProps> = ({
  order,
  onClose,
  onSuccess,
  defaultProvider = 'Steadfast',
  pickupHub = 'Reneoo Central Hub (Dhanmondi)',
}) => {
  const [selectedCourier, setSelectedCourier] = useState(defaultProvider);
  const [targetHub, setTargetHub] = useState(pickupHub);
  const [serialOrBarcode, setSerialOrBarcode] = useState(order.assignedDeviceUnitId || '');
  const [customNotes, setCustomNotes] = useState(
    'Fragile certified smartphone. Please handle with care and verify customer phone number before handover.',
  );

  // Courier-specific configurations
  const [pathaoDeliveryType, setPathaoDeliveryType] = useState<'48h' | '12h'>('48h');
  const [parcelWeight, setParcelWeight] = useState<number>(0.5);
  const [assignedRider, setAssignedRider] = useState(
    'Md. Rafiqul Islam (VIP Rider Fleet #04 - Bike - 01711-998811)',
  );
  const [handoverOtp] = useState(String(Math.floor(1000 + ((order.total + 3388) % 9000))));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Calculate default COD
  const isPaid = order.paymentStatus === 'Paid';
  const autoCodAmount = isPaid
    ? 0
    : order.isPreorder && order.depositAmount
    ? Math.max(0, order.total - order.depositAmount)
    : order.total;

  const [codAmount, setCodAmount] = useState<number>(autoCodAmount);

  const handleDispatch = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await AdminApi.dispatchOrderCourier(order.id, {
        courierName: selectedCourier,
        codAmount: Number(codAmount) || 0,
        pickupHub: targetHub,
        barcodeOrSerial: serialOrBarcode.trim() || undefined,
        courierNotes: customNotes.trim() || undefined,
        deliveryType: selectedCourier === 'Pathao' ? pathaoDeliveryType : undefined,
        parcelWeight: parcelWeight,
        assignedRider: selectedCourier === 'In-House Express' ? assignedRider : undefined,
        deliveryOtp: selectedCourier === 'In-House Express' ? handoverOtp : undefined,
      });

      if (res && res.order) {
        onSuccess(res.order, res.consignment);
      } else {
        throw new Error('Unexpected response from server');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to dispatch order with courier');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-sky-100 w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Zap className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-200">
                  Instant Courier Fulfillment
                </span>
                <span className="bg-emerald-400 text-slate-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                  Production Ready
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-white">
                Dispatch Order #{order.id}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Summary Card */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase text-[#64809c] block">Recipient</span>
              <p className="text-xs font-bold text-[#0c4a6e]">{order.customerName}</p>
              <p className="text-[11px] text-[#33506e]">{order.customerPhone}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#64809c] block">Delivery Destination</span>
              <p className="text-xs font-semibold text-[#0c4a6e]">
                {order.shippingAddress?.area || 'Gulshan 2'}, {order.shippingAddress?.city || 'Dhaka'}
              </p>
              <p className="text-[11px] text-[#64809c] truncate">{order.shippingAddress?.line1 || 'Address'}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#64809c] block">Payment / COD Due</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xs font-extrabold text-[#0c4a6e]">
                  ৳{codAmount.toLocaleString()}
                </span>
                {isPaid ? (
                  <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-1.5 py-0.2 rounded-md">
                    Prepaid (৳0 COD)
                  </span>
                ) : (
                  <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-1.5 py-0.2 rounded-md">
                    COD to Collect
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Courier Provider Select */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#0c4a6e] uppercase tracking-wider block">
              Select Courier Partner
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {COURIER_PROVIDERS.map((p) => {
                const isSelected = selectedCourier === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedCourier(p.id)}
                    className={`px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50/80 shadow-xs ring-2 ring-sky-500/20 text-[#0c4a6e] font-extrabold'
                        : 'border-slate-200 hover:border-sky-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold'
                    }`}
                  >
                    <span className="text-xs">{p.name}</span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-sky-600 ring-4 ring-sky-100 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* COURIER-SPECIFIC PRODUCTION CONTROLS */}
          {selectedCourier === 'Pathao' && (
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <h4 className="text-xs font-bold text-rose-900 uppercase tracking-wider">
                  Pathao Aladdin Express Parameters
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-rose-950 block mb-1">Delivery Speed</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPathaoDeliveryType('48h')}
                      className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold border transition-all ${
                        pathaoDeliveryType === '48h'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-white text-rose-800 border-rose-200'
                      }`}
                    >
                      Standard (48 Hours)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPathaoDeliveryType('12h')}
                      className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold border transition-all ${
                        pathaoDeliveryType === '12h'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-white text-rose-800 border-rose-200'
                      }`}
                    >
                      On-Demand (12 Hours)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-rose-950 block mb-1">Item Weight</label>
                  <select
                    value={parcelWeight}
                    onChange={(e) => setParcelWeight(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-xl border border-rose-200 text-xs font-medium bg-white text-rose-900"
                  >
                    <option value={0.5}>0.5 KG (Certified Phone / Watch)</option>
                    <option value={1.0}>1.0 KG (Tablet / Accessory Box)</option>
                    <option value={2.0}>2.0 KG (MacBook / Laptop)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {selectedCourier === 'RedX' && (
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                  RedX Delivery Settings
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[11px] font-bold text-slate-600 block">Pickup Store / Hub:</span>
                  <span className="font-semibold text-slate-800">Reneoo Central Hub (Dhanmondi)</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-600 block">Linehaul Routing:</span>
                  <span className="font-semibold text-slate-800">Dhanmondi Central Sorting Hub</span>
                </div>
              </div>
            </div>
          )}

          {selectedCourier === 'Paperfly' && (
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Paperfly Go Union Coverage
                </h4>
              </div>
              <p className="text-[11px] text-blue-800">
                Direct doorstep dispatch to 4,500+ unions outside Dhaka. Automated fragile electronics insurance and cash collection verified.
              </p>
            </div>
          )}

          {selectedCourier === 'In-House Express' && (
            <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
                  <h4 className="text-xs font-bold text-purple-950 uppercase tracking-wider">
                    Reneoo VIP White-Glove Handover
                  </h4>
                </div>
                <div className="flex items-center gap-1.5 bg-purple-200/80 text-purple-900 px-2.5 py-0.5 rounded-full text-[11px] font-black font-mono">
                  <span>HANDOVER OTP: {handoverOtp}</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-purple-950 block mb-1">
                  Assign Dedicated Internal Technician / Rider
                </label>
                <select
                  value={assignedRider}
                  onChange={(e) => setAssignedRider(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-purple-200 text-xs font-medium bg-white text-purple-900"
                >
                  <option value="Md. Rafiqul Islam (VIP Rider Fleet #04 - Bike - 01711-998811)">
                    Md. Rafiqul Islam (VIP Rider Fleet #04 - Bike - 01711-998811)
                  </option>
                  <option value="Tariqul Anam (VIP Van Fleet #02 - 01819-223344)">
                    Tariqul Anam (VIP Van Fleet #02 - Air Conditioned Van - 01819-223344)
                  </option>
                  <option value="Kamrul Hasan (VIP Rapid Bike #07 - 01912-334455)">
                    Kamrul Hasan (VIP Rapid Bike #07 - Electric Bike - 01912-334455)
                  </option>
                </select>
                <span className="text-[10px] text-purple-700 block mt-1">
                  Technician will unbox in front of customer, inspect battery health, and verify handover OTP.
                </span>
              </div>
            </div>
          )}

          {/* Form Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-[#0c4a6e] block mb-1.5">
                Dispatch Hub / Origin
              </label>
              <select
                value={targetHub}
                onChange={(e) => setTargetHub(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-sky-200 text-xs font-medium text-[#1e3a5f] bg-white focus:outline-none focus:border-sky-500"
              >
                <option value="Reneoo Central Hub (Dhanmondi)">Reneoo Central Hub (Dhanmondi)</option>
                <option value="Tejgaon Central Warehouse & Hub">Tejgaon Central Warehouse & Hub</option>
                <option value="Chittagong Agrabad Regional Hub">Chittagong Agrabad Regional Hub</option>
                <option value="Sylhet Zindabazar Fulfillment Center">Sylhet Zindabazar Fulfillment Center</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#0c4a6e] block mb-1.5">
                Cash On Delivery (COD) Amount to Collect
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">৳</span>
                <input
                  type="number"
                  value={codAmount}
                  onChange={(e) => setCodAmount(Number(e.target.value))}
                  className="w-full pl-8 pr-3.5 py-2 rounded-xl border border-sky-200 text-xs font-bold text-[#1e3a5f] bg-white focus:outline-none focus:border-sky-500"
                  placeholder="0"
                />
              </div>
              <span className="text-[10px] text-slate-400 block mt-1">
                {isPaid ? 'Customer already paid in full. Keep ৳0 for no rider collection.' : 'Order amount to collect upon doorstep delivery.'}
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-[#0c4a6e] block mb-1.5">
                Assign Unit IMEI / Serial (Optional)
              </label>
              <div className="relative">
                <Barcode className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={serialOrBarcode}
                  onChange={(e) => setSerialOrBarcode(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-sky-200 text-xs font-medium text-[#1e3a5f] bg-white focus:outline-none focus:border-sky-500"
                  placeholder="Scan IMEI or Serial barcode..."
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#0c4a6e] block mb-1.5">
                Special Delivery Instructions
              </label>
              <input
                type="text"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-sky-200 text-xs font-medium text-[#1e3a5f] bg-white focus:outline-none focus:border-sky-500"
                placeholder="Fragile, tamper seal, etc."
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-[11px] text-[#64809c] flex items-center gap-1.5 shrink min-w-0">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="truncate sm:whitespace-normal">Tracking number and consignment will be generated instantly.</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDispatch}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#075985] text-white text-xs font-bold shadow-md shadow-sky-600/25 transition-all cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Connecting to {selectedCourier}...</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span>1-Click Dispatch via {selectedCourier}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   2. PRINTABLE 4x6" THERMAL SHIPPING LABEL / WAYBILL MODAL
   ========================================================================= */

interface CourierWaybillModalProps {
  orderId: string;
  onClose: () => void;
}

export const CourierWaybillModal: React.FC<CourierWaybillModalProps> = ({ orderId, onClose }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchWaybill = async () => {
      try {
        setLoading(true);
        const res = await AdminApi.getOrderWaybill(orderId);
        if (active) setData(res);
      } catch (err: any) {
        if (active) setError(err?.message || 'Failed to load waybill');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchWaybill();
    return () => {
      active = false;
    };
  }, [orderId]);

  const handlePrint = () => {
    window.print();
  };

  const isPathao = data?.courierName?.toLowerCase().includes('pathao');
  const isRedX = data?.courierName?.toLowerCase().includes('redx');
  const isPaperfly = data?.courierName?.toLowerCase().includes('paperfly');
  const isInHouse = data?.courierName?.toLowerCase().includes('in-house');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-sky-100 w-full max-w-xl overflow-hidden my-6">
        {/* Modal Top Bar */}
        <div className="bg-slate-900 text-white p-4 px-6 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2.5">
            <Printer className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold">Courier Shipping Label & Waybill</h3>
            <span className="text-[10px] bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full font-semibold">
              4x6" Thermal Ready
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              type="button"
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-[#0284c7] text-white text-xs font-bold flex items-center gap-1.5 hover:shadow-md transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Label</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto max-h-[80vh]">
          {loading && (
            <div className="py-16 text-center text-slate-500">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-sky-500 mb-3" />
              <p className="text-xs font-bold">Generating Courier Thermal Waybill...</p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          {data && (
            <div
              id="printable-waybill"
              className="bg-white border-2 border-black p-5 rounded-lg space-y-4 text-black font-sans shadow-sm"
              style={{ minHeight: '520px' }}
            >
              {/* Waybill Header with Carrier Logo / Style */}
              <div className="border-b-2 border-black pb-3 flex items-start justify-between">
                <div>
                  <span className="text-[10px] uppercase font-black tracking-widest text-slate-600 block">
                    {isInHouse ? 'RENEOO VIP FLEET PROTOCOL' : 'COURIER CONSIGNMENT MANIFEST'}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <h1 className="text-2xl font-black tracking-tight">{data.courierName?.toUpperCase()}</h1>
                    {isInHouse && (
                      <span className="bg-purple-100 text-purple-900 border border-purple-300 text-[10px] font-extrabold px-2 py-0.5 rounded">
                        WHITE GLOVE
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-slate-700">
                    Hub: {data.merchant?.hub} {data.courierDetails?.hubCode ? `(${data.courierDetails.hubCode})` : ''}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold block text-slate-500">Order ID</span>
                  <span className="text-base font-black font-mono">#{data.orderId}</span>
                  <span className="block text-[10px] text-slate-500 font-mono mt-0.5">
                    {new Date(data.dispatchedAt || Date.now()).toLocaleDateString('en-GB')}
                  </span>
                </div>
              </div>

              {/* Barcode Block */}
              <div className="text-center py-2 border-b-2 border-black">
                {/* Visual Barcode Bars */}
                <div className="flex items-center justify-center gap-[2px] h-12 mb-1">
                  {Array.from({ length: 48 }).map((_, i) => (
                    <div
                      key={i}
                      className="bg-black"
                      style={{
                        width: i % 5 === 0 ? '4px' : i % 3 === 0 ? '3px' : '1.5px',
                        height: '100%',
                      }}
                    />
                  ))}
                </div>
                <span className="font-mono text-sm font-extrabold tracking-widest uppercase">
                  {data.barcode || data.waybillNumber}
                </span>
              </div>

              {/* COD Box - Critical in BD e-commerce */}
              <div
                className={`p-3.5 border-2 border-black rounded-md flex items-center justify-between ${
                  data.payment?.isPrepaid ? 'bg-slate-100' : 'bg-amber-100'
                }`}
              >
                <div>
                  <span className="text-[10px] uppercase font-black block tracking-wider">
                    {data.payment?.isPrepaid ? 'PAYMENT STATUS' : 'CASH ON DELIVERY (COD) DUE'}
                  </span>
                  <span className="text-2xl font-black">
                    {data.payment?.isPrepaid ? 'PREPAID - ৳0' : `৳${data.payment?.codAmountToCollect?.toLocaleString()}`}
                  </span>
                </div>
                <div className="text-right text-[11px] font-bold">
                  <span className="block uppercase">{data.payment?.method}</span>
                  <span className="block text-slate-600">Weight: {data.parcel?.weightKg} KG</span>
                </div>
              </div>

              {/* In-House Handover OTP Verification (If In-House Fleet) */}
              {isInHouse && (
                <div className="p-3 border-2 border-purple-900 bg-purple-50 rounded flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-purple-900 block">
                      CUSTOMER HANDOVER VERIFICATION OTP
                    </span>
                    <span className="text-xs text-purple-800 font-medium">
                      Customer must provide this 4-digit code to technician upon delivery:
                    </span>
                  </div>
                  <span className="text-2xl font-black font-mono tracking-widest text-purple-900 bg-white px-3 py-1 rounded border border-purple-400">
                    {data.courierDetails?.handoverOtp || '7721'}
                  </span>
                </div>
              )}

              {/* Two Column Sender / Recipient */}
              <div className="grid grid-cols-2 gap-3 text-xs border-b-2 border-black pb-3">
                <div className="border-r border-slate-300 pr-2 space-y-1">
                  <span className="text-[10px] font-black uppercase text-slate-600 block">Deliver To (Customer)</span>
                  <p className="font-black text-sm">{data.recipient?.name}</p>
                  <p className="font-bold font-mono">{data.recipient?.phone}</p>
                  <p className="text-[11px] leading-tight text-slate-800">{data.recipient?.address}</p>
                  <p className="font-bold text-[11px] uppercase">
                    {data.recipient?.area}, {data.recipient?.city}
                  </p>
                </div>

                <div className="pl-1 space-y-1">
                  <span className="text-[10px] font-black uppercase text-slate-600 block">Shipped From (Sender)</span>
                  <p className="font-bold text-xs">{data.merchant?.name}</p>
                  <p className="text-[11px] text-slate-700 leading-tight">{data.merchant?.address}</p>
                  <p className="font-mono font-bold text-[11px]">Hotline: {data.merchant?.hotline}</p>
                  <p className="text-[10px] text-slate-600">{data.merchant?.supportEmail}</p>
                </div>
              </div>

              {/* Contents & Instructions */}
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between font-bold">
                  <span>Item: Certified Hardware Device ({data.parcel?.itemCount} unit)</span>
                  <span>Type: {data.parcel?.type}</span>
                </div>
                <div className="p-2 bg-slate-100 rounded border border-slate-300 text-[10px] font-bold uppercase text-slate-700">
                  {data.parcel?.handlingInstructions}
                </div>
                <p className="text-[10px] text-slate-500 italic">
                  Note: {data.notes}
                </p>
              </div>

              {/* Waybill Footer */}
              <div className="pt-2 border-t border-slate-300 flex items-center justify-between text-[9px] text-slate-500 font-mono">
                <span>Reneoo Cloud OS • Authorized Courier Partner Manifest</span>
                <span>Track: {data.waybillNumber}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   3. LIVE COURIER TRACKING TIMELINE MODAL
   ========================================================================= */

interface CourierTrackingModalProps {
  orderId: string;
  onClose: () => void;
}

export const CourierTrackingModal: React.FC<CourierTrackingModalProps> = ({ orderId, onClose }) => {
  const [trackData, setTrackData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadTracking = async () => {
      try {
        setLoading(true);
        const res = await AdminApi.trackOrderCourier(orderId);
        if (active) setTrackData(res);
      } catch (err: any) {
        if (active) setError(err?.message || 'Failed to load tracking');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadTracking();
    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-sky-100 w-full max-w-lg overflow-hidden my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-[#0c4a6e] text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20">
              <Truck className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300">Live Logistics Tracker</span>
              <h2 className="text-lg font-extrabold text-white">Order #{orderId}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {loading && (
            <div className="py-12 text-center text-slate-500">
              <RefreshCw className="w-7 h-7 animate-spin mx-auto text-sky-500 mb-2" />
              <p className="text-xs font-bold">Querying Courier Gateway...</p>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          {trackData && (
            <>
              {/* Partner Banner */}
              <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Courier Partner</span>
                  <span className="text-sm font-black text-[#0c4a6e]">{trackData.courier}</span>
                  <span className="block text-xs font-mono font-bold text-[#0284c7] mt-0.5">
                    {trackData.trackingNumber}
                  </span>
                </div>
                {trackData.trackingUrl && (
                  <a
                    href={trackData.trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0284c7] hover:bg-sky-50 transition-colors shadow-2xs"
                  >
                    <span>External Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Status Stepper */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-[#0c4a6e] uppercase tracking-wider">
                  Consignment Milestones
                </h4>

                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {trackData.events?.map((ev: any, idx: number) => {
                    const isDone = ev.completed;
                    return (
                      <div key={idx} className="relative">
                        <div
                          className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 ${
                            isDone
                              ? 'bg-emerald-500 border-white text-white shadow-xs'
                              : 'bg-white border-slate-300 text-slate-400'
                          }`}
                        >
                          {isDone ? <Check className="w-3 h-3 stroke-[3]" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                        </div>
                        <div>
                          <div className="flex items-center justify-between">
                            <span className={`text-xs font-bold ${isDone ? 'text-[#0c4a6e]' : 'text-slate-400'}`}>
                              {ev.title}
                            </span>
                            {ev.timestamp && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{ev.description}</p>
                          <span className="text-[10px] text-sky-600 font-medium flex items-center gap-1 mt-0.5">
                            <MapPin className="w-2.5 h-2.5" />
                            {ev.location}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   4. COURIER SETTINGS & API CREDENTIALS CONFIGURATION MODAL (ALL 5 PROVIDERS)
   ========================================================================= */

interface CourierSettingsModalProps {
  onClose: () => void;
  onSaved: (settings: CourierSettingsData) => void;
}

export const CourierSettingsModal: React.FC<CourierSettingsModalProps> = ({ onClose, onSaved }) => {
  const [activeTab, setActiveTab] = useState<'general' | 'steadfast' | 'pathao' | 'redx' | 'paperfly' | 'inhouse'>('general');

  const [settings, setSettings] = useState<CourierSettingsData>({
    defaultProvider: 'Steadfast',
    pickupHub: 'Reneoo Central Hub (Dhanmondi)',
    pickupAddress: 'House 18, Road 27, Dhanmondi, Dhaka 1209',
    pickupPhone: '+880 1711 002233',
    autoDispatchOnPack: false,
    steadfast: {
      apiKey: 'st_live_k94j2026x',
      secretKey: 'st_sec_88492019',
      liveMode: true,
      autoCreateConsignment: true,
    },
    pathao: {
      clientId: 'pth_app_77491',
      clientSecret: 'pth_sec_991823',
      username: 'dispatch@reneoo.com',
      password: '••••••••',
      storeId: 'store_dhaka_01',
      liveMode: false,
      defaultDeliveryType: '48h',
    },
    redx: {
      apiToken: 'rdx_tok_4481920',
      pickupStore: 'Dhanmondi Central Hub',
      deliveryAreaId: 1042,
      liveMode: false,
    },
    paperfly: {
      username: 'reneoo_bd',
      password: '•••',
      key: 'pf_live_sec_99',
      maxWeight: 1.0,
      liveMode: false,
    },
    inHouse: {
      riderFleetCount: 4,
      sameDayCutoff: '16:00',
      requireHandoverOtp: true,
    },
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ provider: string; success: boolean; message: string; latency?: number } | null>(null);

  useEffect(() => {
    let active = true;
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await AdminApi.getCourierSettings();
        if (active && res) {
          setSettings((prev) => ({ ...prev, ...res }));
        }
      } catch (err) {
        console.warn('Could not load courier settings, using defaults');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchSettings();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      const res = await AdminApi.updateCourierSettings(settings);
      setSaveSuccess(true);
      onSaved(res || settings);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1000);
    } catch (err) {
      alert('Failed to save courier settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTestProviderPing = async (provider: string) => {
    setTestingProvider(provider);
    setTestResult(null);

    let creds: any = {};
    if (provider === 'Steadfast') creds = settings.steadfast;
    else if (provider === 'Pathao') creds = settings.pathao;
    else if (provider === 'RedX') creds = settings.redx;
    else if (provider === 'Paperfly') creds = settings.paperfly;
    else if (provider === 'In-House Express') creds = settings.inHouse;

    try {
      const res = await AdminApi.testCourierConnection(provider, creds);
      setTestResult({
        provider,
        success: res.success,
        message: res.message,
        latency: res.latencyMs,
      });
    } catch (err: any) {
      setTestResult({
        provider,
        success: false,
        message: err?.message || 'Connection test failed',
      });
    } finally {
      setTestingProvider(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-sky-100 w-full max-w-3xl overflow-hidden my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sky-200">Production Settings</span>
              <h2 className="text-xl font-extrabold text-white">Courier Gateways & API Configuration</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 p-2 bg-slate-100 border-b border-slate-200 overflow-x-auto">
          {[
            { id: 'general', label: 'General & Hub' },
            { id: 'steadfast', label: 'Steadfast' },
            { id: 'pathao', label: 'Pathao Logistics' },
            { id: 'redx', label: 'RedX Delivery' },
            { id: 'paperfly', label: 'Paperfly Go' },
            { id: 'inhouse', label: 'In-House VIP Fleet' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-[#0284c7] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {testResult && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-bold flex items-center justify-between ${
                testResult.success
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border border-rose-200 text-rose-800'
              }`}
            >
              <span>{testResult.message}</span>
              {testResult.latency && (
                <span className="text-[10px] font-mono opacity-70">Latency: {testResult.latency}ms</span>
              )}
            </div>
          )}

          {/* TAB: GENERAL */}
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#0c4a6e] uppercase tracking-wider block mb-2">
                  Default 1-Click Courier Partner
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {['Steadfast', 'Pathao', 'RedX', 'Paperfly', 'In-House Express'].map((prov) => (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => setSettings({ ...settings, defaultProvider: prov })}
                      className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                        settings.defaultProvider === prov
                          ? 'border-sky-500 bg-sky-50 font-extrabold text-[#0284c7] ring-2 ring-sky-500/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-xs block">{prov}</span>
                      {prov === 'Steadfast' && (
                        <span className="text-[9px] text-emerald-600 font-bold block mt-0.5">Recommended</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-[#0c4a6e] uppercase tracking-wider">
                  Pickup Logistics Hub (Merchant Origin)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Hub Name</label>
                    <input
                      type="text"
                      value={settings.pickupHub}
                      onChange={(e) => setSettings({ ...settings, pickupHub: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-medium text-[#1e3a5f]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Hub Phone</label>
                    <input
                      type="text"
                      value={settings.pickupPhone}
                      onChange={(e) => setSettings({ ...settings, pickupPhone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-medium text-[#1e3a5f]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Pickup Address</label>
                    <input
                      type="text"
                      value={settings.pickupAddress}
                      onChange={(e) => setSettings({ ...settings, pickupAddress: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-medium text-[#1e3a5f]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: STEADFAST */}
          {activeTab === 'steadfast' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-[#0c4a6e]">Steadfast Courier API Gateway</h4>
                  <p className="text-xs text-slate-500">64 districts nationwide doorstep COD fulfillment</p>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.steadfast?.liveMode ?? true}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        steadfast: { ...(settings.steadfast || { apiKey: '', secretKey: '' }), liveMode: e.target.checked },
                      })
                    }
                    className="rounded text-sky-600"
                  />
                  <span className="text-xs font-bold text-emerald-700">Live Production Mode</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Steadfast API Key</label>
                  <input
                    type="text"
                    value={settings.steadfast?.apiKey || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        steadfast: { ...(settings.steadfast || { secretKey: '', liveMode: true }), apiKey: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                    placeholder="st_live_..."
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Secret Key</label>
                  <input
                    type="password"
                    value={settings.steadfast?.secretKey || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        steadfast: { ...(settings.steadfast || { apiKey: '', liveMode: true }), secretKey: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                    placeholder="••••••••••••"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleTestProviderPing('Steadfast')}
                  disabled={testingProvider === 'Steadfast'}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0c4a6e] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>{testingProvider === 'Steadfast' ? 'Testing...' : 'Test Steadfast API Ping'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB: PATHAO */}
          {activeTab === 'pathao' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-[#0c4a6e]">Pathao Logistics (Hermes OAuth2 API)</h4>
                  <p className="text-xs text-slate-500">Same-day and 48-hour express parcel delivery</p>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.pathao?.liveMode ?? false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pathao: {
                          ...(settings.pathao || { clientId: '', clientSecret: '', storeId: '' }),
                          liveMode: e.target.checked,
                        },
                      })
                    }
                    className="rounded text-sky-600"
                  />
                  <span className="text-xs font-bold text-slate-700">Live Production Mode</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Client ID</label>
                  <input
                    type="text"
                    value={settings.pathao?.clientId || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pathao: { ...(settings.pathao || { clientSecret: '', storeId: '', liveMode: false }), clientId: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                    placeholder="pth_app_..."
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Client Secret</label>
                  <input
                    type="password"
                    value={settings.pathao?.clientSecret || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pathao: { ...(settings.pathao || { clientId: '', storeId: '', liveMode: false }), clientSecret: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                    placeholder="••••••••••••"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Merchant Store ID</label>
                  <input
                    type="text"
                    value={settings.pathao?.storeId || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pathao: { ...(settings.pathao || { clientId: '', clientSecret: '', liveMode: false }), storeId: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                    placeholder="store_dhaka_01"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Default Delivery Speed</label>
                  <select
                    value={settings.pathao?.defaultDeliveryType || '48h'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pathao: { ...(settings.pathao || { clientId: '', clientSecret: '', storeId: '', liveMode: false }), defaultDeliveryType: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs bg-white"
                  >
                    <option value="48h">Normal Delivery (48 Hours)</option>
                    <option value="12h">On-Demand Express (12 Hours)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleTestProviderPing('Pathao')}
                  disabled={testingProvider === 'Pathao'}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0c4a6e] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-rose-500" />
                  <span>{testingProvider === 'Pathao' ? 'Testing...' : 'Test Pathao OAuth2 Ping'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB: REDX */}
          {activeTab === 'redx' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-[#0c4a6e]">RedX Delivery OpenAPI Gateway</h4>
                  <p className="text-xs text-slate-500">Automated parcel registration with automated hub sorting</p>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.redx?.liveMode ?? false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        redx: { ...(settings.redx || { apiToken: '', pickupStore: '' }), liveMode: e.target.checked },
                      })
                    }
                    className="rounded text-sky-600"
                  />
                  <span className="text-xs font-bold text-slate-700">Live Production Mode</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">RedX API Access Token (Bearer)</label>
                  <input
                    type="password"
                    value={settings.redx?.apiToken || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        redx: { ...(settings.redx || { pickupStore: '', liveMode: false }), apiToken: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                    placeholder="rdx_tok_..."
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Pickup Store Name</label>
                  <input
                    type="text"
                    value={settings.redx?.pickupStore || 'Dhanmondi Central Hub'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        redx: { ...(settings.redx || { apiToken: '', liveMode: false }), pickupStore: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Delivery Area ID</label>
                  <input
                    type="number"
                    value={settings.redx?.deliveryAreaId || 1042}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        redx: { ...(settings.redx || { apiToken: '', pickupStore: '', liveMode: false }), deliveryAreaId: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleTestProviderPing('RedX')}
                  disabled={testingProvider === 'RedX'}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0c4a6e] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>{testingProvider === 'RedX' ? 'Testing...' : 'Test RedX API Ping'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB: PAPERFLY */}
          {activeTab === 'paperfly' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-[#0c4a6e]">Paperfly Go REST Gateway</h4>
                  <p className="text-xs text-slate-500">Doorstep delivery to 4,500+ unions in rural and suburban Bangladesh</p>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.paperfly?.liveMode ?? false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paperfly: { ...(settings.paperfly || { username: '', password: '' }), liveMode: e.target.checked },
                      })
                    }
                    className="rounded text-sky-600"
                  />
                  <span className="text-xs font-bold text-slate-700">Live Production Mode</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">API Username</label>
                  <input
                    type="text"
                    value={settings.paperfly?.username || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paperfly: { ...(settings.paperfly || { password: '', liveMode: false }), username: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">API Password</label>
                  <input
                    type="password"
                    value={settings.paperfly?.password || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paperfly: { ...(settings.paperfly || { username: '', liveMode: false }), password: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleTestProviderPing('Paperfly')}
                  disabled={testingProvider === 'Paperfly'}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0c4a6e] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-blue-500" />
                  <span>{testingProvider === 'Paperfly' ? 'Testing...' : 'Test Paperfly Ping'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB: IN-HOUSE FLEET */}
          {activeTab === 'inhouse' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-extrabold text-[#0c4a6e]">Reneoo In-House VIP White-Glove Fleet</h4>
                <p className="text-xs text-slate-500">Internal dedicated courier fleet with customer handover OTP verification</p>
              </div>

              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-purple-950 block">Require Customer Handover OTP</span>
                    <span className="text-[11px] text-purple-700">Rider must enter 4-digit code provided by customer to mark order Delivered</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.inHouse?.requireHandoverOtp ?? true}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        inHouse: { ...(settings.inHouse || { riderFleetCount: 4, sameDayCutoff: '16:00' }), requireHandoverOtp: e.target.checked },
                      })
                    }
                    className="rounded text-purple-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-purple-200/60">
                  <div>
                    <label className="text-[11px] font-bold text-purple-950 block mb-1">Active Fleet Riders</label>
                    <input
                      type="number"
                      value={settings.inHouse?.riderFleetCount || 4}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          inHouse: { ...(settings.inHouse || { sameDayCutoff: '16:00', requireHandoverOtp: true }), riderFleetCount: Number(e.target.value) },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-purple-200 text-xs bg-white text-purple-900"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-purple-950 block mb-1">Same-Day Dispatch Cutoff</label>
                    <input
                      type="text"
                      value={settings.inHouse?.sameDayCutoff || '16:00'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          inHouse: { ...(settings.inHouse || { riderFleetCount: 4, requireHandoverOtp: true }), sameDayCutoff: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-purple-200 text-xs bg-white text-purple-900"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleTestProviderPing('In-House Express')}
                  disabled={testingProvider === 'In-House Express'}
                  className="px-3.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-xs font-bold text-purple-900 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-purple-600" />
                  <span>{testingProvider === 'In-House Express' ? 'Checking...' : 'Check Fleet Dispatcher'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-100 p-5 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500 font-medium">
            Active Partner: <strong className="text-[#0c4a6e]">{settings.defaultProvider}</strong>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#075985] text-white text-xs font-bold shadow-md shadow-sky-600/25 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : saveSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Courier Settings</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
