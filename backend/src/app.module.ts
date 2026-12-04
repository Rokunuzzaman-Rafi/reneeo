import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { QueuesModule } from './queues/queues.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { OrdersModule } from './orders/orders.module';
import { ServicingModule } from './servicing/servicing.module';
import { ExchangeModule } from './exchange/exchange.module';
import { BlogModule } from './blog/blog.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { UsersModule } from './users/users.module';
import { InventoryModule } from './inventory/inventory.module';
import { ProcurementModule } from './procurement/procurement.module';
import { WholesaleModule } from './wholesale/wholesale.module';
import { AccountingModule } from './accounting/accounting.module';
import { HRModule } from './hr/hr.module';
import { GrowthModule } from './growth/growth.module';
import { RetailModule } from './retail/retail.module';
import { RbacModule } from './rbac/rbac.module';
import { RmaModule } from './rma/rma.module';
import { PaymentsModule } from './payments/payments.module';
import { NotificationsModule } from './notifications/notifications.module';
import { MarketingModule } from './marketing/marketing.module';
import { SettingsModule } from './settings/settings.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['backend/.env', '.env'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    DatabaseModule,
    RedisModule,
    QueuesModule.register(),
    HealthModule,

    AuthModule,
    ProductsModule,
    OrdersModule,
    ServicingModule,
    ExchangeModule,
    BlogModule,
    AnalyticsModule,
    UsersModule,
    InventoryModule,
    ProcurementModule,
    WholesaleModule,
    AccountingModule,
    HRModule,
    GrowthModule,
    RetailModule,
    RbacModule,
    RmaModule,
    PaymentsModule,
    NotificationsModule,
    MarketingModule,
    SettingsModule,
  ],
})
export class AppModule {}

