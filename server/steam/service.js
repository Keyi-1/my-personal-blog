import { fetchRecentlyPlayedGames, fetchGameArt, fetchStoreCover, SteamUpstreamError } from "./client.js";
import { getCached, parseCached, saveCached } from "./repository.js";

const MAX_NAME_LENGTH = 160;
const inFlight = new Map();
const failedUntil = new Map();

function validMinutes(value) {
  return Number.isFinite(value) && Number.isInteger(value) && value >= 0 ? value : null;
}

export function normalizeGame(game) {
  const appid = Number(game?.appid);
  if (!Number.isSafeInteger(appid) || appid < 1) return null;
  const name = typeof game?.name === "string" ? game.name.trim().slice(0, MAX_NAME_LENGTH) : "";
  if (!name) return null;
  const playtime2WeeksMinutes = validMinutes(game.playtime_2weeks);
  const playtimeForeverMinutes = validMinutes(game.playtime_forever);
  return {
    appid,
    name,
    detail: playtime2WeeksMinutes === null ? "最近玩过" : `${Math.round(playtime2WeeksMinutes / 60 * 10) / 10} 小时 / 近两周`,
    image: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`,
    playtime2WeeksMinutes,
    playtimeForeverMinutes
  };
}

function cacheKey(config) { return `steam:recent:${config.steamId}:${config.steamRecentCount}`; }
function toError(error) { return error instanceof SteamUpstreamError ? error : new SteamUpstreamError("upstream", "Steam 请求失败"); }

export function createSteamService({ config, fetchImpl, repository = { getCached, saveCached, parseCached }, logger = console } = {}) {
  repository = { getCached, saveCached, parseCached, ...repository };
  const key = cacheKey(config);
  async function refresh() {
    if (failedUntil.get(key) > Date.now()) throw new SteamUpstreamError("backoff", "Steam 刷新退避中");
    try {
      let result;
      try { result = await fetchRecentlyPlayedGames({ apiKey: config.steamApiKey, steamId: config.steamId, count: config.steamRecentCount, timeoutMs: config.steamRequestTimeoutMs, fetchImpl }); }
      catch (error) {
        const first = toError(error);
        if (first.retryable) {
          await new Promise((resolve) => setTimeout(resolve, 100));
          result = await fetchRecentlyPlayedGames({ apiKey: config.steamApiKey, steamId: config.steamId, count: config.steamRecentCount, timeoutMs: config.steamRequestTimeoutMs, fetchImpl });
        } else throw first;
      }
      const recent = result.games.map(normalizeGame).filter(Boolean).slice(0, config.steamRecentCount);
      const covers = await fetchGameArt({
        appids: recent.map(game => game.appid), timeoutMs: config.steamRequestTimeoutMs, fetchImpl
      }).catch(() => new Map());
      const games = await Promise.all(recent.map(async (game) => {
        if (covers.has(game.appid)) return { ...game, ...covers.get(game.appid) };
        try {
          const storeImage = await fetchStoreCover({ appid: game.appid, timeoutMs: config.steamRequestTimeoutMs, fetchImpl });
          return { ...game, imageFallback: game.image, image: storeImage };
        } catch {
          return game;
        }
      }));
      const fetchedAt = new Date().toISOString();
      const payload = { games, fetchedAt, stale: false };
      const now = Date.now();
      repository.saveCached(key, payload, { fetchedAt, expiresAt: new Date(now + config.steamCacheTtlSeconds * 1000).toISOString(), staleUntil: new Date(now + config.steamStaleTtlSeconds * 1000).toISOString() });
      failedUntil.delete(key);
      return payload;
    } catch (error) {
      const safeError = toError(error);
      failedUntil.set(key, Date.now() + (safeError.code === "credentials" ? 60_000 : 10_000));
      logger.warn?.(`[steam] refresh failed code=${safeError.code} status=${safeError.status || "-"}`);
      throw safeError;
    }
  }
  return {
    timeoutMs: config.steamRequestTimeoutMs,
    async getRecent() {
      const now = Date.now();
      const row = repository.getCached(key);
      const parsed = repository.parseCached(row);
      if (parsed && row.expiresAt && Date.parse(row.expiresAt) > now) return { ...parsed, stale: false, cache: "fresh" };
      if (!inFlight.has(key)) inFlight.set(key, refresh().finally(() => inFlight.delete(key)));
      try { return { ...(await inFlight.get(key)), cache: "refresh" }; }
      catch (error) {
        if (parsed && row.staleUntil && Date.parse(row.staleUntil) > now) return { ...parsed, stale: true, cache: "stale" };
        throw error;
      }
    }
  };
}

export { cacheKey };
