import { getRedisClient } from "../config/redis.js";

export const CACHE_TTL = {
  WORKSPACE_LIST: 60,
  WORKSPACE_DETAIL: 120,
  WORKSPACE_DASHBOARD: 60,
  TASKS: 60,
  ACTIVITIES: 45,
  COMMENTS: 60,
};

async function ensureConnected() {
  const client = getRedisClient();
  if (client.status === "ready") return client;
  if (client.status === "wait") {
    try {
      await client.connect();
      return client.status === "ready" ? client : null;
    } catch {
      return null;
    }
  }
  return null;
}

export async function getCache(key) {
  try {
    const client = await ensureConnected();
    if (!client) return null;
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function setCache(key, value, ttlSeconds = 60) {
  try {
    const client = await ensureConnected();
    if (!client) return false;
    await client.set(key, JSON.stringify(value), "EX", ttlSeconds);
    return true;
  } catch {
    return false;
  }
}

export async function delCache(...keys) {
  const flat = keys.flat().filter(Boolean);
  if (flat.length === 0) return;
  try {
    const client = await ensureConnected();
    if (!client) return;
    await client.del(...flat);
  } catch {
    // Graceful fallback when Redis is unavailable
  }
}

export async function delCacheByPattern(pattern) {
  try {
    const client = await ensureConnected();
    if (!client) return;

    let cursor = "0";
    do {
      const [nextCursor, keys] = await client.scan(cursor, "MATCH", pattern, "COUNT", 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        await client.del(...keys);
      }
    } while (cursor !== "0");
  } catch {
    // Graceful fallback when Redis is unavailable
  }
}

export async function invalidateWorkspaceCache(workspaceId, userIds = []) {
  const wsId = workspaceId?.toString();
  if (!wsId) return;

  await Promise.all([
    delCache(`ws:detail:${wsId}`, `ws:dashboard:${wsId}`, `ws:comments:${wsId}`),
    delCacheByPattern(`ws:tasks:${wsId}:*`),
    delCacheByPattern(`ws:activities:${wsId}:*`),
    userIds.length > 0
      ? Promise.all(
          [...new Set(userIds.map((u) => u?.toString()).filter(Boolean))].map((uid) =>
            delCacheByPattern(`ws:list:${uid}:*`)
          )
        )
      : delCacheByPattern("ws:list:*"),
  ]);
}
