import crypto from "node:crypto";
import argon2 from "argon2";
import { db } from "../db.js";
import { config } from "../config.js";

const hashToken = (value) => crypto.createHash("sha256").update(value).digest("hex");
const validToken = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
const now = () => new Date();

export async function verifyCredentials(username, password) {
  const admin = db.prepare("SELECT * FROM admins WHERE username = ?").get(username);
  if (!admin || !(await argon2.verify(admin.password_hash, password))) return null;
  return { id: admin.id, username: admin.username };
}

export function createSession(adminId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const csrfToken = crypto.randomBytes(32).toString("base64url");
  const created = now();
  const expires = new Date(created.getTime() + config.sessionTtlDays * 86400000);
  db.prepare("INSERT INTO sessions (admin_id, token_hash, csrf_hash, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(adminId, hashToken(token), hashToken(csrfToken), created.toISOString(), created.toISOString(), expires.toISOString());
  return { token, csrfToken, expires };
}

export function getSession(token) {
  if (!validToken(token)) return null;
  const session = db.prepare("SELECT s.*, a.username FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ?").get(hashToken(token));
  if (!session || new Date(session.expires_at) <= now()) {
    if (session) db.prepare("DELETE FROM sessions WHERE id = ?").run(session.id);
    return null;
  }
  const current = now().toISOString();
  db.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ?").run(current, session.id);
  return session;
}

export const csrfMatches = (session, token) => Boolean(/^[a-f0-9]{64}$/.test(session?.csrf_hash) && validToken(token) &&
  crypto.timingSafeEqual(Buffer.from(hashToken(token), "hex"), Buffer.from(session.csrf_hash, "hex")));
export function rotateCsrf(sessionId) {
  const csrfToken = crypto.randomBytes(32).toString("base64url");
  db.prepare("UPDATE sessions SET csrf_hash = ? WHERE id = ?").run(hashToken(csrfToken), sessionId);
  return csrfToken;
}
export const deleteSession = (token) => token && db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
export const cleanExpiredSessions = () => db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now().toISOString());
