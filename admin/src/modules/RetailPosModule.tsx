import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  Search,
  CreditCard,
  QrCode,
  DollarSign,
  TrendingDown,
  Clock,
  Printer,
  CheckCircle2,
  Calendar,
  Sparkles,
  Info,
  ArrowUpRight,
  Barcode,
  User,
  Phone,
  ShieldCheck,
  AlertTriangle,
  Check,
  RotateCcw,
  FileText,
  Receipt,
  Coins,
  Building,
  X,
  ChevronDown,
  Layers,
  Zap,
} from 'lucide-react';
import { RetailSaleRecord, DepreciationModel } from '../types';
import { CustomerProfile } from '../data';
import { AdminApi } from '../api';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';

interface Props {
  sales: RetailSaleRecord[];
  depreciation: DepreciationModel[];
  inventoryDevices?: any[];
  customers?: CustomerProfile[];
  onNewSale?: (sale: Partial<RetailSaleRecord>) => void;
  onRefreshSales?: () => void;
  showToast: (msg: string) => void;
}

export function RetailPosModule({
  sales,
  depreciation,
  inventoryDevices = [],
  customers = [],
  onNewSale,
  onRefreshSales,
  showToast,
}: Props) {
  const [subTab, setSubTab] = useState<'pos' | 'sales' | 'sessions' | 'depreciation'>('pos');
  const [salesSearch, setSalesSearch] = useState('');

  // POS Scanner & Selection State
  const [scannedCode, setScannedCode] = useState('');
  const [selectedDevice, setSelectedDevice] = useState<any | null>(null);
  const [scanStatus, setScanStatus] = useState<'idle' | 'success' | 'not_found' | 'already_sold'>('idle');

  // Customer State
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);
  const [customerName, setCustomerName] = useState('Nafis Mahmud');
  const [customerPhone, setCustomerPhone] = useState('01712334455');
  const [redeemPoints, setRedeemPoints] = useState(false);

  // Pricing & Payment State
  const [discountBDT, setDiscountBDT] = useState<number>(1500);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'Card' | 'bKash' | 'Nagad' | 'EMI 6-Month' | 'EMI 12-Month'>('Card');
  const [cardBrand, setCardBrand] = useState<'Visa' | 'Mastercard' | 'Amex'>('Visa');
  const [cardApprovalCode, setCardApprovalCode] = useState('AUTH-942811');
  const [mfsTrxId, setMfsTrxId] = useState('TXN-BKASH-881920');
  const [cashTendered, setCashTendered] = useState<number>(0);
  const [emiBank, setEmiBank] = useState('City Bank');
  const [warrantyMonths, setWarrantyMonths] = useState<6 | 12>(12);
  const [receiptFormat, setReceiptFormat] = useState<'thermal_80mm' | 'a4_tax_invoice'>('thermal_80mm');
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Cash Drawer & Shift Sessions
  const [activeSession, setActiveSession] = useState<any | null>(null);
  const [posSessionsList, setPosSessionsList] = useState<any[]>([]);
  const [showCloseShiftModal, setShowCloseShiftModal] = useState(false);
  const [countedClosingCash, setCountedClosingCash] = useState<number>(0);
  const [shiftNotes, setShiftNotes] = useState('');

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Filter in-stock inventory devices
  const inStockDevices = inventoryDevices.filter(
    (d) => d.status === 'in_stock' || d.status === 'In Stock'
  );

  // Load Sessions and Active Shift on Mount
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const sess = await AdminApi.getPosSessions();
      if (Array.isArray(sess)) {
        setPosSessionsList(sess);
        const open = sess.find((s: any) => s.status === 'open');
        if (open) {
          setActiveSession(open);
          setCountedClosingCash((open.openingCashBDT || 0) + (open.totalSalesBDT || 0));
        }
      }
    } catch {
      /* ignore */
    }
  };

  // Auto-select first in-stock device if none selected
  useEffect(() => {
    if (!selectedDevice && inStockDevices.length > 0) {
      handleSelectDevice(inStockDevices[0]);
    }
  }, [inStockDevices.length]);

  const handleSelectDevice = (device: any) => {
    setSelectedDevice(device);
    setScannedCode(device.serialNumber || device.serial || device.imei1 || device.imei || '');
    setScanStatus(
      device.status === 'in_stock' || device.status === 'In Stock'
        ? 'success'
        : 'already_sold'
    );
  };

  const handleScanBarcode = (codeToSearch: string) => {
    const query = codeToSearch.trim().toLowerCase();
    if (!query) {
      setScanStatus('idle');
      return;
    }

    const matched = inventoryDevices.find((d) => {
      const sn = (d.serialNumber || d.serial || '').toLowerCase();
      const im1 = (d.imei1 || d.imei || '').toLowerCase();
      const id = (d.id || '').toLowerCase();
      return sn === query || im1 === query || id === query || sn.includes(query) || im1.includes(query);
    });

    if (matched) {
      setSelectedDevice(matched);
      if (matched.status === 'in_stock' || matched.status === 'In Stock') {
        setScanStatus('success');
        showToast(`Device recognized: ${matched.modelName || matched.model} (${matched.serialNumber || matched.serial})`);
      } else {
        setScanStatus('already_sold');
        showToast(`Warning: Device is currently '${matched.status}' (not in stock)`);
      }
    } else {
      setScanStatus('not_found');
      showToast('Barcode / IMEI not found in current inventory catalog');
    }
  };

  // Price calculations
  const grossPrice = selectedDevice ? (selectedDevice.retailPrice || selectedDevice.sellingPriceBDT || 112000) : 112000;
  const loyaltyDiscount = redeemPoints && selectedCustomer ? Math.min(2000, 50 * 2) : 0;
  const totalDiscount = (Number(discountBDT) || 0) + loyaltyDiscount;
  const taxableAmount = Math.max(0, grossPrice - totalDiscount);
  const vatAmount = Math.round(taxableAmount * 0.05); // 5% Bangladesh NBR Output VAT Mushak-6.3
  const finalPayable = taxableAmount + vatAmount;
  const cashChange = Math.max(0, cashTendered - finalPayable);

  // Initialize cash tendered when payable changes
  useEffect(() => {
    if (paymentMode === 'Cash' && cashTendered < finalPayable) {
      setCashTendered(finalPayable);
    }
  }, [finalPayable, paymentMode]);

  /* =========================================================================
     PRINT ENGINE 1: 80MM THERMAL RECEIPT (Standard POS Receipt Printers)
     ========================================================================= */
  const print80mmThermalReceipt = (sale: any) => {
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
      <title>Receipt ${escapeHtmlText(sale.invoiceNo)}</title>
      <style>
        @page { size: 80mm auto; margin: 0; }
        body {
          font-family: 'Courier New', Courier, monospace, 'Segoe UI', Arial;
          width: 72mm;
          margin: 0 auto;
          padding: 8px 0;
          color: #000;
          background: #fff;
          font-size: 11px;
          line-height: 1.35;
        }
        .center { text-align: center; }
        .right { text-align: right; }
        .bold { font-weight: bold; }
        .divider { border-bottom: 1px dashed #000; margin: 6px 0; }
        .double-divider { border-bottom: 2px double #000; margin: 6px 0; }
        .row { display: flex; justify-content: space-between; }
        .logo { max-height: 28px; width: auto; margin: 0 auto 4px auto; display: block; filter: grayscale(100%) contrast(200%); }
        .tagline { font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; }
        .tax-tag { font-size: 9px; border: 1px solid #000; padding: 1px 4px; display: inline-block; margin-top: 3px; font-weight: bold; }
        .terms { font-size: 9px; line-height: 1.25; margin-top: 8px; text-align: center; }
      </style>
    </head><body>
      <div class="center">
        <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" class="logo" />
        <div class="bold" style="font-size:13px;">RENEOO CERTIFIED PRE-OWNED</div>
        <div class="tagline">Official Retail Flagship Showroom</div>
        <div>${escapeHtmlText(sale.hubLocation || 'Dhanmondi, Dhaka 1209')}</div>
        <div>BIN / NBR VAT: 004819201-0101 · Tel: +880 1711-009988</div>
        <div class="tax-tag">ELECTRONIC TAX INVOICE (MUSHAK-6.3)</div>
      </div>
      <div class="divider"></div>
      <div class="row"><span>Invoice:</span><span class="bold">${escapeHtmlText(sale.invoiceNo)}</span></div>
      <div class="row"><span>Date & Time:</span><span>${escapeHtmlText(sale.soldAt)}</span></div>
      <div class="row"><span>Cashier:</span><span>${escapeHtmlText(sale.cashierName || 'Showroom Specialist')}</span></div>
      <div class="row"><span>Customer:</span><span class="bold">${escapeHtmlText(sale.customerName)}</span></div>
      <div class="row"><span>Phone:</span><span>${escapeHtmlText(sale.customerPhone)}</span></div>
      <div class="divider"></div>
      <div>
        <div class="bold" style="font-size:12px;">${escapeHtmlText(sale.modelName)}</div>
        <div class="row" style="font-size:10px;">
          <span>SN / IMEI: ${escapeHtmlText(sale.imei)}</span>
          <span>Qty: 1</span>
        </div>
        <div class="row">
          <span>Item Gross Price:</span>
          <span class="bold">BDT ${sale.salePrice.toLocaleString('en-IN')}</span>
        </div>
      </div>
      <div class="divider"></div>
      <div class="row"><span>Gross Subtotal:</span><span>BDT ${sale.salePrice.toLocaleString('en-IN')}</span></div>
      ${sale.discountApplied > 0 ? `<div class="row"><span>Discount Applied:</span><span>-BDT ${sale.discountApplied.toLocaleString('en-IN')}</span></div>` : ''}
      <div class="row"><span>Taxable Net:</span><span>BDT ${(sale.finalPaid - (sale.vatBDT || 0)).toLocaleString('en-IN')}</span></div>
      <div class="row"><span>5% Output VAT (Mushak):</span><span>BDT ${(sale.vatBDT || Math.round((sale.finalPaid * 0.05) / 1.05)).toLocaleString('en-IN')}</span></div>
      <div class="double-divider"></div>
      <div class="row bold" style="font-size:13px;">
        <span>TOTAL PAID:</span>
        <span>BDT ${sale.finalPaid.toLocaleString('en-IN')}</span>
      </div>
      <div class="row" style="margin-top:2px;">
        <span>Payment Method:</span>
        <span class="bold">${escapeHtmlText(sale.paymentMode)}</span>
      </div>
      <div class="divider"></div>
      <div class="center bold" style="font-size:10px;">
        *** OFFICIAL LAB WARRANTY ACTIVE ***
      </div>
      <div class="center" style="font-size:10px; margin-top:2px;">
        ${sale.warrantyMonths}-Month Replacement & Logic Board Warranty
      </div>
      <div class="center" style="font-size:9px; margin-top:2px; font-family:monospace;">
        WARRANTY ID: ${escapeHtmlText(sale.id || 'WARR-ACT-2026')}
      </div>
      <div class="divider"></div>
      <div class="terms">
        Thank you for choosing certified sustainable hardware.<br/>
        Valid for warranty claims at all Reneoo Care Labs.<br/>
        Software & water damage excluded. Retain receipt.
      </div>
      <div class="center" style="margin-top:8px; font-size:16px;">
        *${escapeHtmlText(sale.invoiceNo)}*
      </div>
    </body></html>`;
    printHtmlDocument(html, showToast);
  };

  /* =========================================================================
     PRINT ENGINE 2: A4 OFFICIAL TAX INVOICE
     ========================================================================= */
  const printA4TaxInvoice = (sale: any) => {
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Tax Invoice ${escapeHtmlText(sale.invoiceNo)}</title>
      <style>
        @page { size: A4; margin: 16mm; }
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 0; padding: 24px; background: #fff; }
        .wrap { max-width: 760px; margin: 0 auto; }
        .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0284c7; padding-bottom: 18px; margin-bottom: 22px; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 20px; font-size: 13px; line-height: 1.6; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px; }
        th { background: #0c4a6e; color: #fff; padding: 10px 14px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
        td { padding: 12px 14px; border-bottom: 1px solid #e2e8f0; }
        .total-row td { font-weight: 800; font-size: 15px; background: #f0f9ff; color: #0369a1; border-top: 2px solid #0284c7; }
        .footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; align-items: center; }
      </style></head><body><div class="wrap">
      <div class="hdr">
        <div>
          <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height:34px;width:auto;display:block;" />
          <div style="font-size:11px;font-weight:700;color:#0284c7;text-transform:uppercase;letter-spacing:1px;margin-top:4px;">Retail Flagship Showroom & Care Lab</div>
          <div style="font-size:12px;color:#475569;margin-top:4px;">${escapeHtmlText(sale.hubLocation || 'House 18, Road 27, Dhanmondi, Dhaka 1209')} · BIN: 004819201-0101</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:20px;font-weight:800;color:#0284c7;text-transform:uppercase;">Retail Tax Invoice</div>
          <div style="font-size:10px;font-weight:bold;color:#0369a1;background:#e0f2fe;padding:2px 8px;border-radius:6px;display:inline-block;margin-top:2px;">NBR Mushak-6.3 Compliant</div>
          <div style="font-size:12px;color:#475569;margin-top:6px;"><strong>Invoice:</strong> ${escapeHtmlText(sale.invoiceNo)}<br/><strong>Date:</strong> ${escapeHtmlText(sale.soldAt)}</div>
        </div>
      </div>
      <div class="box">
        <div style="display:flex; justify-content:space-between;">
          <div>
            <strong>Billed To:</strong> ${escapeHtmlText(sale.customerName)}<br/>
            <strong>Contact:</strong> ${escapeHtmlText(sale.customerPhone)}<br/>
            <strong>Delivery / Handover:</strong> Showroom Counter Collection
          </div>
          <div style="text-align:right;">
            <strong>Payment Mode:</strong> ${escapeHtmlText(sale.paymentMode)}<br/>
            <strong>Cashier:</strong> ${escapeHtmlText(sale.cashierName || 'Showroom Specialist')}<br/>
            <strong>Warranty:</strong> <span style="color:#059669; font-weight:bold;">${sale.warrantyMonths}-Month Reneoo Certified Warranty</span>
          </div>
        </div>
      </div>
      <table>
        <thead><tr><th>Hardware Model & Specification</th><th>Serial / IMEI</th><th style="text-align:right;">Unit Price</th><th style="text-align:right;">Discount</th><th style="text-align:right;">5% VAT</th><th style="text-align:right;">Total Paid</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>${escapeHtmlText(sale.modelName)}</strong><br/><span style="font-size:11px;color:#64748b;">Grade: Certified Excellent · QC Passed</span></td>
            <td><code style="font-size:12px;font-weight:bold;color:#0c4a6e;">${escapeHtmlText(sale.imei)}</code></td>
            <td style="text-align:right;">BDT ${sale.salePrice.toLocaleString('en-IN')}</td>
            <td style="text-align:right;color:#059669;">-BDT ${(sale.discountApplied || 0).toLocaleString('en-IN')}</td>
            <td style="text-align:right;">BDT ${(sale.vatBDT || Math.round((sale.finalPaid * 0.05) / 1.05)).toLocaleString('en-IN')}</td>
            <td style="text-align:right;font-weight:800;color:#0c4a6e;">BDT ${sale.finalPaid.toLocaleString('en-IN')}</td>
          </tr>
          <tr class="total-row">
            <td colspan="4" style="text-align:right;text-transform:uppercase;">Net Amount Settled:</td>
            <td colspan="2" style="text-align:right;">BDT ${sale.finalPaid.toLocaleString('en-IN')}</td>
          </tr>
        </tbody>
      </table>
      <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:12px 16px; font-size:12px; color:#166534;">
        <strong>Official Warranty Notice:</strong> Your 12-month hardware warranty is activated in the Reneoo Cyber CRM. Present this invoice or verify online at reneoo.com/warranty with your IMEI <code>${escapeHtmlText(sale.imei)}</code>.
      </div>
      <div class="footer">
        <div>Thank you for choosing Reneoo Certified Refurbished Hardware.</div>
        <div style="font-family:monospace;font-size:10px;">Mushak-6.3 · Ref: ${escapeHtmlText(sale.invoiceNo)}</div>
      </div>
      </div></body></html>`;
    printHtmlDocument(html, showToast);
  };

  /* =========================================================================
     CHECKOUT EXECUTION & BACKEND PERSISTENCE
     ========================================================================= */
  const handleCompleteSale = async () => {
    if (!customerName || !customerPhone) {
      showToast('Please enter customer name and phone number');
      return;
    }
    if (!selectedDevice) {
      showToast('Please scan or select a device to sell');
      return;
    }
    if (selectedDevice.status === 'sold' || selectedDevice.status === 'Sold') {
      showToast('This device is already marked as SOLD. Please scan an in-stock unit.');
      return;
    }

    setIsCheckingOut(true);
    const imeiOrSerial = selectedDevice.serialNumber || selectedDevice.serial || selectedDevice.imei1 || selectedDevice.imei || scannedCode;

    try {
      // 1. Submit to Real Backend API
      const backendPayment = paymentMode === 'Cash' ? 'cash' : paymentMode === 'Card' ? 'card' : paymentMode === 'bKash' ? 'bkash' : paymentMode === 'Nagad' ? 'nagad' : 'card';
      const paymentRef = paymentMode === 'Card' ? cardApprovalCode : paymentMode === 'bKash' || paymentMode === 'Nagad' ? mfsTrxId : 'CASH-DRAWER';

      const checkoutRes = await AdminApi.checkoutPosSale({
        sessionId: activeSession?.id,
        locationId: activeSession?.locationId || 'loc_hub_dhanmondi',
        cashierId: 'usr_admin_1',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerId: selectedCustomer?.id,
        barcodeOrSerial: imeiOrSerial,
        discountBDT: totalDiscount,
        loyaltyPointsToRedeem: redeemPoints ? 50 : 0,
        paymentMethod: backendPayment,
        paymentReference: paymentRef,
      });

      const invoiceNo = checkoutRes?.sale?.invoiceNumber || `POS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const soldAt = new Date().toISOString().slice(0, 16).replace('T', ' ');

      const record: RetailSaleRecord = {
        id: checkoutRes?.sale?.id || `ret_${Date.now()}`,
        invoiceNo,
        soldAt,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        imei: imeiOrSerial,
        modelName: selectedDevice.modelName || selectedDevice.model || 'iPhone 15 Pro',
        color: selectedDevice.color || 'Titanium',
        grade: selectedDevice.grade || 'Excellent',
        salePrice: grossPrice,
        discountApplied: totalDiscount,
        finalPaid: finalPayable,
        paymentMode,
        warrantyMonths,
        cashierName: 'Showroom Cashier',
        hubLocation: 'Reneoo Central Hub (Dhanmondi)',
      };

      if (onNewSale) {
        onNewSale(record);
      }

      // 2. Trigger Printing based on Cashier Preference
      if (receiptFormat === 'thermal_80mm') {
        print80mmThermalReceipt({ ...record, vatBDT: vatAmount });
      } else {
        printA4TaxInvoice({ ...record, vatBDT: vatAmount });
      }

      showToast(`Sale Complete! Invoice ${invoiceNo} issued · 12-Mo Warranty Auto-Activated!`);

      // 3. Mark unit sold locally and refresh backend sync
      selectedDevice.status = 'sold';
      setSelectedDevice(null);
      setScannedCode('');
      setScanStatus('idle');

      if (onRefreshSales) {
        onRefreshSales();
      }
      loadSessions();
      setSubTab('sales');
    } catch (err: any) {
      showToast(`Checkout Error: ${err?.message || 'Transaction could not be completed'}`);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleCloseShift = async () => {
    if (!activeSession) return;
    try {
      await AdminApi.closePosSession(activeSession.id, {
        closingCashBDT: Number(countedClosingCash) || 0,
        notes: shiftNotes || 'Cash counted and reconciled at shift close.',
      });
      showToast(`Shift ${activeSession.sessionNumber} closed and balanced!`);
      setShowCloseShiftModal(false);
      loadSessions();
    } catch (err: any) {
      showToast(`Close Shift Error: ${err?.message || 'Failed'}`);
    }
  };

  const totalRetailRevenue = sales.reduce((acc, s) => acc + s.finalPaid, 0);

  return (
    <div className="space-y-6">
      {/* Title & Top Register Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
                Retail POS, Cashier & Showroom Sales
              </h1>
            </div>
          </div>
        </div>

        {/* Register Shift & POS Hardware Status */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>POS Machine & Scanner Ready</span>
          </div>

          {activeSession ? (
            <button
              onClick={() => setShowCloseShiftModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-all shadow-2xs"
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Shift: {activeSession.sessionNumber.slice(-8)} (Close Register)</span>
            </button>
          ) : (
            <button
              onClick={() => setSubTab('sessions')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 transition-all shadow-2xs"
            >
              <Building className="w-3.5 h-3.5" />
              <span>Open Cash Drawer Shift</span>
            </button>
          )}

          <button
            onClick={() => setSubTab('pos')}
            className="flex items-center gap-2 btn-futuristic text-xs font-bold px-4 py-2 rounded-xl shadow-xs transition-all"
          >
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>Cashier Register</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="glass-panel glass-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <CreditCard className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#33506e]">Total Showroom POS Sales</span>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Live DB
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              ৳{(totalRetailRevenue / 1000).toLocaleString('en-IN')}k
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>{sales.length} Invoices</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600">
                <Barcode className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#33506e]">Units Available for POS</span>
            </div>
            <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
              {inStockDevices.length} In Stock
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              {inStockDevices.length} SKUs
            </span>
            <span className="text-xs text-slate-500 font-medium">Ready for Barcode Scan</span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600">
                <Receipt className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#33506e]">NBR VAT Compliance</span>
            </div>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
              Mushak-6.3
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              5% Output VAT
            </span>
            <span className="text-xs text-slate-500 font-medium">Automated GL Post</span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#33506e]">Warranty Activation</span>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              12 Months
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0c4a6e] tracking-tight">
              100% Instant
            </span>
            <span className="text-xs text-slate-500 font-medium">Synced with CRM</span>
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-3">
        <button
          onClick={() => setSubTab('pos')}
          className={`text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition-all ${
            subTab === 'pos'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-sm'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Cashier POS Terminal
        </button>
        <button
          onClick={() => setSubTab('sales')}
          className={`text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition-all ${
            subTab === 'sales'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-sm'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Sales Invoices ({sales.length})
        </button>
        <button
          onClick={() => setSubTab('sessions')}
          className={`text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition-all ${
            subTab === 'sessions'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-sm'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Shift & Cash Drawer ({posSessionsList.length})
        </button>
        <button
          onClick={() => setSubTab('depreciation')}
          className={`text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition-all ${
            subTab === 'depreciation'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-sm'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Depreciation & Resale Matrix
        </button>
      </div>

      {/* SUB-TAB 1: CASHIER POS TERMINAL */}
      {subTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* 1. Barcode & Hardware Scanner Section */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 flex items-center justify-center">
                    <Barcode className="w-4 h-4" />
                  </div>
                  <h2 className="font-extrabold text-[#0c4a6e] text-base tracking-tight">
                    1. Barcode / Serial / IMEI Scanner
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  USB / Bluetooth POS Scanner Ready
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      ref={barcodeInputRef}
                      type="text"
                      value={scannedCode}
                      onChange={(e) => setScannedCode(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleScanBarcode(scannedCode);
                        }
                      }}
                      placeholder="Scan Barcode / Serial / IMEI (Press Enter to match)..."
                      className="w-full pl-10 pr-3.5 py-3 rounded-2xl bg-slate-50 border border-slate-200 font-mono text-sm focus:outline-none focus:border-sky-500 focus:bg-white transition-all"
                    />
                    <QrCode className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleScanBarcode(scannedCode)}
                    className="px-5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-2xl flex items-center gap-1.5 transition-all shadow-xs"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Scan / Find</span>
                  </button>
                </div>

                {/* Scan Status Feedback */}
                {scanStatus === 'success' && selectedDevice && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start justify-between gap-3 animate-fadeIn">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                          <span>{selectedDevice.modelName || selectedDevice.model}</span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-600 text-white">
                            IN STOCK
                          </span>
                        </div>
                        <div className="text-xs text-emerald-800 font-mono mt-0.5">
                          SN: {selectedDevice.serialNumber || selectedDevice.serial} · IMEI: {selectedDevice.imei1 || selectedDevice.imei || 'Verified'}
                        </div>
                        <div className="text-xs text-emerald-700 mt-1 flex flex-wrap items-center gap-3">
                          <span>Grade: <strong>{selectedDevice.grade}</strong></span>
                          <span>Battery Health: <strong>{selectedDevice.batteryHealth}%</strong></span>
                          <span>Storage: <strong>{selectedDevice.storage}</strong></span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-500 block">Retail MSRP</span>
                      <span className="text-base font-extrabold text-[#0c4a6e]">
                        ৳{(selectedDevice.retailPrice || selectedDevice.sellingPriceBDT || 112000).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                )}

                {scanStatus === 'already_sold' && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-xs text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>This hardware unit is already marked as <strong>SOLD</strong> or in-service. Please scan an in-stock unit.</span>
                  </div>
                )}

                {scanStatus === 'not_found' && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-xs text-amber-800">
                    <Info className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Hardware barcode not found in database. You can pick from available stock below.</span>
                  </div>
                )}
              </div>

              {/* Quick Select from In-Stock Showroom Units */}
              <div>
                <label className="font-bold text-slate-700 text-xs block mb-1.5">
                  Or Quick-Select from Available Showroom Stock ({inStockDevices.length} Ready):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {inStockDevices.slice(0, 4).map((d) => {
                    const isChosen = selectedDevice?.serialNumber === d.serialNumber || selectedDevice?.serial === d.serial;
                    return (
                      <button
                        key={d.id || d.serialNumber || d.serial}
                        type="button"
                        onClick={() => handleSelectDevice(d)}
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                          isChosen
                            ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-300'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-[#0c4a6e]">{d.modelName || d.model}</div>
                          <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                            SN: {d.serialNumber || d.serial} · {d.storage}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-extrabold text-slate-900 block">
                            ৳{(d.retailPrice || d.sellingPriceBDT || 112000).toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                            {d.batteryHealth}% Batt
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Customer Identification & Loyalty Rewards */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <h2 className="font-extrabold text-[#0c4a6e] text-base tracking-tight">
                    2. Customer Information & Loyalty
                  </h2>
                </div>
                {selectedCustomer && (
                  <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                    {selectedCustomer.tier || 'Verified Client'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Customer Full Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Asif Rahman"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Customer Phone Number</label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 01712334455"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Quick Customer Picker */}
              {customers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500 font-medium">Quick Select Registered:</span>
                  {customers.slice(0, 3).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(c);
                        setCustomerName(c.name);
                        setCustomerPhone(c.phone);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-100 text-[#0c4a6e] font-semibold border border-slate-200 transition-colors"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Loyalty Points Redemption Box */}
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-bold text-amber-950 block">Reneoo Growth Loyalty Rewards</span>
                    <span className="text-amber-800 text-[11px]">
                      {selectedCustomer ? '50 Points Available (1 Pt = ৳2 discount)' : 'Enter phone to link client loyalty points'}
                    </span>
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-bold text-amber-900">
                  <input
                    type="checkbox"
                    checked={redeemPoints}
                    onChange={(e) => setRedeemPoints(e.target.checked)}
                    className="rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span>Redeem ৳100</span>
                </label>
              </div>
            </div>

            {/* 3. Payment Mode & POS Machine Terminal Configuration */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 flex items-center justify-center">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <h2 className="font-extrabold text-[#0c4a6e] text-base tracking-tight">
                    3. Payment Terminal & Settled Method
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  Multiple tender support
                </span>
              </div>

              {/* Payment Mode Selector Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { id: 'Card', label: 'POS Card Machine', icon: CreditCard },
                  { id: 'Cash', label: 'Cash in Register', icon: Coins },
                  { id: 'bKash', label: 'bKash Merchant', icon: QrCode },
                  { id: 'Nagad', label: 'Nagad Merchant', icon: QrCode },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPaymentMode(mode.id as any)}
                    className={`p-3 rounded-2xl border text-center font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                      paymentMode === mode.id
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <mode.icon className="w-4 h-4" />
                    <span>{mode.label}</span>
                  </button>
                ))}
              </div>

              {/* Specific Payment Input Sub-panels */}
              {paymentMode === 'Card' && (
                <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0c4a6e]">Physical POS Machine Terminal (Visa / MC / Amex)</span>
                    <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded font-bold">
                      Terminal #01 Online
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Card Brand</label>
                      <select
                        value={cardBrand}
                        onChange={(e) => setCardBrand(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold"
                      >
                        <option value="Visa">Visa Chip / Contactless</option>
                        <option value="Mastercard">Mastercard</option>
                        <option value="Amex">American Express</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Terminal Auth Code / RRN</label>
                      <input
                        type="text"
                        value={cardApprovalCode}
                        onChange={(e) => setCardApprovalCode(e.target.value)}
                        placeholder="e.g. AUTH-849201"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-mono font-bold"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    💡 Swipe, tap, or insert chip card on physical POS terminal. Verify receipt approval before completing sale.
                  </p>
                </div>
              )}

              {paymentMode === 'Cash' && (
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950">Cash Drawer Tender & Change Calculator</span>
                    <span className="font-extrabold text-amber-900">
                      Payable: ৳{finalPayable.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Cash Tendered by Customer (BDT)</label>
                      <input
                        type="number"
                        value={cashTendered || ''}
                        onChange={(e) => setCashTendered(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold text-sm text-[#0c4a6e]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Change to Return to Customer</label>
                      <div className="w-full px-3 py-2 rounded-xl bg-emerald-100 border border-emerald-300 font-extrabold text-sm text-emerald-800">
                        ৳{cashChange.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                  {/* Quick Tender Increment Chips */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-500 text-[11px]">Quick Tender:</span>
                    <button
                      type="button"
                      onClick={() => setCashTendered(finalPayable)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Exact (৳{finalPayable.toLocaleString('en-IN')})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCashTendered(Math.ceil(finalPayable / 1000) * 1000)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Round 1k (৳{(Math.ceil(finalPayable / 1000) * 1000).toLocaleString('en-IN')})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCashTendered(finalPayable + 5000)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      +৳5,000
                    </button>
                  </div>
                </div>
              )}

              {(paymentMode === 'bKash' || paymentMode === 'Nagad') && (
                <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-950">{paymentMode} Merchant QR Payment</span>
                    <span className="font-bold text-rose-800">Merchant: 01711-009988</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Customer Transaction ID (TrxID)</label>
                      <input
                        type="text"
                        value={mfsTrxId}
                        onChange={(e) => setMfsTrxId(e.target.value)}
                        placeholder="e.g. BL83920149"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-mono font-bold"
                      />
                    </div>
                    <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                      <QrCode className="w-10 h-10 text-rose-600 shrink-0" />
                      <div className="text-[11px] text-slate-600">
                        Ask client to scan Reneoo {paymentMode} QR code or send to merchant number.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Promotional Discount (BDT)</label>
                  <input
                    type="number"
                    value={discountBDT}
                    onChange={(e) => setDiscountBDT(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Care Lab Warranty Term</label>
                  <select
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(Number(e.target.value) as 6 | 12)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="12">12-Month Official Reneoo Warranty</option>
                    <option value="6">6-Month Limited Warranty</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Checkout Invoice Summary & POS Print Engine */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <img src={RENEOO_LOGO_DATA_URI} alt="Reneoo" className="h-5 w-auto object-contain" />
                <span className="text-[10px] font-extrabold text-sky-700 uppercase tracking-wider bg-sky-50 px-2.5 py-0.5 rounded-md border border-sky-100">
                  POS Register #1
                </span>
              </div>

              <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">
                Live Checkout Dossier
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Selected Model:</span>
                  <strong className="text-slate-900 text-right">
                    {selectedDevice?.modelName || selectedDevice?.model || 'No item selected'}
                  </strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Serial / IMEI:</span>
                  <span className="font-mono text-slate-900 font-bold">
                    {selectedDevice?.serialNumber || selectedDevice?.serial || 'Awaiting scan'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Client:</span>
                  <span className="font-semibold text-slate-900">{customerName}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Care Warranty:</span>
                  <span className="text-emerald-700 font-bold">{warrantyMonths} Mo Certified</span>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>MSRP / List Price:</span>
                    <span>৳{grossPrice.toLocaleString('en-IN')}</span>
                  </div>
                  {totalDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Total Discount:</span>
                      <span>-৳{totalDiscount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Base:</span>
                    <span>৳{taxableAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>NBR 5% Output VAT:</span>
                    <span>৳{vatAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Net Amount Box */}
              <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-1">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  <span>Net Settle Amount</span>
                  <span className="text-emerald-400">VAT Included</span>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-white">
                  ৳{finalPayable.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-slate-300 flex justify-between pt-1 border-t border-slate-800">
                  <span>Tender: {paymentMode}</span>
                  {paymentMode === 'Cash' && cashChange > 0 && (
                    <span className="text-emerald-400 font-bold">Change: ৳{cashChange.toLocaleString('en-IN')}</span>
                  )}
                </div>
              </div>

              {/* POS Machine Print Options */}
              <div className="space-y-1.5 text-xs">
                <label className="font-bold text-slate-700 block">Printer Output Selection:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReceiptFormat('thermal_80mm')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                      receiptFormat === 'thermal_80mm'
                        ? 'bg-sky-50 border-sky-400 text-sky-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <Receipt className="w-4 h-4 text-sky-600 shrink-0" />
                    <div>
                      <div className="text-xs">80mm Thermal</div>
                      <div className="text-[10px] text-slate-400">POS Roll Printer</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReceiptFormat('a4_tax_invoice')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                      receiptFormat === 'a4_tax_invoice'
                        ? 'bg-sky-50 border-sky-400 text-sky-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                    <div>
                      <div className="text-xs">A4 Tax Invoice</div>
                      <div className="text-[10px] text-slate-400">Mushak-6.3 Sheet</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Complete Sale Button */}
            <button
              onClick={handleCompleteSale}
              disabled={isCheckingOut || !selectedDevice}
              className={`w-full py-3.5 font-extrabold text-sm rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 ${
                isCheckingOut || !selectedDevice
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer hover:shadow-md'
              }`}
            >
              {isCheckingOut ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Processing Backend GL & Warranty...</span>
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4" />
                  <span>Complete Sale & Print Receipt</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SALES INVOICES (LIVE DB) */}
      {subTab === 'sales' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3 text-xs">
            <div>
              <h3 className="font-extrabold text-gradient-sky text-base tracking-tight">
                Completed Retail Sales Invoices
              </h3>
            </div>
            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={salesSearch}
                onChange={(e) => setSalesSearch(e.target.value)}
                placeholder="Search invoice, customer, or IMEI..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-4 px-5">Invoice & Time</th>
                  <th className="py-4 px-5">Customer</th>
                  <th className="py-4 px-5">Device & IMEI</th>
                  <th className="py-4 px-5">Amount Settled</th>
                  <th className="py-4 px-5">Tender Mode</th>
                  <th className="py-4 px-5">Care Warranty</th>
                  <th className="py-4 px-5 text-right">Reprint Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales
                  .filter((s) => {
                    const q = salesSearch.toLowerCase();
                    return (
                      !q ||
                      s.invoiceNo?.toLowerCase().includes(q) ||
                      s.customerName?.toLowerCase().includes(q) ||
                      s.imei?.toLowerCase().includes(q) ||
                      s.modelName?.toLowerCase().includes(q)
                    );
                  })
                  .map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5">
                        <span className="font-bold text-[#0c4a6e] block text-sm">{s.invoiceNo}</span>
                        <span className="text-xs text-slate-500">{s.soldAt}</span>
                      </td>
                      <td className="py-4 px-5">
                        <span className="font-semibold text-slate-900 block text-sm">{s.customerName}</span>
                        <span className="text-xs text-slate-500">{s.customerPhone}</span>
                      </td>
                      <td className="py-4 px-5">
                        <span className="font-semibold text-slate-900 block text-sm">{s.modelName}</span>
                        <span className="text-xs font-mono text-slate-500">IMEI: {s.imei}</span>
                      </td>
                      <td className="py-4 px-5 font-extrabold text-[#0c4a6e] text-base">
                        ৳{s.finalPaid.toLocaleString('en-IN')}
                      </td>
                      <td className="py-4 px-5 font-semibold text-slate-700 text-sm">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">
                          {s.paymentMode}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {s.warrantyMonths || 12} Mo Active
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => print80mmThermalReceipt(s)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 px-2.5 py-1.5 rounded-xl transition-colors"
                            title="Print 80mm Thermal POS Receipt"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>80mm</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => printA4TaxInvoice(s)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-xl transition-colors"
                            title="Print A4 Full Tax Invoice"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>A4</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SHIFT & CASH DRAWER SESSIONS */}
      {subTab === 'sessions' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-gradient-sky text-base tracking-tight">
                POS Cash Drawer Sessions & Shift Balancing
              </h3>
            </div>
            {activeSession && (
              <button
                type="button"
                onClick={() => setShowCloseShiftModal(true)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-all"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Reconcile & Close Active Shift</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-4 px-5">Session Number</th>
                  <th className="py-4 px-5">Showroom Location</th>
                  <th className="py-4 px-5">Cashier</th>
                  <th className="py-4 px-5">Opening Cash</th>
                  <th className="py-4 px-5">Total Sales</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5">Opened Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {posSessionsList.map((sess) => (
                  <tr key={sess.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-5 font-bold font-mono text-[#0c4a6e]">
                      {sess.sessionNumber}
                    </td>
                    <td className="py-4 px-5 font-semibold text-slate-700">
                      {'Reneoo Central Hub (Dhanmondi)'}
                    </td>
                    <td className="py-4 px-5 text-slate-600">
                      {sess.cashierName || 'Showroom Cashier'}
                    </td>
                    <td className="py-4 px-5 font-mono text-slate-700">
                      ৳{(sess.openingCashBDT || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-5 font-extrabold text-[#0c4a6e]">
                      ৳{(sess.totalSalesBDT || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          sess.status === 'open'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {sess.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-500">
                      {sess.openedAt ? new Date(sess.openedAt).toLocaleString() : 'Recent'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: DEPRECIATION MATRIX */}
      {subTab === 'depreciation' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
          <div>
            <h3 className="font-extrabold text-gradient-sky text-lg tracking-tight">
              Value Depreciation & Resale Prediction Matrix
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-4 px-5">Model & Release Year</th>
                  <th className="py-4 px-5">Original Launch Price</th>
                  <th className="py-4 px-5">Current Certified Price</th>
                  <th className="py-4 px-5">Projected 12-Mo Resale</th>
                  <th className="py-4 px-5">Annual Depreciation Rate</th>
                  <th className="py-4 px-5">Value Retention</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {depreciation.map((d, i) => (
                  <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-5 font-bold text-[#0c4a6e] text-sm">
                      {d.modelName} <span className="text-slate-500 font-normal text-xs">({d.launchYear})</span>
                    </td>
                    <td className="py-4 px-5 text-slate-600 font-medium text-sm">
                      ৳{d.originalRetailBDT.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-5 font-extrabold text-slate-900 text-sm sm:text-base">
                      ৳{d.currentCertifiedPriceBDT.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-5 font-bold text-indigo-700 text-sm sm:text-base">
                      ৳{d.projectedResaleIn12MoBDT.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-5 font-semibold text-slate-700 text-sm">
                      {d.annualDepreciationRatePct}% / year
                    </td>
                    <td className="py-4 px-5">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {d.stabilityRating} Stability
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CLOSE SHIFT CASH RECONCILIATION MODAL */}
      {showCloseShiftModal && activeSession && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-[#0c4a6e] text-base">
                Close Register Shift & Reconcile
              </h3>
              <button
                type="button"
                onClick={() => setShowCloseShiftModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Session ID:</span>
                  <span className="font-mono font-bold text-slate-800">{activeSession.sessionNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Opening Cash Float:</span>
                  <span className="font-bold text-slate-800">৳{(activeSession.openingCashBDT || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Shift Sales:</span>
                  <span className="font-extrabold text-emerald-700">৳{(activeSession.totalSalesBDT || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 font-bold">
                  <span className="text-slate-800">Expected Drawer Total:</span>
                  <span className="text-[#0c4a6e]">
                    ৳{((activeSession.openingCashBDT || 0) + (activeSession.totalSalesBDT || 0)).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Counted Physical Cash in Drawer (BDT)
                </label>
                <input
                  type="number"
                  value={countedClosingCash}
                  onChange={(e) => setCountedClosingCash(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base text-[#0c4a6e]"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Shift Notes</label>
                <textarea
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  placeholder="Notes on drawer count, discrepancy, or cash handoff..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs h-20 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCloseShiftModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCloseShift}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs"
              >
                Confirm Drawer Balance & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
