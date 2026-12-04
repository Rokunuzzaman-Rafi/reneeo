export interface Supplier {
  id: string;
  name: string;
  code: string;
  country: string;
  city: string;
  currency: 'USD' | 'AED' | 'HKD' | 'BDT' | 'JPY' | 'EUR';
  contactPerson: string;
  phone: string;
  email: string;
  totalShippedUnits: number;
  pendingUnits: number;
  totalBilled: number;
  totalPaid: number;
  outstandingDue: number;
  rating: number; // 1-5
  status: 'Active' | 'Review' | 'Suspended';
  portalPassword?: string;
}

export interface ShippingAgent {
  id: string;
  name: string;
  code?: string;
  contactPerson: string;
  phone: string;
  email: string;
  clearingPort: 'Dhaka Airport Cargo' | 'Chattogram Sea Port' | 'Benapole Land Port';
  ratePerKg: number;
  totalShipmentsHandled: number;
  outstandingClearingDues: number;
  portalPassword?: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  targetModel: string;
  variant: string;
  orderedQty: number;
  receivedQty: number;
  unitPriceForeign: number;
  currency: 'USD' | 'AED' | 'HKD' | 'BDT' | 'JPY' | 'EUR';
  exchangeRateBDT: number;
  totalBDT: number;
  paidBDT: number;
  status:
    | 'Ordered'
    | 'Supplier Preparing'
    | 'Agent Received'
    | 'In Transit'
    | 'Received at Warehouse'
    | 'In Inventory';
  imageUrl?: string;
  grade?: string;
  specifications?: string[];
  notes?: string;
  trackingNumber?: string;
  expectedDelivery?: string;
  items?: any[];
  rawPo?: any;
}

export interface ShipmentTracking {
  id: string;
  shipmentNumber: string;
  poNumber: string;
  poId?: string;
  supplierName: string;
  agentName: string;
  origin: string;
  destination: string;
  unitsCount: number;
  estimatedArrival: string;
  clearingCostEstBDT: number;
  status: 'Departed Origin' | 'Customs Clearance' | 'Dispatched to Hub' | 'Inspected & Received' | 'In Transit';
  discrepanciesCount: number;
  trackingNumber?: string;
  rawShipment?: any;
}

export interface DeviceIMEI {
  id?: string;
  imei: string;
  imei2?: string | null;
  serial: string;
  model: string;
  productId?: string;
  color: string;
  storage: string;
  grade: 'Like-New' | 'Excellent' | 'Good' | string;
  batteryHealth: number;
  cycleCount: number;
  status: 'In Transit' | 'In Stock' | 'Sold' | 'In Service' | 'Returned' | 'RMA Sent' | string;
  currentLocation: string;
  currentLocationId?: string;
  supplierId: string;
  supplierName: string;
  purchaseCostBDT?: number;
  freightCostBDT?: number;
  customsCostBDT?: number;
  landedCostBDT: number;
  sellingPriceBDT: number;
  marginBDT: number;
  soldToCustomer?: string;
  soldInvoiceNo?: string;
  soldDate?: string;
  warrantyMonths?: number;
  warrantyExpiry?: string | null;
  qcPassed?: boolean;
  qcNotes?: string | null;
  batchNumber?: string | null;
  createdAt?: string;
  timeline?: any[];
}

export interface StockTransfer {
  id: string;
  transferNo: string;
  sourceLocation: string;
  destLocation: string;
  itemsCount: number;
  initiatedBy: string;
  initiatedDate: string;
  status: 'Pending Dispatch' | 'In Transit' | 'Received & Verified' | 'Discrepancy Flagged';
}

export interface WholesaleLead {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  requestedModels?: string;
  quantityNeeded?: number;
  budgetEstBDT?: number;
  assignedRep?: string;
  status: 'New' | 'In Discussion' | 'Quotation Sent' | 'Order Confirmed' | 'Cancelled';
  lastFollowUp?: string;
  notes: string;
  totalBilledBDT?: number;
  totalPaidBDT?: number;
  interestedModels?: string[];
  estimatedUnits?: number;
  budgetBDT?: number;
  assignedTo?: string;
  lastContactDate?: string;
}

export interface WholesaleQuotation {
  id: string;
  quoteNo: string;
  leadId?: string;
  buyerId?: string;
  companyName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  items: { model: string; qty: number; unitPrice: number; total?: number; grade?: string; storage?: string }[];
  subtotal?: number;
  discountPct?: number;
  discountBDT?: number;
  vatPct?: number;
  vatBDT?: number;
  grandTotal: number;
  paymentTerms?: string;
  deliveryLeadTime?: string;
  warrantyTerms?: string;
  notes?: string;
  validUntil: string;
  status: 'Draft' | 'Sent' | 'Approved' | 'Expired' | 'converted' | string;
  createdAt?: string;
}

export interface WholesaleBuyer {
  id: string;
  companyName: string;
  tradeLicenseNo?: string | null;
  tinNumber?: string | null;
  contactPerson: string;
  phone: string;
  email: string;
  address?: string | null;
  city?: string | null;
  creditLimitBDT?: number;
  totalOrdersCount?: number;
  totalPurchasedBDT?: number;
  totalPaidBDT?: number;
  totalDueBDT?: number;
  status: 'active' | 'suspended' | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WholesaleOrder {
  id: string;
  orderNumber: string;
  quotationId?: string | null;
  buyerId?: string | null;
  companyName: string;
  contactPerson: string;
  phone: string;
  status: 'confirmed' | 'picking_units' | 'ready_for_dispatch' | 'dispatched' | 'delivered' | 'cancelled' | string;
  totalUnits: number;
  subtotalBDT: number;
  deliveryFeeBDT?: number;
  totalBDT: number;
  paidAmountBDT: number;
  dueAmountBDT: number;
  paymentStatus: 'unpaid' | 'partially_paid' | 'paid' | string;
  deliveryAddress?: string | null;
  assignedWarehouseId?: string | null;
  warehouse?: {
    id: string;
    name: string;
    code: string;
    type: string;
  } | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  itemsCount?: number;
  items?: Array<{
    id: string;
    orderId: string;
    productId?: string | null;
    modelName: string;
    storage: string;
    grade?: string | null;
    quantity: number;
    unitPriceBDT: number;
    totalPriceBDT: number;
    assignedDeviceUnitIds?: string[];
  }>;
}

export interface RetailSaleRecord {
  id: string;
  invoiceNo: string;
  soldAt: string;
  customerName: string;
  customerPhone: string;
  imei: string;
  modelName: string;
  color: string;
  grade: string;
  salePrice: number;
  discountApplied: number;
  finalPaid: number;
  paymentMode: 'Cash' | 'Card' | 'bKash' | 'Nagad' | 'EMI 6-Month' | 'EMI 12-Month';
  warrantyMonths: 6 | 12;
  cashierName: string;
  hubLocation: string;
}

export interface DepreciationModel {
  modelName: string;
  launchYear: number;
  originalRetailBDT: number;
  currentCertifiedPriceBDT: number;
  projectedResaleIn12MoBDT: number;
  annualDepreciationRatePct: number;
  stabilityRating: 'High' | 'Medium' | 'Low';
}

export interface WarrantyClaimRecord {
  id: string;
  invoiceNo: string;
  imei: string;
  customerName: string;
  customerPhone: string;
  purchaseDate: string;
  warrantyPeriodMonths: 6 | 12;
  claimsCountForCustomer: number;
  issueReported: string;
  abuseAlert: boolean;
  status: 'Under Evaluation' | 'Approved Replacement' | 'Free Lab Repair' | 'Rejected (Void)';
}

export interface ProductLongevityMetric {
  model: string;
  totalSold: number;
  defectRatePct: number;
  avgMonthsBeforeIssue: number;
  topIssueType: 'Display' | 'Battery Degradation' | 'Face ID / Sensors' | 'Charging Port' | 'Logic Board';
  supplierBatchRisk: 'Low' | 'Moderate' | 'High';
}

export interface StaffMember {
  id: string;
  empId: string;
  name: string;
  role: string;
  department: string;
  phone: string;
  email: string;
  joiningDate: string;
  basicSalaryBDT: number;
  housingAllowanceBDT?: number;
  transportAllowanceBDT?: number;
  salesTargetUnits?: number;
  commissionRatePerUnitBDT?: number;
  salesTargetBDT?: number;
  salesAchievedBDT?: number;
  ticketsResolved?: number;
  customerRating: number; // out of 5
  attendanceRatePct: number;
  promotionRecommended: boolean;
  active: boolean;
  status?: 'active' | 'on_leave' | 'resigned' | 'terminated' | string;
  // KYC & Personnel Profile
  photoUrl?: string;
  nidNumber?: string;
  nidFrontImage?: string;
  nidBackImage?: string;
  kycVerified?: boolean;
  kycStatus?: 'Verified' | 'Pending' | 'Rejected';
  bloodGroup?: string;
  emergencyContact?: { name: string; relation: string; phone: string };
  presentAddress?: string;
  permanentAddress?: string;
  assignedHub?: string;
  bankAccount?: { bankName: string; accountNo: string; routingNo: string; branch: string };
  education?: string;
  dateOfBirth?: string;
}

export interface MonthlyPayslip {
  id: string;
  payslipNumber?: string;
  month: string; // e.g. '2026-10' or 'October 2026'
  staffName: string;
  empId: string;
  role: string;
  basicSalary: number;
  allowances?: number;
  incentiveBonus: number;
  deductions: number;
  netPayable: number;
  paymentMethod?: string;
  disbursalStatus: string;
  paidAt?: string | null;
}

export interface ChartAccountNode {
  id?: string;
  code: string;
  name: string;
  category: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  subCategory?: string;
  description?: string;
  balanceBDT: number;
  type: 'Debit' | 'Credit';
  isActive?: boolean;
}

export interface JournalLedgerLine {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  accountCategory?: string;
  debitBDT: number;
  creditBDT: number;
  description?: string;
}

export interface GeneralJournalEntry {
  id: string;
  entryNo: string;
  date: string;
  isoDate?: string;
  narration: string;
  sourceModule: 'Sales' | 'Wholesale' | 'Procurement' | 'Payroll' | 'Care Servicing' | 'Bank Transfer' | 'Daily OpEx' | 'Manual';
  referenceType?: string;
  referenceId?: string | null;
  status?: 'posted' | 'draft' | 'void';
  postedBy?: string;
  debitAccount: string;
  creditAccount: string;
  amountBDT: number;
  lines?: JournalLedgerLine[];
}

export interface FinancialSummaryReport {
  grossRevenueBDT: number;
  cogsBDT: number;
  grossProfitBDT: number;
  grossMarginPct?: number;
  operatingExpensesBDT: number;
  netProfitBeforeTaxBDT: number;
  vatTaxPayableBDT: number;
  netProfitBDT: number;
  netMarginPct?: number;
  bankBalancesTotalBDT: number;
  mfsBalancesTotalBDT: number;
  cashDrawerTotalBDT?: number;
  inventoryAssetValueBDT: number;
  accountsReceivableBDT?: number;
  accountsPayableBDT?: number;
  totalAssetsBDT?: number;
  totalLiabilitiesBDT?: number;
  netWorthEquityBDT?: number;
  journalEntriesCount?: number;
}

export interface BankAccountRecord {
  id: string;
  accountName: string;
  accountNumber: string;
  bankName: string;
  branch?: string | null;
  accountType: 'bank_account' | 'bkash_merchant' | 'nagad_merchant' | 'cash_drawer' | string;
  glAccountId?: string | null;
  currentBalanceBDT: number;
  routingNumber?: string | null;
  lastReconciledAt?: string | null;
  reconciledBalanceBDT?: number | null;
  isActive: boolean;
}

export interface TaxRuleRecord {
  id: string;
  taxName: string;
  ratePercent: string | number;
  taxType: 'vat' | 'ait' | 'custom_duty' | string;
  isRecoverable: boolean;
  appliesTo: string;
  isActive: boolean;
}

export interface LoyaltyMember {
  id: string;
  userId?: string;
  customerName: string;
  email?: string;
  phone: string;
  tier: 'Silver' | 'Gold' | 'Platinum' | string;
  totalPointsEarned: number;
  availablePoints: number;
  lifetimePurchasesBDT: number;
  referralCode: string;
  referredByCode?: string | null;
  successfulReferralsCount: number;
  createdAt?: string;
}

export interface LoyaltyTransaction {
  id: string;
  loyaltyAccountId: string;
  type: string;
  points: number;
  referenceType?: string;
  referenceId?: string;
  description: string;
  createdAt: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  tier?: string;
}

export interface LoyaltyReferral {
  id: string;
  refereeName: string;
  refereeEmail?: string;
  refereePhone?: string;
  refereeTier: string;
  refereeSpendBDT: number;
  referralCode: string;
  referrerName: string;
  referrerEmail?: string;
  status: string;
  bonusAwardedBDT: number;
  createdAt: string;
}

export interface AiSalesConversationLog {
  id: string;
  sessionId: string;
  customerDevice: string;
  browsedProduct: string;
  questionAsked: string;
  objectionCategory: 'Price' | 'Battery Health Trust' | 'Warranty Legitimacy' | 'Delivery Speed' | 'General Tech' | string;
  aiResponseSummary: string;
  conversionResult: 'Added to Cart' | 'Pre-ordered' | 'Still Browsing' | 'Dropped Off' | string;
  timestamp: string;
  parsedResponse?: any;
  recommendedProductId?: string;
  feedback?: string;
}

export interface RolePermissionRule {
  id?: string;
  code?: string;
  description?: string | null;
  isSystem?: boolean;
  permissionIds?: string[];
  permissionsCount?: number;
  assignedUsersCount?: number;
  roleName: string;
  canViewCostPrice: boolean;
  canEditStock: boolean;
  canApproveRefunds: boolean;
  canViewSalary: boolean;
  canExportReports: boolean;
  canManageUsers: boolean;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  module: string;
  targetId: string;
  details: string;
  ipAddress: string;
}

export interface RmaRecord {
  id: string;
  rmaNo: string;
  imei: string;
  model: string;
  customerName: string;
  supplierName: string;
  defectReason: string;
  destination: 'Return to Dubai Supplier' | 'Return to Hong Kong Lab' | 'Internal Refurbish' | string;
  dateInitiated: string;
  creditNoteBDT: number;
  status: 'Inspection Complete' | 'Awaiting Supplier Dispatch' | 'Shipped to Supplier' | 'Refund/Credit Settled' | string;
}

export interface CustomerRmaRequest {
  id: string;
  rmaNumber: string;
  orderId?: string | null;
  deviceUnitId?: string | null;
  serialNumber: string;
  customerName: string;
  customerPhone: string;
  reason: string;
  conditionInspected?: 'resellable' | 'needs_repair' | 'supplier_return_only' | 'scrap' | string | null;
  status: 'received_in_lab' | 'approved' | 'refunded' | 'replaced' | 'rejected' | string;
  actionType?: 'refund' | 'replacement' | 'repair' | string;
  refundAmountBDT?: number;
  replacementDeviceUnitId?: string | null;
  journalEntryId?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierRmaBatch {
  id: string;
  batchNumber: string;
  supplierId: string;
  supplierName?: string;
  status: 'preparing' | 'dispatched' | 'received_by_supplier' | 'resolved' | string;
  totalUnits: number;
  totalClaimValueBDT: number;
  creditNoteReference?: string | null;
  shippingAgentId?: string | null;
  awbNumber?: string | null;
  dispatchedAt?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationLog {
  id: string;
  recipient: string;
  channel: 'sms' | 'whatsapp' | 'email' | string;
  templateCode?: string;
  title?: string;
  content: string;
  status: 'delivered' | 'sent' | 'pending' | 'failed' | string;
  referenceType?: string;
  referenceId?: string;
  sentAt: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  standfirst: string;
  category: string;
  author: string;
  readTime: number;
  coverImageUrl?: string;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    focusKeyword?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
    structuredDataType?: string;
  };
  tags: string[];
  art: {
    kind: string;
    tone: string;
    a: string;
    b: string;
    num: string;
    coverImageUrl?: string;
    coverImageAlt?: string;
    coverImageCaption?: string;
  };
  blocks: any[];
  featured?: boolean;
  isPublished?: boolean;
  createdAt: string;
  updatedAt?: string;
}
