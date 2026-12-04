import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { CourierGatewaysService } from './courier-gateways.service';
import { AccountingModule } from '../accounting/accounting.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [AccountingModule, RedisModule],
  controllers: [OrdersController],
  providers: [OrdersService, CourierGatewaysService],
  exports: [OrdersService, CourierGatewaysService],
})
export class OrdersModule {}
