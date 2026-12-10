import Redis from "ioredis";

let redisClient = null;
let lastErrorLog = 0;

function createRedisClient() {
  const commonOptions = {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 2000,
    retryStrategy(times) {
      if (times > 3) return null;
      return Math.min(times * 500, 2000);
    },
  };

  const client = process.env.REDIS_URL
    ? new Redis(process.env.REDIS_URL, commonOptions)
    : new Redis({
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
        ...commonOptions,
      });

  client.on("ready", () => {
    console.log("Redis connected");
  });

  client.on("error", (err) => {
    const now = Date.now();
    if (now - lastErrorLog > 30000) {
      lastErrorLog = now;
      console.warn("Redis unavailable, falling back to MongoDB:", err.message);
    }
  });

  return client;
}

export function getRedisClient() {
  if (!redisClient) {
    redisClient = createRedisClient();
  }
  return redisClient;
}
