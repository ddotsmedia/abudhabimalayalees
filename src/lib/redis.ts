import Redis from 'ioredis';

const url = process.env.REDIS_URL;
if (!url) {
  throw new Error('REDIS_URL is not set');
}

// lazyConnect + error listener: build-time page collection has no Redis and must not crash
export const redis = new Redis(url, { lazyConnect: true });
redis.on('error', () => {});
