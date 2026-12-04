# Reneoo Admin Operations Console

Sleek, real-time administrative console built for managing the **Reneoo Certified Refurbished Gadget Platform** storefront and operations.

## Features
- **📊 Executive Dashboard**: High-level KPIs, total revenue volume, active pre-orders, and lab diagnostics metrics.
- **📱 Inventory & Products**: Real-time stock control (`+` / `-`), pricing, grades, and storefront badge management.
- **📦 Orders & Pre-orders**: Lifecycle progression (`Pre-order` → `Processing` → `Packed` → `Shipped` → `Delivered`), deposit tracking, and customer address inspection.
- **🛠️ Reneoo Care Repair Desk**: Lab diagnostic ticketing, technician assignment, issue breakdown, and repair progress.
- **🔄 Trade-in & Device Exchange**: Inspection checklist verification, valuation adjustment, and bKash / Nagad payout approval.
- **📰 Editorial Journal CMS**: Publish and manage technical guides, battery health advice, and lab notes.
- **🟢 Dual Mode Connectivity**:
  - Connects to the NestJS backend API (`http://localhost:4000/api`) with full persistence.
  - Also features an interactive mock fallback so it works out of the box even before Docker / PostgreSQL is started.

---

## Running the Admin Dashboard

```bash
cd admin
npm run dev
```

The admin console will open on:
👉 **`http://localhost:3001`**

To connect with the live backend, make sure the NestJS server is running:
```bash
cd backend
npm run start:dev
```
Backend API will be running on:
👉 **`http://localhost:4000/api`**
Swagger API Documentation:
👉 **`http://localhost:4000/api/docs`**
