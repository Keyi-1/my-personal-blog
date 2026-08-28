import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { config } from "./config.js";
import { db } from "./db.js";
import { currentSession, requireAdmin, requireCsrf, sameOrigin } from "./auth/middleware.js";
import authRoutes from "./auth/routes.js";
import contentRoutes from "./content/routes.js";
import { createSteamRoutes } from "./steam/routes.js";
import { createSteamService } from "./steam/service.js";

export function createApp({ steamService = createSteamService({ config }) } = {}) {
  const app = express();
  app.locals.config = config;
  app.set("trust proxy", config.trustProxy);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.json({ limit: "8mb" }));
  app.use(cookieParser());
  app.use(currentSession);
  app.use("/api/auth", authRoutes);
  app.use("/api/steam", createSteamRoutes(steamService));
  app.use("/api", contentRoutes);
  app.get("/api/health", (_req, res) => res.json({ ok: true, database: db.open ? "ok" : "unavailable", steamConfigured: Boolean(config.steamApiKey) }));
  app.get("/api/admin/ping", requireAdmin, requireCsrf, sameOrigin, (_req, res) => res.json({ ok: true }));
  app.use(express.static(config.publicDir, { extensions: ["html"] }));
  app.get("*", (req, res, next) => req.path.startsWith("/api/") ? res.status(404).json({ error: { code: "NOT_FOUND", message: "接口不存在" } }) : res.sendFile("index.html", { root: config.publicDir }, next));
  app.use((error, _req, res, _next) => { console.error(error?.message || error); res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "服务暂时不可用" } }); });
  return app;
}

export default createApp;
