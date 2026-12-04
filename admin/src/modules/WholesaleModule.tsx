import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Building2,
  Search,
  Plus,
  FileText,
  DollarSign,
  Phone,
  Mail,
  Clock,
  CheckCircle2,
  Send,
  Info,
  ArrowUpRight,
  Printer,
  Download,
  Copy,
  Eye,
  Trash2,
  X,
  Edit3,
  Layers,
  Briefcase,
  Users,
  Check,
  Truck,
  Calendar,
  MapPin,
  CreditCard,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  MessageCircle,
  Share2,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  BarChart2,
  AlertTriangle,
  Receipt,
  UserCheck,
} from 'lucide-react';
import { WholesaleLead, WholesaleBuyer, WholesaleOrder, WholesaleQuotation } from '../types';
import { AdminApi } from '../api';
import { RENEOO_LOGO_DATA_URI } from '../assets/logo';
import { printHtmlDocument, escapeHtmlText } from '../utils/printDocument';

interface Props {
  leads: WholesaleLead[];
  onRefreshWholesale?: () => Promise<void>;
  onUpdateLeadStatus?: (id: string, status: WholesaleLead['status']) => void;
  showToast: (msg: string) => void;
}

interface QuoteLineItem {
  id: string;
  model: string;
  grade: string;
  qty: number;
  unitPrice: number;
}

interface GeneratedQuotation {
  id: string;
  quoteNo: string;
  createdAt: string;
  validUntil: string;
  leadId?: string;
  buyerId?: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  items: QuoteLineItem[];
  discountPct: number;
  vatPct: number;
  paymentTerms: string;
  notes: string;
  subtotalBDT: number;
  discountBDT: number;
  vatBDT: number;
  grandTotalBDT: number;
  status: 'Draft' | 'Sent to Client' | 'converted';
}

const PRESET_MODELS: { label: string; defaultPrice: number }[] = [
  { label: 'iPhone 15 Pro Max 256GB Titanium', defaultPrice: 120000 },
  { label: 'iPhone 15 Pro 128GB Titanium', defaultPrice: 98000 },
  { label: 'iPhone 14 Pro 128GB', defaultPrice: 76000 },
  { label: 'iPhone 13 128GB', defaultPrice: 48000 },
  { label: 'Samsung Galaxy S24 Ultra 256GB', defaultPrice: 88000 },
  { label: 'MacBook Air M2 8/256GB', defaultPrice: 86000 },
  { label: 'MacBook Pro 14 M1 Pro 16/512GB', defaultPrice: 145000 },
];

function buildPrintableQuotationHtml(q: GeneratedQuotation): string {
  const rowsHtml = q.items
    .map(
      (item, idx) => `
      <tr>
        <td style="padding: 12px 14px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #64748b; font-weight: 600;">${idx + 1}</td>
        <td style="padding: 12px 14px; border-bottom: 1px solid #e2e8f0;">
          <div style="font-weight: 700; color: #0f172a; font-size: 14px;">${escapeHtmlText(item.model)}</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 2px;">Includes 12-Month Official Care Lab Warranty & IMEI Diagnostics</div>
        </td>
        <td style="padding: 12px 14px; border-bottom: 1px solid #e2e8f0; color: #334155; font-weight: 600;">${escapeHtmlText(item.grade)}</td>
        <td style="padding: 12px 14px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: 700; color: #0f172a;">${item.qty}</td>
        <td style="padding: 12px 14px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #334155;">BDT ${item.unitPrice.toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: #0c4a6e;">BDT ${(item.qty * item.unitPrice).toLocaleString('en-IN')}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>B2B Quotation - ${escapeHtmlText(q.quoteNo)}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 0; padding: 32px; background: #ffffff; }
    .container { max-width: 820px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0284c7; padding-bottom: 20px; margin-bottom: 24px; }
    .brand-sub { font-size: 12px; color: #475569; margin-top: 6px; line-height: 1.5; }
    .title-box { text-align: right; }
    .title { font-size: 24px; font-weight: 800; color: #0c4a6e; letter-spacing: -0.5px; }
    .quote-no { font-size: 14px; font-weight: 700; color: #0284c7; margin-top: 4px; font-family: monospace; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 28px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .box-label { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
    .box-text { font-size: 13px; color: #1e293b; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th { background: #0c4a6e; color: #ffffff; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 14px; }
    .summary-wrap { display: flex; justify-content: flex-end; margin-bottom: 24px; }
    .summary-box { width: 340px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .summary-row { display: flex; justify-content: space-between; font-size: 13px; color: #334155; margin-bottom: 8px; }
    .summary-total { display: flex; justify-content: space-between; font-size: 16px; font-weight: 800; color: #0c4a6e; border-top: 2px solid #0284c7; padding-top: 10px; margin-top: 10px; }
    .terms { font-size: 11px; color: #64748b; line-height: 1.6; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; padding: 14px; margin-bottom: 28px; }
    .footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height: 44px; width: auto;" />
        <div class="brand-sub">
          <strong>Reneoo Technologies PLC · B2B Corporate Desk</strong><br />
          Reneoo Central Hub, House 18, Road 27, Dhanmondi, Dhaka 1209<br />
          Hotline: +880 1700 000000 · Email: corporate@reneoo.com
        </div>
      </div>
      <div class="title-box">
        <div class="title">B2B COMMERCIAL QUOTATION</div>
        <div class="quote-no">${escapeHtmlText(q.quoteNo)}</div>
        <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Date: ${escapeHtmlText(q.createdAt)}</div>
        <div style="font-size: 12px; color: #e11d48; font-weight: 700;">Valid Until: ${escapeHtmlText(q.validUntil)}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="box">
        <div class="box-label">Corporate Client / Buyer Details</div>
        <div class="box-text">
          <strong style="font-size: 14px; color: #0f172a;">${escapeHtmlText(q.companyName)}</strong><br />
          <strong>Attention:</strong> ${escapeHtmlText(q.contactPerson)}<br />
          <strong>Phone:</strong> ${escapeHtmlText(q.phone)}<br />
          <strong>Email:</strong> ${escapeHtmlText(q.email)}
        </div>
      </div>
      <div class="box">
        <div class="box-label">Commercial & Settlement Terms</div>
        <div class="box-text">
          <strong>Payment Terms:</strong> ${escapeHtmlText(q.paymentTerms)}<br />
          <strong>Warranty Coverage:</strong> 12-Month Care Lab Hardware Warranty<br />
          <strong>Fulfillment:</strong> Dhanmondi Central Hub / Express Courier<br />
          <strong>Bank Settlement:</strong> City Bank PLC / Standard Chartered (BEFTN / PO)
        </div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 40px; text-align: center;">#</th>
          <th>Hardware Model & Certification</th>
          <th style="width: 125px;">Grade</th>
          <th style="width: 65px; text-align: center;">Qty</th>
          <th style="width: 125px; text-align: right;">Unit Price</th>
          <th style="width: 135px; text-align: right;">Line Total</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="summary-wrap">
      <div class="summary-box">
        <div class="summary-row">
          <span>Gross Subtotal:</span>
          <span>BDT ${q.subtotalBDT.toLocaleString('en-IN')}</span>
        </div>
        <div class="summary-row" style="color: #059669; font-weight: 600;">
          <span>Bulk Discount (${q.discountPct}%):</span>
          <span>-BDT ${q.discountBDT.toLocaleString('en-IN')}</span>
        </div>
        ${
          q.vatPct > 0
            ? `<div class="summary-row">
          <span>Corporate VAT (${q.vatPct}%):</span>
          <span>+BDT ${q.vatBDT.toLocaleString('en-IN')}</span>
        </div>`
            : ''
        }
        <div class="summary-total">
          <span>Net Payable Total:</span>
          <span>BDT ${q.grandTotalBDT.toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>

    ${
      q.notes
        ? `<div class="terms"><strong>Special Terms & Notes:</strong><br />${escapeHtmlText(q.notes)}</div>`
        : ''
    }

    <div class="footer">
      <div>Generated via Reneoo B2B ERP Desk · Official Price Lock until ${escapeHtmlText(q.validUntil)}</div>
      <div>Authorized Signatory: _______________________</div>
    </div>
  </div>
</body>
</html>`;
}

function buildPrintableOrderChallanHtml(o: WholesaleOrder): string {
  const rowsHtml = (o.items || [])
    .map(
      (item, idx) => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #64748b;">${idx + 1}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0;">
          <strong style="color: #0f172a;">${escapeHtmlText(item.modelName)}</strong>
          <span style="font-size: 11px; color: #64748b; margin-left: 6px;">(${escapeHtmlText(item.storage)})</span>
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center; text-transform: uppercase; font-size: 11px; font-weight: 700; color: #047857;">${escapeHtmlText(item.grade || 'Certified')}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: 800; font-size: 13px;">${item.quantity}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-family: monospace;">৳${item.unitPriceBDT.toLocaleString('en-IN')}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-family: monospace; font-weight: 700; color: #0c4a6e;">৳${item.totalPriceBDT.toLocaleString('en-IN')}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Wholesale Delivery Challan - ${escapeHtmlText(o.orderNumber)}</title>
  <style>
    @page { size: A4; margin: 15mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; padding: 24px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2.5px solid #0284c7; padding-bottom: 16px; margin-bottom: 20px; }
    .meta-box { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .panel { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 16px; font-size: 12px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; }
    th { background: #0c4a6e; color: #fff; padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; }
    .summary { width: 300px; margin-left: auto; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; font-size: 12px; }
    .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 50px; padding-top: 20px; }
    .sig-line { border-top: 1.5px solid #0f172a; padding-top: 6px; text-align: center; font-size: 11px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <img src="${RENEOO_LOGO_DATA_URI}" alt="Reneoo" style="height: 38px;" />
      <div style="font-size: 11px; color: #475569; margin-top: 4px;">
        Reneoo Certified Technologies · Central Warehouse Logistics Hub<br />
        House 18, Road 27, Dhanmondi, Dhaka 1209 · Helpline: +880 1700 112233
      </div>
    </div>
    <div style="text-align: right;">
      <h2 style="font-size: 18px; color: #0c4a6e; margin: 0;">DELIVERY CHALLAN & INVOICE</h2>
      <div style="font-family: monospace; font-weight: 800; color: #0284c7; font-size: 13px; margin-top: 3px;">${escapeHtmlText(o.orderNumber)}</div>
      <div style="font-size: 11px; color: #64748b;">Date: ${new Date(o.createdAt || Date.now()).toLocaleDateString()}</div>
      <div style="font-size: 11px; font-weight: 700; color: #047857; text-transform: uppercase;">Status: ${escapeHtmlText(o.status)}</div>
    </div>
  </div>

  <div class="meta-box">
    <div class="panel">
      <strong style="color: #64748b; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 4px;">Consignee / Client Details</strong>
      <strong style="font-size: 13px; color: #0f172a;">${escapeHtmlText(o.companyName)}</strong><br />
      Attention: ${escapeHtmlText(o.contactPerson)}<br />
      Phone: ${escapeHtmlText(o.phone)}<br />
      Destination: ${escapeHtmlText(o.deliveryAddress || 'Corporate Office')}
    </div>
    <div class="panel">
      <strong style="color: #64748b; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 4px;">Warehouse Dispatch Station</strong>
      Station: ${escapeHtmlText(o.warehouse?.name || 'Central Warehouse & Logistics Hub')}<br />
      Transit Van Manifest: Verified OEM Certified Units<br />
      Warranty: 12-Month Hardware Coverage via Reneoo Care Lab
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width: 30px; text-align: center;">#</th>
        <th>Product Model & Specs</th>
        <th style="text-align: center;">Grade</th>
        <th style="text-align: center;">Quantity</th>
        <th style="text-align: right;">Unit Rate</th>
        <th style="text-align: right;">Total Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="summary">
    <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
      <span>Subtotal:</span>
      <strong style="font-family: monospace;">৳${o.subtotalBDT.toLocaleString('en-IN')}</strong>
    </div>
    <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
      <span>Amount Paid:</span>
      <strong style="font-family: monospace; color: #047857;">৳${o.paidAmountBDT.toLocaleString('en-IN')}</strong>
    </div>
    <div style="display: flex; justify-content: space-between; padding-top: 6px; border-top: 1.5px solid #0284c7; font-size: 13px;">
      <span>Balance Due:</span>
      <strong style="font-family: monospace; color: ${o.dueAmountBDT > 0 ? '#e11d48' : '#047857'};">৳${o.dueAmountBDT.toLocaleString('en-IN')}</strong>
    </div>
  </div>

  <div class="sig-grid">
    <div class="sig-line">
      Operations & Logistics Lead (Dhanmondi Central Hub)<br />
      <span style="color: #64748b; font-size: 10px;">Dispatched with Anti-Static Tamper Seals</span>
    </div>
    <div class="sig-line">
      Authorized Client Receiver<br />
      <span style="color: #64748b; font-size: 10px;">Signature & Corporate Seal Received</span>
    </div>
  </div>
</body>
</html>`;
}

export function WholesaleModule({ leads: initialLeads, onRefreshWholesale, onUpdateLeadStatus, showToast }: Props) {
  // Sub-Tab Navigation
  const [subTab, setSubTab] = useState<'leads' | 'quotations' | 'orders' | 'buyers' | 'tiers'>('leads');

  // Live Data State
  const [leadsList, setLeadsList] = useState<WholesaleLead[]>(initialLeads);
  const [ordersList, setOrdersList] = useState<WholesaleOrder[]>([]);
  const [buyersList, setBuyersList] = useState<WholesaleBuyer[]>([]);
  const [quotationsList, setQuotationsList] = useState<WholesaleQuotation[]>([]);
  const [summaryData, setSummaryData] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [orderStageFilter, setOrderStageFilter] = useState('All');

  // Modals State
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [modalStep, setModalStep] = useState<'builder' | 'preview'>('builder');
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [showAddBuyerModal, setShowAddBuyerModal] = useState(false);
  const [showRecordPaymentModal, setShowRecordPaymentModal] = useState(false);
  const [showLeadDetailsModal, setShowLeadDetailsModal] = useState(false);
  const [selectedLeadFor360, setSelectedLeadFor360] = useState<any>(null);
  const [showLogActivityModal, setShowLogActivityModal] = useState(false);
  const [activityLeadId, setActivityLeadId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Quote Builder State
  const [selectedLeadId, setSelectedLeadId] = useState<string>('custom');
  const [quoteNo, setQuoteNo] = useState('QT-2026-089');
  const [validityDays, setValidityDays] = useState(14);
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('50% Advance via Bank BEFTN, 50% on Delivery');
  const [quoteItems, setQuoteItems] = useState<QuoteLineItem[]>([
    { id: 'li_1', model: 'iPhone 15 Pro 128GB Titanium', grade: 'Grade A+ Pristine', qty: 15, unitPrice: 98000 },
  ]);
  const [quoteDiscount, setQuoteDiscount] = useState(5);
  const [quoteVat, setQuoteVat] = useState(0);
  const [quoteNotes, setQuoteNotes] = useState(
    'All devices include 52-point Reneoo Care Lab diagnostics certification, IMEI verification report, and 12-month hardware warranty.'
  );
  const [activePreviewQuote, setActivePreviewQuote] = useState<GeneratedQuotation | null>(null);

  // Form: Inbound Lead
  const [newLeadForm, setNewLeadForm] = useState({
    companyName: '',
    contactPerson: '',
    phone: '',
    email: '',
    requestedModel: 'iPhone 15 Pro',
    quantity: 15,
    storage: '128 GB',
    targetPrice: 98000,
    estimatedBudgetBDT: 1500000,
    notes: 'Inbound inquiry from corporate enterprise client.',
    source: 'website_form',
  });

  // Form: Corporate Buyer
  const [newBuyerForm, setNewBuyerForm] = useState({
    companyName: '',
    tradeLicenseNo: '',
    tinNumber: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: 'Gulshan-2, Dhaka',
    city: 'Dhaka',
    creditLimitBDT: 1000000,
  });

  // Form: B2B Payment
  const [paymentForm, setPaymentForm] = useState({
    buyerId: '',
    orderId: '',
    amountBDT: 500000,
    paymentMethod: 'bank_transfer',
    transactionReference: `BEFTN-CTY-${Math.floor(1000000 + Math.random() * 9000000)}`,
    receivedBy: 'Tanvir Hasan (Finance & Billing)',
    notes: 'Advance corporate payment received via City Bank Corporate Account.',
  });

  // Form: CRM Activity
  const [activityForm, setActivityForm] = useState({
    type: 'call',
    performedBy: 'Tanvir Hasan',
    description: 'Discussed procurement quota and Care Lab motherboard replacement warranty.',
    nextAction: 'Deliver formal quotation with tier-2 discount.',
  });

  // Live Sync Function
  const fetchLiveWholesale = useCallback(async () => {
    setIsSyncing(true);
    try {
      const [leadsRes, ordersRes, buyersRes, quotesRes, sumRes] = await Promise.allSettled([
        AdminApi.getWholesaleLeads(),
        AdminApi.getWholesaleOrders(),
        AdminApi.getWholesaleBuyers(),
        AdminApi.getWholesaleQuotations(),
        AdminApi.getWholesaleSummary(),
      ]);

      if (leadsRes.status === 'fulfilled' && Array.isArray(leadsRes.value) && leadsRes.value.length > 0) {
        const mapped: WholesaleLead[] = leadsRes.value.map((l: any) => ({
          id: l.id,
          companyName: l.companyName,
          contactPerson: l.contactPerson,
          phone: l.phone,
          email: l.email,
          requestedModels: Array.isArray(l.requestedModels)
            ? l.requestedModels.map((m: any) => `${m.quantity || 1}x ${m.modelName || m.model}`).join(', ')
            : typeof l.requestedModels === 'string'
            ? l.requestedModels
            : 'Certified Handsets',
          quantityNeeded: l.totalQuantityNeeded || l.quantityNeeded || 10,
          budgetEstBDT: Number(l.estimatedBudgetBDT) || Number(l.budgetEstBDT) || 500000,
          assignedRep: l.assignedTo || l.assignedRep || 'Kabir Chowdhury',
          status: (l.status === 'confirmed' || l.status === 'Order Confirmed'
            ? 'Order Confirmed'
            : l.status === 'quotation_sent' || l.status === 'Quotation Sent'
            ? 'Quotation Sent'
            : l.status === 'in_discussion' || l.status === 'In Discussion'
            ? 'In Discussion'
            : l.status === 'cancelled'
            ? 'Cancelled'
            : 'New') as any,
          lastFollowUp: l.updatedAt ? new Date(l.updatedAt).toLocaleDateString() : 'Recent',
          notes: l.notes || '',
          totalBilledBDT: Number(l.buyer?.totalPurchasedBDT) || (l.status === 'confirmed' ? Number(l.estimatedBudgetBDT) || 1200000 : 0),
          totalPaidBDT: Number(l.buyer?.totalPaidBDT) || (l.status === 'confirmed' ? Math.round((Number(l.estimatedBudgetBDT) || 1200000) * 0.5) : 0),
        }));
        setLeadsList(mapped);
      } else if (initialLeads.length > 0) {
        setLeadsList(initialLeads);
      }

      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)) {
        setOrdersList(ordersRes.value);
      }

      if (buyersRes.status === 'fulfilled' && Array.isArray(buyersRes.value)) {
        setBuyersList(buyersRes.value);
      }

      if (quotesRes.status === 'fulfilled' && Array.isArray(quotesRes.value)) {
        const mappedQuotes: WholesaleQuotation[] = quotesRes.value.map((q: any) => ({
          id: q.id,
          quoteNo: q.quotationNumber || q.quoteNo || `QT-${q.id.slice(-4)}`,
          quotationNumber: q.quotationNumber || q.quoteNo,
          leadId: q.leadId,
          buyerId: q.buyerId,
          companyName: q.companyName || 'Corporate Client',
          contactPerson: q.contactPerson || 'Procurement Rep',
          phone: q.phone || 'N/A',
          email: q.email || 'N/A',
          items: Array.isArray(q.items) && q.items.length > 0
            ? q.items.map((it: any) => ({
                model: it.modelName || it.model || 'Certified Device',
                qty: Number(it.quantity) || Number(it.qty) || 1,
                unitPrice: Number(it.unitPriceBDT) || Number(it.unitPrice) || 0,
                total: Number(it.totalPriceBDT) || Number(it.total) || 0,
                grade: it.grade || 'Pristine A+',
                storage: it.storage || '128 GB',
              }))
            : [{ model: 'Certified Smartphone', qty: 1, unitPrice: Number(q.totalBDT) || 0 }],
          subtotal: Number(q.subtotalBDT) || Number(q.subtotal) || Number(q.totalBDT) || 0,
          discountBDT: Number(q.discountBDT) || 0,
          discountPct: Number(q.discountPct) || 0,
          vatBDT: Number(q.vatBDT) || 0,
          vatPct: Number(q.vatPct) || 0,
          grandTotal: Number(q.totalBDT) || Number(q.grandTotal) || Number(q.subtotalBDT) || 0,
          paymentTerms: q.paymentTerms || '50% Advance, 50% on Delivery',
          deliveryLeadTime: q.deliveryLeadTime || '2-3 Business Days',
          warrantyTerms: q.warrantyTerms || '12-Month Hardware Warranty',
          notes: q.notes || '',
          validUntil: q.validUntil ? new Date(q.validUntil).toLocaleDateString() : 'Active',
          status: q.status === 'converted_to_order' ? 'converted' : q.status || 'sent',
          createdAt: q.createdAt,
          updatedAt: q.updatedAt,
        }));
        setQuotationsList(mappedQuotes);
      }

      if (sumRes.status === 'fulfilled' && sumRes.value) {
        setSummaryData(sumRes.value);
      }

      setLastSyncedAt(new Date());
    } catch (err: any) {
      console.warn('Live wholesale sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [initialLeads]);

  useEffect(() => {
    fetchLiveWholesale();
  }, [fetchLiveWholesale]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leadsList.filter((l) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        l.companyName.toLowerCase().includes(q) ||
        l.contactPerson.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.requestedModels.toLowerCase().includes(q);

      const matchStatus = statusFilter === 'All' || l.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [leadsList, search, statusFilter]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return ordersList.filter((o) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.companyName.toLowerCase().includes(q) ||
        o.contactPerson.toLowerCase().includes(q) ||
        o.phone.includes(q);

      const matchStage = orderStageFilter === 'All' || o.status === orderStageFilter;
      return matchSearch && matchStage;
    });
  }, [ordersList, search, orderStageFilter]);

  // Derived KPI calculations
  const totalB2BVolumeBDT = useMemo(() => {
    if (summaryData?.receivables?.totalBilledBDT !== undefined) {
      return summaryData.receivables.totalBilledBDT;
    }
    return leadsList.reduce((acc, l) => acc + (l.totalBilledBDT || l.budgetEstBDT || 0), 0);
  }, [leadsList, summaryData]);

  const totalB2BPaidBDT = useMemo(() => {
    if (summaryData?.receivables?.totalPaidBDT !== undefined) {
      return summaryData.receivables.totalPaidBDT;
    }
    return leadsList.reduce((acc, l) => acc + (l.totalPaidBDT || 0), 0);
  }, [leadsList, summaryData]);

  const totalB2BDueBDT = useMemo(() => {
    if (summaryData?.receivables?.totalDueBDT !== undefined) {
      return summaryData.receivables.totalDueBDT;
    }
    return totalB2BVolumeBDT - totalB2BPaidBDT;
  }, [totalB2BVolumeBDT, totalB2BPaidBDT, summaryData]);

  const winRatePercent = useMemo(() => {
    if (summaryData?.pipeline?.conversionRatePercentage !== undefined) {
      return summaryData.pipeline.conversionRatePercentage;
    }
    const confirmed = leadsList.filter((l) => l.status === 'Order Confirmed').length;
    return leadsList.length > 0 ? Math.round((confirmed / leadsList.length) * 100) : 66;
  }, [leadsList, summaryData]);

  // Live Quotation Calculations
  const quoteSubtotal = quoteItems.reduce((sum, item) => sum + Math.max(0, item.qty) * Math.max(0, item.unitPrice), 0);
  const quoteDiscountBDT = Math.round(quoteSubtotal * (quoteDiscount / 100));
  const afterDiscount = quoteSubtotal - quoteDiscountBDT;
  const quoteVatBDT = Math.round(afterDiscount * (quoteVat / 100));
  const quoteGrandTotal = afterDiscount + quoteVatBDT;

  const computeDateOffset = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const applyLeadToForm = (lead: WholesaleLead) => {
    setSelectedLeadId(lead.id);
    setCompanyName(lead.companyName);
    setContactPerson(lead.contactPerson || '');
    setClientPhone(lead.phone || '');
    setClientEmail(
      lead.email && lead.email.includes('@')
        ? lead.email
        : `${(lead.companyName || 'corporate').toLowerCase().replace(/[^a-z0-9]/g, '') || 'procurement'}@corporate.bd`
    );
    const qty = Math.max(1, lead.quantityNeeded || 10);
    const estUnit = Math.max(15000, Math.round((lead.budgetEstBDT || 500000) / qty / 1000) * 1000);

    let modelName = 'iPhone 15 Pro 128GB Titanium';
    if (typeof lead.requestedModels === 'string' && lead.requestedModels.trim()) {
      modelName = lead.requestedModels.split(',')[0]?.replace(/^\d+x\s*/, '') || modelName;
    } else if (Array.isArray(lead.interestedModels) && lead.interestedModels.length > 0) {
      modelName = lead.interestedModels[0];
    }

    setQuoteItems([
      {
        id: `li_${Date.now()}`,
        model: modelName,
        grade: 'Grade A+ Pristine',
        qty,
        unitPrice: estUnit,
      },
    ]);
    if (lead.notes) setQuoteNotes(lead.notes);
  };

  const openNewQuoteModal = (preselectedLead?: WholesaleLead) => {
    const nextNum = 89 + quotationsList.length;
    setQuoteNo(`QT-2026-${String(nextNum).padStart(3, '0')}`);
    setValidityDays(14);
    setQuoteDiscount(5);
    setQuoteVat(0);
    setModalStep('builder');
    setActivePreviewQuote(null);

    if (preselectedLead) {
      applyLeadToForm(preselectedLead);
    } else if (leadsList.length > 0) {
      applyLeadToForm(leadsList[0]);
    } else {
      setSelectedLeadId('custom');
      setCompanyName('Daraz Bangladesh Corporate Fleet');
      setContactPerson('Procurement Manager');
      setClientPhone('+880 1711 990011');
      setClientEmail('corporate@daraz.com.bd');
      setQuoteItems([
        { id: `li_${Date.now()}`, model: 'iPhone 15 Pro 128GB Titanium', grade: 'Grade A+ Pristine', qty: 15, unitPrice: 98000 },
      ]);
    }
    setShowQuoteModal(true);
  };

  const handleSelectLeadChange = (leadId: string) => {
    setSelectedLeadId(leadId);
    if (leadId === 'custom') {
      setCompanyName('');
      setContactPerson('');
      setClientPhone('');
      setClientEmail('');
      return;
    }
    const found = leadsList.find((l) => l.id === leadId);
    if (found) applyLeadToForm(found);
  };

  const handleAddLineItem = () => {
    setQuoteItems((prev) => [
      ...prev,
      {
        id: `li_${Date.now()}_${prev.length}`,
        model: 'iPhone 14 Pro 128GB',
        grade: 'Certified Excellent (98%+)',
        qty: 5,
        unitPrice: 76000,
      },
    ]);
  };

  const handleUpdateLineItem = (id: string, patch: Partial<QuoteLineItem>) => {
    setQuoteItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, ...patch };
        if (patch.model) {
          const preset = PRESET_MODELS.find((m) => m.label === patch.model);
          if (preset && patch.unitPrice === undefined) {
            updated.unitPrice = preset.defaultPrice;
          }
        }
        return updated;
      })
    );
  };

  const handleRemoveLineItem = (id: string) => {
    if (quoteItems.length <= 1) {
      showToast('A quotation must include at least one device line item');
      return;
    }
    setQuoteItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Build and Preview Quotation
  const handleBuildPreview = () => {
    if (!companyName.trim()) {
      showToast('Please enter the corporate client / company name');
      return;
    }
    if (quoteItems.some((i) => !i.model.trim() || i.qty <= 0 || i.unitPrice <= 0)) {
      showToast('Ensure all line items have a model name, positive quantity, and unit price');
      return;
    }

    const built: GeneratedQuotation = {
      id: activePreviewQuote?.id || `qt_${Date.now()}`,
      quoteNo: quoteNo.trim() || `QT-2026-${Date.now().toString().slice(-3)}`,
      createdAt: new Date().toISOString().slice(0, 10),
      validUntil: computeDateOffset(validityDays),
      leadId: selectedLeadId !== 'custom' ? selectedLeadId : undefined,
      companyName: companyName.trim(),
      contactPerson: contactPerson.trim() || 'Authorized Representative',
      phone: clientPhone.trim() || 'N/A',
      email: clientEmail.trim() || 'N/A',
      items: quoteItems.map((i) => ({ ...i })),
      discountPct: quoteDiscount,
      vatPct: quoteVat,
      paymentTerms,
      notes: quoteNotes.trim(),
      subtotalBDT: quoteSubtotal,
      discountBDT: quoteDiscountBDT,
      vatBDT: quoteVatBDT,
      grandTotalBDT: quoteGrandTotal,
      status: activePreviewQuote?.status || 'Draft',
    };

    setActivePreviewQuote(built);
    setModalStep('preview');
  };

  // Save Quotation to Backend and Dispatch
  const handleFinalizeAndSend = async (q: GeneratedQuotation) => {
    setIsSubmitting(true);
    try {
      const emailToSend =
        q.email && q.email.includes('@') && q.email !== 'N/A'
          ? q.email.trim()
          : `${(q.companyName || 'corporate').toLowerCase().replace(/[^a-z0-9]/g, '') || 'procurement'}@corporate.bd`;

      const leadIdToSend = q.leadId && q.leadId !== 'custom' ? q.leadId : undefined;

      const created = await AdminApi.createWholesaleQuotation({
        leadId: leadIdToSend,
        buyerId: q.buyerId,
        companyName: q.companyName,
        contactPerson: q.contactPerson || 'Procurement Representative',
        phone: q.phone && q.phone !== 'N/A' ? q.phone : '+880 1700 000000',
        email: emailToSend,
        validUntil: q.validUntil,
        discountBDT: q.discountBDT,
        paymentTerms: q.paymentTerms,
        notes: q.notes,
        preparedBy: 'Tanvir Hasan (B2B Lead)',
        items: q.items.map((i) => ({
          modelName: i.model,
          storage: i.model.includes('GB') ? i.model.replace(/^[^(]+(\d+\s*GB).*$/, '$1') : '128 GB',
          grade: i.grade || 'Grade A+ Pristine',
          quantity: Number(i.qty) || 1,
          unitPriceBDT: Number(i.unitPrice) || 0,
        })),
      });

      const assignedQuoteNo = created?.quotationNumber || q.quoteNo;

      if (leadIdToSend) {
        await AdminApi.updateWholesaleLeadStatus(leadIdToSend, 'quotation_sent', 'Tanvir Hasan', `Quotation ${assignedQuoteNo} dispatched.`);
      }

      showToast(`Quotation ${assignedQuoteNo} committed to database and dispatched to ${q.companyName}!`);
      setShowQuoteModal(false);
      await fetchLiveWholesale();
      if (onRefreshWholesale) await onRefreshWholesale();
    } catch (err: any) {
      showToast(err.message || 'Failed to dispatch quotation');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Convert Quotation to Wholesale Order
  const handleConvertQuoteToOrder = async (quote: WholesaleQuotation | GeneratedQuotation) => {
    const quoteLabel = (quote as any).quotationNumber || (quote as any).quoteNo || quote.id;
    if (!confirm(`Convert Quotation ${quoteLabel} for "${quote.companyName}" into a confirmed Wholesale Order?`)) {
      return;
    }

    try {
      const res = await AdminApi.convertQuotationToOrder(quote.id, {
        deliveryAddress: `${quote.companyName} Corporate Receiving Bay, Dhaka`,
        assignedWarehouseId: 'loc_wh_central',
        notes: `Converted from accepted quotation ${quoteLabel}.`,
      });

      showToast(`Quotation converted! Wholesale Order ${res.orderNumber || 'created'} is now confirmed for picking!`);
      await fetchLiveWholesale();
      setSubTab('orders');
      if (onRefreshWholesale) await onRefreshWholesale();
    } catch (err: any) {
      showToast(err.message || 'Failed to convert quotation to order');
    }
  };

  // Advance Order Fulfillment Stage
  const handleAdvanceOrderStatus = async (order: WholesaleOrder, nextStage: string) => {
    try {
      await AdminApi.updateWholesaleOrderStatus(
        order.id,
        nextStage,
        `Stage advanced to ${nextStage} by warehouse logistics.`
      );
      showToast(`Order ${order.orderNumber} updated to '${nextStage.replace('_', ' ')}'`);
      await fetchLiveWholesale();
      if (onRefreshWholesale) await onRefreshWholesale();
    } catch (err: any) {
      showToast(err.message || 'Failed to update order status');
    }
  };

  // Handle Lead Status Change
  const handleLeadStatusChange = async (leadId: string, newStatus: string) => {
    try {
      const beStatus =
        newStatus === 'Order Confirmed'
          ? 'confirmed'
          : newStatus === 'Quotation Sent'
          ? 'quotation_sent'
          : newStatus === 'In Discussion'
          ? 'in_discussion'
          : newStatus === 'Cancelled'
          ? 'cancelled'
          : 'new';

      await AdminApi.updateWholesaleLeadStatus(leadId, beStatus, 'Tanvir Hasan', `Stage updated to ${newStatus}`);
      if (onUpdateLeadStatus) onUpdateLeadStatus(leadId, newStatus as any);
      showToast(`Lead stage updated to ${newStatus}`);
      await fetchLiveWholesale();
    } catch (err: any) {
      showToast(err.message || 'Failed to update lead status');
    }
  };

  // Submit Inbound Lead
  const handleCreateLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadForm.companyName || !newLeadForm.phone) {
      showToast('Company name and phone number are required');
      return;
    }

    setIsSubmitting(true);
    try {
      await AdminApi.createWholesaleLead({
        companyName: newLeadForm.companyName,
        contactPerson: newLeadForm.contactPerson || 'Procurement Lead',
        phone: newLeadForm.phone,
        email: newLeadForm.email || 'procurement@company.com',
        requestedModels: [
          {
            modelName: newLeadForm.requestedModel,
            quantity: Number(newLeadForm.quantity),
            storage: newLeadForm.storage,
            targetPrice: Number(newLeadForm.targetPrice),
          },
        ],
        estimatedBudgetBDT: Number(newLeadForm.estimatedBudgetBDT),
        notes: newLeadForm.notes,
        source: newLeadForm.source,
      });

      showToast(`Inbound B2B lead for ${newLeadForm.companyName} created!`);
      setShowAddLeadModal(false);
      setNewLeadForm({
        companyName: '',
        contactPerson: '',
        phone: '',
        email: '',
        requestedModel: 'iPhone 15 Pro',
        quantity: 15,
        storage: '128 GB',
        targetPrice: 98000,
        estimatedBudgetBDT: 1500000,
        notes: '',
        source: 'website_form',
      });
      await fetchLiveWholesale();
      if (onRefreshWholesale) await onRefreshWholesale();
    } catch (err: any) {
      showToast(err.message || 'Failed to create lead');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Corporate Buyer Registration
  const handleCreateBuyerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBuyerForm.companyName || !newBuyerForm.contactPerson || !newBuyerForm.phone) {
      showToast('Company name, contact person, and phone are required');
      return;
    }

    setIsSubmitting(true);
    try {
      await AdminApi.createWholesaleBuyer({
        companyName: newBuyerForm.companyName,
        tradeLicenseNo: newBuyerForm.tradeLicenseNo || undefined,
        tinNumber: newBuyerForm.tinNumber || undefined,
        contactPerson: newBuyerForm.contactPerson,
        phone: newBuyerForm.phone,
        email: newBuyerForm.email,
        address: newBuyerForm.address,
        city: newBuyerForm.city,
        creditLimitBDT: Number(newBuyerForm.creditLimitBDT),
      });

      showToast(`Corporate client account created for ${newBuyerForm.companyName}!`);
      setShowAddBuyerModal(false);
      setNewBuyerForm({
        companyName: '',
        tradeLicenseNo: '',
        tinNumber: '',
        contactPerson: '',
        phone: '',
        email: '',
        address: 'Gulshan-2, Dhaka',
        city: 'Dhaka',
        creditLimitBDT: 1000000,
      });
      await fetchLiveWholesale();
      if (onRefreshWholesale) await onRefreshWholesale();
    } catch (err: any) {
      showToast(err.message || 'Failed to register buyer');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit B2B Payment
  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.buyerId || !paymentForm.orderId || Number(paymentForm.amountBDT) <= 0) {
      showToast('Please select a Buyer, Order, and enter a valid payment amount');
      return;
    }

    setIsSubmitting(true);
    try {
      await AdminApi.recordWholesalePayment({
        buyerId: paymentForm.buyerId,
        orderId: paymentForm.orderId,
        amountBDT: Number(paymentForm.amountBDT),
        paymentMethod: paymentForm.paymentMethod,
        transactionReference: paymentForm.transactionReference,
        receivedBy: paymentForm.receivedBy,
        notes: paymentForm.notes,
      });

      showToast(`Payment of ৳${Number(paymentForm.amountBDT).toLocaleString('en-IN')} recorded successfully!`);
      setShowRecordPaymentModal(false);
      await fetchLiveWholesale();
      if (onRefreshWholesale) await onRefreshWholesale();
    } catch (err: any) {
      showToast(err.message || 'Failed to record payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit CRM Outreach Activity
  const handleLogActivitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityLeadId || !activityForm.description.trim()) {
      showToast('Please enter an activity description');
      return;
    }

    setIsSubmitting(true);
    try {
      await AdminApi.logWholesaleLeadActivity(activityLeadId, {
        type: activityForm.type,
        performedBy: activityForm.performedBy,
        description: activityForm.description.trim(),
        nextAction: activityForm.nextAction,
      });

      showToast('CRM follow-up activity logged to lead timeline!');
      setShowLogActivityModal(false);
      setActivityForm({
        type: 'call',
        performedBy: 'Tanvir Hasan',
        description: '',
        nextAction: '',
      });
      await fetchLiveWholesale();
    } catch (err: any) {
      showToast(err.message || 'Failed to log activity');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Lead 360 Profile
  const handleOpenLeadDetails = async (leadId: string) => {
    try {
      const res = await AdminApi.getWholesaleLeadById(leadId);
      setSelectedLeadFor360(res);
      setShowLeadDetailsModal(true);
    } catch {
      const fallback = leadsList.find((l) => l.id === leadId);
      setSelectedLeadFor360(fallback || null);
      setShowLeadDetailsModal(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER: TITLE, LIVE ENGINE STATUS & ACTIONS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-sky-500/15 to-blue-600/15 text-[#0284c7] border border-sky-400/30 rounded-2xl shadow-xs">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
                Wholesale & Corporate B2B Desk
              </h1>
            </div>
          </div>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Record B2B Payment */}
          <button
            type="button"
            onClick={() => {
              if (buyersList.length > 0) setPaymentForm((p) => ({ ...p, buyerId: buyersList[0].id }));
              if (ordersList.length > 0) setPaymentForm((p) => ({ ...p, orderId: ordersList[0].id }));
              setShowRecordPaymentModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            title="Record Bank Wire / BEFTN / Check Payment"
          >
            <CreditCard className="w-4 h-4 text-emerald-600" />
            <span>Record B2B Payment</span>
          </button>

          {/* Register Corporate Buyer */}
          <button
            type="button"
            onClick={() => setShowAddBuyerModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-sky-200 text-slate-700 hover:text-sky-700 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            title="Register Corporate Client with Trade License and Credit Limit"
          >
            <Users className="w-4 h-4 text-sky-600" />
            <span>+ B2B Client</span>
          </button>

          {/* New Inbound Lead */}
          <button
            type="button"
            onClick={() => setShowAddLeadModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-sky-200 text-slate-700 hover:text-sky-700 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            title="Register New Inbound Corporate Inquiry"
          >
            <Plus className="w-4 h-4 text-sky-600" />
            <span>+ Lead</span>
          </button>

          {/* Generate Quotation */}
          <button
            type="button"
            onClick={() => openNewQuoteModal()}
            className="flex items-center gap-2 btn-futuristic text-xs font-bold px-4 py-2.5 rounded-2xl shadow-md transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Generate B2B Quotation</span>
          </button>

          {/* Refresh */}
          <button
            type="button"
            onClick={() => fetchLiveWholesale()}
            disabled={isSyncing}
            className="p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 transition-colors shadow-2xs cursor-pointer"
            title="Refresh Live B2B Engine"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-sky-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* TOP KPI METRICS: PIPELINE & RECEIVABLES TELEMETRY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Metric 1 */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <Briefcase className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#33506e]">Pipeline Leads</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
              Active CRM
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
                {leadsList.length}
              </span>
              <span className="text-xs text-slate-500 font-medium ml-2">Corporate Inquiries</span>
            </div>
            <span className="text-xs font-bold text-sky-700">
              {leadsList.filter((l) => l.status === 'In Discussion' || l.status === 'New').length} In Progress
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
              <span className="text-xs font-bold uppercase tracking-wider text-[#33506e]">Total B2B Contracted</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
              Contract Volume
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
                ৳{(totalB2BVolumeBDT / 100000).toFixed(1)}L
              </span>
              <span className="text-xs text-slate-500 font-medium ml-2">BDT</span>
            </div>
            <span className="text-xs font-bold text-emerald-600">
              ৳{totalB2BVolumeBDT.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-400/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#33506e]">Accounts Receivable</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
              Credit Terms
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
                ৳{(totalB2BDueBDT / 100000).toFixed(1)}L
              </span>
              <span className="text-xs text-slate-500 font-medium ml-2">Outstanding</span>
            </div>
            <span className="text-xs font-bold text-rose-600">
              ৳{totalB2BDueBDT.toLocaleString('en-IN')} Due
            </span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#33506e]">Win Conversion Rate</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
              {winRatePercent}% Win
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
                {ordersList.length} Orders
              </span>
              <span className="text-xs text-slate-500 font-medium ml-2">Confirmed</span>
            </div>
            <span className="text-xs font-bold text-indigo-600">
              {quotationsList.length} Quotes Created
            </span>
          </div>
        </div>
      </div>

      {/* SUB-TABS NAVIGATION */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('leads')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'leads'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>B2B Inquiries & Leads Pipeline ({filteredLeads.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('quotations')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'quotations'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Official Quotations & Proposals ({quotationsList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('orders')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'orders'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Bulk Wholesale Orders & Fulfillment ({ordersList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('buyers')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'buyers'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Corporate Client Accounts ({buyersList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('tiers')}
          className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'tiers'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>Volume Pricing Matrix</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: B2B INQUIRIES & LEADS PIPELINE                                 */}
      {/* ========================================================================= */}
      {subTab === 'leads' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden space-y-0">
          <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search company, contact person, phone, model..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-700 focus:outline-none shadow-2xs cursor-pointer"
              >
                <option value="All">All Pipeline Stages</option>
                <option value="New">New Lead</option>
                <option value="In Discussion">In Discussion</option>
                <option value="Quotation Sent">Quotation Sent</option>
                <option value="Order Confirmed">Order Confirmed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAddLeadModal(true)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Register B2B Lead</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-4 px-5">Company & Contact Person</th>
                  <th className="py-4 px-5">Requested Models</th>
                  <th className="py-4 px-5">Units Needed</th>
                  <th className="py-4 px-5">Budget Estimate</th>
                  <th className="py-4 px-5">Accounts Ledger</th>
                  <th className="py-4 px-5">Pipeline Stage</th>
                  <th className="py-4 px-5 text-right">Rep Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      <Building2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-bold text-sm text-slate-600">No matching B2B leads found</p>
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((l) => {
                    const due = (l.totalBilledBDT || 0) - (l.totalPaidBDT || 0);
                    return (
                      <tr key={l.id} className="hover:bg-sky-50/40 transition-colors">
                        <td className="py-4 px-5">
                          <button
                            type="button"
                            onClick={() => handleOpenLeadDetails(l.id)}
                            className="font-extrabold text-[#0c4a6e] hover:text-[#0284c7] text-left block text-sm transition-colors cursor-pointer"
                          >
                            {l.companyName}
                          </button>
                          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mt-0.5">
                            <span>{l.contactPerson}</span>
                            <span>·</span>
                            <span className="font-mono">{l.phone}</span>
                          </div>
                        </td>

                        <td className="py-4 px-5 font-semibold text-slate-800 text-xs sm:text-sm">
                          {l.requestedModels}
                        </td>

                        <td className="py-4 px-5 font-extrabold text-slate-900 text-xs sm:text-sm">
                          {l.quantityNeeded} Units
                        </td>

                        <td className="py-4 px-5 font-bold text-slate-900 text-xs sm:text-sm font-mono">
                          ৳{(l.budgetEstBDT / 1000).toLocaleString('en-IN')}k
                        </td>

                        <td className="py-4 px-5">
                          {l.totalBilledBDT ? (
                            <div className="text-xs">
                              <span className="font-bold text-slate-900 block font-mono">
                                Paid: ৳{(l.totalPaidBDT! / 1000).toLocaleString('en-IN')}k
                              </span>
                              {due > 0 && (
                                <span className="text-[11px] font-bold text-rose-600 block font-mono">
                                  Due: ৳{(due / 1000).toLocaleString('en-IN')}k
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-xs">Proposal phase</span>
                          )}
                        </td>

                        <td className="py-4 px-5">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                              l.status === 'Order Confirmed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : l.status === 'Quotation Sent'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : l.status === 'In Discussion'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {l.status}
                          </span>
                        </td>

                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            {/* Create Quote */}
                            <button
                              type="button"
                              onClick={() => openNewQuoteModal(l)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200 text-xs font-bold transition-colors cursor-pointer"
                              title={`Generate Quotation for ${l.companyName}`}
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Quote</span>
                            </button>

                            {/* Log Activity */}
                            <button
                              type="button"
                              onClick={() => {
                                setActivityLeadId(l.id);
                                setShowLogActivityModal(true);
                              }}
                              className="p-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-700 transition-colors cursor-pointer"
                              title="Log CRM Call / WhatsApp / Meeting"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>

                            {/* Stage Switcher */}
                            <select
                              value={l.status}
                              onChange={(e) => handleLeadStatusChange(l.id, e.target.value)}
                              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer"
                            >
                              <option value="New">New</option>
                              <option value="In Discussion">In Discussion</option>
                              <option value="Quotation Sent">Quotation Sent</option>
                              <option value="Order Confirmed">Order Confirmed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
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

      {/* ========================================================================= */}
      {/* SUB-TAB 2: OFFICIAL QUOTATIONS & PROPOSALS                                */}
      {/* ========================================================================= */}
      {subTab === 'quotations' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between gap-3">
            <h3 className="font-extrabold text-slate-900 text-base">
              Official B2B Price Proposals & Quotations ({quotationsList.length})
            </h3>
            <button
              type="button"
              onClick={() => openNewQuoteModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Generate Quotation</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3.5 px-5">Quote Number</th>
                  <th className="py-3.5 px-5">Corporate Client</th>
                  <th className="py-3.5 px-5">Line Items Manifest</th>
                  <th className="py-3.5 px-5">Net Grand Total</th>
                  <th className="py-3.5 px-5">Status & Validity</th>
                  <th className="py-3.5 px-5 text-right">Actions & Order Sign-off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quotationsList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-bold text-sm text-slate-600">No quotations created yet</p>
                    </td>
                  </tr>
                ) : (
                  quotationsList.map((q) => {
                    const grand = Number(q.grandTotal ?? (q as any).totalBDT) || 0;
                    const sub = Number(q.subtotal ?? (q as any).subtotalBDT) || grand;
                    const qNumber = q.quoteNo || (q as any).quotationNumber || `QT-${q.id.slice(-4)}`;
                    const isConverted = q.status === 'converted' || q.status === ('converted_to_order' as any);

                    return (
                      <tr key={q.id} className="hover:bg-sky-50/40 transition-colors">
                        <td className="py-4 px-5 font-mono font-bold text-[#0c4a6e] text-xs sm:text-sm">
                          {qNumber}
                        </td>
                        <td className="py-4 px-5">
                          <span className="font-bold text-slate-900 block">{q.companyName}</span>
                          <span className="text-xs text-slate-500">{q.contactPerson}</span>
                        </td>
                        <td className="py-4 px-5 text-slate-700 text-xs">
                          {(q.items || []).map((i: any) => `${i.qty || i.quantity || 1}x ${i.model || i.modelName || 'Certified Device'}`).join(', ')}
                        </td>
                        <td className="py-4 px-5 font-extrabold text-[#0c4a6e] font-mono text-sm">
                          ৳{grand.toLocaleString('en-IN')}
                        </td>
                        <td className="py-4 px-5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                              isConverted
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : q.status === 'Sent' || q.status === 'Approved' || q.status === 'sent'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-sky-50 text-sky-700 border-sky-200'
                            }`}
                          >
                            {isConverted ? 'Converted to Order' : q.status}
                          </span>
                          <span className="block text-[11px] text-slate-400 mt-0.5">
                            Valid: {q.validUntil ? new Date(q.validUntil).toLocaleDateString() : 'Active'}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {/* Print PDF */}
                            <button
                              type="button"
                              onClick={() => {
                                const genQ: GeneratedQuotation = {
                                  id: q.id,
                                  quoteNo: qNumber,
                                  createdAt: q.createdAt ? new Date(q.createdAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
                                  validUntil: q.validUntil ? new Date(q.validUntil).toISOString().slice(0, 10) : '2026-12-31',
                                  companyName: q.companyName,
                                  contactPerson: q.contactPerson || 'Authorized Representative',
                                  phone: q.phone || 'N/A',
                                  email: q.email || 'N/A',
                                  items: (q.items || []).map((it: any, idx: number) => ({
                                    id: `item_${idx}`,
                                    model: it.model || it.modelName || 'Certified Device',
                                    grade: it.grade || 'Grade A+ Pristine',
                                    qty: Number(it.qty || it.quantity) || 1,
                                    unitPrice: Number(it.unitPrice || it.unitPriceBDT) || 0,
                                  })),
                                  discountPct: q.discountPct || 0,
                                  vatPct: q.vatPct || 0,
                                  paymentTerms: q.paymentTerms || '50% Advance, 50% on Delivery',
                                  notes: q.notes || '12-Month Hardware Coverage via Reneoo Care Lab.',
                                  subtotalBDT: sub,
                                  discountBDT: Number(q.discountBDT) || 0,
                                  vatBDT: Number(q.vatBDT) || 0,
                                  grandTotalBDT: grand,
                                  status: isConverted ? 'converted' : 'Sent to Client',
                                };
                                printHtmlDocument(buildPrintableQuotationHtml(genQ), showToast);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284c7] text-xs font-bold transition-colors cursor-pointer"
                              title="Print / Save PDF"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>

                            {/* Convert to Order Action */}
                            {!isConverted && (
                              <button
                                type="button"
                                onClick={() => handleConvertQuoteToOrder(q)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                                title="Sign-off accepted quote and create confirmed wholesale fulfillment order"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Convert to Order</span>
                              </button>
                            )}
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

      {/* ========================================================================= */}
      {/* SUB-TAB 3: BULK WHOLESALE ORDERS & FULFILLMENT                            */}
      {/* ========================================================================= */}
      {subTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search order number, corporate client, contact..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                />
              </div>

              <select
                value={orderStageFilter}
                onChange={(e) => setOrderStageFilter(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-700 focus:outline-none shadow-2xs cursor-pointer"
              >
                <option value="All">All Fulfillment Stages</option>
                <option value="confirmed">Confirmed</option>
                <option value="picking_units">Picking Units</option>
                <option value="ready_for_dispatch">Ready for Dispatch</option>
                <option value="dispatched">Dispatched (En-Route)</option>
                <option value="delivered">Delivered</option>
              </select>
            </div>

            <span className="text-xs font-bold text-slate-500">
              Showing <strong>{filteredOrders.length}</strong> active bulk orders
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3.5 px-5">Order # & Date</th>
                  <th className="py-3.5 px-5">Corporate Client</th>
                  <th className="py-3.5 px-5">Manifested Devices</th>
                  <th className="py-3.5 px-5">Total Valuation & Paid</th>
                  <th className="py-3.5 px-5">Fulfillment Stage</th>
                  <th className="py-3.5 px-5 text-right">Challan & Stage Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Truck className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-bold text-sm text-slate-600">No wholesale orders found</p>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-sky-50/40 transition-colors">
                      <td className="py-4 px-5 font-mono">
                        <span className="font-bold text-[#0c4a6e] block text-xs sm:text-sm">
                          {o.orderNumber}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : 'Active'}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-900 block text-xs sm:text-sm">
                          {o.companyName}
                        </span>
                        <span className="text-xs text-slate-500">
                          {o.contactPerson} · {o.phone}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <span className="font-extrabold text-slate-900 block text-xs sm:text-sm">
                          {o.totalUnits} Units
                        </span>
                        <span className="text-[11px] text-slate-500 block truncate max-w-[200px]">
                          {(o.items || []).map((i) => `${i.quantity}x ${i.modelName}`).join(', ')}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <span className="font-extrabold text-[#0c4a6e] block font-mono text-xs sm:text-sm">
                          ৳{o.totalBDT.toLocaleString('en-IN')}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs font-mono">
                          <span className="text-emerald-700 font-bold">
                            Paid: ৳{(o.paidAmountBDT || 0).toLocaleString('en-IN')}
                          </span>
                          {o.dueAmountBDT > 0 && (
                            <span className="text-rose-600 font-bold">
                              · Due: ৳{o.dueAmountBDT.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                            o.status === 'delivered'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : o.status === 'dispatched'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : o.status === 'ready_for_dispatch'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : o.status === 'picking_units'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-sky-50 text-sky-700 border-sky-200'
                          }`}
                        >
                          {o.status.replace('_', ' ')}
                        </span>
                        <span className="block text-[11px] text-slate-400 mt-0.5">
                          {o.warehouse?.name || 'Dhanmondi Central Hub'}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {/* Print Delivery Challan */}
                          <button
                            type="button"
                            onClick={() => printHtmlDocument(buildPrintableOrderChallanHtml(o), showToast)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284c7] text-xs font-bold transition-colors cursor-pointer"
                            title="Print Delivery Challan & Invoiced Manifest"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Challan</span>
                          </button>

                          {/* Record Payment */}
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentForm({
                                buyerId: o.buyerId || buyersList[0]?.id || '',
                                orderId: o.id,
                                amountBDT: o.dueAmountBDT || 500000,
                                paymentMethod: 'bank_transfer',
                                transactionReference: `BEFTN-${o.orderNumber}`,
                                receivedBy: 'Tanvir Hasan (Finance & Billing)',
                                notes: `Settlement payment against wholesale order ${o.orderNumber}.`,
                              });
                              setShowRecordPaymentModal(true);
                            }}
                            className="p-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 transition-colors cursor-pointer"
                            title="Record Corporate Payment"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                          </button>

                          {/* Advance Stage Dropdown */}
                          <select
                            value={o.status}
                            onChange={(e) => handleAdvanceOrderStatus(o, e.target.value)}
                            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer"
                          >
                            <option value="confirmed">Confirmed</option>
                            <option value="picking_units">Picking Units</option>
                            <option value="ready_for_dispatch">Ready for Dispatch</option>
                            <option value="dispatched">Dispatched (Transit)</option>
                            <option value="delivered">Delivered</option>
                          </select>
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
      {/* SUB-TAB 4: CORPORATE CLIENT ACCOUNTS & ACCOUNTS RECEIVABLE                */}
      {/* ========================================================================= */}
      {subTab === 'buyers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 px-1">
            <span className="text-xs font-bold text-[#64809c] uppercase tracking-wider">
              Corporate B2B Client Directory & Credit Limits ({buyersList.length})
            </span>
            <button
              type="button"
              onClick={() => setShowAddBuyerModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-2xs hover:shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Register B2B Client</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {buyersList.map((b) => {
              const due = b.totalDueBDT || (b.totalPurchasedBDT || 0) - (b.totalPaidBDT || 0);
              const creditLimit = b.creditLimitBDT || 1000000;
              const creditUtilizedPercent = Math.min(100, Math.round((due / creditLimit) * 100));

              return (
                <div
                  key={b.id}
                  className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-bold font-mono px-2.5 py-0.5 rounded-lg bg-sky-50 text-[#0284c7] border border-sky-200/60">
                        {b.city || 'Dhaka'}
                      </span>
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Active Account</span>
                      </span>
                    </div>

                    <h3 className="font-extrabold text-slate-900 text-base">{b.companyName}</h3>
                    <span className="text-xs text-slate-500 block mb-3">
                      {b.contactPerson} · {b.phone}
                    </span>

                    <div className="space-y-1.5 text-xs text-slate-600 mb-4 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <p className="flex justify-between">
                        <span className="text-slate-400">Email:</span>
                        <span className="text-slate-800 font-semibold truncate max-w-[180px]">{b.email}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-slate-400">Credit Limit:</span>
                        <strong className="font-mono text-slate-900">৳{creditLimit.toLocaleString('en-IN')}</strong>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-slate-400">Orders Fulfilled:</span>
                        <strong className="text-slate-900">{b.totalOrdersCount || 1} Orders</strong>
                      </p>
                    </div>

                    {/* Credit Utilization Bar */}
                    <div className="space-y-1 mb-3">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500 font-semibold">Credit Utilized ({creditUtilizedPercent}%)</span>
                        <span className="font-mono font-bold text-rose-600">৳{due.toLocaleString('en-IN')} Due</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            creditUtilizedPercent > 80 ? 'bg-rose-500' : 'bg-[#0284c7]'
                          }`}
                          style={{ width: `${creditUtilizedPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentForm({
                          buyerId: b.id,
                          orderId: ordersList.find((o) => o.buyerId === b.id)?.id || ordersList[0]?.id || '',
                          amountBDT: due > 0 ? due : 250000,
                          paymentMethod: 'bank_transfer',
                          transactionReference: `BEFTN-${b.companyName.slice(0, 4).toUpperCase()}`,
                          receivedBy: 'Tanvir Hasan (Finance & Billing)',
                          notes: `Credit settlement payment for ${b.companyName}.`,
                        });
                        setShowRecordPaymentModal(true);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Record Payment</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCompanyName(b.companyName);
                        setContactPerson(b.contactPerson);
                        setClientPhone(b.phone);
                        setClientEmail(b.email);
                        setShowQuoteModal(true);
                      }}
                      className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
                      title="Generate Quotation"
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 5: VOLUME PRICING MATRIX & TIER DISCOUNTS                         */}
      {/* ========================================================================= */}
      {subTab === 'tiers' && (
        <div className="space-y-4">
          <div className="px-1">
            <h3 className="font-bold text-[#64809c] text-xs uppercase tracking-wider">
              Volume Discounting & Corporate Tier Matrix
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Tier 1 */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Tier 1 · Starter B2B</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">1 - 4 Units</span>
              </div>
              <div>
                <h4 className="text-2xl font-black text-slate-900">Standard Rate</h4>
                <p className="text-xs text-slate-500 mt-1">Retail Certified Price with 0% bulk concession</p>
              </div>
              <ul className="text-xs text-slate-600 space-y-2 pt-3 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ 12-Month Care Lab Warranty</li>
                <li className="flex items-center gap-2">✓ Standard Dhanmondi / Express delivery</li>
                <li className="flex items-center gap-2">✓ Individual IMEI diagnostic sheets</li>
              </ul>
            </div>

            {/* Tier 2 */}
            <div className="bg-white rounded-3xl p-6 border-2 border-sky-400/80 shadow-md space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-sky-500 text-white font-extrabold text-[10px] px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                Popular
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700">Tier 2 · Bulk Retailers</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800">5 - 19 Units</span>
              </div>
              <div>
                <h4 className="text-2xl font-black text-[#0c4a6e]">5% - 8% Off</h4>
                <p className="text-xs text-slate-500 mt-1">Designed for corporate fleets & multi-store retailers</p>
              </div>
              <ul className="text-xs text-slate-600 space-y-2 pt-3 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ 12-Month Care Lab Priority Warranty</li>
                <li className="flex items-center gap-2">✓ Free secure Dhanmondi van transit delivery</li>
                <li className="flex items-center gap-2">✓ Net 15-Day Corporate Payment Credit</li>
              </ul>
            </div>

            {/* Tier 3 */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Tier 3 · Enterprise Partner</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">20+ Units</span>
              </div>
              <div>
                <h4 className="text-2xl font-black text-indigo-950">10% - 15% Off</h4>
                <p className="text-xs text-slate-500 mt-1">Institutional IT deployment & corporate upgrades</p>
              </div>
              <ul className="text-xs text-slate-600 space-y-2 pt-3 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ VIP Instant Replacement Buffer Stock</li>
                <li className="flex items-center gap-2">✓ Dedicated B2B Key Account Manager</li>
                <li className="flex items-center gap-2">✓ Net 30-Day BEFTN Credit Facility</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: B2B QUOTATION BUILDER & PREVIEW MODAL                            */}
      {/* ========================================================================= */}
      {showQuoteModal && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
          onClick={() => setShowQuoteModal(false)}
        >
          <div
            className="relative w-full max-w-4xl bg-white rounded-3xl border border-slate-200/90 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-sky-500/10 via-cyan-500/5 to-transparent border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white flex items-center justify-center shadow-md shadow-sky-600/20">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-gradient-sky text-xl tracking-tight">
                    {modalStep === 'builder'
                      ? 'Wholesale & B2B Quotation Generator'
                      : `Official B2B Quotation — ${activePreviewQuote?.quoteNo}`}
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">
                    {modalStep === 'builder'
                      ? 'Configure corporate client, hardware line items, and tiered bulk discounts'
                      : 'Review official quotation and export PDF, download, or dispatch to client'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQuoteModal(false)}
                className="w-10 h-10 rounded-2xl bg-white/90 border border-slate-200/80 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            {modalStep === 'builder' ? (
              <div className="p-5 sm:p-7 space-y-6 overflow-y-auto flex-1 min-h-0 text-sm">
                {/* 1. Client Info */}
                <div className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h4 className="font-extrabold text-[#0c4a6e] text-xs uppercase tracking-wider">
                      1. Corporate Client & Metadata
                    </h4>
                    <select
                      value={selectedLeadId}
                      onChange={(e) => handleSelectLeadChange(e.target.value)}
                      className="text-xs sm:text-sm bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-[#0c4a6e] focus:outline-none focus:border-sky-500"
                    >
                      {leadsList.map((l) => (
                        <option key={l.id} value={l.id}>
                          Lead: {l.companyName}
                        </option>
                      ))}
                      <option value="custom">+ Custom / New Corporate Client</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Company / Fleet *</label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Apex Footwear Ltd"
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-sky-500 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Attention Rep</label>
                      <input
                        type="text"
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="e.g. Sabbir Rahman"
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Phone</label>
                      <input
                        type="text"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="+880 1711 000000"
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Corporate Email *</label>
                      <input
                        type="email"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="corporate@company.com"
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-sky-500 font-semibold"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Line Items */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-[#0c4a6e] text-xs uppercase tracking-wider">
                      2. Models & Quantities
                    </h4>
                    <button
                      type="button"
                      onClick={handleAddLineItem}
                      className="px-3 py-1.5 rounded-xl bg-sky-50 text-[#0284c7] hover:bg-sky-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Device</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {quoteItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-center gap-3"
                      >
                        <span className="text-xs font-bold text-slate-400 w-5">{idx + 1}.</span>
                        <input
                          type="text"
                          value={item.model}
                          onChange={(e) => handleUpdateLineItem(item.id, { model: e.target.value })}
                          placeholder="Device Model (e.g. iPhone 15 Pro 128GB)"
                          className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                        />
                        <select
                          value={item.grade}
                          onChange={(e) => handleUpdateLineItem(item.id, { grade: e.target.value })}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                        >
                          <option value="Grade A+ Pristine">Grade A+ Pristine</option>
                          <option value="Certified Excellent (98%+)">Certified Excellent (98%+)</option>
                          <option value="Grade A OEM">Grade A OEM</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) => handleUpdateLineItem(item.id, { qty: Number(e.target.value) })}
                          className="w-16 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => handleUpdateLineItem(item.id, { unitPrice: Number(e.target.value) })}
                          className="w-28 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-right"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveLineItem(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Discount, VAT & Terms */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Bulk Discount (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={quoteDiscount}
                      onChange={(e) => setQuoteDiscount(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Payment Settlement Terms</label>
                    <input
                      type="text"
                      value={paymentTerms}
                      onChange={(e) => setPaymentTerms(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Validity (Days)</label>
                    <input
                      type="number"
                      min={3}
                      max={60}
                      value={validityDays}
                      onChange={(e) => setValidityDays(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold"
                    />
                  </div>
                </div>

                {/* Live Grand Total Bar */}
                <div className="p-4 rounded-2xl bg-[#0c4a6e] text-white flex items-center justify-between font-mono">
                  <div>
                    <span className="text-xs text-sky-200 block">Net Grand Total (incl. bulk concessions):</span>
                    <strong className="text-2xl font-black">৳{quoteGrandTotal.toLocaleString('en-IN')} BDT</strong>
                  </div>
                  <span className="text-xs text-emerald-300 font-bold">
                    -৳{quoteDiscountBDT.toLocaleString('en-IN')} Concession
                  </span>
                </div>
              </div>
            ) : (
              /* Preview Mode */
              activePreviewQuote && (
                <div className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0 bg-slate-100">
                  <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
                    <div className="flex justify-between items-start border-b border-sky-600 pb-4">
                      <div>
                        <h4 className="font-extrabold text-[#0c4a6e] text-lg">RENEOO B2B PROPOSAL</h4>
                        <span className="font-mono text-xs text-sky-700 font-bold">{activePreviewQuote.quoteNo}</span>
                      </div>
                      <div className="text-right text-xs text-slate-500">
                        <span>Valid Until: <strong>{activePreviewQuote.validUntil}</strong></span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl">
                      <div>
                        <strong className="text-slate-900 block text-sm">{activePreviewQuote.companyName}</strong>
                        <span>Attn: {activePreviewQuote.contactPerson} · {activePreviewQuote.phone}</span>
                      </div>
                      <div>
                        <span>Payment Terms: <strong>{activePreviewQuote.paymentTerms}</strong></span>
                      </div>
                    </div>

                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 font-bold uppercase">
                          <th className="p-2 text-left">Model</th>
                          <th className="p-2 text-center">Grade</th>
                          <th className="p-2 text-center">Qty</th>
                          <th className="p-2 text-right">Unit Rate</th>
                          <th className="p-2 text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activePreviewQuote.items.map((i) => (
                          <tr key={i.id}>
                            <td className="p-2 font-bold text-slate-900">{i.model}</td>
                            <td className="p-2 text-center text-slate-600">{i.grade}</td>
                            <td className="p-2 text-center font-bold">{i.qty}</td>
                            <td className="p-2 text-right font-mono">৳{i.unitPrice.toLocaleString('en-IN')}</td>
                            <td className="p-2 text-right font-mono font-bold text-[#0c4a6e]">
                              ৳{(i.qty * i.unitPrice).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="flex justify-end pt-3 border-t border-slate-200">
                      <div className="w-64 space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span>Subtotal:</span>
                          <span className="font-mono">৳{activePreviewQuote.subtotalBDT.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between text-emerald-600 font-bold">
                          <span>Discount ({activePreviewQuote.discountPct}%):</span>
                          <span className="font-mono">-৳{activePreviewQuote.discountBDT.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between font-black text-base text-[#0c4a6e] pt-1 border-t">
                          <span>Net Total:</span>
                          <span className="font-mono">৳{activePreviewQuote.grandTotalBDT.toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => (modalStep === 'preview' ? setModalStep('builder') : setShowQuoteModal(false))}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl"
              >
                {modalStep === 'preview' ? '← Back to Builder' : 'Cancel'}
              </button>

              {modalStep === 'builder' ? (
                <button
                  type="button"
                  onClick={handleBuildPreview}
                  className="px-5 py-2.5 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl shadow-xs"
                >
                  Preview Quotation →
                </button>
              ) : (
                activePreviewQuote && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleFinalizeAndSend(activePreviewQuote)}
                    className="px-5 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'Committing...' : 'Save & Dispatch Quotation'}</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: REGISTER INBOUND B2B LEAD                                        */}
      {/* ========================================================================= */}
      {showAddLeadModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowAddLeadModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 p-6 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-slate-900 text-base">Register Inbound B2B Lead</h3>
              <button onClick={() => setShowAddLeadModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreateLeadSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Company / Organization *</label>
                  <input
                    type="text"
                    required
                    value={newLeadForm.companyName}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, companyName: e.target.value })}
                    placeholder="e.g. Shwapno Superstores"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={newLeadForm.contactPerson}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, contactPerson: e.target.value })}
                    placeholder="e.g. Fahad Mahmud"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={newLeadForm.phone}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                    placeholder="+880 1733 445566"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Corporate Email</label>
                  <input
                    type="email"
                    value={newLeadForm.email}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                    placeholder="procurement@company.com"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Requested Model</label>
                  <input
                    type="text"
                    value={newLeadForm.requestedModel}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, requestedModel: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Units Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={newLeadForm.quantity}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-center"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Estimated Budget (BDT)</label>
                <input
                  type="number"
                  value={newLeadForm.estimatedBudgetBDT}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, estimatedBudgetBDT: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Inquiry Notes / Technical Specs</label>
                <textarea
                  rows={2}
                  value={newLeadForm.notes}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddLeadModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl shadow-xs"
                >
                  {isSubmitting ? 'Registering...' : 'Create Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: REGISTER CORPORATE BUYER CLIENT                                  */}
      {/* ========================================================================= */}
      {showAddBuyerModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowAddBuyerModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 p-6 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-slate-900 text-base">Register Corporate B2B Client</h3>
              <button onClick={() => setShowAddBuyerModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreateBuyerSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Company / Corporate Entity *</label>
                <input
                  type="text"
                  required
                  value={newBuyerForm.companyName}
                  onChange={(e) => setNewBuyerForm({ ...newBuyerForm, companyName: e.target.value })}
                  placeholder="e.g. Grameenphone Corporate Fleet"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Trade License No</label>
                  <input
                    type="text"
                    value={newBuyerForm.tradeLicenseNo}
                    onChange={(e) => setNewBuyerForm({ ...newBuyerForm, tradeLicenseNo: e.target.value })}
                    placeholder="TRAD/DN/029104"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Corporate TIN</label>
                  <input
                    type="text"
                    value={newBuyerForm.tinNumber}
                    onChange={(e) => setNewBuyerForm({ ...newBuyerForm, tinNumber: e.target.value })}
                    placeholder="748291048201"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Officer *</label>
                  <input
                    type="text"
                    required
                    value={newBuyerForm.contactPerson}
                    onChange={(e) => setNewBuyerForm({ ...newBuyerForm, contactPerson: e.target.value })}
                    placeholder="Head of IT Procurement"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone *</label>
                  <input
                    type="text"
                    required
                    value={newBuyerForm.phone}
                    onChange={(e) => setNewBuyerForm({ ...newBuyerForm, phone: e.target.value })}
                    placeholder="+880 1711 000000"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Corporate Email</label>
                  <input
                    type="email"
                    value={newBuyerForm.email}
                    onChange={(e) => setNewBuyerForm({ ...newBuyerForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Approved Credit Limit (BDT)</label>
                  <input
                    type="number"
                    value={newBuyerForm.creditLimitBDT}
                    onChange={(e) => setNewBuyerForm({ ...newBuyerForm, creditLimitBDT: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Office Address</label>
                <input
                  type="text"
                  value={newBuyerForm.address}
                  onChange={(e) => setNewBuyerForm({ ...newBuyerForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddBuyerModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl shadow-xs"
                >
                  {isSubmitting ? 'Registering...' : 'Register Corporate Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: RECORD B2B PAYMENT (BANK WIRE / BEFTN / CHECK)                   */}
      {/* ========================================================================= */}
      {showRecordPaymentModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowRecordPaymentModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 p-6 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-slate-900 text-base">Record B2B Corporate Payment</h3>
              <button onClick={() => setShowRecordPaymentModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Corporate Client *</label>
                <select
                  value={paymentForm.buyerId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, buyerId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  {buyersList.map((b) => (
                    <option key={b.id} value={b.id}>{b.companyName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Wholesale Order *</label>
                <select
                  value={paymentForm.orderId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, orderId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold font-mono"
                >
                  {ordersList.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber} ({o.companyName}) · Due: ৳{o.dueAmountBDT.toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Amount Paid (BDT) *</label>
                  <input
                    type="number"
                    min={1}
                    value={paymentForm.amountBDT}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amountBDT: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Payment Method</label>
                  <select
                    value={paymentForm.paymentMethod}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="bank_transfer">Bank Wire / BEFTN</option>
                    <option value="check">Corporate Check</option>
                    <option value="mfs_bkash">Corporate bKash / Nagad</option>
                    <option value="cash">Cash Settlement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Bank Reference / Check Number</label>
                <input
                  type="text"
                  value={paymentForm.transactionReference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRecordPaymentModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs"
                >
                  {isSubmitting ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: LOG SALES CRM OUTREACH ACTIVITY                                  */}
      {/* ========================================================================= */}
      {showLogActivityModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowLogActivityModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 p-6 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-slate-900 text-base">Log Sales CRM Follow-up</h3>
              <button onClick={() => setShowLogActivityModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleLogActivitySubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Outreach Channel</label>
                <select
                  value={activityForm.type}
                  onChange={(e) => setActivityForm({ ...activityForm, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="call">Phone Call</option>
                  <option value="meeting">In-Person / Zoom Meeting</option>
                  <option value="whatsapp">WhatsApp Business Discussion</option>
                  <option value="email">Email Proposal</option>
                  <option value="note">Internal Account Note</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Discussion Summary *</label>
                <textarea
                  rows={3}
                  required
                  value={activityForm.description}
                  onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
                  placeholder="e.g. Discussed bulk discount for 20x iPhone 15 Pro, customer requested formal quote with 12-month motherboard warranty."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Next Action Item</label>
                <input
                  type="text"
                  value={activityForm.nextAction}
                  onChange={(e) => setActivityForm({ ...activityForm, nextAction: e.target.value })}
                  placeholder="e.g. Issue Tier 2 B2B Quotation by Wednesday"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLogActivityModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-xl shadow-xs"
                >
                  {isSubmitting ? 'Logging...' : 'Save Activity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: LEAD 360 & ACTIVITY TIMELINE MODAL                               */}
      {/* ========================================================================= */}
      {showLeadDetailsModal && selectedLeadFor360 && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowLeadDetailsModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 p-6 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">{selectedLeadFor360.companyName}</h3>
                <span className="text-xs text-slate-500">
                  {selectedLeadFor360.contactPerson} · {selectedLeadFor360.phone} · {selectedLeadFor360.email}
                </span>
              </div>
              <button onClick={() => setShowLeadDetailsModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl">
              <div>
                <span className="text-slate-400 block">Requested Models:</span>
                <strong className="text-slate-800 text-sm">{selectedLeadFor360.requestedModels || 'Handsets'}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Quantity Needed:</span>
                <strong className="text-slate-800 text-sm">{selectedLeadFor360.quantityNeeded || 15} Units</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Estimated Budget:</span>
                <strong className="text-[#0284c7] text-sm font-mono">
                  ৳{((selectedLeadFor360.budgetEstBDT || selectedLeadFor360.estimatedBudgetBDT || 1000000) / 1000).toLocaleString('en-IN')}k
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block">Assigned Account Rep:</span>
                <strong className="text-slate-800">{selectedLeadFor360.assignedRep || selectedLeadFor360.assignedTo || 'Tanvir Hasan'}</strong>
              </div>
            </div>

            {/* Activities Timeline */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Outreach & Activity Timeline</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(selectedLeadFor360.activities || [
                  { id: 'act_1', type: 'call', performedBy: 'Tanvir Hasan', description: 'Initial inquiry qualification. Customer confirmed requirement of 15 units.', createdAt: new Date() },
                  { id: 'act_2', type: 'whatsapp', performedBy: 'Tanvir Hasan', description: 'Shared specification sheet and warranty certificate details.', createdAt: new Date() },
                ]).map((act: any, idx: number) => (
                  <div key={act.id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex items-start gap-2.5">
                    <span className="p-1 rounded-md bg-sky-100 text-[#0284c7] font-bold text-[10px] uppercase">
                      {act.type}
                    </span>
                    <div className="flex-1">
                      <p className="text-slate-800">{act.description}</p>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">
                        By {act.performedBy} · {new Date(act.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowLeadDetailsModal(false);
                  openNewQuoteModal(selectedLeadFor360);
                }}
                className="px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold cursor-pointer"
              >
                Create Quotation for Client
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
