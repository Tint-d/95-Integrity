import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import Redis from 'ioredis';
import { RedisService } from './redis.service';

@Global()
@Module({
  imports: [
    CacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const redis = new Redis({
          host: configService.get<string>('redis.host'),
          port: configService.get<number>('redis.port'),
          password: configService.get<string>('redis.password'),
          db: configService.get<number>('redis.db'),
        });

        return {
          store: {
            get: async (key: string) => {
              const value = await redis.get(key);
              return value ? JSON.parse(value) : undefined;
            },
            set: async (key: string, value: any, ttl?: number) => {
              const serialized = JSON.stringify(value);
              if (ttl) {
                await redis.setex(key, ttl, serialized);
              } else {
                await redis.set(key, serialized);
              }
            },
            del: async (key: string) => {
              await redis.del(key);
            },
            reset: async () => {
              await redis.flushdb();
            },
          },
          ttl: configService.get<number>('redis.ttl'),
        };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: (configService: ConfigService) => {
        return new Redis({
          host: configService.get<string>('redis.host'),
          port: configService.get<number>('redis.port'),
          password: configService.get<string>('redis.password'),
          db: configService.get<number>('redis.db'),
        });
      },
      inject: [ConfigService],
    },
    RedisService,
  ],
  exports: [CacheModule, 'REDIS_CLIENT', RedisService],
})
export class RedisModule {}
