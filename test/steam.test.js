import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { fetchGameArt } from "../server/steam/client.js";

test("Steam artwork keeps hashed paths and batches multiple games without a Web API key", async () => {
  const hash = "2c7a564c618bbfb933436be119f0f8cb040bae4b";
  const covers = await fetchGameArt({ appids: [3548580, 10, 20], fetchImpl: async url => {
    assert.equal(url.searchParams.has("key"), false);
    assert.deepEqual(JSON.parse(url.searchParams.get("input_json")).ids.map(g => g.appid), [3548580,10,20]);
    return Response.json({ response: { store_items: [
      { appid: 3548580, assets: { header: hash + "/header.jpg", main_capsule: hash + "/capsule_616x353.jpg" } },
      { appid: 10, assets: { header: "header.jpg" } },
      { appid: 20, assets: { header: "../bad.jpg" } }
    ] } });
  }});
  assert.equal(covers.size, 2);
  assert.ok(covers.get(3548580).image.endsWith("/3548580/" + hash + "/header.jpg"));
  assert.ok(covers.get(3548580).imageFallback.endsWith("/" + hash + "/capsule_616x353.jpg"));
  assert.ok(covers.get(10).image.endsWith("/10/header.jpg"));
});

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const gameCode = app.slice(app.indexOf("function renderGames("), app.indexOf("function getWeeklyStatus("));
function panel(fetch) {
  const list = {}, status = {}, art = {
    dataset: {}, isConnected: true, querySelector() { return this.image; },
    replaceChildren(image) { this.image = image; }
  };
  const images = [];
  class Image {
    set src(url) {
      images.push(url);
      queueMicrotask(() => url.endsWith("ok.jpg") ? this.onload() : this.onerror());
    }
    removeAttribute() {}
  }
  const load = runInNewContext(gameCode + "\nloadSteamGames", {
    fetch, AbortSignal, Image, setTimeout, clearTimeout, console: { warn() {} },
    $: selector => selector === "#games-list" ? list : status,
    $$: () => list.innerHTML?.includes("game-art") ? [art] : [],
    escapeHtml: String, defaultGames: []
  });
  return { load, status, list, images, art };
}

test("failed requests retry on reopening and an empty list ends the loading state", async () => {
  let count = 0;
  const p = panel(async () => ++count === 1 ? new Response(null, { status: 503 }) : Response.json({ games: [] }));
  await Promise.all([p.load(), p.load()]);
  assert.equal(count, 1);
  assert.match(p.status.textContent, /暂时无法加载/);
  await p.load();
  assert.equal(count, 2);
  assert.equal(p.status.textContent, "");
  assert.match(p.list.innerHTML, /没有可公开/);
});

test("the browser uses the backup URL before requesting fresh cover metadata", async () => {
  const p = panel(async () => Response.json({ games: [{ appid: 10, name: "Test", image: "bad.jpg", imageFallback: "ok.jpg" }] }));
  await p.load();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(p.images, ["bad.jpg", "ok.jpg"]);
  assert.ok(p.art.image);
  await p.load();
  assert.equal(p.images.length, 2);
});

test("reopening retries only missing artwork and preserves a successful list", async () => {
  let lists = 0, covers = 0;
  const p = panel(async path => {
    if (path === "/api/steam/recent") {
      lists++;
      return Response.json({ games: [{ appid: 10, name: "Test", image: "bad.jpg" }] });
    }
    return Response.json({ image: ++covers === 1 ? "bad.jpg" : "ok.jpg" });
  });
  await p.load();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(p.art.image, undefined);
  await p.load();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(p.art.image);
  assert.equal(lists, 1);
  assert.equal(covers, 2);
});
