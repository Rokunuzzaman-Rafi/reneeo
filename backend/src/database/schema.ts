import { pgTable, varchar, integer, text, boolean, timestamp, jsonb, numeric } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

/* ------------------------------------------------------------ USERS & ADDRESSES */
export const users = pgTable('users', {
  id: varchar('id', { length: 64 }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 64 }),
  role: varchar('role', { length: 32 }).default('customer').notNull(), // 'admin' | 'lab_tech' | 'support' | 'customer'
  dob: varchar('dob', { length: 32 }),
  avatar: text('avatar'),
  prefs: jsonb('prefs').$type<{
    avatar?: string;
    payment?: string;
    notifyEmail?: boolean;
    notifySms?: boolean;
    notifyWhatsapp?: boolean;
    newsletter?: boolean;
    twoFactor?: boolean;
  }>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const addresses = pgTable('addresses', {
  id: varchar('id', { length: 64 }).primaryKey(),
  userId: varchar('user_id', { length: 64 })
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  label: varchar('label', { length: 64 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 64 }).notNull(),
  line1: text('line1').notNull(),
  area: varchar('area', { length: 128 }).notNull(),
  city: varchar('city', { length: 128 }).notNull(),
  isDefault: boolean('is_default').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ PRODUCTS */
export const products = pgTable('products', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  brand: varchar('brand', { length: 128 }).notNull(),
  category: varchar('category', { length: 64 }).notNull(), // 'Phones' | 'Laptops' | 'Tablets' | 'Watches' | 'Audio'
  kind: varchar('kind', { length: 64 }).notNull(), // 'phone' | 'laptop' | 'tablet' | 'watch' | 'buds' | 'headphones'
  year: integer('year').notNull(),
  colors: jsonb('colors').$type<string[]>().notNull(),
  price: integer('price').notNull(), // Base Excellent price in BDT
  retail: integer('retail').notNull(),
  storages: jsonb('storages')
    .$type<
      {
        label: string;
        add: number;
        storage?: string;
        ram?: string;
      }[]
    >()
    .notNull(),
  grades: jsonb('grades').$type<string[]>().notNull(),
  rating: numeric('rating', { precision: 3, scale: 1 }).default('4.8'),
  reviewsCount: integer('reviews_count').default(0),
  chip: varchar('chip', { length: 255 }),
  serialNumber: varchar('serial_number', { length: 128 }),
  batteryHealth: integer('battery_health').default(95),
  features: jsonb('features').$type<string[]>().notNull(),
  stock: integer('stock').default(10).notNull(),
  warranty: integer('warranty').default(12).notNull(), // 6 or 12
  badge: varchar('badge', { length: 64 }),
  co2Saved: integer('co2_saved').default(65),
  featuredImage: text('featured_image'),
  galleryImages: jsonb('gallery_images').$type<string[]>(),
  description: text('description'),
  tagline: text('tagline'),
  box: jsonb('box').$type<string[]>(),
  specs: jsonb('specs').$type<{ group: string; rows: [string, string][] }[]>(),
  gradeTiers: jsonb('grade_tiers').$type<{ id?: string; label: string; add: number; desc?: string }[]>(),
  customColors: jsonb('custom_colors').$type<{ id: string; label: string; bg: string }[]>(),
  isPublished: boolean('is_published').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ ORDERS */
export const orders = pgTable('orders', {
  id: varchar('id', { length: 64 }).primaryKey(),
  userId: varchar('user_id', { length: 64 }).references(() => users.id, { onDelete: 'set null' }),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerEmail: varchar('customer_email', { length: 255 }),
  customerPhone: varchar('customer_phone', { length: 64 }).notNull(),
  status: varchar('status', { length: 64 }).default('Processing').notNull(), // 'Pre-order' | 'Processing' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled'
  subtotal: integer('subtotal').notNull(),
  deliveryFee: integer('delivery_fee').default(0).notNull(),
  total: integer('total').notNull(),
  paymentMethod: varchar('payment_method', { length: 64 }).notNull(), // 'bKash' | 'Nagad' | 'Card (0% EMI)' | 'Cash on delivery'
  paymentStatus: varchar('payment_status', { length: 64 }).default('Pending').notNull(), // 'Pending' | 'Paid' | 'Refunded'
  transactionId: varchar('transaction_id', { length: 128 }),
  shippingAddress: jsonb('shipping_address')
    .$type<{
      name: string;
      phone: string;
      email?: string;
      line1: string;
      area: string;
      city: string;
    }>()
    .notNull(),
  note: text('note'),
  isPreorder: boolean('is_preorder').default(false).notNull(),
  depositAmount: integer('deposit_amount'),
  expectedDate: varchar('expected_date', { length: 64 }),
  courierName: varchar('courier_name', { length: 64 }), // 'Pathao' | 'Steadfast' | 'Paperfly' | 'RedX'
  trackingNumber: varchar('tracking_number', { length: 128 }),
  courierStatus: varchar('courier_status', { length: 64 }).default('pending_pickup'),
  assignedDeviceUnitId: varchar('assigned_device_unit_id', { length: 64 }),
  codCollectedBDT: integer('cod_collected_bdt').default(0),
  codSettled: boolean('cod_settled').default(false),
  codSettledAt: timestamp('cod_settled_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: varchar('id', { length: 64 }).primaryKey(),
  orderId: varchar('order_id', { length: 64 })
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: varchar('product_id', { length: 64 }).references(() => products.id),
  name: varchar('name', { length: 255 }).notNull(),
  kind: varchar('kind', { length: 64 }),
  tone: varchar('tone', { length: 64 }),
  grade: varchar('grade', { length: 64 }),
  variant: varchar('variant', { length: 128 }),
  quantity: integer('quantity').default(1).notNull(),
  unitPrice: integer('unit_price').notNull(),
  retailPrice: integer('retail_price'),
  warrantyMonths: integer('warranty_months').default(12),
  co2Saved: integer('co2_saved').default(0),
  image: text('image'),
});

/* ------------------------------------------------------------ SERVICING / REPAIR */
export const servicingRequests = pgTable('servicing_requests', {
  id: varchar('id', { length: 64 }).primaryKey(),
  deviceType: varchar('device_type', { length: 64 }).notNull(), // 'iphone' | 'samsung' | 'macbook', etc.
  modelName: varchar('model_name', { length: 255 }).notNull(),
  issues: jsonb('issues').$type<string[]>().notNull(),
  serviceMode: varchar('service_mode', { length: 64 }).default('walkin').notNull(), // 'walkin' | 'pickup' | 'express'
  preferredSlot: varchar('preferred_slot', { length: 128 }),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 64 }).notNull(),
  customerAddress: text('customer_address'),
  notes: text('notes'),
  estimatedCost: integer('estimated_cost').default(0).notNull(),
  status: varchar('status', { length: 64 }).default('Pending').notNull(), // 'Pending' | 'Diagnosing' | 'In-Repair' | 'Ready' | 'Delivered' | 'Cancelled'
  assignedTechnician: varchar('assigned_technician', { length: 128 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ EXCHANGE / TRADE-IN */
export const exchangeRequests = pgTable('exchange_requests', {
  id: varchar('id', { length: 64 }).primaryKey(),
  mode: varchar('mode', { length: 32 }).default('sell').notNull(), // 'sell' | 'exchange'
  deviceCategory: varchar('device_category', { length: 64 }).notNull(),
  deviceBrand: varchar('device_brand', { length: 128 }).notNull(),
  deviceModel: varchar('device_model', { length: 255 }).notNull(),
  answers: jsonb('answers').$type<Record<string, any>>().notNull(),
  targetProductId: varchar('target_product_id', { length: 64 }),
  estimatedValue: integer('estimated_value').default(0).notNull(),
  finalPayoutAmount: integer('final_payout_amount'),
  payoutMethod: varchar('payout_method', { length: 64 }).default('bkash').notNull(), // 'bkash' | 'nagad' | 'bank' | 'cash'
  payoutAccount: varchar('payout_account', { length: 128 }),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 64 }).notNull(),
  pickupAddress: text('pickup_address'),
  status: varchar('status', { length: 64 }).default('Submitted').notNull(), // 'Submitted' | 'Device Received' | 'Lab Inspected' | 'Approved' | 'Payout Complete' | 'Rejected'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ ARTICLES / BLOG */
export const articles = pgTable('articles', {
  id: varchar('id', { length: 64 }).primaryKey(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  title: varchar('title', { length: 255 }).notNull(),
  standfirst: text('standfirst').notNull(),
  category: varchar('category', { length: 64 }).notNull(),
  author: varchar('author', { length: 64 }).notNull(),
  readTime: integer('read_time').default(5).notNull(),
  coverImageUrl: text('cover_image_url'),
  seo: jsonb('seo').$type<{
    metaTitle?: string;
    metaDescription?: string;
    focusKeyword?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
    structuredDataType?: string;
  }>(),
  tags: jsonb('tags').$type<string[]>().notNull(),
  art: jsonb('art').$type<{ kind: string; tone: string; a: string; b: string; num: string }>().notNull(),
  blocks: jsonb('blocks').$type<any[]>().notNull(),
  featured: boolean('featured').default(false).notNull(),
  isPublished: boolean('is_published').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ INVENTORY & MULTI-LOCATION WAREHOUSE */
export const stockLocations = pgTable('stock_locations', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 32 }).notNull().unique(), // 'WH-CENTRAL', 'SH-DHANMONDI', 'SH-BANANI', 'LAB-BENCH'
  type: varchar('type', { length: 32 }).default('warehouse').notNull(), // 'warehouse' | 'showroom' | 'service_center' | 'transit'
  address: text('address'),
  contactPhone: varchar('contact_phone', { length: 64 }),
  managerName: varchar('manager_name', { length: 128 }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const deviceUnits = pgTable('device_units', {
  id: varchar('id', { length: 64 }).primaryKey(),
  serialNumber: varchar('serial_number', { length: 128 }).notNull().unique(),
  imei1: varchar('imei_1', { length: 32 }).notNull().unique(),
  imei2: varchar('imei_2', { length: 32 }),
  productId: varchar('product_id', { length: 64 })
    .references(() => products.id)
    .notNull(),
  modelName: varchar('model_name', { length: 255 }).notNull(),
  storage: varchar('storage', { length: 64 }).notNull(), // '128 GB', '256 GB', etc.
  color: varchar('color', { length: 64 }).notNull(),
  grade: varchar('grade', { length: 64 }).default('excellent').notNull(), // 'like-new' | 'excellent' | 'good'
  batteryHealth: integer('battery_health').default(95).notNull(),
  batteryCycles: integer('battery_cycles').default(100),
  
  // Costing & Landed Cost
  purchaseCost: integer('purchase_cost').default(0).notNull(), // In BDT
  freightCost: integer('freight_cost').default(0).notNull(),
  customsCost: integer('customs_cost').default(0).notNull(),
  landedCost: integer('landed_cost').default(0).notNull(), // purchaseCost + freightCost + customsCost
  retailPrice: integer('retail_price').default(0).notNull(), // Target sale price

  // Location & Status
  currentLocationId: varchar('current_location_id', { length: 64 })
    .references(() => stockLocations.id)
    .notNull(),
  status: varchar('status', { length: 32 }).default('in_stock').notNull(), // 'in_transit' | 'in_stock' | 'sold' | 'in_service' | 'returned' | 'used'
  
  // Sale & Warranty Tracking
  soldOrderId: varchar('sold_order_id', { length: 64 }).references(() => orders.id, { onDelete: 'set null' }),
  soldAt: timestamp('sold_at'),
  soldToCustomerId: varchar('sold_to_customer_id', { length: 64 }).references(() => users.id, { onDelete: 'set null' }),
  warrantyMonths: integer('warranty_months').default(12).notNull(),
  warrantyExpiry: timestamp('warranty_expiry'),

  // Source & Origin
  sourceType: varchar('source_type', { length: 32 }).default('supplier_import').notNull(), // 'supplier_import' | 'customer_trade_in' | 'retail_return'
  supplierName: varchar('supplier_name', { length: 128 }),
  batchNumber: varchar('batch_number', { length: 64 }),
  qcPassed: boolean('qc_passed').default(true).notNull(),
  qcNotes: text('qc_notes'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const stockTransfers = pgTable('stock_transfers', {
  id: varchar('id', { length: 64 }).primaryKey(),
  transferNumber: varchar('transfer_number', { length: 64 }).notNull().unique(), // 'TRF-2026-001'
  fromLocationId: varchar('from_location_id', { length: 64 })
    .references(() => stockLocations.id)
    .notNull(),
  toLocationId: varchar('to_location_id', { length: 64 })
    .references(() => stockLocations.id)
    .notNull(),
  status: varchar('status', { length: 32 }).default('draft').notNull(), // 'draft' | 'in_transit' | 'received' | 'cancelled'
  initiatedBy: varchar('initiated_by', { length: 128 }).notNull(),
  receivedBy: varchar('received_by', { length: 128 }),
  notes: text('notes'),
  dispatchedAt: timestamp('dispatched_at'),
  receivedAt: timestamp('received_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const stockTransferItems = pgTable('stock_transfer_items', {
  id: varchar('id', { length: 64 }).primaryKey(),
  transferId: varchar('transfer_id', { length: 64 })
    .references(() => stockTransfers.id, { onDelete: 'cascade' })
    .notNull(),
  deviceUnitId: varchar('device_unit_id', { length: 64 })
    .references(() => deviceUnits.id)
    .notNull(),
  verifiedAtDestination: boolean('verified_at_destination').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const stockAudits = pgTable('stock_audits', {
  id: varchar('id', { length: 64 }).primaryKey(),
  auditNumber: varchar('audit_number', { length: 64 }).notNull().unique(), // 'AUD-2026-001'
  locationId: varchar('location_id', { length: 64 })
    .references(() => stockLocations.id)
    .notNull(),
  conductedBy: varchar('conducted_by', { length: 128 }).notNull(),
  status: varchar('status', { length: 32 }).default('in_progress').notNull(), // 'in_progress' | 'completed'
  systemCount: integer('system_count').default(0).notNull(),
  scannedCount: integer('scanned_count').default(0).notNull(),
  matchedCount: integer('matched_count').default(0).notNull(),
  discrepancyCount: integer('discrepancy_count').default(0).notNull(),
  discrepancyDetails: jsonb('discrepancy_details').$type<{
    missingDeviceIds: string[];
    unexpectedDeviceIds: string[];
    notes?: string;
  }>(),
  notes: text('notes'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const deviceHistoryLog = pgTable('device_history_log', {
  id: varchar('id', { length: 64 }).primaryKey(),
  deviceUnitId: varchar('device_unit_id', { length: 64 })
    .references(() => deviceUnits.id, { onDelete: 'cascade' })
    .notNull(),
  eventType: varchar('event_type', { length: 64 }).notNull(), // 'intake' | 'transfer_dispatched' | 'transfer_received' | 'sold' | 'service_intake' | 'service_returned' | 'status_change'
  fromLocationId: varchar('from_location_id', { length: 64 }).references(() => stockLocations.id),
  toLocationId: varchar('to_location_id', { length: 64 }).references(() => stockLocations.id),
  performedBy: varchar('performed_by', { length: 128 }).notNull(),
  description: text('description').notNull(),
  metadata: jsonb('metadata').$type<Record<string, any>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ RELATIONS */
export const usersRelations = relations(users, ({ many }) => ({
  addresses: many(addresses),
  orders: many(orders),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, {
    fields: [addresses.userId],
    references: [users.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
  deviceUnits: many(deviceUnits),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const stockLocationsRelations = relations(stockLocations, ({ many }) => ({
  devices: many(deviceUnits),
  transfersFrom: many(stockTransfers, { relationName: 'transfers_from' }),
  transfersTo: many(stockTransfers, { relationName: 'transfers_to' }),
  audits: many(stockAudits),
}));

export const deviceUnitsRelations = relations(deviceUnits, ({ one, many }) => ({
  product: one(products, {
    fields: [deviceUnits.productId],
    references: [products.id],
  }),
  location: one(stockLocations, {
    fields: [deviceUnits.currentLocationId],
    references: [stockLocations.id],
  }),
  order: one(orders, {
    fields: [deviceUnits.soldOrderId],
    references: [orders.id],
  }),
  transferItems: many(stockTransferItems),
  historyLogs: many(deviceHistoryLog),
}));

export const stockTransfersRelations = relations(stockTransfers, ({ one, many }) => ({
  fromLocation: one(stockLocations, {
    fields: [stockTransfers.fromLocationId],
    references: [stockLocations.id],
    relationName: 'transfers_from',
  }),
  toLocation: one(stockLocations, {
    fields: [stockTransfers.toLocationId],
    references: [stockLocations.id],
    relationName: 'transfers_to',
  }),
  items: many(stockTransferItems),
}));

export const stockTransferItemsRelations = relations(stockTransferItems, ({ one }) => ({
  transfer: one(stockTransfers, {
    fields: [stockTransferItems.transferId],
    references: [stockTransfers.id],
  }),
  deviceUnit: one(deviceUnits, {
    fields: [stockTransferItems.deviceUnitId],
    references: [deviceUnits.id],
  }),
}));

export const deviceHistoryLogRelations = relations(deviceHistoryLog, ({ one }) => ({
  device: one(deviceUnits, {
    fields: [deviceHistoryLog.deviceUnitId],
    references: [deviceUnits.id],
  }),
}));

/* ------------------------------------------------------------ PROCUREMENT & SUPPLY CHAIN */
export const suppliers = pgTable('suppliers', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 32 }).notNull().unique(), // 'SUP-DXB-01'
  country: varchar('country', { length: 64 }).notNull(),
  city: varchar('city', { length: 64 }).notNull(),
  contactPerson: varchar('contact_person', { length: 128 }),
  phone: varchar('phone', { length: 64 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }), // For Supplier Portal login
  rating: numeric('rating', { precision: 3, scale: 1 }).default('4.8'),
  currency: varchar('currency', { length: 8 }).default('USD').notNull(),
  bankDetails: jsonb('bank_details').$type<{
    bankName?: string;
    accountNumber?: string;
    swiftCode?: string;
    iban?: string;
  }>(),
  totalOrderedUnits: integer('total_ordered_units').default(0).notNull(),
  totalShippedUnits: integer('total_shipped_units').default(0).notNull(),
  totalPayableBDT: integer('total_payable_bdt').default(0).notNull(),
  totalPaidBDT: integer('total_paid_bdt').default(0).notNull(),
  totalDueBDT: integer('total_due_bdt').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const shippingAgents = pgTable('shipping_agents', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 32 }).notNull().unique(), // 'AGT-SKYLINE'
  contactPerson: varchar('contact_person', { length: 128 }),
  phone: varchar('phone', { length: 64 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }), // For Shipping Agent Portal login
  mode: varchar('mode', { length: 32 }).default('air_freight').notNull(), // 'air_freight' | 'sea_cargo' | 'express_courier'
  baseRatePerKg: integer('base_rate_per_kg').default(0),
  customsHandlingFee: integer('customs_handling_fee').default(0),
  totalShipmentsCount: integer('total_shipments_count').default(0).notNull(),
  totalPayableBDT: integer('total_payable_bdt').default(0).notNull(),
  totalPaidBDT: integer('total_paid_bdt').default(0).notNull(),
  totalDueBDT: integer('total_due_bdt').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const purchaseOrders = pgTable('purchase_orders', {
  id: varchar('id', { length: 64 }).primaryKey(),
  poNumber: varchar('po_number', { length: 64 }).notNull().unique(), // 'PO-2026-DXB-001'
  supplierId: varchar('supplier_id', { length: 64 })
    .references(() => suppliers.id)
    .notNull(),
  status: varchar('status', { length: 32 }).default('draft').notNull(), // 'draft' | 'placed' | 'supplier_preparing' | 'partially_shipped' | 'fully_shipped' | 'completed' | 'cancelled'
  currency: varchar('currency', { length: 8 }).default('USD').notNull(),
  exchangeRate: numeric('exchange_rate', { precision: 8, scale: 2 }).default('122.50').notNull(),
  subtotal: integer('subtotal').notNull(),
  subtotalBDT: integer('subtotal_bdt').notNull(),
  totalUnits: integer('total_units').notNull(),
  shippedUnits: integer('shipped_units').default(0).notNull(),
  receivedUnits: integer('received_units').default(0).notNull(),
  expectedDeliveryDate: timestamp('expected_delivery_date'),
  notes: text('notes'),
  paymentStatus: varchar('payment_status', { length: 32 }).default('unpaid').notNull(), // 'unpaid' | 'partially_paid' | 'paid'
  paidAmountBDT: integer('paid_amount_bdt').default(0).notNull(),
  dueAmountBDT: integer('due_amount_bdt').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const purchaseOrderItems = pgTable('purchase_order_items', {
  id: varchar('id', { length: 64 }).primaryKey(),
  poId: varchar('po_id', { length: 64 })
    .references(() => purchaseOrders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: varchar('product_id', { length: 64 }).references(() => products.id),
  modelName: varchar('model_name', { length: 255 }).notNull(),
  storage: varchar('storage', { length: 64 }).notNull(),
  color: varchar('color', { length: 64 }).notNull(),
  grade: varchar('grade', { length: 64 }).default('excellent').notNull(),
  quantityOrdered: integer('quantity_ordered').notNull(),
  quantityDispatched: integer('quantity_dispatched').default(0).notNull(),
  quantityReceived: integer('quantity_received').default(0).notNull(),
  unitPrice: integer('unit_price').notNull(), // in foreign currency
  unitPriceBDT: integer('unit_price_bdt').notNull(),
  totalPriceBDT: integer('total_price_bdt').notNull(),
});

export const procurementShipments = pgTable('procurement_shipments', {
  id: varchar('id', { length: 64 }).primaryKey(),
  shipmentNumber: varchar('shipment_number', { length: 64 }).notNull().unique(), // 'SHP-DXB-DAC-004'
  poId: varchar('po_id', { length: 64 })
    .references(() => purchaseOrders.id)
    .notNull(),
  shippingAgentId: varchar('shipping_agent_id', { length: 64 })
    .references(() => shippingAgents.id)
    .notNull(),
  trackingAirwayBill: varchar('tracking_airway_bill', { length: 128 }),
  mode: varchar('mode', { length: 32 }).default('air').notNull(), // 'air' | 'sea' | 'hand_carry'
  status: varchar('status', { length: 32 }).default('agent_received').notNull(), // 'agent_received' | 'in_transit' | 'customs_hold' | 'customs_cleared' | 'arrived_warehouse' | 'verified_and_stocked'
  totalUnitsInShipment: integer('total_units_in_shipment').notNull(),
  freightChargeBDT: integer('freight_charge_bdt').default(0).notNull(),
  customsDutyChargeBDT: integer('customs_duty_charge_bdt').default(0).notNull(),
  clearingChargeBDT: integer('clearing_charge_bdt').default(0).notNull(),
  totalShippingCostBDT: integer('total_shipping_cost_bdt').default(0).notNull(),
  shippingCostPerUnitBDT: integer('shipping_cost_per_unit_bdt').default(0).notNull(),
  dispatchDate: timestamp('dispatch_date'),
  estimatedArrivalDate: timestamp('estimated_arrival_date'),
  actualArrivalDate: timestamp('actual_arrival_date'),
  destinationLocationId: varchar('destination_location_id', { length: 64 })
    .references(() => stockLocations.id)
    .default('loc_wh_central')
    .notNull(),
  paymentStatus: varchar('payment_status', { length: 32 }).default('unpaid').notNull(), // 'unpaid' | 'paid'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const procurementShipmentItems = pgTable('procurement_shipment_items', {
  id: varchar('id', { length: 64 }).primaryKey(),
  shipmentId: varchar('shipment_id', { length: 64 })
    .references(() => procurementShipments.id, { onDelete: 'cascade' })
    .notNull(),
  poItemId: varchar('po_item_id', { length: 64 })
    .references(() => purchaseOrderItems.id)
    .notNull(),
  productId: varchar('product_id', { length: 64 }).references(() => products.id),
  modelName: varchar('model_name', { length: 255 }).notNull(),
  storage: varchar('storage', { length: 64 }).notNull(),
  color: varchar('color', { length: 64 }).notNull(),
  grade: varchar('grade', { length: 64 }).default('excellent').notNull(),
  quantitySent: integer('quantity_sent').notNull(),
  quantityReceived: integer('quantity_received').default(0).notNull(),
  unitPurchaseCostBDT: integer('unit_purchase_cost_bdt').notNull(),
  allocatedShippingCostBDT: integer('allocated_shipping_cost_bdt').default(0).notNull(),
  calculatedLandedCostBDT: integer('calculated_landed_cost_bdt').notNull(),
});

export const procurementDiscrepancies = pgTable('procurement_discrepancies', {
  id: varchar('id', { length: 64 }).primaryKey(),
  reportNumber: varchar('report_number', { length: 64 }).notNull().unique(), // 'DISC-2026-003'
  shipmentId: varchar('shipment_id', { length: 64 })
    .references(() => procurementShipments.id)
    .notNull(),
  poId: varchar('po_id', { length: 64 })
    .references(() => purchaseOrders.id)
    .notNull(),
  supplierId: varchar('supplier_id', { length: 64 })
    .references(() => suppliers.id)
    .notNull(),
  shippingAgentId: varchar('shipping_agent_id', { length: 64 })
    .references(() => shippingAgents.id)
    .notNull(),
  status: varchar('status', { length: 32 }).default('pending_review').notNull(), // 'pending_review' | 'supplier_notified' | 'agent_investigating' | 'resolved' | 'closed'
  expectedCount: integer('expected_count').notNull(),
  actualReceivedCount: integer('actual_received_count').notNull(),
  discrepancyType: varchar('discrepancy_type', { length: 64 }).notNull(), // 'missing_units' | 'damaged_goods' | 'wrong_model' | 'battery_health_mismatch'
  affectedSerialsOrImeis: jsonb('affected_serials_or_imeis').$type<string[]>(),
  discrepancyValueBDT: integer('discrepancy_value_bdt').default(0).notNull(),
  resolutionNotes: text('resolution_notes'),
  reportedBy: varchar('reported_by', { length: 128 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const procurementPayments = pgTable('procurement_payments', {
  id: varchar('id', { length: 64 }).primaryKey(),
  paymentNumber: varchar('payment_number', { length: 64 }).notNull().unique(), // 'PAY-2026-0012'
  payableType: varchar('payable_type', { length: 32 }).notNull(), // 'supplier' | 'shipping_agent'
  supplierId: varchar('supplier_id', { length: 64 }).references(() => suppliers.id),
  shippingAgentId: varchar('shipping_agent_id', { length: 64 }).references(() => shippingAgents.id),
  poId: varchar('po_id', { length: 64 }).references(() => purchaseOrders.id),
  shipmentId: varchar('shipment_id', { length: 64 }).references(() => procurementShipments.id),
  amountBDT: integer('amount_bdt').notNull(),
  paymentMethod: varchar('payment_method', { length: 64 }).default('bank_wire_tt').notNull(), // 'bank_wire_tt' | 'lc' | 'cash' | 'mfs_bkash'
  transactionReference: varchar('transaction_reference', { length: 128 }),
  installmentNumber: integer('installment_number').default(1).notNull(),
  paymentDate: timestamp('payment_date').defaultNow().notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ PROCUREMENT RELATIONS */
export const suppliersRelations = relations(suppliers, ({ many }) => ({
  purchaseOrders: many(purchaseOrders),
  discrepancies: many(procurementDiscrepancies),
  payments: many(procurementPayments),
}));

export const shippingAgentsRelations = relations(shippingAgents, ({ many }) => ({
  shipments: many(procurementShipments),
  discrepancies: many(procurementDiscrepancies),
  payments: many(procurementPayments),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one, many }) => ({
  supplier: one(suppliers, {
    fields: [purchaseOrders.supplierId],
    references: [suppliers.id],
  }),
  items: many(purchaseOrderItems),
  shipments: many(procurementShipments),
  payments: many(procurementPayments),
}));

export const purchaseOrderItemsRelations = relations(purchaseOrderItems, ({ one }) => ({
  po: one(purchaseOrders, {
    fields: [purchaseOrderItems.poId],
    references: [purchaseOrders.id],
  }),
  product: one(products, {
    fields: [purchaseOrderItems.productId],
    references: [products.id],
  }),
}));

export const procurementShipmentsRelations = relations(procurementShipments, ({ one, many }) => ({
  po: one(purchaseOrders, {
    fields: [procurementShipments.poId],
    references: [purchaseOrders.id],
  }),
  shippingAgent: one(shippingAgents, {
    fields: [procurementShipments.shippingAgentId],
    references: [shippingAgents.id],
  }),
  destinationLocation: one(stockLocations, {
    fields: [procurementShipments.destinationLocationId],
    references: [stockLocations.id],
  }),
  items: many(procurementShipmentItems),
  discrepancies: many(procurementDiscrepancies),
}));

export const procurementShipmentItemsRelations = relations(procurementShipmentItems, ({ one }) => ({
  shipment: one(procurementShipments, {
    fields: [procurementShipmentItems.shipmentId],
    references: [procurementShipments.id],
  }),
  poItem: one(purchaseOrderItems, {
    fields: [procurementShipmentItems.poItemId],
    references: [purchaseOrderItems.id],
  }),
  product: one(products, {
    fields: [procurementShipmentItems.productId],
    references: [products.id],
  }),
}));

export const procurementDiscrepanciesRelations = relations(procurementDiscrepancies, ({ one }) => ({
  shipment: one(procurementShipments, {
    fields: [procurementDiscrepancies.shipmentId],
    references: [procurementShipments.id],
  }),
  po: one(purchaseOrders, {
    fields: [procurementDiscrepancies.poId],
    references: [purchaseOrders.id],
  }),
  supplier: one(suppliers, {
    fields: [procurementDiscrepancies.supplierId],
    references: [suppliers.id],
  }),
  shippingAgent: one(shippingAgents, {
    fields: [procurementDiscrepancies.shippingAgentId],
    references: [shippingAgents.id],
  }),
}));

/* ------------------------------------------------------------ WHOLESALE & B2B CRM MODULE */
export const wholesaleBuyers = pgTable('wholesale_buyers', {
  id: varchar('id', { length: 64 }).primaryKey(),
  companyName: varchar('company_name', { length: 255 }).notNull(),
  tradeLicenseNo: varchar('trade_license_no', { length: 128 }),
  tinNumber: varchar('tin_number', { length: 128 }),
  contactPerson: varchar('contact_person', { length: 128 }).notNull(),
  phone: varchar('phone', { length: 64 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  address: text('address'),
  city: varchar('city', { length: 128 }).default('Dhaka').notNull(),
  creditLimitBDT: integer('credit_limit_bdt').default(500000).notNull(),
  totalOrdersCount: integer('total_orders_count').default(0).notNull(),
  totalPurchasedBDT: integer('total_purchased_bdt').default(0).notNull(),
  totalPaidBDT: integer('total_paid_bdt').default(0).notNull(),
  totalDueBDT: integer('total_due_bdt').default(0).notNull(),
  status: varchar('status', { length: 32 }).default('active').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const wholesaleLeads = pgTable('wholesale_leads', {
  id: varchar('id', { length: 64 }).primaryKey(),
  leadNumber: varchar('lead_number', { length: 64 }).notNull().unique(), // 'LEAD-2026-0042'
  companyName: varchar('company_name', { length: 255 }).notNull(),
  contactPerson: varchar('contact_person', { length: 128 }).notNull(),
  phone: varchar('phone', { length: 64 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  buyerId: varchar('buyer_id', { length: 64 }).references(() => wholesaleBuyers.id, { onDelete: 'set null' }),
  requestedModels: jsonb('requested_models').$type<
    { modelName: string; quantity: number; targetPrice?: number; storage?: string }[]
  >().notNull(),
  totalQuantityRequested: integer('total_quantity_requested').notNull(),
  estimatedBudgetBDT: integer('estimated_budget_bdt').default(0),
  status: varchar('status', { length: 32 }).default('new').notNull(), // 'new' | 'in_discussion' | 'quotation_sent' | 'order_confirmed' | 'cancelled'
  assignedTo: varchar('assigned_to', { length: 128 }), // Sales rep
  nextFollowUpDate: timestamp('next_follow_up_date'),
  notes: text('notes'),
  source: varchar('source', { length: 64 }).default('website_form').notNull(), // 'website_form' | 'phone_inquiry' | 'showroom_visit' | 'referral'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const wholesaleLeadActivities = pgTable('wholesale_lead_activities', {
  id: varchar('id', { length: 64 }).primaryKey(),
  leadId: varchar('lead_id', { length: 64 })
    .references(() => wholesaleLeads.id, { onDelete: 'cascade' })
    .notNull(),
  type: varchar('type', { length: 32 }).notNull(), // 'call' | 'meeting' | 'whatsapp' | 'email' | 'note' | 'status_change'
  performedBy: varchar('performed_by', { length: 128 }).notNull(),
  description: text('description').notNull(),
  nextAction: text('next_action'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wholesalePriceTiers = pgTable('wholesale_price_tiers', {
  id: varchar('id', { length: 64 }).primaryKey(),
  productId: varchar('product_id', { length: 64 })
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  modelName: varchar('model_name', { length: 255 }).notNull(),
  minQuantity: integer('min_quantity').notNull(),
  maxQuantity: integer('max_quantity'),
  wholesaleUnitPriceBDT: integer('wholesale_unit_price_bdt').notNull(),
  notes: varchar('notes', { length: 255 }),
});

export const wholesaleQuotations = pgTable('wholesale_quotations', {
  id: varchar('id', { length: 64 }).primaryKey(),
  quotationNumber: varchar('quotation_number', { length: 64 }).notNull().unique(), // 'QUO-2026-0089'
  leadId: varchar('lead_id', { length: 64 }).references(() => wholesaleLeads.id, { onDelete: 'set null' }),
  buyerId: varchar('buyer_id', { length: 64 }).references(() => wholesaleBuyers.id, { onDelete: 'set null' }),
  companyName: varchar('company_name', { length: 255 }).notNull(),
  contactPerson: varchar('contact_person', { length: 128 }).notNull(),
  phone: varchar('phone', { length: 64 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  status: varchar('status', { length: 32 }).default('draft').notNull(), // 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'converted_to_order'
  validUntil: timestamp('valid_until'),
  subtotalBDT: integer('subtotal_bdt').notNull(),
  discountBDT: integer('discount_bdt').default(0).notNull(),
  totalBDT: integer('total_bdt').notNull(),
  paymentTerms: varchar('payment_terms', { length: 128 }).default('50% advance, 50% upon delivery'),
  deliveryLeadTime: varchar('delivery_lead_time', { length: 128 }).default('2-3 business days from Central Warehouse'),
  warrantyTerms: varchar('warranty_terms', { length: 128 }).default('12 months B2B hardware replacement warranty'),
  notes: text('notes'),
  preparedBy: varchar('prepared_by', { length: 128 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const wholesaleQuotationItems = pgTable('wholesale_quotation_items', {
  id: varchar('id', { length: 64 }).primaryKey(),
  quotationId: varchar('quotation_id', { length: 64 })
    .references(() => wholesaleQuotations.id, { onDelete: 'cascade' })
    .notNull(),
  productId: varchar('product_id', { length: 64 }).references(() => products.id),
  modelName: varchar('model_name', { length: 255 }).notNull(),
  storage: varchar('storage', { length: 64 }).notNull(),
  grade: varchar('grade', { length: 64 }).default('excellent').notNull(),
  quantity: integer('quantity').notNull(),
  unitPriceBDT: integer('unit_price_bdt').notNull(),
  totalPriceBDT: integer('total_price_bdt').notNull(),
});

export const wholesaleOrders = pgTable('wholesale_orders', {
  id: varchar('id', { length: 64 }).primaryKey(),
  orderNumber: varchar('order_number', { length: 64 }).notNull().unique(), // 'WO-2026-0041'
  quotationId: varchar('quotation_id', { length: 64 }).references(() => wholesaleQuotations.id, { onDelete: 'set null' }),
  buyerId: varchar('buyer_id', { length: 64 })
    .references(() => wholesaleBuyers.id)
    .notNull(),
  companyName: varchar('company_name', { length: 255 }).notNull(),
  contactPerson: varchar('contact_person', { length: 128 }).notNull(),
  phone: varchar('phone', { length: 64 }).notNull(),
  status: varchar('status', { length: 32 }).default('confirmed').notNull(), // 'confirmed' | 'picking_units' | 'ready_for_dispatch' | 'dispatched' | 'delivered' | 'cancelled'
  totalUnits: integer('total_units').notNull(),
  subtotalBDT: integer('subtotal_bdt').notNull(),
  deliveryFeeBDT: integer('delivery_fee_bdt').default(0).notNull(),
  totalBDT: integer('total_bdt').notNull(),
  paidAmountBDT: integer('paid_amount_bdt').default(0).notNull(),
  dueAmountBDT: integer('due_amount_bdt').default(0).notNull(),
  paymentStatus: varchar('payment_status', { length: 32 }).default('unpaid').notNull(), // 'unpaid' | 'partially_paid' | 'paid'
  deliveryAddress: text('delivery_address'),
  assignedWarehouseId: varchar('assigned_warehouse_id', { length: 64 })
    .references(() => stockLocations.id)
    .default('loc_wh_central')
    .notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const wholesaleOrderItems = pgTable('wholesale_order_items', {
  id: varchar('id', { length: 64 }).primaryKey(),
  orderId: varchar('order_id', { length: 64 })
    .references(() => wholesaleOrders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: varchar('product_id', { length: 64 }).references(() => products.id),
  modelName: varchar('model_name', { length: 255 }).notNull(),
  storage: varchar('storage', { length: 64 }).notNull(),
  grade: varchar('grade', { length: 64 }).default('excellent').notNull(),
  quantity: integer('quantity').notNull(),
  unitPriceBDT: integer('unit_price_bdt').notNull(),
  totalPriceBDT: integer('total_price_bdt').notNull(),
  assignedDeviceUnitIds: jsonb('assigned_device_unit_ids').$type<string[]>(), // List of device unit IDs delivered
});

export const wholesalePayments = pgTable('wholesale_payments', {
  id: varchar('id', { length: 64 }).primaryKey(),
  paymentNumber: varchar('payment_number', { length: 64 }).notNull().unique(), // 'WPAY-2026-0015'
  buyerId: varchar('buyer_id', { length: 64 })
    .references(() => wholesaleBuyers.id)
    .notNull(),
  orderId: varchar('order_id', { length: 64 })
    .references(() => wholesaleOrders.id)
    .notNull(),
  amountBDT: integer('amount_bdt').notNull(),
  paymentMethod: varchar('payment_method', { length: 64 }).default('bank_transfer').notNull(), // 'bank_transfer' | 'check' | 'cash' | 'mfs_bkash'
  transactionReference: varchar('transaction_reference', { length: 128 }),
  paymentDate: timestamp('payment_date').defaultNow().notNull(),
  receivedBy: varchar('received_by', { length: 128 }).notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ WHOLESALE RELATIONS */
export const wholesaleBuyersRelations = relations(wholesaleBuyers, ({ many }) => ({
  leads: many(wholesaleLeads),
  quotations: many(wholesaleQuotations),
  orders: many(wholesaleOrders),
  payments: many(wholesalePayments),
}));

export const wholesaleLeadsRelations = relations(wholesaleLeads, ({ one, many }) => ({
  buyer: one(wholesaleBuyers, {
    fields: [wholesaleLeads.buyerId],
    references: [wholesaleBuyers.id],
  }),
  activities: many(wholesaleLeadActivities),
  quotations: many(wholesaleQuotations),
}));

export const wholesaleLeadActivitiesRelations = relations(wholesaleLeadActivities, ({ one }) => ({
  lead: one(wholesaleLeads, {
    fields: [wholesaleLeadActivities.leadId],
    references: [wholesaleLeads.id],
  }),
}));

export const wholesaleQuotationsRelations = relations(wholesaleQuotations, ({ one, many }) => ({
  lead: one(wholesaleLeads, {
    fields: [wholesaleQuotations.leadId],
    references: [wholesaleLeads.id],
  }),
  buyer: one(wholesaleBuyers, {
    fields: [wholesaleQuotations.buyerId],
    references: [wholesaleBuyers.id],
  }),
  items: many(wholesaleQuotationItems),
  orders: many(wholesaleOrders),
}));

export const wholesaleQuotationItemsRelations = relations(wholesaleQuotationItems, ({ one }) => ({
  quotation: one(wholesaleQuotations, {
    fields: [wholesaleQuotationItems.quotationId],
    references: [wholesaleQuotations.id],
  }),
  product: one(products, {
    fields: [wholesaleQuotationItems.productId],
    references: [products.id],
  }),
}));

export const wholesaleOrdersRelations = relations(wholesaleOrders, ({ one, many }) => ({
  quotation: one(wholesaleQuotations, {
    fields: [wholesaleOrders.quotationId],
    references: [wholesaleQuotations.id],
  }),
  buyer: one(wholesaleBuyers, {
    fields: [wholesaleOrders.buyerId],
    references: [wholesaleBuyers.id],
  }),
  warehouse: one(stockLocations, {
    fields: [wholesaleOrders.assignedWarehouseId],
    references: [stockLocations.id],
  }),
  items: many(wholesaleOrderItems),
  payments: many(wholesalePayments),
}));

export const wholesaleOrderItemsRelations = relations(wholesaleOrderItems, ({ one }) => ({
  order: one(wholesaleOrders, {
    fields: [wholesaleOrderItems.orderId],
    references: [wholesaleOrders.id],
  }),
  product: one(products, {
    fields: [wholesaleOrderItems.productId],
    references: [products.id],
  }),
}));

export const wholesalePaymentsRelations = relations(wholesalePayments, ({ one }) => ({
  buyer: one(wholesaleBuyers, {
    fields: [wholesalePayments.buyerId],
    references: [wholesaleBuyers.id],
  }),
  order: one(wholesaleOrders, {
    fields: [wholesalePayments.orderId],
    references: [wholesaleOrders.id],
  }),
}));

/* ------------------------------------------------------------ SERVICE, WARRANTY & LONGEVITY LAB */
export const serviceTickets = pgTable('service_tickets', {
  id: varchar('id', { length: 64 }).primaryKey(),
  ticketNumber: varchar('ticket_number', { length: 64 }).notNull().unique(), // 'SRV-2026-0042'
  deviceUnitId: varchar('device_unit_id', { length: 64 }).references(() => deviceUnits.id, { onDelete: 'set null' }),
  serialNumber: varchar('serial_number', { length: 128 }).notNull(),
  imei: varchar('imei', { length: 32 }),
  deviceType: varchar('device_type', { length: 64 }).notNull(), // 'iphone' | 'macbook' | 'ipad' | 'apple_watch'
  modelName: varchar('model_name', { length: 255 }).notNull(),
  issues: jsonb('issues').$type<string[]>().notNull(), // ['screen_flicker', 'battery_drain', 'camera_blur']
  issueDescription: text('issue_description'),
  photos: jsonb('photos').$type<string[]>(),
  serviceMode: varchar('service_mode', { length: 64 }).default('walkin').notNull(), // 'walkin' | 'pickup' | 'express'
  preferredSlot: varchar('preferred_slot', { length: 128 }),

  // Customer info
  customerId: varchar('customer_id', { length: 64 }).references(() => users.id, { onDelete: 'set null' }),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 64 }).notNull(),
  customerEmail: varchar('customer_email', { length: 255 }),
  customerAddress: text('customer_address'),

  // 6-stage lifecycle
  status: varchar('status', { length: 32 }).default('received').notNull(), // 'received' | 'diagnosis' | 'waiting_for_parts' | 'repair_in_progress' | 'ready' | 'handed_over' | 'cancelled'
  warrantyStatus: varchar('warranty_status', { length: 32 }).default('under_warranty').notNull(), // 'under_warranty' | 'out_of_warranty' | 'voided'
  warrantyAbuseFlag: boolean('warranty_abuse_flag').default(false).notNull(), // Triggered if multiple claims in 90 days

  // Bench Assignment & Technician
  assignedTechnician: varchar('assigned_technician', { length: 128 }), // 'Tanvir Hasan (Lead Lab Tech)'
  benchNumber: varchar('bench_number', { length: 32 }), // 'BENCH-02'
  technicianNotes: text('technician_notes'),

  // Cost breakdown
  partsCostBDT: integer('parts_cost_bdt').default(0).notNull(),
  laborChargeBDT: integer('labor_charge_bdt').default(0).notNull(),
  totalCostBDT: integer('total_cost_bdt').default(0).notNull(),
  warrantyCoveredAmountBDT: integer('warranty_covered_amount_bdt').default(0).notNull(),
  customerPayableBDT: integer('customer_payable_bdt').default(0).notNull(),
  isPaid: boolean('is_paid').default(false).notNull(),

  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const spareParts = pgTable('spare_parts', {
  id: varchar('id', { length: 64 }).primaryKey(),
  partNumber: varchar('part_number', { length: 64 }).notNull().unique(), // 'PART-SCR-IP15PM'
  name: varchar('name', { length: 255 }).notNull(), // 'OEM Super Retina XDR OLED Display for iPhone 15 Pro Max'
  category: varchar('category', { length: 64 }).notNull(), // 'display' | 'battery' | 'camera' | 'charging_port' | 'back_glass' | 'logic_board' | 'speaker'
  compatibleModels: jsonb('compatible_models').$type<string[]>().notNull(),
  costPriceBDT: integer('cost_price_bdt').notNull(),
  sellingPriceBDT: integer('selling_price_bdt').notNull(),
  stockQuantity: integer('stock_quantity').default(10).notNull(),
  minStockAlert: integer('min_stock_alert').default(3).notNull(),
  locationId: varchar('location_id', { length: 64 })
    .references(() => stockLocations.id)
    .default('loc_care_lab')
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const serviceTicketParts = pgTable('service_ticket_parts', {
  id: varchar('id', { length: 64 }).primaryKey(),
  ticketId: varchar('ticket_id', { length: 64 })
    .references(() => serviceTickets.id, { onDelete: 'cascade' })
    .notNull(),
  sparePartId: varchar('spare_part_id', { length: 64 })
    .references(() => spareParts.id)
    .notNull(),
  quantityUsed: integer('quantity_used').default(1).notNull(),
  unitCostBDT: integer('unit_cost_bdt').notNull(),
  unitPriceBDT: integer('unit_price_bdt').notNull(),
  installedByTechnician: varchar('installed_by_technician', { length: 128 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const warrantyRecords = pgTable('warranty_records', {
  id: varchar('id', { length: 64 }).primaryKey(),
  deviceUnitId: varchar('device_unit_id', { length: 64 }).references(() => deviceUnits.id, { onDelete: 'set null' }),
  serialNumber: varchar('serial_number', { length: 128 }).notNull().unique(),
  productId: varchar('product_id', { length: 64 }).references(() => products.id),
  modelName: varchar('model_name', { length: 255 }).notNull(),
  orderId: varchar('order_id', { length: 64 }).references(() => orders.id, { onDelete: 'set null' }),
  customerId: varchar('customer_id', { length: 64 }).references(() => users.id, { onDelete: 'set null' }),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 64 }).notNull(),
  warrantyMonths: integer('warranty_months').default(12).notNull(),
  startDate: timestamp('start_date').defaultNow().notNull(),
  expiryDate: timestamp('expiry_date').notNull(),
  status: varchar('status', { length: 32 }).default('active').notNull(), // 'active' | 'expired' | 'voided'
  claimsCount: integer('claims_count').default(0).notNull(),
  totalClaimsValueBDT: integer('total_claims_value_bdt').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const warrantyClaims = pgTable('warranty_claims', {
  id: varchar('id', { length: 64 }).primaryKey(),
  claimNumber: varchar('claim_number', { length: 64 }).notNull().unique(), // 'CLM-2026-0034'
  warrantyId: varchar('warranty_id', { length: 64 })
    .references(() => warrantyRecords.id, { onDelete: 'cascade' })
    .notNull(),
  ticketId: varchar('ticket_id', { length: 64 }).references(() => serviceTickets.id, { onDelete: 'set null' }),
  serialNumber: varchar('serial_number', { length: 128 }).notNull(),
  customerId: varchar('customer_id', { length: 64 }).references(() => users.id, { onDelete: 'set null' }),
  claimDate: timestamp('claim_date').defaultNow().notNull(),
  claimType: varchar('claim_type', { length: 64 }).notNull(), // 'screen_issue' | 'battery_degradation' | 'logic_board_failure' | 'camera_malfunction'
  status: varchar('status', { length: 32 }).default('approved').notNull(), // 'approved' | 'rejected' | 'investigating'
  rejectionReason: text('rejection_reason'),
  coverageAmountBDT: integer('coverage_amount_bdt').default(0).notNull(),
  resolvedBy: varchar('resolved_by', { length: 128 }).notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/* ------------------------------------------------------------ SERVICE & WARRANTY RELATIONS */
export const serviceTicketsRelations = relations(serviceTickets, ({ one, many }) => ({
  deviceUnit: one(deviceUnits, {
    fields: [serviceTickets.deviceUnitId],
    references: [deviceUnits.id],
  }),
  customer: one(users, {
    fields: [serviceTickets.customerId],
    references: [users.id],
  }),
  partsUsed: many(serviceTicketParts),
  warrantyClaim: one(warrantyClaims, {
    fields: [serviceTickets.id],
    references: [warrantyClaims.ticketId],
  }),
}));

export const sparePartsRelations = relations(spareParts, ({ one, many }) => ({
  location: one(stockLocations, {
    fields: [spareParts.locationId],
    references: [stockLocations.id],
  }),
  ticketParts: many(serviceTicketParts),
}));

export const serviceTicketPartsRelations = relations(serviceTicketParts, ({ one }) => ({
  ticket: one(serviceTickets, {
    fields: [serviceTicketParts.ticketId],
    references: [serviceTickets.id],
  }),
  sparePart: one(spareParts, {
    fields: [serviceTicketParts.sparePartId],
    references: [spareParts.id],
  }),
}));

export const warrantyRecordsRelations = relations(warrantyRecords, ({ one, many }) => ({
  deviceUnit: one(deviceUnits, {
    fields: [warrantyRecords.deviceUnitId],
    references: [deviceUnits.id],
  }),
  customer: one(users, {
    fields: [warrantyRecords.customerId],
    references: [users.id],
  }),
  order: one(orders, {
    fields: [warrantyRecords.orderId],
    references: [orders.id],
  }),
  claims: many(warrantyClaims),
}));

export const warrantyClaimsRelations = relations(warrantyClaims, ({ one }) => ({
  warranty: one(warrantyRecords, {
    fields: [warrantyClaims.warrantyId],
    references: [warrantyRecords.id],
  }),
  ticket: one(serviceTickets, {
    fields: [warrantyClaims.ticketId],
    references: [serviceTickets.id],
  }),
  customer: one(users, {
    fields: [warrantyClaims.customerId],
    references: [users.id],
  }),
}));

/* =========================================================================
   9. DOUBLE-ENTRY ACCOUNTING & FINANCIAL MANAGEMENT (Section 9)
   ========================================================================= */

export const chartOfAccounts = pgTable('chart_of_accounts', {
  id: varchar('id', { length: 64 }).primaryKey(),
  code: varchar('code', { length: 32 }).notNull().unique(), // e.g. '1010', '1020', '1200', '2010', '4010'
  name: varchar('name', { length: 128 }).notNull(),
  category: varchar('category', { length: 32 }).notNull(), // 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
  subCategory: varchar('sub_category', { length: 64 }).notNull(), // 'current_asset' | 'fixed_asset' | 'current_liability' | 'long_term_liability' | 'equity' | 'operating_revenue' | 'operating_expense'
  normalBalance: varchar('normal_balance', { length: 16 }).notNull(), // 'debit' | 'credit'
  currentBalanceBDT: integer('current_balance_bdt').default(0).notNull(),
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const bankAccounts = pgTable('bank_accounts', {
  id: varchar('id', { length: 64 }).primaryKey(),
  accountName: varchar('account_name', { length: 128 }).notNull(),
  accountNumber: varchar('account_number', { length: 64 }).notNull(),
  bankName: varchar('bank_name', { length: 128 }).notNull(),
  branch: varchar('branch', { length: 128 }),
  accountType: varchar('account_type', { length: 32 }).default('bank_account').notNull(), // 'bank_account' | 'bkash_merchant' | 'nagad_merchant' | 'cash_drawer'
  glAccountId: varchar('gl_account_id', { length: 64 }).references(() => chartOfAccounts.id),
  currentBalanceBDT: integer('current_balance_bdt').default(0).notNull(),
  routingNumber: varchar('routing_number', { length: 32 }),
  lastReconciledAt: timestamp('last_reconciled_at'),
  reconciledBalanceBDT: integer('reconciled_balance_bdt'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const journalEntries = pgTable('journal_entries', {
  id: varchar('id', { length: 64 }).primaryKey(),
  entryNumber: varchar('entry_number', { length: 64 }).notNull().unique(), // 'JE-2026-0001'
  entryDate: timestamp('entry_date').defaultNow().notNull(),
  referenceType: varchar('reference_type', { length: 32 }).default('manual').notNull(), // 'sale_retail' | 'sale_wholesale' | 'procurement' | 'payroll' | 'service' | 'manual' | 'bank_transfer'
  referenceId: varchar('reference_id', { length: 64 }),
  narration: text('narration').notNull(),
  totalDebitBDT: integer('total_debit_bdt').notNull(),
  totalCreditBDT: integer('total_credit_bdt').notNull(),
  status: varchar('status', { length: 16 }).default('posted').notNull(), // 'posted' | 'draft' | 'void'
  postedBy: varchar('posted_by', { length: 64 }).default('system').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const ledgerLines = pgTable('ledger_lines', {
  id: varchar('id', { length: 64 }).primaryKey(),
  journalEntryId: varchar('journal_entry_id', { length: 64 })
    .references(() => journalEntries.id, { onDelete: 'cascade' })
    .notNull(),
  accountId: varchar('account_id', { length: 64 })
    .references(() => chartOfAccounts.id)
    .notNull(),
  debitBDT: integer('debit_bdt').default(0).notNull(),
  creditBDT: integer('credit_bdt').default(0).notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const taxSettings = pgTable('tax_settings', {
  id: varchar('id', { length: 64 }).primaryKey(),
  taxName: varchar('tax_name', { length: 64 }).notNull(),
  ratePercent: numeric('rate_percent', { precision: 5, scale: 2 }).notNull(),
  taxType: varchar('tax_type', { length: 32 }).notNull(), // 'vat' | 'ait' | 'custom_duty'
  isRecoverable: boolean('is_recoverable').default(false).notNull(),
  appliesTo: varchar('applies_to', { length: 32 }).default('all').notNull(), // 'sales' | 'procurement' | 'all'
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const chartOfAccountsRelations = relations(chartOfAccounts, ({ many }) => ({
  ledgerLines: many(ledgerLines),
  bankAccounts: many(bankAccounts),
}));

export const bankAccountsRelations = relations(bankAccounts, ({ one }) => ({
  glAccount: one(chartOfAccounts, {
    fields: [bankAccounts.glAccountId],
    references: [chartOfAccounts.id],
  }),
}));

export const journalEntriesRelations = relations(journalEntries, ({ many }) => ({
  lines: many(ledgerLines),
}));

export const ledgerLinesRelations = relations(ledgerLines, ({ one }) => ({
  journalEntry: one(journalEntries, {
    fields: [ledgerLines.journalEntryId],
    references: [journalEntries.id],
  }),
  account: one(chartOfAccounts, {
    fields: [ledgerLines.accountId],
    references: [chartOfAccounts.id],
  }),
}));

/* =========================================================================
   10. HR, PAYROLL & STAFF COMMISSIONS (Section 8)
   ========================================================================= */

export const employees = pgTable('employees', {
  id: varchar('id', { length: 64 }).primaryKey(),
  employeeCode: varchar('employee_code', { length: 32 }).notNull().unique(), // 'EMP-001'
  userId: varchar('user_id', { length: 64 }).references(() => users.id),
  name: varchar('name', { length: 128 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  phone: varchar('phone', { length: 64 }).notNull(),
  department: varchar('department', { length: 64 }).notNull(), // 'sales' | 'care_lab' | 'accounts' | 'warehouse' | 'management'
  designation: varchar('designation', { length: 128 }).notNull(),
  joiningDate: timestamp('joining_date').notNull(),
  basicSalaryBDT: integer('basic_salary_bdt').notNull(),
  housingAllowanceBDT: integer('housing_allowance_bdt').default(0).notNull(),
  transportAllowanceBDT: integer('transport_allowance_bdt').default(0).notNull(),
  salesTargetUnits: integer('sales_target_units').default(0).notNull(), // Target units per month
  commissionRatePerUnitBDT: integer('commission_rate_per_unit_bdt').default(0).notNull(), // Commission in BDT per unit
  bankAccountNumber: varchar('bank_account_number', { length: 64 }),
  bankName: varchar('bank_name', { length: 128 }),
  photoUrl: text('photo_url'),
  status: varchar('status', { length: 16 }).default('active').notNull(), // 'active' | 'on_leave' | 'resigned' | 'terminated'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const attendance = pgTable('attendance', {
  id: varchar('id', { length: 64 }).primaryKey(),
  employeeId: varchar('employee_id', { length: 64 })
    .references(() => employees.id, { onDelete: 'cascade' })
    .notNull(),
  date: timestamp('date').notNull(),
  checkIn: timestamp('check_in'),
  checkOut: timestamp('check_out'),
  status: varchar('status', { length: 16 }).default('present').notNull(), // 'present' | 'late' | 'absent' | 'half_day' | 'on_leave'
  overtimeHours: numeric('overtime_hours', { precision: 4, scale: 2 }).default('0.00').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const leaveRequests = pgTable('leave_requests', {
  id: varchar('id', { length: 64 }).primaryKey(),
  employeeId: varchar('employee_id', { length: 64 })
    .references(() => employees.id, { onDelete: 'cascade' })
    .notNull(),
  leaveType: varchar('leave_type', { length: 32 }).notNull(), // 'casual' | 'sick' | 'annual' | 'unpaid'
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  totalDays: integer('total_days').notNull(),
  reason: text('reason').notNull(),
  status: varchar('status', { length: 16 }).default('pending').notNull(), // 'pending' | 'approved' | 'rejected'
  approvedBy: varchar('approved_by', { length: 64 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payslips = pgTable('payslips', {
  id: varchar('id', { length: 64 }).primaryKey(),
  payslipNumber: varchar('payslip_number', { length: 64 }).notNull().unique(), // 'PAY-2026-10-001'
  employeeId: varchar('employee_id', { length: 64 })
    .references(() => employees.id, { onDelete: 'cascade' })
    .notNull(),
  salaryMonth: varchar('salary_month', { length: 16 }).notNull(), // '2026-10'
  basicSalaryBDT: integer('basic_salary_bdt').notNull(),
  allowancesBDT: integer('allowances_bdt').default(0).notNull(),
  salesCommissionBDT: integer('sales_commission_bdt').default(0).notNull(),
  bonusBDT: integer('bonus_bdt').default(0).notNull(),
  deductionsBDT: integer('deductions_bdt').default(0).notNull(),
  netPayableBDT: integer('net_payable_bdt').notNull(),
  paymentStatus: varchar('payment_status', { length: 16 }).default('unpaid').notNull(), // 'unpaid' | 'paid'
  paidAt: timestamp('paid_at'),
  paymentMethod: varchar('payment_method', { length: 32 }).default('bank_transfer'), // 'bank_transfer' | 'cash' | 'bkash'
  journalEntryId: varchar('journal_entry_id', { length: 64 }).references(() => journalEntries.id), // Direct linkage to GL Accounting
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const performanceReviews = pgTable('performance_reviews', {
  id: varchar('id', { length: 64 }).primaryKey(),
  employeeId: varchar('employee_id', { length: 64 })
    .references(() => employees.id, { onDelete: 'cascade' })
    .notNull(),
  reviewPeriod: varchar('review_period', { length: 32 }).notNull(), // 'October 2026', 'Q3 2026'
  unitsSoldAchieved: integer('units_sold_achieved').default(0).notNull(),
  serviceTicketsClosed: integer('service_tickets_closed').default(0).notNull(),
  avgTicketResolutionHours: numeric('avg_ticket_resolution_hours', { precision: 5, scale: 2 }).default('0.00').notNull(),
  customerRating: numeric('customer_rating', { precision: 3, scale: 2 }).default('5.00').notNull(),
  attendanceRatePercent: numeric('attendance_rate_percent', { precision: 5, scale: 2 }).default('100.00').notNull(),
  performanceScore: numeric('performance_score', { precision: 5, scale: 2 }).notNull(), // 0 - 100
  promotionRecommendation: varchar('promotion_recommendation', { length: 32 }).notNull(), // 'eligible_promotion' | 'eligible_increment' | 'maintain_level' | 'under_review'
  reviewerNotes: text('reviewer_notes'),
  reviewedBy: varchar('reviewed_by', { length: 64 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const employeesRelations = relations(employees, ({ many, one }) => ({
  attendance: many(attendance),
  leaves: many(leaveRequests),
  payslips: many(payslips),
  reviews: many(performanceReviews),
  user: one(users, {
    fields: [employees.userId],
    references: [users.id],
  }),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(employees, {
    fields: [attendance.employeeId],
    references: [employees.id],
  }),
}));

export const leaveRequestsRelations = relations(leaveRequests, ({ one }) => ({
  employee: one(employees, {
    fields: [leaveRequests.employeeId],
    references: [employees.id],
  }),
}));

export const payslipsRelations = relations(payslips, ({ one }) => ({
  employee: one(employees, {
    fields: [payslips.employeeId],
    references: [employees.id],
  }),
  journalEntry: one(journalEntries, {
    fields: [payslips.journalEntryId],
    references: [journalEntries.id],
  }),
}));

export const performanceReviewsRelations = relations(performanceReviews, ({ one }) => ({
  employee: one(employees, {
    fields: [performanceReviews.employeeId],
    references: [employees.id],
  }),
}));

/* =========================================================================
   11. LOYALTY, DEPRECIATION & AI SALES ASSISTANT (Sections 6.5, 10, 11)
   ========================================================================= */

export const loyaltyAccounts = pgTable('loyalty_accounts', {
  id: varchar('id', { length: 64 }).primaryKey(),
  userId: varchar('user_id', { length: 64 })
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  tier: varchar('tier', { length: 16 }).default('silver').notNull(), // 'silver' | 'gold' | 'platinum'
  pointsBalance: integer('points_balance').default(0).notNull(),
  lifetimePointsEarned: integer('lifetime_points_earned').default(0).notNull(),
  lifetimePointsRedeemed: integer('lifetime_points_redeemed').default(0).notNull(),
  lifetimeSpentBDT: integer('lifetime_spent_bdt').default(0).notNull(),
  referralCode: varchar('referral_code', { length: 32 }).notNull().unique(), // 'REN-ASIF-99'
  referredByCode: varchar('referred_by_code', { length: 32 }),
  referralsCount: integer('referrals_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const loyaltyTransactions = pgTable('loyalty_transactions', {
  id: varchar('id', { length: 64 }).primaryKey(),
  loyaltyAccountId: varchar('loyalty_account_id', { length: 64 })
    .references(() => loyaltyAccounts.id, { onDelete: 'cascade' })
    .notNull(),
  type: varchar('type', { length: 32 }).notNull(), // 'purchase_earn' | 'redemption' | 'referral_bonus' | 'tier_upgrade_bonus' | 'adjustment'
  points: integer('points').notNull(), // + positive or - negative
  referenceType: varchar('reference_type', { length: 32 }), // 'order' | 'referral' | 'manual'
  referenceId: varchar('reference_id', { length: 64 }),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const deviceDepreciationCurves = pgTable('device_depreciation_curves', {
  id: varchar('id', { length: 64 }).primaryKey(),
  modelName: varchar('model_name', { length: 128 }).notNull().unique(), // 'iPhone 15 Pro Max'
  releaseYear: integer('release_year').notNull(),
  originalMSRP_BDT: integer('original_msrp_bdt').notNull(),
  currentMarketValueBDT: integer('current_market_value_bdt').notNull(),
  annualDepreciationRate: numeric('annual_depreciation_rate', { precision: 4, scale: 2 }).notNull(), // e.g. 0.18
  sixMonthValueBDT: integer('six_month_value_bdt').notNull(),
  twelveMonthValueBDT: integer('twelve_month_value_bdt').notNull(),
  twentyFourMonthValueBDT: integer('twenty_four_month_value_bdt').notNull(),
  resaleDemandScore: varchar('resale_demand_score', { length: 16 }).default('very_high').notNull(), // 'very_high' | 'high' | 'moderate'
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const aiSalesConversations = pgTable('ai_sales_conversations', {
  id: varchar('id', { length: 64 }).primaryKey(),
  sessionId: varchar('session_id', { length: 64 }).notNull(),
  userId: varchar('user_id', { length: 64 }).references(() => users.id),
  customerQuery: text('customer_query').notNull(),
  recommendedProductId: varchar('recommended_product_id', { length: 64 }),
  recommendedModel: varchar('recommended_model', { length: 128 }),
  aiResponse: text('ai_response').notNull(),
  feedback: varchar('feedback', { length: 16 }), // 'helpful' | 'not_helpful'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const loyaltyAccountsRelations = relations(loyaltyAccounts, ({ one, many }) => ({
  user: one(users, {
    fields: [loyaltyAccounts.userId],
    references: [users.id],
  }),
  transactions: many(loyaltyTransactions),
}));

export const loyaltyTransactionsRelations = relations(loyaltyTransactions, ({ one }) => ({
  account: one(loyaltyAccounts, {
    fields: [loyaltyTransactions.loyaltyAccountId],
    references: [loyaltyAccounts.id],
  }),
}));

export const aiSalesConversationsRelations = relations(aiSalesConversations, ({ one }) => ({
  user: one(users, {
    fields: [aiSalesConversations.userId],
    references: [users.id],
  }),
}));

/* =========================================================================
   12. RETAIL POS, TRADE-IN CHECKLIST & PRICE HISTORY (Section 6)
   ========================================================================= */

export const posSessions = pgTable('pos_sessions', {
  id: varchar('id', { length: 64 }).primaryKey(),
  sessionNumber: varchar('session_number', { length: 64 }).notNull().unique(), // 'POS-BANANI-20261028-01'
  locationId: varchar('location_id', { length: 64 })
    .references(() => stockLocations.id)
    .notNull(),
  cashierId: varchar('cashier_id', { length: 64 })
    .references(() => users.id)
    .notNull(),
  cashierName: varchar('cashier_name', { length: 128 }).notNull(),
  openingCashBDT: integer('opening_cash_bdt').default(0).notNull(),
  closingCashBDT: integer('closing_cash_bdt'),
  totalSalesBDT: integer('total_sales_bdt').default(0).notNull(),
  totalTransactions: integer('total_transactions').default(0).notNull(),
  status: varchar('status', { length: 16 }).default('open').notNull(), // 'open' | 'closed'
  openedAt: timestamp('opened_at').defaultNow().notNull(),
  closedAt: timestamp('closed_at'),
});

export const posSales = pgTable('pos_sales', {
  id: varchar('id', { length: 64 }).primaryKey(),
  invoiceNumber: varchar('invoice_number', { length: 64 }).notNull().unique(), // 'INV-2026-POS-1001'
  sessionId: varchar('session_id', { length: 64 }).references(() => posSessions.id),
  locationId: varchar('location_id', { length: 64 })
    .references(() => stockLocations.id)
    .notNull(),
  cashierId: varchar('cashier_id', { length: 64 })
    .references(() => users.id)
    .notNull(),
  customerId: varchar('customer_id', { length: 64 }).references(() => users.id),
  customerName: varchar('customer_name', { length: 128 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 64 }).notNull(),
  modelName: varchar('model_name', { length: 128 }).notNull(),
  serialNumber: varchar('serial_number', { length: 64 }).notNull(),
  deviceUnitId: varchar('device_unit_id', { length: 64 }).references(() => deviceUnits.id),
  subtotalBDT: integer('subtotal_bdt').notNull(),
  discountBDT: integer('discount_bdt').default(0).notNull(),
  loyaltyPointsRedeemed: integer('loyalty_points_redeemed').default(0).notNull(),
  vatBDT: integer('vat_bdt').default(0).notNull(),
  totalBDT: integer('total_bdt').notNull(),
  paymentMethod: varchar('payment_method', { length: 32 }).notNull(), // 'cash' | 'card' | 'bkash' | 'nagad' | 'split'
  paymentReference: varchar('payment_reference', { length: 128 }),
  warrantyRecordId: varchar('warranty_record_id', { length: 64 }).references(() => warrantyRecords.id),
  journalEntryId: varchar('journal_entry_id', { length: 64 }).references(() => journalEntries.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const tradeInAppraisals = pgTable('trade_in_appraisals', {
  id: varchar('id', { length: 64 }).primaryKey(),
  appraisalNumber: varchar('appraisal_number', { length: 64 }).notNull().unique(), // 'TRD-2026-0041'
  customerName: varchar('customer_name', { length: 128 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 64 }).notNull(),
  deviceCategory: varchar('device_category', { length: 32 }).notNull(), // 'iphone' | 'macbook' | 'ipad' | 'watch'
  modelName: varchar('model_name', { length: 128 }).notNull(),
  serialNumberOrImei: varchar('serial_number_or_imei', { length: 64 }),
  storage: varchar('storage', { length: 32 }).notNull(),
  // 6-point hardware inspection checklist:
  screenCondition: varchar('screen_condition', { length: 32 }).notNull(), // 'flawless' | 'minor_scratches' | 'deep_scratches' | 'cracked'
  batteryHealthPercent: integer('battery_health_percent').notNull(),
  bodyCondition: varchar('body_condition', { length: 32 }).notNull(), // 'flawless' | 'light_wear' | 'dents_scuffs' | 'bent'
  icloudUnlocked: boolean('icloud_unlocked').notNull(),
  genuinePartsStatus: varchar('genuine_parts_status', { length: 32 }).notNull(), // 'all_oem' | 'screen_replaced' | 'battery_replaced' | 'unknown'
  boxAndAccessories: varchar('box_and_accessories', { length: 32 }).notNull(), // 'full_box_and_cable' | 'cable_only' | 'device_only'
  systemSuggestedValueBDT: integer('system_suggested_value_bdt').notNull(),
  staffAdjustedValueBDT: integer('staff_adjusted_value_bdt').notNull(),
  status: varchar('status', { length: 16 }).default('appraised').notNull(), // 'appraised' | 'accepted' | 'rejected' | 'completed'
  payoutMode: varchar('payout_mode', { length: 32 }).default('store_credit_voucher').notNull(), // 'store_credit_voucher' | 'bkash' | 'cash'
  voucherCode: varchar('voucher_code', { length: 32 }),
  inspectedBy: varchar('inspected_by', { length: 128 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productPriceHistory = pgTable('product_price_history', {
  id: varchar('id', { length: 64 }).primaryKey(),
  productId: varchar('product_id', { length: 64 })
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  modelName: varchar('model_name', { length: 128 }).notNull(),
  oldPriceBDT: integer('old_price_bdt').notNull(),
  newPriceBDT: integer('new_price_bdt').notNull(),
  changePercentage: numeric('change_percentage', { precision: 5, scale: 2 }).notNull(),
  changeType: varchar('change_type', { length: 16 }).notNull(), // 'drop' | 'increase'
  reason: varchar('reason', { length: 255 }).notNull(),
  changedBy: varchar('changed_by', { length: 128 }).default('admin').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const posSessionsRelations = relations(posSessions, ({ one, many }) => ({
  location: one(stockLocations, {
    fields: [posSessions.locationId],
    references: [stockLocations.id],
  }),
  cashier: one(users, {
    fields: [posSessions.cashierId],
    references: [users.id],
  }),
  sales: many(posSales),
}));

export const posSalesRelations = relations(posSales, ({ one }) => ({
  session: one(posSessions, {
    fields: [posSales.sessionId],
    references: [posSessions.id],
  }),
  location: one(stockLocations, {
    fields: [posSales.locationId],
    references: [stockLocations.id],
  }),
  deviceUnit: one(deviceUnits, {
    fields: [posSales.deviceUnitId],
    references: [deviceUnits.id],
  }),
  warrantyRecord: one(warrantyRecords, {
    fields: [posSales.warrantyRecordId],
    references: [warrantyRecords.id],
  }),
  journalEntry: one(journalEntries, {
    fields: [posSales.journalEntryId],
    references: [journalEntries.id],
  }),
}));

/* =========================================================================
   13. DYNAMIC RBAC ROLES, PERMISSIONS & AUDIT LOGGING (Section 13)
   ========================================================================= */

export const roles = pgTable('roles', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 64 }).notNull().unique(), // 'Super Admin', 'Operations Manager', 'Sales Specialist'
  code: varchar('code', { length: 32 }).notNull().unique(), // 'super_admin', 'manager', 'sales', 'warehouse', 'technician', 'accountant', 'hr'
  description: text('description'),
  isSystem: boolean('is_system').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const permissions = pgTable('permissions', {
  id: varchar('id', { length: 64 }).primaryKey(),
  module: varchar('module', { length: 64 }).notNull(), // 'inventory' | 'procurement' | 'wholesale' | 'retail_pos' | 'servicing' | 'accounting' | 'hr' | 'growth' | 'users' | 'settings'
  action: varchar('action', { length: 32 }).notNull(), // 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export'
  name: varchar('name', { length: 128 }).notNull(), // 'View Accounting GL'
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const rolePermissions = pgTable('role_permissions', {
  id: varchar('id', { length: 64 }).primaryKey(),
  roleId: varchar('role_id', { length: 64 })
    .references(() => roles.id, { onDelete: 'cascade' })
    .notNull(),
  permissionId: varchar('permission_id', { length: 64 })
    .references(() => permissions.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userRoles = pgTable('user_roles', {
  id: varchar('id', { length: 64 }).primaryKey(),
  userId: varchar('user_id', { length: 64 })
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  roleId: varchar('role_id', { length: 64 })
    .references(() => roles.id, { onDelete: 'cascade' })
    .notNull(),
  assignedBy: varchar('assigned_by', { length: 64 }),
  assignedAt: timestamp('assigned_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: varchar('id', { length: 64 }).primaryKey(),
  userId: varchar('user_id', { length: 64 }).references(() => users.id, { onDelete: 'set null' }),
  userName: varchar('user_name', { length: 128 }).notNull(),
  userRole: varchar('user_role', { length: 64 }).notNull(),
  module: varchar('module', { length: 64 }).notNull(), // 'inventory', 'accounting', etc.
  action: varchar('action', { length: 32 }).notNull(), // 'create', 'update', 'delete', 'approve', 'export', 'login'
  entityType: varchar('entity_type', { length: 64 }).notNull(), // 'device_unit', 'journal_entry', 'payslip', 'role'
  entityId: varchar('entity_id', { length: 64 }),
  oldState: jsonb('old_state'),
  newState: jsonb('new_state'),
  ipAddress: varchar('ip_address', { length: 64 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const rolesRelations = relations(roles, ({ many }) => ({
  permissions: many(rolePermissions),
  users: many(userRoles),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
  roles: many(rolePermissions),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, {
    fields: [rolePermissions.roleId],
    references: [roles.id],
  }),
  permission: one(permissions, {
    fields: [rolePermissions.permissionId],
    references: [permissions.id],
  }),
}));

export const userRolesRelations = relations(userRoles, ({ one }) => ({
  user: one(users, {
    fields: [userRoles.userId],
    references: [users.id],
  }),
  role: one(roles, {
    fields: [userRoles.roleId],
    references: [roles.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

/* =========================================================================
   14. RETURNS & RMA REVERSE LOGISTICS (Section 14)
   ========================================================================= */

export const rmaRequests = pgTable('rma_requests', {
  id: varchar('id', { length: 64 }).primaryKey(),
  rmaNumber: varchar('rma_number', { length: 64 }).notNull().unique(), // 'RMA-2026-0042'
  orderId: varchar('order_id', { length: 64 }).references(() => orders.id),
  deviceUnitId: varchar('device_unit_id', { length: 64 }).references(() => deviceUnits.id),
  serialNumber: varchar('serial_number', { length: 128 }).notNull(),
  customerName: varchar('customer_name', { length: 128 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 64 }).notNull(),
  reason: varchar('reason', { length: 128 }).notNull(), // 'defective_screen' | 'battery_fault' | 'dead_pixel' | 'buyer_remorse' | 'wrong_item'
  conditionInspected: varchar('condition_inspected', { length: 64 }), // 'resellable' | 'needs_repair' | 'supplier_return_only' | 'scrap'
  status: varchar('status', { length: 32 }).default('requested').notNull(), // 'requested' | 'received_in_lab' | 'approved' | 'rejected' | 'refunded' | 'replaced'
  actionType: varchar('action_type', { length: 32 }).notNull(), // 'refund' | 'replacement' | 'repair'
  refundAmountBDT: integer('refund_amount_bdt').default(0).notNull(),
  replacementDeviceUnitId: varchar('replacement_device_unit_id', { length: 64 }).references(() => deviceUnits.id),
  journalEntryId: varchar('journal_entry_id', { length: 64 }).references(() => journalEntries.id),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const supplierRmaShipments = pgTable('supplier_rma_shipments', {
  id: varchar('id', { length: 64 }).primaryKey(),
  batchNumber: varchar('batch_number', { length: 64 }).notNull().unique(), // 'SUP-RMA-2026-04'
  supplierId: varchar('supplier_id', { length: 64 })
    .references(() => suppliers.id)
    .notNull(),
  status: varchar('status', { length: 32 }).default('preparing').notNull(), // 'preparing' | 'dispatched_to_supplier' | 'acknowledged' | 'credit_note_issued' | 'replacements_received'
  totalUnits: integer('total_units').notNull(),
  totalClaimValueBDT: integer('total_claim_value_bdt').notNull(),
  creditNoteReference: varchar('credit_note_reference', { length: 128 }),
  shippingAgentId: varchar('shipping_agent_id', { length: 64 }).references(() => shippingAgents.id),
  awbNumber: varchar('awb_number', { length: 128 }),
  dispatchedAt: timestamp('dispatched_at'),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/* =========================================================================
   15. PAYMENT GATEWAY TRANSACTIONS & MFS IPN (Section 14)
   ========================================================================= */

export const paymentTransactions = pgTable('payment_transactions', {
  id: varchar('id', { length: 64 }).primaryKey(),
  transactionNumber: varchar('transaction_number', { length: 64 }).notNull().unique(), // 'TXN-BKASH-20261028-091'
  gateway: varchar('gateway', { length: 32 }).notNull(), // 'bkash' | 'nagad' | 'sslcommerz' | 'card_emi'
  orderId: varchar('order_id', { length: 64 }).references(() => orders.id),
  amountBDT: integer('amount_bdt').notNull(),
  status: varchar('status', { length: 32 }).default('initiated').notNull(), // 'initiated' | 'processing' | 'completed' | 'failed' | 'refunded'
  gatewayPaymentId: varchar('gateway_payment_id', { length: 128 }),
  gatewayTrxId: varchar('gateway_trx_id', { length: 128 }),
  customerPhone: varchar('customer_phone', { length: 64 }),
  emiTenureMonths: integer('emi_tenure_months').default(0).notNull(), // 0 = standard, 3, 6, 9, 12 months EMI
  journalEntryId: varchar('journal_entry_id', { length: 64 }).references(() => journalEntries.id),
  callbackData: jsonb('callback_data'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/* =========================================================================
   16. NOTIFICATIONS ENGINE (SMS, WhatsApp, Email) (Section 14)
   ========================================================================= */

export const notifications = pgTable('notifications', {
  id: varchar('id', { length: 64 }).primaryKey(),
  recipient: varchar('recipient', { length: 128 }).notNull(), // Phone number or email
  channel: varchar('channel', { length: 32 }).notNull(), // 'sms' | 'whatsapp' | 'email'
  templateCode: varchar('template_code', { length: 64 }).notNull(), // 'order_confirmed' | 'courier_dispatched' | 'warranty_issued' | 'service_ready' | 'payment_reminder' | 'payslip_ready'
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content').notNull(),
  status: varchar('status', { length: 32 }).default('sent').notNull(), // 'queued' | 'sent' | 'delivered' | 'failed'
  referenceType: varchar('reference_type', { length: 64 }), // 'order' | 'service' | 'warranty' | 'payroll'
  referenceId: varchar('reference_id', { length: 64 }),
  sentAt: timestamp('sent_at').defaultNow().notNull(),
});

/* =========================================================================
   17. DISCOUNT VOUCHERS, GIFT CARDS & CAMPAIGNS (Section 14)
   ========================================================================= */

export const discountVouchers = pgTable('discount_vouchers', {
  id: varchar('id', { length: 64 }).primaryKey(),
  code: varchar('code', { length: 64 }).notNull().unique(), // 'RENEOO-VIP-5000'
  type: varchar('type', { length: 32 }).notNull(), // 'flat_bdt' | 'percentage' | 'trade_in_credit' | 'gift_card'
  value: integer('value').notNull(), // BDT or percent
  minPurchaseBDT: integer('min_purchase_bdt').default(0).notNull(),
  maxDiscountBDT: integer('max_discount_bdt'),
  usageLimit: integer('usage_limit').default(1).notNull(),
  timesUsed: integer('times_used').default(0).notNull(),
  assignedUserId: varchar('assigned_user_id', { length: 64 }).references(() => users.id),
  expiresAt: timestamp('expires_at').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const rmaRequestsRelations = relations(rmaRequests, ({ one }) => ({
  order: one(orders, {
    fields: [rmaRequests.orderId],
    references: [orders.id],
  }),
  deviceUnit: one(deviceUnits, {
    fields: [rmaRequests.deviceUnitId],
    references: [deviceUnits.id],
  }),
}));

export const supplierRmaShipmentsRelations = relations(supplierRmaShipments, ({ one }) => ({
  supplier: one(suppliers, {
    fields: [supplierRmaShipments.supplierId],
    references: [suppliers.id],
  }),
}));

export const paymentTransactionsRelations = relations(paymentTransactions, ({ one }) => ({
  order: one(orders, {
    fields: [paymentTransactions.orderId],
    references: [orders.id],
  }),
}));

/* ------------------------------------------------------------ CMS & STOREFRONT SETTINGS */
export const siteSettings = pgTable('site_settings', {
  key: varchar('key', { length: 64 }).primaryKey(),
  value: jsonb('value').$type<Record<string, any>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const tradeInModels = pgTable('trade_in_models', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 128 }).notNull(),
  brand: varchar('brand', { length: 64 }).notNull(),
  category: varchar('category', { length: 64 }).notNull(),
  kind: varchar('kind', { length: 64 }).notNull(),
  basePrice: integer('base_price').notNull(),
  variants: jsonb('variants').$type<{ label: string; add: number }[]>().notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const servicingCatalog = pgTable('servicing_catalog', {
  id: varchar('id', { length: 64 }).primaryKey(),
  label: varchar('label', { length: 128 }).notNull(),
  icon: varchar('icon', { length: 64 }).notNull(),
  basePrice: integer('base_price').notNull(),
  turnaroundHours: numeric('turnaround_hours', { precision: 6, scale: 2 }).default('1.00').notNull(),
  targetTypes: jsonb('target_types').$type<string[]>().notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});











