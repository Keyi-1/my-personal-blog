import { getSession, csrfMatches } from "./service.js";

export function currentSession(req, _res, next) {
  req.session = getSession(req.cookies.keyi_session);
  next();
}

export function requireAdmin(req, res, next) {
  res.set("Cache-Control", "no-store");
  if (!req.session) return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "请先登录" } });
  next();
}

export function requireCsrf(req, res, next) {
  if (!csrfMatches(req.session, req.get("X-CSRF-Token"))) return res.status(403).json({ error: { code: "CSRF_INVALID", message: "请求校验失败" } });
  next();
}

export function sameOrigin(req, res, next) {
  const origin = req.get("Origin");
  if ((origin && origin !== `${req.protocol}://${req.get("host")}`) || req.get("Sec-Fetch-Site") === "cross-site") return res.status(403).json({ error: { code: "ORIGIN_INVALID", message: "请求来源不受信任" } });
  next();
}
