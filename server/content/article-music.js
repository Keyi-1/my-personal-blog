import rateLimit from "express-rate-limit";
import express from "express";
import { db } from "../db.js";
import { requireAdmin, requireCsrf, sameOrigin } from "../auth/middleware.js";
import { registerLocalQQAdmin, resolveLocalQQ } from "./qq-music-local.js";

const qqHosts = new Set(["y.qq.com", "i.y.qq.com", "i2.y.qq.com", "c.y.qq.com", "c6.y.qq.com"]);
const neteaseHosts = new Set(["music.163.com", "y.music.163.com", "163cn.tv"]);
const unavailable = { status: "unavailable" };
const serviceError = { status: "service-error" };

function parseShare(value) {
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.port || url.username || url.password) return null;
    const provider = qqHosts.has(url.hostname) ? "qq"
      : neteaseHosts.has(url.hostname) ? "netease"
      : url.hostname === "music.apple.com" ? "apple" : null;
    if (!provider) return null;
    url.protocol = "https:";
    if (provider === "apple") {
      const id = url.pathname.match(/^\/(?:[a-z]{2}\/)?song\/(?:[^/]+\/)?(\d{1,16})\/?$/i)?.[1]
        || (/^\/(?:[a-z]{2}\/)?album\//i.test(url.pathname) && url.searchParams.get("i"));
      if (!/^\d{1,16}$/.test(id || "")) return null;
      return { provider, url, id, country: url.pathname.match(/^\/([a-z]{2})\//i)?.[1]?.toUpperCase() || "US" };
    }
    const page = url.hash.startsWith("#/song") ? new URL(url.hash.slice(1), url.origin) : url;
    if (provider === "qq") {
      const fragment = new URLSearchParams(url.hash.slice(1));
      const legacyMid = fragment.get("type") === "song" ? fragment.get("mid") : null;
      const mid = page.searchParams.get("songmid") || legacyMid || page.pathname.match(/\/(?:songDetail|song)\/([a-z0-9]+)(?:\.html)?\/?$/i)?.[1];
      const id = page.searchParams.get("songid") || page.searchParams.get("id");
      if (/^[A-Za-z0-9]{12,20}$/.test(mid || "")) return { provider, url, mid };
      if (/^\d{1,14}$/.test(id || "") && !/playlist|album/i.test(page.pathname)) return { provider, url, id };
    } else {
      const id = page.searchParams.get("id") || page.pathname.match(/\/song\/(\d+)\/?$/)?.[1];
      if (/^\d{1,16}$/.test(id || "") && /(?:^|\/)song(?:\/|$)/.test(page.pathname)) return { provider, url, id };
    }
    return { provider, url };
  } catch {
    return null;
  }
}

async function expandShare(share, signal) {
  for (let count = 0; count < 4; count += 1) {
    if (share.id || share.mid) return share;
    const response = await fetch(share.url, { signal, redirect: "manual" });
    await response.body?.cancel();
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) return null;
    const next = parseShare(new URL(location, share.url));
    if (!next || next.provider !== share.provider) return null;
    share = next;
  }
  return null;
}

function mediaUrl(value, base, allowedHost) {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    if (["https:", "http:"].includes(url.protocol) && !url.port && !url.username && !url.password && allowedHost(url.hostname)) {
      url.protocol = "https:";
      return url.href;
    }
  } catch { /* Reject malformed provider responses. */ }
  return null;
}

async function qqRequest(parts, signal) {
  const response = await fetch("https://u.y.qq.com/cgi-bin/musicu.fcg", {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: "https://y.qq.com/" },
    body: JSON.stringify({ comm: { ct: 24, cv: 0, uin: "0" }, ...parts }),
    signal,
    redirect: "error"
  });
  if (!response.ok) throw new Error("QQ Music request failed");
  return response.json();
}

const qqDetail = (param) => ({ module: "music.pf_song_detail_svr", method: "get_song_detail_yqq", param });
const neteaseMediaHost = (host) => host.endsWith(".music.126.net") || host.endsWith(".music.127.net");

function qqSongInfo(detail) {
  const albumMid = detail?.album?.mid;
  return {
    title: detail?.name,
    artist: detail?.singer?.map((artist) => artist.name).join(" / "),
    duration: detail?.interval,
    cover: /^[A-Za-z0-9]{12,20}$/.test(albumMid || "") ? "https://y.gtimg.cn/music/photo_new/T002R300x300M000" + albumMid + ".jpg" : undefined,
    qqSongId: detail?.id
  };
}

function neteaseSongInfo(detail) {
  return {
    title: detail?.name,
    artist: detail?.artists?.map((artist) => artist.name).join(" / "),
    duration: detail?.duration / 1000 || undefined,
    cover: mediaUrl(detail?.album?.picUrl, undefined, neteaseMediaHost) || undefined
  };
}

async function fetchJson(url, signal, headers) {
  const response = await fetch(url, { signal, headers, redirect: "error" });
  if (!response.ok) throw new Error("Song information request failed");
  return response.json();
}

function neteaseDetail(id, signal) {
  return fetchJson("https://music.163.com/api/song/detail/?ids=[" + id + "]", signal)
    .then((data) => data.songs?.[0]);
}

async function qqLyrics(mid, signal) {
  const query = new URLSearchParams({ songmid: mid, format: "json", outCharset: "utf-8" });
  const data = await fetchJson("https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?" + query, signal, { Referer: "https://y.qq.com/" });
  if (data.code !== 0 || typeof data.lyric !== "string" || data.lyric.length > 32_000) return "";
  return Buffer.from(data.lyric, "base64").toString("utf8");
}

async function resolveApple({ id, country }, signal) {
  const data = await fetchJson("https://itunes.apple.com/lookup?" + new URLSearchParams({ id, country }), signal);
  const detail = data.results?.find((song) => String(song.trackId) === id && song.kind === "song");
  if (!detail) return unavailable;
  const cover = mediaUrl(detail.artworkUrl100, undefined, (host) => host.endsWith(".mzstatic.com"));
  const url = mediaUrl(detail.previewUrl, undefined, (host) => host === "audio-ssl.itunes.apple.com");
  return {
    title: detail.trackName,
    artist: detail.artistName,
    cover: cover?.replace(/\/100x100bb\.jpg$/, "/300x300bb.jpg"),
    status: url ? "preview" : "unavailable",
    ...(url && { url })
  };
}

async function resolveSongInfo(track, signal) {
  if (track.provider === "apple") {
    const { title, artist, cover } = await resolveApple(track, signal);
    return { title, artist, cover };
  }
  if (track.provider === "qq") {
    const detailRequest = qqRequest({ detail: qqDetail(track.mid ? { song_mid: track.mid } : { song_id: Number(track.id) }) }, signal)
      .then((response) => response.detail?.data?.track_info);
    const lyricsRequest = track.mid
      ? qqLyrics(track.mid, signal)
      : detailRequest.then((detail) => /^[A-Za-z0-9]{12,20}$/.test(detail?.mid || "") ? qqLyrics(detail.mid, signal) : "");
    const [detail, lyrics] = await Promise.allSettled([detailRequest, lyricsRequest]);
    if (detail.status === "rejected" && lyrics.status === "rejected") throw detail.reason;
    return { ...qqSongInfo(detail.value), lyrics: lyrics.value?.slice(0, 12_000) };
  }

  const lyricsRequest = fetchJson("https://music.163.com/api/song/lyric?" + new URLSearchParams({ id: track.id, lv: "1", kv: "0", tv: "0" }), signal)
    .then((data) => typeof data.lrc?.lyric === "string" ? data.lrc.lyric : "");
  const [detail, lyrics] = await Promise.allSettled([neteaseDetail(track.id, signal), lyricsRequest]);
  if (detail.status === "rejected" && lyrics.status === "rejected") throw detail.reason;
  return { ...neteaseSongInfo(detail.value), lyrics: lyrics.value?.slice(0, 12_000) };
}

async function resolveQQ({ mid, id }, signal) {
  let detail;
  if (!mid) {
    const response = await qqRequest({ detail: qqDetail({ song_id: Number(id) }) }, signal);
    detail = response.detail?.data?.track_info;
    mid = detail?.mid;
    if (!/^[A-Za-z0-9]{12,20}$/.test(mid || "")) return unavailable;
  }
  const local = await resolveLocalQQ(mid, signal);
  if (local) {
    if (!detail) {
      detail = await qqRequest({ detail: qqDetail({ song_mid: mid }) }, signal)
        .then((response) => response.detail?.data?.track_info)
        .catch(() => null);
    }
    return { ...qqSongInfo(detail), ...local };
  }
  const response = await qqRequest({
    detail: qqDetail({ song_mid: mid }),
    audio: {
      module: "vkey.GetVkeyServer", method: "CgiGetVkey",
      param: { guid: "0", songmid: [mid], songtype: [0], uin: "0", loginflag: 1, platform: "20" }
    }
  }, signal);
  detail = response.detail?.data?.track_info || detail;
  const metadata = qqSongInfo(detail);
  if (response.code !== 0 || !response.audio?.data) return { ...metadata, ...serviceError };
  const { sip, midurlinfo } = response.audio.data;
  const entry = midurlinfo?.[0];
  for (const [status, path] of [["ready", entry?.purl], ["preview", entry?.opi30surl || entry?.tryurl]]) {
    const roots = sip?.length ? sip : [undefined];
    for (const root of roots) {
      const url = mediaUrl(path, root, (host) => host.endsWith(".qq.com"));
      if (url) return { ...metadata, status, url };
    }
  }
  return { ...metadata, status: "qq-unavailable" };
}

async function resolveNetease({ id }, signal) {
  const endpoint = new URL(`https://music.163.com/song/media/outer/url?id=${id}.mp3`);
  const detailRequest = neteaseDetail(id, signal).catch(() => null);
  const response = await fetch(endpoint, { signal, redirect: "manual" });
  await response.body?.cancel();
  const detail = await detailRequest;
  const metadata = neteaseSongInfo(detail);
  const url = mediaUrl(response.headers.get("location"), endpoint, neteaseMediaHost);
  if (response.status >= 500 || response.status === 429) return { ...metadata, ...serviceError };
  return url ? { ...metadata, status: "ready", url } : { ...metadata, ...unavailable };
}

export function registerArticleMusic(app) {
  registerLocalQQAdmin(app);
  const list = db.prepare("SELECT id, source, title, artist, video_id AS videoId, position FROM music_room_tracks ORDER BY position DESC, id DESC");
  const tracks = () => list.all().map(({ position, ...track }) => track);
  const guard = [requireAdmin, requireCsrf, sameOrigin, express.json({ limit: "8kb", inflate: false })];
  app.get("/api/music-room", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ tracks: tracks() });
  });
  const setPosition = db.prepare("UPDATE music_room_tracks SET position = ? WHERE id = ?");
  const move = db.transaction(({ id, source, direction }) => {
    const rows = list.all();
    const index = rows.findIndex(row => row.id === id && row.source === source);
    if (index < 0) return false;
    const other = rows[index + (direction === "up" ? -1 : 1)];
    if (other) {
      setPosition.run(other.position, id);
      setPosition.run(rows[index].position, other.id);
    }
    return true;
  });
  const missing = res => res.status(404).json({ error: { code: "TRACK_NOT_FOUND", message: "歌曲已移除，请刷新歌单。" } });
  app.patch("/api/admin/music-room", guard, (req, res) => {
    const { direction } = req.body || {};
    if (direction === "newest") db.prepare("UPDATE music_room_tracks SET position = id").run();
    else if (!["up", "down"].includes(direction)) return res.status(400).json({ error: { code: "INVALID_ORDER", message: "排序方式无效。" } });
    else if (!move(req.body)) return missing(res);
    res.json({ tracks: tracks() });
  });
  app.delete("/api/admin/music-room/:id", guard, (req, res) => {
    const id = Number(req.params.id);
    const source = req.body?.source;
    if (!Number.isSafeInteger(id) || typeof source !== "string" ||
        !db.prepare("DELETE FROM music_room_tracks WHERE id = ? AND source = ?").run(id, source).changes) return missing(res);
    res.json({ tracks: tracks() });
  });
  app.post("/api/admin/music-room", guard, (req, res) => {
    const { source, title, artist = "", videoId = "" } = req.body || {};
    const invalid = message => res.status(400).json({ error: { code: "INVALID_TRACK", message } });
    if (typeof title !== "string" || !title.trim() || title.length > 120 ||
        typeof artist !== "string" || artist.length > 120) return invalid("请填写歌名，歌名和歌手各限 120 字。");
    if (typeof videoId !== "string" || (videoId && !/^[\w-]{11}$/.test(videoId))) return invalid("请检查 YouTube 视频 ID。");
    if (typeof source !== "string" || source.length > 2048 || !/^https:\/\//i.test(source) || !URL.canParse(source)) {
      return invalid("请填写单曲分享链接或 HTTPS 音频直链。");
    }
    const url = new URL(source);
    if (url.username || url.password || url.href.length > 2048) return invalid("请检查歌曲链接。");
    const share = parseShare(url.href);
    const id = share?.mid || share?.id;
    const key = id ? `${share.provider}:${id}` : url.href;
    const duplicate = () => res.status(409).json({ error: { code: "DUPLICATE_TRACK", message: "这首歌已经在歌单里了。" } });
    const track = { source: url.href, title: title.trim(), artist: artist.trim(), videoId };
    const result = db.prepare(`INSERT INTO music_room_tracks (id, track_key, source, title, artist, video_id, position)
      SELECT MAX(0, COALESCE(MAX(id), 0)) + 1, @key, @source, @title, @artist, @videoId,
             MAX(0, COALESCE(MAX(position), 0)) + 1 FROM music_room_tracks WHERE true
      ON CONFLICT(track_key) DO NOTHING`).run({ key, ...track });
    if (!result.changes) return duplicate();
    res.status(201).json({ track: { id: result.lastInsertRowid, ...track }, tracks: tracks() });
  });
  app.get("/api/article-song-info", rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: true, legacyHeaders: false }), async (req, res) => {
    const input = req.query.url;
    const share = typeof input === "string" && input.length <= 2048 && parseShare(input);
    if (!share) return res.status(400).json(unavailable);
    try {
      const signal = AbortSignal.timeout(6500);
      const track = await expandShare(share, signal);
      if (!track) return res.status(404).json(unavailable);
      const info = await resolveSongInfo(track, signal);
      if (info.title || info.cover || info.lyrics) res.set("Cache-Control", "public, max-age=300");
      return res.json(info);
    } catch {
      return res.status(502).json(serviceError);
    }
  });
  app.get("/api/article-song", rateLimit({ windowMs: 60_000, limit: 40, standardHeaders: true, legacyHeaders: false }), async (req, res) => {
    res.set("Cache-Control", "no-store");
    const input = req.query.url;
    const share = typeof input === "string" && input.length <= 2048 && parseShare(input);
    if (!share) return res.status(400).json(unavailable);
    try {
      const signal = AbortSignal.timeout(12_000);
      const track = await expandShare(share, signal);
      if (!track) return res.json(unavailable);
      if (track.provider === "apple") return res.json(await resolveApple(track, signal));
      return res.json(await (track.provider === "qq" ? resolveQQ(track, signal) : resolveNetease(track, signal)));
    } catch {
      return res.json(serviceError);
    }
  });
}
