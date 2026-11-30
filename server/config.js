import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config();

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 3000);
const sessionTtlDays = Number(process.env.SESSION_TTL_DAYS || 7);
const steamId = process.env.STEAM_ID || "76561199761105916";
const steamRecentCount = Number(process.env.STEAM_RECENT_COUNT || 3);
const steamRequestTimeoutMs = Number(process.env.STEAM_REQUEST_TIMEOUT_MS || 4000);
const steamCacheTtlSeconds = Number(process.env.STEAM_CACHE_TTL_SECONDS || 900);
const steamStaleTtlSeconds = Number(process.env.STEAM_STALE_TTL_SECONDS || 86400);
const production = process.env.NODE_ENV === "production";
const cspMode = process.env.CSP_MODE || (production ? "enforce" : "report-only");
const trustProxy = process.env.TRUST_PROXY === "1" ? "loopback" : false;

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT 必须是有效端口");
if (!["report-only", "enforce"].includes(cspMode)) throw new Error("CSP_MODE 必须是 report-only 或 enforce");
if (![undefined, "0", "1"].includes(process.env.TRUST_PROXY)) throw new Error("TRUST_PROXY 必须是 0 或 1");
if (!Number.isFinite(sessionTtlDays) || sessionTtlDays < 1 || sessionTtlDays > 30) throw new Error("SESSION_TTL_DAYS 必须在 1 到 30 之间");
if (!/^\d{17}$/.test(steamId)) throw new Error("STEAM_ID 必须是 17 位十进制 Steam ID");
if (!Number.isInteger(steamRecentCount) || steamRecentCount < 1 || steamRecentCount > 10) throw new Error("STEAM_RECENT_COUNT 必须在 1 到 10 之间");
if (!Number.isInteger(steamRequestTimeoutMs) || steamRequestTimeoutMs < 1000 || steamRequestTimeoutMs > 10000) throw new Error("STEAM_REQUEST_TIMEOUT_MS 必须在 1000 到 10000 之间");
if (!Number.isInteger(steamCacheTtlSeconds) || steamCacheTtlSeconds < 1) throw new Error("STEAM_CACHE_TTL_SECONDS 必须是正整数");
if (!Number.isInteger(steamStaleTtlSeconds) || steamStaleTtlSeconds < steamCacheTtlSeconds) throw new Error("STEAM_STALE_TTL_SECONDS 必须不小于缓存 TTL");

export const config = {
  rootDir,
  publicDir: path.join(rootDir, "public"),
  databasePath: path.resolve(rootDir, process.env.DATABASE_PATH || "./data/site.db"),
  port,
  sessionTtlDays,
  production,
  cspMode,
  trustProxy,
  steamApiKey: process.env.STEAM_API_KEY || "",
  steamId,
  steamRecentCount,
  steamRequestTimeoutMs,
  steamCacheTtlSeconds,
  steamStaleTtlSeconds
};
