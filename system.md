# Apple Product Business — Digital ERP System
## Proposed Modules, Features and Scope of Work

---

## 1. Introduction and Objective

The goal of this system is to run the company's entire operation digitally from one place: purchasing (procurement), warehouse, retail and wholesale sales, service, staff management, and accounting.

The system will be:

- **Fully automated:** No manual entries or separate Excel files needed.
- **Permission-based:** The Super Admin decides who can see what and who can do what.
- **Clean and organized:** The dashboard will not show everything at once; users can open sections via toggles when needed.

---

## 2. Modules at a Glance

| Module | Core Function |
|---|---|
| Procurement | Supplier and shipping agent portals, shipment tracking, payments and dues |
| Inventory & Warehouse | Location and status tracking for every device |
| Wholesale | Lead, quotation and order from the website form |
| Retail (Core Module) | Sales, used-device buy/exchange, price and depreciation |
| Service & Warranty (Core Module) | Care center, warranty tracking, product longevity analysis |
| HR | Staff, salary, performance, promotion recommendations |
| Accounting | Income/expense, debit-credit, one-click financial reports |
| Loyalty & Referral | Earning and redeeming points |
| AI Sales Assistant | Helping customers buy with understanding and confidence |
| Admin & Permissions | Roles, access control, audit log |

---

## 3. Procurement Module

### 3.1 Supplier Portal

- Every supplier has their own login.
- Suppliers enter supply information: product model, storage, color, quantity, unit price, and dispatch date.
- As soon as the supplier enters data, the product's status becomes visible in our main inventory (for example: "Supplier is preparing").
- The system shows, in one place, how many units the supplier has shipped in total and how many are remaining.

### 3.2 Shipping Agent Portal

- Shipping agents have their own separate login.
- The agent records how many products they received from the supplier.
- The agent ships in parts (partial shipments) to our main warehouse; the system tracks how many are being sent and which items.
- Each shipment records: shipment number, estimated arrival date, and customs and clearing costs.

### 3.3 Product Status Tracking

Each product moves through the stages below, and the main inventory shows the current stage:

1. Order placed
2. Supplier preparing / dispatched
3. Shipping agent received
4. In transit
5. Arrived at our warehouse (Goods Receipt)
6. Added to inventory — ready for sale

### 3.4 Payment Tracking

- Separately for suppliers and shipping agents: total bill, paid amount, and outstanding (due).
- Installment payments and payment history.
- Automatic reminders before a payment's due date.
- All of this feeds into the Accounting module automatically.

### 3.5 Verification at Receipt

- When products arrive at the warehouse, Serial/IMEI numbers are scanned and matched against the shipment.
- If items are missing, damaged, or the wrong model, a discrepancy report is generated automatically and the supplier/agent can be notified.

---

## 4. Inventory & Warehouse Module

- **Serial/IMEI-based tracking:** The full history of each device — where it came from, when it was sold, and to whom.
- **Device status:** In transit / In stock / Sold / In service / Returned / Used (pre-owned) device.
- Stock transfer from the main warehouse to branches or showrooms (multi-location support).
- Low-stock alerts.
- Barcode/QR label printing and scanning.
- Regular stock audits (matching physical counts against the system).
- Per-product purchase cost, landed cost (including shipping and customs), and profit calculation.

---

## 5. Wholesale Module

- **Wholesale form on the website:** Company name, contact person's name, phone/email, which model, how many units are needed, and additional comments.
- When the form is submitted, a lead is created in the system and a notification goes to the team.
- The sales team contacts the buyer manually and closes the deal (as per your requirement).
- **Lead status:** New → Under discussion → Quotation sent → Order confirmed → Cancelled.
- Each lead has an owner (responsible person), follow-up dates, and notes.
- Quotation and invoice creation; wholesale price list (different price by quantity).
- Wholesale buyer dues and payment tracking.

---

## 6. Retail Module (Core Module)

### 6.1 Sales

- POS (Point of Sale) for showrooms, plus online orders when needed.
- At the time of sale: Serial/IMEI scan, invoice, and warranty are activated automatically.
- Payment by cash, card, mobile banking (bKash, Nagad, etc.), and installment/EMI.

### 6.2 Customer Profile

Each customer has a profile where they can see:

- All products purchased, invoices, and warranty status
- Service and repair history
- Loyalty points and redeem options
- Current estimated resale price of their own device

### 6.3 Used Device Sale and Exchange

- Customers can sell their old device to us.
- Or they can exchange their old device for a new one (price adjusted).
- **Device inspection checklist:** Screen, battery health, body condition, whether iCloud lock is on, genuine parts, box and accessories.
- Based on the checklist, the system shows a suggested price; staff can adjust it if needed.

### 6.4 Price History

- Every price change for each product is recorded.
- Customers can see on the product page how much the price has dropped or increased (with a graph and percentage).

### 6.5 Depreciation Tracking

- Each model's value depreciation is calculated regularly — based on age, condition, and market rate.
- Before buying, customers can see how much they could get if they sell in the future (the "Resale Value Estimate").

---

## 7. Service, Warranty and Longevity Module (Core Module)

### 7.1 Care Center and Service Tickets

- If a customer's device has a problem, a service ticket is opened (problem description, photos, serial).
- **Status:** Received → Diagnosis → Waiting for parts → Repair in progress → Ready → Handed over.
- Technician assignment, cost calculation, parts used, and spare parts stock.
- Customer gets an update at each step by SMS/email/WhatsApp.

### 7.2 Warranty Tracking

- Warranty period is calculated automatically from the sale date.
- If under warranty, the system itself shows whether repair or exchange is available.
- Full history: how many times a customer has used the warranty and what benefits they received.
- Reminder to the customer before the warranty period ends.
- **Abuse detection:** Warning alert if the same customer claims repeatedly.

### 7.3 Product Longevity Analytics

By analyzing service and warranty data, the system will show:

- Which model has the most problems, and what type of problems (screen, battery, charging port, etc.).
- Within what time period problems appear most (how many months after purchase).
- Defect rate and repair cost by model and batch.
- Which supplier's batch has more problems — this helps in future purchasing decisions.
- Using this data, customers can be given honest and reliable advice.

---

## 8. HR and Staff Management Module

- **Staff profile:** Personal information, designation, department, joining date, contract, and documents.
- Attendance, leave, and overtime management.
- **Salary tracking:** Basic salary, allowances, bonus, deductions, monthly payslip, and salary payment history. Salary accounts are linked directly to Accounting.
- **Performance evaluation:** Sales target vs. achievement, number and speed of service tickets closed, customer ratings, attendance, and manager review.
- **Promotion recommendation:** Based on performance score, the system shows who is doing well and who should be considered for promotion or increment.
- Automatic calculation of sales commission and incentives.
- Recruitment and onboarding tracking (if needed).

---

## 9. Accounting Management Module

- All income and expense accounts, using the double-entry method (debit-credit).
- Chart of accounts, journal, ledger, and trial balance.
- Management of bank, cash, and mobile banking accounts, plus reconciliation.
- Entries from sales, purchasing, salary, and service flow into the journal automatically.
- Receivable and payable tracking.
- VAT/tax accounting (as per Bangladesh rules).
- **Financial reports in 1 click:** Choose daily, weekly, monthly, quarterly, annual, or a custom date range — Profit & Loss, Balance Sheet, Cash Flow, and Expense Analysis. Reports can be downloaded as PDF and Excel.
- Budget setting and comparison with actual spending.

---

## 10. Loyalty and Referral Rewards Module

- Customers earn points automatically when they buy anything (rate configurable by price or product category).
- Accumulated points can be redeemed for a gift or discount after a certain period.
- Customers can see and redeem points from their own profile.
- **Referral:** Every customer has a referral code/link. If someone refers and that person buys, the referrer earns points.
- Gift catalog, point expiry, and minimum redeem limit — set by the Admin.
- Customer tiers (Silver / Gold / Platinum) — more purchases, more benefits.
- Audit log to prevent misuse of points.

---

## 11. AI Sales Assistant (AI Recommendation System)

When a customer views any product, a small popup will act like a real salesperson:

- Explains in simple language why the product is good and what its benefits are.
- Asks questions: "Are you looking to buy this?", what will you use it for, and what is your budget.
- Based on the customer's needs, suggests suitable models, comparisons, and alternatives (upgrade or budget-friendly).
- Suggests accessories (cover, charger, AppleCare) and exchange offers.
- Helps the buying decision with price, loyalty points, and resale value information.
- Tries to handle customer objections (such as "the price is too high") politely.
- The sales team can see what questions customers are asking about which product and why they did not buy.
- **Rule:** It will use only real information and prices present in the system, and will not make false or incorrect claims.

---

## 12. Dashboard and User Interface

- Clean and organized dashboard — not everything is open at once.
- Toggle / collapsible sections: open them when needed.
- **Favorites:** If a user favorites their 3–5 most-used pages, they appear at the very top of the left sidebar. Each user sets their own favorites.
- Separate dashboards by role (Sales, Warehouse, Accounts, HR).
- Dark/light mode, quick search, and mobile-friendly design.
- Bilingual support: Bengali and English.

---

## 13. Role and Permission System

- The Super Admin has all powers.
- The Super Admin can create new roles (for example: Manager, Sales, Warehouse, Technician, Accountant, HR).
- For each role, it can be set which modules they can see and which actions they can perform (View / Add / Edit / Delete / Approve / Export).
- Suppliers and shipping agents see only their own portal's data.
- Sensitive information (salary, profit-loss, purchase price) is visible only to authorized people.
- **Audit log:** Who changed what and when — everything is recorded.
- **Secure login:** Strong password and Two-Factor Authentication (2FA).

---

## 14. Additional Proposed Features

To make the system complete, we propose adding the features below:

| Feature | Benefit |
|---|---|
| Serial/IMEI and scanner support | Prevents theft/counterfeiting, accurate tracking |
| Multi-branch support | Manage multiple showrooms/warehouses together |
| Return and RMA management | Accounting for returns and sending defective products back to the supplier |
| Online shop (e-commerce) | Direct retail orders and payments from the website |
| Payment gateway | bKash, Nagad, card, bank transfer |
| SMS / Email / WhatsApp notifications | Updates on orders, service, payments, and offers |
| Customer portal / mobile app | Orders, warranty, points, and service status in one place |
| CRM and marketing | Offers, campaigns, birthday discounts |
| Supplier rating | Evaluate suppliers by delivery time, quality, and price |
| Demand forecasting | Forecast in advance which model will be needed and how many |
| Currency and landed cost | Accounting for foreign-currency purchases and the real cost |
| Data backup and security | Automatic backups, reduced risk of data loss |
| Advanced reports and export | PDF/Excel, custom reports, and scheduled reports |
| Gift card / voucher | Extra sales and customer retention |

---

## 15. Development Phases (Proposed)

1. **Phase 1 — Foundation:** Users, role-permission, dashboard, inventory.
2. **Phase 2 — Procurement:** Supplier and shipping agent portal, tracking, payments.
3. **Phase 3 — Sales:** Retail POS, customer profile, wholesale form and leads.
4. **Phase 4 — Service:** Care center, warranty, price history, depreciation, exchange.
5. **Phase 5 — Accounts and HR:** Accounting, reports, salary, performance.
6. **Phase 6 — Growth:** Loyalty, referral, AI sales assistant, online shop.
7. **Phase 7 — Testing and Go-Live:** Testing, staff training, data migration, and launch.

---

## 16. Information Needed From You Before Starting

- How many showrooms/warehouses are there, and where?
- How many staff in total, and what roles exist?
- Which software or Excel is currently used (does old data need to be migrated)?
- Do you want online retail sales, and which payment methods will be needed?
- What will be the loyalty point rate and gift rules?
- Warranty rules (how many months, what is covered) and VAT/tax settings.
- How many suppliers and shipping agents are there, and where do they ship from?

---

## Appendix: Suggested Core Entities (for vibe coding / data modeling)

These are derived from the modules above to help structure a database and app build.

- **User, Role, Permission, AuditLog**
- **Supplier, ShippingAgent, PurchaseOrder, Shipment, ShipmentItem, GoodsReceipt, Discrepancy**
- **Product, ProductModel, Device (Serial/IMEI, status, landed cost), StockLocation, StockTransfer, StockAudit**
- **WholesaleLead, Quotation, Invoice, InvoiceItem, Payment**
- **Customer, SaleOrder, TradeIn/Exchange (with inspection checklist), PriceHistory, DepreciationRecord**
- **ServiceTicket, WarrantyRecord, WarrantyClaim, SparePart**
- **Employee, Attendance, Leave, Payslip, PerformanceReview, Incentive**
- **Account (chart of accounts), JournalEntry, LedgerLine, BankAccount, Budget, TaxSetting**
- **LoyaltyAccount, PointTransaction, Reward, Referral, CustomerTier**
- **Notification (SMS/Email/WhatsApp), AISalesConversation**

### Key Status Enums

- **Procurement status:** `ordered` → `supplier_preparing` → `agent_received` → `in_transit` → `received_at_warehouse` → `in_inventory`
- **Device status:** `in_transit`, `in_stock`, `sold`, `in_service`, `returned`, `used`
- **Wholesale lead status:** `new` → `in_discussion` → `quotation_sent` → `order_confirmed` | `cancelled`
- **Service ticket status:** `received` → `diagnosis` → `waiting_for_parts` → `repair_in_progress` → `ready` → `handed_over`
- **Customer tiers:** `silver`, `gold`, `platinum`
