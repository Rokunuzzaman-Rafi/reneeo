import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { isPortReachable } from '../common/utils/socket-check.util';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private isConnected = false;
  private inMemoryFallback = new Map<string, { value: string; expiresAt: number | null }>();

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const enabled = this.config.get<string>('REDIS_ENABLED', 'true') === 'true';
    if (!enabled) {
      this.logger.log('Redis caching is disabled in configuration. Using in-memory fallback.');
      return;
    }

    const host = this.config.get<string>('REDIS_HOST', 'localhost');
    const port = Number(this.config.get<number>('REDIS_PORT', 6379));
    const password = this.config.get<string>('REDIS_PASSWORD', '');
    const db = Number(this.config.get<number>('REDIS_DB', 0));

    // Test reachability first to avoid unhandled ECONNREFUSED loops if Redis isn't running
    const reachable = await isPortReachable(port, host === 'localhost' ? '127.0.0.1' : host);
    if (!reachable) {
      this.logger.warn(
        `Redis server is not running at ${host}:${port}. Using in-memory caching fallback. (Start Docker / Redis to enable full distributed cache).`,
      );
      this.isConnected = false;
      return;
    }

    try {
      this.client = new Redis({
        host,
        port,
        password: password || undefined,
        db,
        maxRetriesPerRequest: 1,
        connectTimeout: 1000,
        enableOfflineQueue: false,
        lazyConnect: true,
        retryStrategy: () => null,
      });

      this.client.on('error', () => {
        this.isConnected = false;
      });

      this.client.on('close', () => {
        this.isConnected = false;
      });

      await this.client.connect();
      const ping = await this.client.ping();
      if (ping === 'PONG') {
        this.isConnected = true;
        this.logger.log(`⚡ Connected to Redis at ${host}:${port} (DB: ${db})`);
      } else {
        throw new Error('Non-PONG ping response');
      }
    } catch (err: any) {
      this.logger.warn(`Redis server at ${host}:${port} not available (${err.message}). Using in-memory fallback.`);
      try {
        this.client?.disconnect();
      } catch {}
      this.client = null;
      this.isConnected = false;
    }
  }


  async onModuleDestroy() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch (e) {
        // ignore on exit
      }
    }
  }

  /**
   * Get parsed JSON value from cache
   */
  async get<T>(key: string): Promise<T | null> {
    if (this.isConnected && this.client) {
      try {
        const data = await this.client.get(key);
        if (!data) return null;
        return JSON.parse(data) as T;
      } catch (err: any) {
        this.logger.debug(`Redis get failed for ${key}: ${err.message}. Checking fallback.`);
      }
    }

    // In-memory fallback
    const item = this.inMemoryFallback.get(key);
    if (!item) return null;
    if (item.expiresAt !== null && Date.now() > item.expiresAt) {
      this.inMemoryFallback.delete(key);
      return null;
    }
    try {
      return JSON.parse(item.value) as T;
    } catch {
      return null;
    }
  }

  /**
   * Set key with optional TTL in seconds
   */
  async set(key: string, value: any, ttlSeconds: number = 300): Promise<void> {
    const serialized = JSON.stringify(value);

    if (this.isConnected && this.client) {
      try {
        if (ttlSeconds > 0) {
          await this.client.set(key, serialized, 'EX', ttlSeconds);
        } else {
          await this.client.set(key, serialized);
        }
        return;
      } catch (err: any) {
        this.logger.debug(`Redis set failed for ${key}: ${err.message}. Storing in fallback.`);
      }
    }

    // In-memory fallback
    const expiresAt = ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null;
    this.inMemoryFallback.set(key, { value: serialized, expiresAt });
  }

  /**
   * Delete key from cache
   */
  async del(key: string): Promise<void> {
    if (this.isConnected && this.client) {
      try {
        await this.client.del(key);
      } catch (err: any) {
        this.logger.debug(`Redis del failed for ${key}: ${err.message}`);
      }
    }
    this.inMemoryFallback.delete(key);
  }

  /**
   * Invalidate keys matching a pattern (e.g. 'products:*')
   */
  async delByPattern(pattern: string): Promise<void> {
    if (this.isConnected && this.client) {
      try {
        const keys = await this.client.keys(pattern);
        if (keys.length > 0) {
          await this.client.del(...keys);
        }
      } catch (err: any) {
        this.logger.debug(`Redis delByPattern failed for ${pattern}: ${err.message}`);
      }
    }

    // In-memory pattern removal
    const regex = new RegExp(`^${pattern.replace(/\*/g, '.*')}$`);
    for (const k of this.inMemoryFallback.keys()) {
      if (regex.test(k)) {
        this.inMemoryFallback.delete(k);
      }
    }
  }

  /**
   * Flush entire cache
   */
  async reset(): Promise<void> {
    if (this.isConnected && this.client) {
      try {
        await this.client.flushdb();
      } catch (err: any) {
        this.logger.debug(`Redis reset failed: ${err.message}`);
      }
    }
    this.inMemoryFallback.clear();
  }

  /**
   * Health status check
   */
  async isHealthy(): Promise<{ connected: boolean; mode: 'redis' | 'memory'; memoryItemsCount: number }> {
    let pingOk = false;
    if (this.isConnected && this.client) {
      try {
        const res = await this.client.ping();
        pingOk = res === 'PONG';
      } catch {
        pingOk = false;
      }
    }

    return {
      connected: pingOk,
      mode: pingOk ? 'redis' : 'memory',
      memoryItemsCount: this.inMemoryFallback.size,
    };
  }
}
