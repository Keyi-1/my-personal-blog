import express from "express";
import rateLimit from "express-rate-limit";
import { createSession, deleteSession, rotateCsrf, verifyCredentials } from "./service.js";
import { requireAdmin, requireCsrf, sameOrigin } from "./middleware.js";

const router = express.Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "尝试次数过多，请稍后再试" } } });
const cookieOptions = (config) => ({ httpOnly: true, secure: config.production, sameSite: "lax", path: "/", maxAge: config.sessionTtlDays * 86400000 });
router.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

router.post("/login", sameOrigin, loginLimiter, express.json({ limit: "4kb", inflate: false }), async (req, res, next) => {
  try {
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const admin = /^[a-z0-9_-]{3,32}$/.test(username) && password && password.length <= 1024 ? await verifyCredentials(username, password) : null;
    if (!admin) return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "用户名或密码错误" } });
    const session = createSession(admin.id);
    res.cookie("keyi_session", session.token, cookieOptions(req.app.locals.config));
    res.json({ authenticated: true, admin: { username: admin.username }, csrfToken: session.csrfToken });
  } catch (error) { next(error); }
});

router.get("/session", sameOrigin, (req, res) => {
  if (!req.session) return res.json({ authenticated: false });
  res.json({ authenticated: true, admin: { username: req.session.username }, csrfToken: rotateCsrf(req.session.id) });
});

router.post("/logout", requireAdmin, requireCsrf, sameOrigin, (req, res) => {
  deleteSession(req.cookies.keyi_session);
  res.clearCookie("keyi_session", { httpOnly: true, secure: req.app.locals.config.production, sameSite: "lax", path: "/" });
  res.json({ authenticated: false });
});

export default router;
