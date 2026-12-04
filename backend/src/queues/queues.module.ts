import { DynamicModule, Global, Module, Logger } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { QueueProducerService } from './queue-producer.service';
import { OrderProcessor } from './order.processor';
import { ServicingProcessor } from './servicing.processor';
import { ExchangeProcessor } from './exchange.processor';
import { isPortReachable } from '../common/utils/socket-check.util';

@Global()
@Module({})
export class QueuesModule {
  static async register(): Promise<DynamicModule> {
    const logger = new Logger('QueuesModule');
    const redisEnabled = process.env.REDIS_ENABLED === 'true';
    const isRedisLive = redisEnabled && (await isPortReachable(6379, '127.0.0.1'));

    if (isRedisLive) {
      logger.log('⚡ Redis port 6379 reachable: Initializing BullMQ distributed queues & worker processors');
      return {
        module: QueuesModule,
        global: true,
        imports: [
          BullModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
              connection: {
                host: config.get<string>('REDIS_HOST', 'localhost'),
                port: Number(config.get<number>('REDIS_PORT', 6379)),
                password: config.get<string>('REDIS_PASSWORD', '') || undefined,
                db: Number(config.get<number>('REDIS_DB', 0)),
                maxRetriesPerRequest: null,
                enableReadyCheck: false,
              },
            }),
          }),
          BullModule.registerQueue(
            { name: 'order-queue' },
            { name: 'servicing-queue' },
            { name: 'exchange-queue' },
          ),
        ],
        providers: [
          QueueProducerService,
          OrderProcessor,
          ServicingProcessor,
          ExchangeProcessor,
        ],
        exports: [QueueProducerService, BullModule],
      };
    } else {
      logger.warn(
        'Redis is not reachable on localhost:6379. Booting BullMQ in resilient standalone mode (in-memory background dispatcher). Start Docker Redis to enable live BullMQ workers.',
      );
      return {
        module: QueuesModule,
        global: true,
        providers: [QueueProducerService],
        exports: [QueueProducerService],
      };
    }
  }
}
