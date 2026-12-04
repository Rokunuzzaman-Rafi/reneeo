# Reneoo Nest.js Backend

High-performance NestJS backend with PostgreSQL and Drizzle ORM powering the **Reneoo Certified Refurbished Gadget Platform** and its **Admin Dashboard**.

## Tech Stack
- **Framework**: Nest.js 11+
- **Database**: PostgreSQL 16
- **ORM**: Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
- **Authentication**: JWT & Passport (`@nestjs/jwt`, `@nestjs/passport`, `bcryptjs`)
- **API Documentation**: OpenAPI / Swagger (`@nestjs/swagger`)
- **Validation**: `class-validator`, `class-transformer`
- **Security**: CORS, Throttling (`@nestjs/throttler`)

---

## Getting Started

### 1. Start PostgreSQL (Docker)
```bash
docker compose up -d
```
This spins up:
- **PostgreSQL 16** on `localhost:5432` (db: `reneoo_db`, user: `postgres`, password: `postgres`)
- **pgAdmin 4** on `http://localhost:5050` (email: `admin@reneoo.com`, password: `reneooAdmin2026!`)

### 2. Install Dependencies
```bash
cd backend
npm install
```

### 3. Generate and Push Drizzle Schema
```bash
# Push schema directly to PostgreSQL
npm run drizzle:push

# Or run Drizzle Studio UI to browse tables
npm run drizzle:studio
```

### 4. Seed Initial Data
```bash
npm run db:seed
```
Seeds:
- Admin account: `admin@reneoo.com` / `reneooAdmin2026!`
- Demo customer: `demo@reneoo.com` / `reneoo123`
- Full Reneoo catalog (iPhones, MacBooks, iPads, Watches, Audio)
- Journal blog articles
- Sample orders & pre-orders
- Sample servicing repair jobs
- Sample trade-in exchange valuations

### 5. Start Backend in Development Mode
```bash
npm run start:dev
```
- API Endpoint: `http://localhost:4000/api`
- Interactive Swagger API Docs: `http://localhost:4000/api/docs`

---

## API Endpoints Overview

| Tag | Route | Description |
|---|---|---|
| **Auth** | `POST /api/auth/login` | Login for Admin & Customers |
| **Auth** | `POST /api/auth/register` | Register new customer account |
| **Auth** | `GET /api/auth/me` | Current authenticated profile |
| **Products** | `GET /api/products` | Filter by category, brand, search, sort |
| **Products** | `POST /api/products` | Create product (Admin) |
| **Products** | `PUT /api/products/:id` | Update product (Admin) |
| **Products** | `PATCH /api/products/:id/stock` | Quick inventory adjustment (+/-) |
| **Products** | `DELETE /api/products/:id` | Remove product |
| **Orders** | `POST /api/orders` | Checkout / Pre-order placement |
| **Orders** | `GET /api/orders` | List orders with filters (Admin) |
| **Orders** | `PATCH /api/orders/:id/status` | Update order/payment status |
| **Servicing** | `POST /api/servicing` | Book lab repair / care appointment |
| **Servicing** | `GET /api/servicing` | List servicing tickets (Admin/Lab) |
| **Servicing** | `PATCH /api/servicing/:id` | Update diagnostics & tech assignment |
| **Exchange** | `POST /api/exchange` | Submit device for valuation/trade-in |
| **Exchange** | `GET /api/exchange` | Review trade-ins (Admin/Lab) |
| **Exchange** | `PATCH /api/exchange/:id` | Update condition check & payout |
| **Blog** | `GET /api/blog` | Editorial articles |
| **Blog** | `POST /api/blog` | Create article (Admin) |
| **Blog** | `PUT /api/blog/:slug` | Edit article CMS |
| **Analytics** | `GET /api/analytics/overview` | Admin KPI metrics & overview charts |
