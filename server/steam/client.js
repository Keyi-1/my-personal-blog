const STEAM_ORIGIN = "https://api.steampowered.com";
const STEAM_PATH = "/IPlayerService/GetRecentlyPlayedGames/v1/";
const MAX_RESPONSE_BYTES = 1024 * 1024;
const STORE_ORIGIN = "https://store.steampowered.com";

export class SteamUpstreamError extends Error {
  constructor(code, message, { status = null, retryable = false } = {}) {
    super(message);
    this.name = "SteamUpstreamError";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

function classifyStatus(status) {
  if (status === 401 || status === 403) return ["credentials", false];
  if (status === 429) return ["rate_limited", false];
  if (status >= 500) return ["upstream", true];
  return ["upstream", false];
}

export async function fetchRecentlyPlayedGames({ apiKey, steamId, count, timeoutMs, fetchImpl = globalThis.fetch }) {
  if (!apiKey) throw new SteamUpstreamError("credentials", "Steam 未配置");
  const url = new URL(STEAM_PATH, STEAM_ORIGIN);
  url.search = new URLSearchParams({ key: apiKey, steamid: steamId, count: String(count), format: "json" });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    let response;
    try {
      response = await fetchImpl(url, { method: "GET", headers: { Accept: "application/json" }, signal: controller.signal });
    } catch (error) {
      if (error?.name === "AbortError") throw new SteamUpstreamError("timeout", "Steam 请求超时", { retryable: false });
      throw new SteamUpstreamError("upstream", "Steam 网络请求失败", { retryable: true });
    }
    if (!response.ok) {
      const [code, retryable] = classifyStatus(response.status);
      throw new SteamUpstreamError(code, `Steam 返回 ${response.status}`, { status: response.status, retryable });
    }
    const contentType = response.headers?.get?.("content-type") || "";
    if (contentType && !contentType.toLowerCase().includes("json")) throw new SteamUpstreamError("invalid_response", "Steam 返回格式不正确");
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > MAX_RESPONSE_BYTES) throw new SteamUpstreamError("invalid_response", "Steam 返回过大");
    let payload;
    try { payload = JSON.parse(text); } catch { throw new SteamUpstreamError("invalid_response", "Steam 返回不是有效 JSON"); }
    if (!payload || typeof payload.response !== "object" || payload.response === null || (payload.response.games !== undefined && !Array.isArray(payload.response.games))) {
      throw new SteamUpstreamError("invalid_response", "Steam 返回结构不正确");
    }
    return { games: payload.response.games || [], durationMs: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

// Newer games have a content hash in each artwork path. Ask for the whole
// batch on the same Steam API host that supplies the play history.
export async function fetchGameArt({ appids, timeoutMs = 4000, fetchImpl = globalThis.fetch }) {
  const covers = new Map();
  if (!appids.length) return covers;
  const url = new URL("/IStoreBrowseService/GetItems/v1/", STEAM_ORIGIN);
  url.searchParams.set("input_json", JSON.stringify({
    ids: appids.map(appid => ({ appid })),
    context: { language: "english", country_code: "US" },
    data_request: { include_assets: true }
  }));
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json" } });
  if (!response.ok) throw new SteamUpstreamError("upstream", "Steam 封面查询失败");
  const text = await response.text();
  if (Buffer.byteLength(text) > MAX_RESPONSE_BYTES) throw new SteamUpstreamError("invalid_response", "Steam 返回过大");
  for (const item of JSON.parse(text)?.response?.store_items || []) {
    const appid = Number(item?.appid);
    if (!appids.includes(appid)) continue;
    const assets = item.assets || {};
    const files = [assets.header, assets.main_capsule].filter(file =>
      typeof file === "string" && /^(?:[a-f0-9]{40}\/)?[a-z0-9_-]+\.(?:jpg|png|webp)$/i.test(file));
    if (!files.length) continue;
    const base = `/store_item_assets/steam/apps/${appid}/`;
    covers.set(appid, {
      image: "https://shared.akamai.steamstatic.com" + base + files[0],
      imageFallback: "https://shared.fastly.steamstatic.com" + base + (files[1] || files[0])
    });
  }
  return covers;
}

export async function fetchStoreCover({ appid, timeoutMs = 4000, fetchImpl = globalThis.fetch }) {
  if (!Number.isSafeInteger(appid) || appid < 1) throw new SteamUpstreamError("invalid_response", "Steam AppID 不正确");
  const url = new URL("/api/appdetails", STORE_ORIGIN);
  url.search = new URLSearchParams({ appids: String(appid), l: "english" });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response;
    try { response = await fetchImpl(url, { method: "GET", headers: { Accept: "application/json" }, signal: controller.signal }); }
    catch (error) { throw new SteamUpstreamError(error?.name === "AbortError" ? "timeout" : "upstream", "Steam 商店请求失败"); }
    if (!response.ok) throw new SteamUpstreamError("upstream", `Steam 商店返回 ${response.status}`, { status: response.status });
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > MAX_RESPONSE_BYTES) throw new SteamUpstreamError("invalid_response", "Steam 商店返回过大");
    let payload;
    try { payload = JSON.parse(text); } catch { throw new SteamUpstreamError("invalid_response", "Steam 商店返回不是有效 JSON"); }
    const image = payload?.[String(appid)]?.data?.header_image;
    if (typeof image !== "string") throw new SteamUpstreamError("invalid_response", "Steam 商店没有封面");
    const imageUrl = new URL(image);
    if (imageUrl.protocol !== "https:" || !["store.steampowered.com", "shared.cloudflare.steamstatic.com", "shared.akamai.steamstatic.com", "shared.fastly.steamstatic.com", "shared.steamstatic.com", "store.fastly.steamstatic.com", "shared.cdn.queniuqe.com"].includes(imageUrl.hostname)) throw new SteamUpstreamError("invalid_response", "Steam 封面地址不受信任");
    return imageUrl.toString();
  } finally { clearTimeout(timer); }
}
