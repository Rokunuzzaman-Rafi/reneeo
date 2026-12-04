import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RedisService } from '../redis/redis.service';
import { QueueProducerService } from '../queues/queue-producer.service';
import { DRIZZLE, DrizzleDB } from '../database/database.module';
import { sql } from 'drizzle-orm';

@ApiTags('System Health & Infrastructure')
@Controller('health')
export class HealthController {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly redis: RedisService,
    private readonly queueProducer: QueueProducerService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Comprehensive infrastructure health check (PostgreSQL, Redis, BullMQ)' })
  @ApiResponse({ status: 200, description: 'System health report' })
  async checkHealth() {
    // 1. PostgreSQL DB check
    let dbStatus = 'healthy';
    let dbLatencyMs = 0;
    try {
      const start = Date.now();
      await this.db.execute(sql`SELECT 1`);
      dbLatencyMs = Date.now() - start;
    } catch (e: any) {
      dbStatus = `degraded (${e.message})`;
    }


    // 2. Redis Cache check
    const redisHealth = await this.redis.isHealthy();

    // 3. BullMQ queue check
    const queueStats = await this.queueProducer.getQueueStats();

    // 4. Memory & Uptime
    const memUsage = process.memoryUsage();
    const uptimeSec = Math.floor(process.uptime());

    return {
      status: dbStatus === 'healthy' ? 'operational' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: uptimeSec,
      services: {
        database: {
          engine: 'PostgreSQL 16 (Drizzle ORM)',
          status: dbStatus,
          latencyMs: dbLatencyMs,
        },
        caching: {
          engine: 'Redis (ioredis)',
          status: redisHealth.connected ? 'healthy' : 'in-memory-fallback',
          mode: redisHealth.mode,
          cachedKeys: redisHealth.memoryItemsCount,
        },
        queues: {
          engine: 'BullMQ',
          status: queueStats.healthy ? 'active' : 'idle',
          metrics: queueStats,
        },
      },
      system: {
        nodeVersion: process.version,
        heapUsedMB: Math.round(memUsage.heapUsed / 1024 / 1024),
        heapTotalMB: Math.round(memUsage.heapTotal / 1024 / 1024),
        rssMB: Math.round(memUsage.rss / 1024 / 1024),
      },
    };
  }
}
