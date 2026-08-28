import { db } from "../db.js";

export function getCached(cacheKey) {
  return db.prepare("SELECT cache_key AS cacheKey, payload_json AS payloadJson, fetched_at AS fetchedAt, expires_at AS expiresAt, stale_until AS staleUntil FROM external_cache WHERE cache_key = ?").get(cacheKey) || null;
}

export function saveCached(cacheKey, payload, { fetchedAt, expiresAt, staleUntil }) {
  db.prepare(`INSERT INTO external_cache (cache_key, payload_json, fetched_at, expires_at, stale_until)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(cache_key) DO UPDATE SET payload_json=excluded.payload_json, fetched_at=excluded.fetched_at, expires_at=excluded.expires_at, stale_until=excluded.stale_until`)
    .run(cacheKey, JSON.stringify(payload), fetchedAt, expiresAt, staleUntil);
}

export function parseCached(row) {
  if (!row) return null;
  try {
    const payload = JSON.parse(row.payloadJson);
    if (!payload || !Array.isArray(payload.games) || typeof payload.fetchedAt !== "string") return null;
    return { ...payload, fetchedAt: row.fetchedAt };
  } catch { return null; }
}
