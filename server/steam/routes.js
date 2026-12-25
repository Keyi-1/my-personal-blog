import express from "express";
import rateLimit from "express-rate-limit";
import { fetchGameArt, fetchStoreCover } from "./client.js";

const errorResponse = {
  credentials: [503, "STEAM_UNAVAILABLE"],
  timeout: [504, "STEAM_UNAVAILABLE"],
  invalid_response: [502, "STEAM_UNAVAILABLE"],
  upstream: [502, "STEAM_UNAVAILABLE"],
  rate_limited: [502, "STEAM_UNAVAILABLE"],
  backoff: [502, "STEAM_UNAVAILABLE"]
};

export function createSteamRoutes(service, { fetchImpl } = {}) {
  const router = express.Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: "draft-7", legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "请求过于频繁，请稍后再试" } } }));
  router.get("/recent", async (req, res) => {
    if (Object.keys(req.query).length) return res.status(400).json({ error: { code: "UNSUPPORTED_QUERY", message: "此接口不接受查询参数" } });
    try {
      const result = await service.getRecent();
      res.set("Cache-Control", result.stale ? "no-store" : "public, max-age=300, stale-while-revalidate=600");
      if (result.stale) res.set("Warning", '110 - "Response is stale"');
      return res.json({ games: result.games, fetchedAt: result.fetchedAt, stale: Boolean(result.stale) });
    } catch (error) {
      const [status, code] = errorResponse[error.code] || [502, "STEAM_UNAVAILABLE"];
      return res.status(status).set("Cache-Control", "no-store").json({ error: { code, message: "Steam 游戏数据暂时不可用" } });
    }
  });
  router.get("/image/:appid", async (req, res) => {
    const appid = Number(req.params.appid);
    if (!Number.isSafeInteger(appid) || appid < 1) return res.status(400).json({ error: { code: "INVALID_APPID", message: "AppID 不正确" } });
    try {
      const options = { timeoutMs: service.timeoutMs || 4000, fetchImpl };
      const covers = await fetchGameArt({ appids: [appid], ...options }).catch(() => new Map());
      const art = covers.get(appid) || { image: await fetchStoreCover({ appid, ...options }) };
      return res.set("Cache-Control", "public, max-age=3600").json(art);
    } catch {
      return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND", message: "封面暂不可用" } });
    }
  });
  return router;
}

export default createSteamRoutes;
