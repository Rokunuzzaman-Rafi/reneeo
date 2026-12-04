import { Module } from '@nestjs/common';
import { RmaService } from './rma.service';
import { RmaController } from './rma.controller';
import { AccountingModule } from '../accounting/accounting.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [AccountingModule, RedisModule],
  controllers: [RmaController],
  providers: [RmaService],
  exports: [RmaService],
})
export class RmaModule {}
