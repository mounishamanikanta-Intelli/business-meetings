import "server-only";
import { createClient, type RedisClientType } from "redis";

let redis: RedisClientType | null = null;

const redisUrl = process.env.REDIS_URL;

if (redisUrl) {
  redis = createClient({ url: redisUrl }) as RedisClientType;

  redis.on("error", (err) => {
    console.error("❌ Redis Client Error", err);
  });

  redis.on("connect", () => {
    console.log("✅ Redis Connected");
  });

  // Connect but don't throw — Redis is optional
  redis.connect().catch((err) => {
    console.error("❌ Redis initial connection failed:", err);
  });
}

export { redis };
