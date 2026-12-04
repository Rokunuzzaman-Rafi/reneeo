import { Module } from '@nestjs/common';
import { RetailService } from './retail.service';
import { RetailController } from './retail.controller';
import { AccountingModule } from '../accounting/accounting.module';
import { GrowthModule } from '../growth/growth.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [AccountingModule, GrowthModule, RedisModule],
  controllers: [RetailController],
  providers: [RetailService],
  exports: [RetailService],
})
export class RetailModule {}
