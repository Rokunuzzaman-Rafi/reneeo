import { Module } from '@nestjs/common';
import { ServicingService } from './servicing.service';
import { ServicingController } from './servicing.controller';

@Module({
  controllers: [ServicingController],
  providers: [ServicingService],
  exports: [ServicingService],
})
export class ServicingModule {}
