import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import argon2 from "argon2";
import Database from "better-sqlite3";
import sharp from "sharp";

const directory = await fs.mkdtemp(path.join(os.tmpdir(), "keyi-test-"));
Object.assign(process.env, {
  DATABASE_PATH: path.join(directory, "source.sqlite"), NODE_ENV: "production",
  CSP_MODE: "report-only", TRUST_PROXY: "0", STEAM_API_KEY: ""
});
const { createApp } = await import("../server/app.js");
const { config } = await import("../server/config.js");
const { db } = await import("../server/db.js");

async function listen() {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}

test("report-only and strict CSP, public data and guarded content operations", async () => {
  const origin = await listen();
  const request = (route, { method = "GET", headers = {}, body } = {}) => fetch(`${origin}${route}`, {
    method, headers: { ...(body && { "Content-Type": "application/json" }), ...headers },
    body: body && JSON.stringify(body)
  });
  const page = await request("/");
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-security-policy-report-only"), /script-src 'self';script-src-attr 'none'/);
  assert.equal(page.headers.get("content-security-policy"), null);
  assert.match(await page.text(), /vendor\/web\/purify\.min\.js/);
  assert.match((await request("/vendor/web/purify.min.js")).headers.get("content-type"), /javascript/);
  assert.equal((await request("/API/missing")).status, 404);
  assert.equal((await request("/api/posts")).status, 200);
  assert.equal((await request("/api/room/album")).status, 200);
  assert.equal((await request("/api/auth/session", { headers: { Cookie: "keyi_session=j:%7B%7D" } })).status, 200);
  assert.equal((await request("/api/auth/session", { headers: { "Sec-Fetch-Site": "cross-site" } })).status, 403);
  assert.equal((await request("/api/admin/posts")).status, 401);
  assert.equal((await request("/api/room/album", { method: "POST", body: {} })).status, 401);

  const password = "throwaway-test-fixture";
  const stamp = new Date().toISOString();
  db.prepare("INSERT INTO admins (username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)")
    .run("test-admin", await argon2.hash(password), stamp, stamp);
  const loginBody = { username: "test-admin", password };
  assert.equal((await request("/api/auth/login", { method: "POST", headers: { Origin: "https://example.invalid" }, body: loginBody })).status, 403);
  const login = await request("/api/auth/login", { method: "POST", headers: { Origin: origin }, body: loginBody });
  assert.equal(login.status, 200);
  assert.equal(login.headers.get("cache-control"), "no-store");
  const cookie = login.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
  const session = await login.json();
  const headers = { Origin: origin, Cookie: cookie.split(";")[0], "X-CSRF-Token": session.csrfToken };
  const write = (route, body, method = "POST", override = {}) => request(`/api${route}`, { method, body, headers: { ...headers, ...override } });

  const task = { text: "回归任务", dueDate: "2026-12-01" };
  assert.equal((await write("/todos", task, "POST", { "X-CSRF-Token": "" })).status, 403);
  assert.equal((await write("/todos", task, "POST", { Origin: "https://example.invalid" })).status, 403);
  assert.equal((await write("/todos", { ...task, dueDate: "2026-02-30" })).status, 400);
  assert.equal((await write("/todos", task)).status, 201);
  const draft = await write("/posts", { title: "回归草稿", body: "# 草稿", excerpt: "", status: "draft" });
  assert.equal(draft.status, 201);
  const draftId = (await draft.json()).post.id;
  assert.equal((await request(`/api/posts/${draftId}`)).status, 404);
  assert.equal((await write("/admin/posts", undefined, "GET")).status, 200);
  assert.equal((await write("/room/recommendations/books", { version: 1, titles: ["回归书单"] }, "PUT")).status, 200);
  assert.equal((await write("/room/recommendations/books", { version: 1, titles: ["旧版本"] }, "PUT")).status, 409);
  assert.equal((await write("/weather/settings", { label: "无效地点", latitude: 100, longitude: 114 }, "PUT")).status, 400);
  assert.equal((await write("/weather/settings", { label: "示例地点", latitude: 22.341, longitude: 114.188 }, "PUT")).status, 200);
  assert.deepEqual(await (await write("/weather/settings", undefined, "GET")).json(), { location: "示例地点" });

  const createImage = (width, height) => sharp({ create: { width, height, channels: 3, background: "#a96" } });
  const original = await createImage(2000, 20).jpeg().withExif({ IFD0: { Artist: "TEST-ONLY-METADATA" } }).toBuffer();
  assert.ok((await sharp(original).metadata()).exif);
  const url = (buffer) => `data:image/jpeg;base64,${buffer.toString("base64")}`;
  assert.equal((await write("/room/album", { image: url(Buffer.from("invalid")) })).status, 400);
  assert.equal((await write("/room/album", { image: url(await createImage(8200, 2).jpeg().toBuffer()) })).status, 400);
  assert.equal((await write("/room/album", { image: url(Buffer.alloc(5 * 1024 * 1024 + 1)) })).status, 400);
  const upload = await write("/room/album", { image: url(original), caption: "相册回归" });
  assert.equal(upload.status, 201);
  const photoId = (await upload.json()).photo.id;
  const oldPhoto = db.prepare("INSERT INTO room_album_photos (caption, mime_type, image) VALUES (?, ?, ?)")
    .run("旧照片", "image/jpeg", original).lastInsertRowid;
  for (const id of [photoId, oldPhoto]) {
    const view = await request(`/api/room/album/${id}`);
    assert.equal(view.headers.get("content-type"), "image/webp");
    const photo = await sharp(Buffer.from(await view.arrayBuffer())).metadata();
    assert.equal(photo.width, 1800);
    assert.equal(photo.exif, undefined);
    assert.equal(photo.xmp, undefined);
    assert.equal(photo.icc, undefined);
  }

  for (let i = 0; i < 9; i++) {
    const denied = await request("/api/auth/login", { method: "POST", body: { username: "test-admin", password: "incorrect" } });
    assert.equal(denied.status, 401);
  }
  assert.equal((await request("/api/auth/login", { method: "POST", body: loginBody })).status, 429);

  config.cspMode = "enforce";
  config.trustProxy = "loopback";
  const proxyTarget = await listen();
  const secure = await fetch(proxyTarget);
  assert.match(secure.headers.get("content-security-policy"), /script-src-attr 'none'/);
  assert.equal(secure.headers.get("content-security-policy-report-only"), null);
  const forwarded = await fetch(`${proxyTarget}/api/admin/ping`, { headers: {
    ...headers, Origin: proxyTarget.replace(/^http:/, "https:"), "X-Forwarded-Proto": "https"
  } });
  assert.equal(forwarded.status, 200);
});

test("content snapshots and live SQLite backups round-trip", async () => {
  const exported = path.join(directory, "site-export.json");
  const restored = path.join(directory, "restored.sqlite");
  const run = (script, args, databasePath = process.env.DATABASE_PATH) => {
    const result = spawnSync(process.execPath, [script, ...args], {
      encoding: "utf8", env: { ...process.env, DATABASE_PATH: databasePath }
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  run("scripts/export-content.js", [exported]);
  const payload = JSON.parse(await fs.readFile(exported, "utf8"));
  assert.deepEqual(Object.keys(payload).sort(), ["album", "exportedAt", "posts", "roomRecommendations", "schemaVersion", "todos", "weather"].sort());
  assert.equal(payload.posts.length, 1);
  assert.equal(payload.todos.length, 1);
  assert.equal(payload.album.length, 2);
  assert.equal(payload.weather.label, "示例地点");
  const importRun = (flag) => JSON.parse(run("scripts/import-local-content.js", [exported, flag], restored));
  assert.equal(importRun("--dry-run").imported, false);
  assert.equal(importRun("--apply").imported, true);
  assert.equal(importRun("--apply").alreadyImported, true);
  const check = new Database(restored, { readonly: true });
  assert.equal(check.prepare("SELECT COUNT(*) AS count FROM admins").get().count, 0);
  assert.equal(check.prepare("SELECT COUNT(*) AS count FROM sessions").get().count, 0);
  assert.equal(check.prepare("SELECT COUNT(*) AS count FROM room_album_photos WHERE normalized=1").get().count, 2);
  assert.equal(check.prepare("SELECT label FROM weather_settings").get().label, "示例地点");
  assert.deepEqual(JSON.parse(check.prepare("SELECT titles_json FROM room_recommendations WHERE kind='books'").get().titles_json), ["回归书单"]);
  check.close();

  const v1 = path.join(directory, "legacy-export.json");
  await fs.writeFile(v1, JSON.stringify({ schemaVersion: 1, posts: payload.posts, todos: payload.todos }));
  assert.equal(JSON.parse(run("scripts/import-local-content.js", [v1, "--apply"], path.join(directory, "legacy.sqlite"))).imported, true);

  const backupDir = path.join(directory, "database-backups");
  run("scripts/backup-sqlite.js", [backupDir]);
  const [backup] = await fs.readdir(backupDir);
  assert.match(backup, /^site-.*\.sqlite$/);
  assert.equal((await fs.readdir(backupDir)).length, 1);
  const databaseBackup = new Database(path.join(backupDir, backup), { readonly: true });
  assert.equal(databaseBackup.pragma("quick_check", { simple: true }), "ok");
  assert.equal(databaseBackup.prepare("SELECT COUNT(*) AS count FROM admins").get().count, 1);
  databaseBackup.close();

  const disposablePassword = "fixture-only-not-a-real-password";
  const created = spawnSync(process.execPath, ["scripts/create-admin.js", "--username", "fixture-admin"], {
    input: `${disposablePassword}\n`, encoding: "utf8", env: { ...process.env, DATABASE_PATH: restored }
  });
  assert.equal(created.status, 0, created.stderr);
  assert.ok(!created.stdout.includes(disposablePassword));
});

after(async () => {
  db.close();
  // Remove only the directory created by this test process.
  const relative = path.relative(os.tmpdir(), directory);
  if (relative.startsWith("keyi-test-") && !relative.includes(path.sep)) {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
