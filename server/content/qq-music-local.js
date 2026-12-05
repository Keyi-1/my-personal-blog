import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { config } from "../config.js";
import { requireAdmin, requireCsrf, sameOrigin } from "../auth/middleware.js";

const origin = "http://127.0.0.1:3217";
const keyPath = path.join(config.rootDir, "data", "qq-music-local", "local-key");
const streamRoute = "/api/article-song/stream";
const streams = new Map();
const streamTtl = 10 * 60_000;
const streamLimit = 512;

async function requestLocal(route, { method = "GET", signal } = {}) {
  const key = await readFile(keyPath);
  if (key.length !== 32) throw new Error("Invalid local QQ Music service key");
  const proof = createHmac("sha256", key).update("keyi-qq-music-bridge-v1").digest("hex");
  const response = await fetch(origin + route, {
    method, headers: { "X-Keyi-QQ-Bridge": proof, ...(method === "POST" && { Origin: origin }) },
    signal, redirect: "error"
  });
  if (!response.ok) return null;
  return response.json();
}

export async function resolveLocalQQ(mid, signal) {
  try {
    const data = await requestLocal("/playback/" + encodeURIComponent(mid), {
      signal: AbortSignal.any([signal, AbortSignal.timeout(6500)])
    });
    if (data?.status !== "ready" && data?.status !== "preview") return null;
    const url = new URL(data.url);
    if (url.protocol !== "https:" || url.port || url.username || url.password || !url.hostname.endsWith(".qq.com")) return null;
    const id = randomUUID();
    if (streams.size >= streamLimit) streams.delete(streams.keys().next().value);
    streams.set(id, { url: url.href, expires: Date.now() + streamTtl });
    return { status: data.status, url: `${streamRoute}/${id}`, source: "qq-session" };
  } catch {
    return null;
  }
}

async function serveQQStream(req, res) {
  res.set("Cache-Control", "no-store");
  const id = req.params.id;
  const stream = streams.get(id);
  if (!stream || stream.expires <= Date.now()) {
    streams.delete(id);
    return res.sendStatus(404);
  }
  const range = req.get("Range");
  if (range && !/^bytes=(?:\d{1,12}-\d{0,12}|-\d{1,12})$/.test(range)) return res.sendStatus(416);
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, 8000);
  res.once("close", abort);
  try {
    const upstream = await fetch(stream.url, {
      method: req.method, headers: range ? { Range: range } : {},
      signal: controller.signal, redirect: "error"
    });
    clearTimeout(timer);
    if (![200, 206, 416].includes(upstream.status)) {
      await upstream.body?.cancel();
      return res.sendStatus(502);
    }
    for (const name of ["accept-ranges", "content-length", "content-range"]) {
      const value = upstream.headers.get(name);
      if (value) res.set(name, value);
    }
    res.set("Content-Type", "audio/mpeg").status(upstream.status);
    if (!upstream.body) return res.end();
    await pipeline(Readable.fromWeb(upstream.body), res);
  } catch {
    if (!res.headersSent && !res.destroyed) res.sendStatus(502);
  } finally {
    clearTimeout(timer);
    res.off("close", abort);
  }
}

function qqAdminStatus(route, method) {
  return async (_req, res) => {
    try {
      const data = await requestLocal(route, { method, signal: AbortSignal.timeout(method === "POST" ? 20_000 : 2000) });
      const { state, image } = data || {};
      const states = ["idle", "checking", "waiting", "scanned", "connected", "expired", "error"];
      if (!states.includes(state)) return res.json({ state: "offline" });
      const scanInProgress = state === "waiting" || state === "scanned";
      if (scanInProgress && typeof image === "string" && image.length < 200_000 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(image)) {
        return res.json({ state, image });
      }
      return res.json({ state });
    } catch {
      return res.json({ state: "offline" });
    }
  };
}

export function registerLocalQQAdmin(app) {
  app.get(streamRoute + "/:id", serveQQStream);
  app.get("/api/admin/qq-music", requireAdmin, sameOrigin, qqAdminStatus("/status", "GET"));
  app.post("/api/admin/qq-music/scan", requireAdmin, requireCsrf, sameOrigin, qqAdminStatus("/scan", "POST"));
}
