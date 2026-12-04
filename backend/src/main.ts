import * as dotenv from 'dotenv';
dotenv.config({ path: 'backend/.env' });
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { json, urlencoded } from 'express';
import * as express from 'express';
import * as path from 'path';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const logger = new Logger('ReneooBootstrap');
  const app = await NestFactory.create(AppModule);
  app.use(json({ limit: '15mb' }));
  app.use(urlencoded({ extended: true, limit: '15mb' }));

  // Static uploads directory serving
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  const port = process.env.PORT || 4000;
  const apiPrefix = process.env.API_PREFIX || 'api';

  // Global prefix
  app.setGlobalPrefix(apiPrefix);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Global interceptors & filters
  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // CORS
  const isProd = process.env.NODE_ENV === 'production';
  const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:3001,http://localhost:3002,http://localhost:3003,http://localhost:5173,http://localhost:5174')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      // Allow server-to-server / curl / mobile requests with no Origin header
      if (!origin) return callback(null, true);
      if (corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (!isProd && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`), false);
    },
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  // Swagger OpenAPI Documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Reneoo API')
    .setDescription(
      'Enterprise REST API documentation for Reneoo certified refurbished gadget platform, powered by PostgreSQL, Drizzle ORM, Redis Caching, and BullMQ queues.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('System Health & Infrastructure', 'Database, Redis Cache, BullMQ Queues and Uptime')
    .addTag('Auth', 'Authentication, JWT Tokens & Registration')
    .addTag('Products', 'Inventory Catalog, Grades, Variants & Pricing (Redis Cached)')
    .addTag('Orders', 'Checkout, Pre-orders & Delivery Tracking (BullMQ Async Jobs)')
    .addTag('Servicing & Repairs', 'Reneoo Care Lab Diagnostics & Repair Bookings (BullMQ Queue)')
    .addTag('Exchange & Sell', 'Device Trade-in Valuation & Payout Desk (BullMQ Queue)')
    .addTag('Inventory & Serial/IMEI Tracking', 'Hardware Serial/IMEI Tracking, Multi-Location Warehouses, Stock Transfers & Audits')
    .addTag('Procurement & Supply Chain', 'Supplier Portal, C&F Agents, Purchase Orders, Landed Cost Shipments & Goods Receipt')
    .addTag('Wholesale & B2B CRM', 'Inbound B2B Inquiries, Sales Pipeline, Price Tiers, Quotations & Corporate Dues')
    .addTag('Servicing & Longevity Lab', 'Care Center 6-Stage Repair Pipeline, Spare Parts Inventory, Warranty Validation & Longevity Defect Analytics')
    .addTag('Double-Entry Accounting & Financial Reports', 'Chart of Accounts, Bank Accounts, Balanced Journal Entries, 1-Click P&L, Balance Sheet, Trial Balance & Bangladesh NBR VAT')
    .addTag('HR, Payroll & Staff Management', 'Staff Profiles, Biometric Attendance, Leaves, Automated Commission Payroll & Promotion Benchmarks')
    .addTag('Loyalty, Depreciation & AI Sales Assistant', 'Tiered Rewards (Silver/Gold/Platinum), Friend Referrals, Hardware Resale Depreciation Predictor & Interactive AI Sales Guidance')
    .addTag('Blog & Journal CMS', 'Editorial Articles & Lab Notes CMS')
    .addTag('Admin Analytics & Metrics', 'KPI Metrics, Revenue & Sales Stats (Redis Cached)')
    .addTag('Users', 'Customer Accounts & Addresses')
    .build();

  if (!isProd || process.env.ENABLE_SWAGGER === 'true') {
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(`${apiPrefix}/docs`, app, document, {
      customSiteTitle: 'Reneoo API Documentation',
    });
  }

  await app.listen(port);
  logger.log(`🚀 Reneoo Backend running at: http://localhost:${port}/${apiPrefix}`);
  logger.log(`📖 Swagger API Docs available at: http://localhost:${port}/${apiPrefix}/docs`);
  logger.log(`⚡ Redis Caching & BullMQ queues initialized`);
}

bootstrap();

