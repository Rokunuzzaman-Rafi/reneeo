import { Module } from '@nestjs/common';
import { HRService } from './hr.service';
import { HRController } from './hr.controller';
import { AccountingModule } from '../accounting/accounting.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [AccountingModule, RedisModule],
  controllers: [HRController],
  providers: [HRService],
  exports: [HRService],
})
export class HRModule {}
