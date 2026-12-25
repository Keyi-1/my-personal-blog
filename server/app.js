import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import { db } from "./db.js";
import { currentSession, requireAdmin, requireCsrf, sameOrigin } from "./auth/middleware.js";
import authRoutes from "./auth/routes.js";
import contentRoutes from "./content/routes.js";
import { registerArticleMusic } from "./content/article-music.js";
import { createSteamRoutes } from "./steam/routes.js";
import { createSteamService } from "./steam/service.js";

export function createApp({ steamService = createSteamService({ config }) } = {}) {
  const app = express();
  app.locals.config = config;
  app.set("trust proxy", config.trustProxy);
  app.use(helmet({ contentSecurityPolicy: {
    useDefaults: false,
    reportOnly: config.cspMode === "report-only",
    directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], scriptSrcAttr: ["'none'"],
      styleSrc: ["'self'"], styleSrcAttr: ["'unsafe-inline'"],
      imgSrc: ["'self'", "https:", "data:", "blob:"], fontSrc: ["'self'"],
      mediaSrc: ["'self'", "https:"],
      connectSrc: ["'self'"], frameSrc: ["https://www.youtube-nocookie.com", "https://i.y.qq.com/n2/m/outchain/player/", "https://player.bilibili.com/player.html"],
      objectSrc: ["'none'"], baseUri: ["'none'"], frameAncestors: ["'none'"],
      formAction: ["'self'"], reportUri: ["/api/csp-report"]
    }
  }, strictTransportSecurity: config.production ? undefined : false }));
  app.post("/api/csp-report",
    rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }),
    express.json({ type: "application/csp-report", limit: "8kb", inflate: false }),
    (req, res) => {
      const directive = req.body?.["csp-report"]?.["effective-directive"];
      if (typeof directive === "string" && /^[a-z-]{1,40}$/.test(directive)) {
        console.info(`[csp] ${config.cspMode} ${directive}`);
      }
      res.status(204).end();
    });
  app.use(cookieParser());
  app.use("/api", currentSession);
  app.use("/api/auth", authRoutes);
  app.use("/api/steam", createSteamRoutes(steamService));
  registerArticleMusic(app);
  app.use("/api", express.json({ limit: "8mb", inflate: false }));
  app.use("/api", contentRoutes);
  app.get("/api/health", (_req, res) => res.json({ ok: true, database: db.open ? "ok" : "unavailable", steamConfigured: Boolean(config.steamApiKey) }));
  app.get("/api/admin/ping", requireAdmin, requireCsrf, sameOrigin, (_req, res) => res.json({ ok: true }));
  app.use("/api", (_req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "接口不存在" } }));
  app.use(express.static(config.publicDir, {
    extensions: ["html"],
    setHeaders(res, file) {
      if (/\.(?:webp|png|jpe?g|svg|woff2?)$/i.test(file)) {
        res.setHeader("Cache-Control", "public, max-age=86400");
      }
    }
  }));
  app.get("*", (_req, res, next) => res.sendFile("index.html", { root: config.publicDir }, next));
  app.use((error, _req, res, _next) => {
    const status = [400, 413, 415].includes(error.status) ? error.status : 500;
    const messages = { 400: "请求格式不正确", 413: "请求内容过大", 415: "请求编码或格式不受支持", 500: "服务暂时不可用" };
    if (status === 500) console.error("[server] request failed");
    res.status(status).json({ error: { code: status === 500 ? "INTERNAL_ERROR" : "INVALID_REQUEST", message: messages[status] } });
  });
  return app;
}

export default createApp;
