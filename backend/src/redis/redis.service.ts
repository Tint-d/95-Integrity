import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @Inject('REDIS_CLIENT') private redisClient: Redis,
  ) {}

  async get<T>(key: string): Promise<T | undefined> {
    return this.cacheManager.get<T>(key);
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    await this.cacheManager.set(key, value, ttl);
  }

  async del(key: string): Promise<void> {
    await this.cacheManager.del(key);
  }

  async reset(): Promise<void> {
    // Clear all keys by pattern (cache-manager v7 doesn't have reset)
    const keys = await this.redisClient.keys('*');
    if (keys.length > 0) {
      await this.redisClient.del(...keys);
    }
  }

  // Pub/Sub methods
  async publish(channel: string, message: any): Promise<number> {
    return this.redisClient.publish(channel, JSON.stringify(message));
  }

  async subscribe(channel: string, callback: (message: any) => void): Promise<void> {
    const subscriber = this.redisClient.duplicate();
    await subscriber.subscribe(channel);
    subscriber.on('message', (ch, msg) => {
      if (ch === channel) {
        callback(JSON.parse(msg));
      }
    });
  }

  // Pattern-based subscription
  async psubscribe(
    pattern: string,
    callback: (message: any, channel: string) => void,
  ): Promise<void> {
    const subscriber = this.redisClient.duplicate();
    await subscriber.psubscribe(pattern);
    subscriber.on('pmessage', (pattern, channel, message) => {
      callback(JSON.parse(message), channel);
    });
  }
}
