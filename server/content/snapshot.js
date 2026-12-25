import crypto from "node:crypto";
import { db } from "../db.js";
import { restoreSummerSong } from "./summer-song.js";
import { albumDetails, cleanPhoto, decodePhoto } from "./album-image.js";
import { validatePost, validateTodo, validateRoomTitles, validateWeatherSettings, validationError } from "./validation.js";

const kinds = ["books", "films"];
const digestOf = (snapshot) => crypto.createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
const record = (value) => value && typeof value === "object" && !Array.isArray(value);

const readContent = db.transaction(() => ({
  posts: db.prepare(`SELECT id, title, excerpt, body, published_on AS publishedOn, status,
    is_featured AS featured, sort_order AS sortOrder, media_json AS media FROM posts
    WHERE deleted_at IS NULL ORDER BY is_featured DESC, sort_order, published_on DESC, id`).all()
    .map((row) => ({ ...row, featured: Boolean(row.featured), media: JSON.parse(row.media) })),
  todos: db.prepare(`SELECT id, text, due_date AS dueDate, done, sort_order AS sortOrder FROM todos
    WHERE deleted_at IS NULL ORDER BY sort_order, due_date, id`).all().map((row) => ({ ...row, done: Boolean(row.done) })),
  roomRecommendations: Object.fromEntries(db.prepare("SELECT kind, titles_json FROM room_recommendations ORDER BY kind").all()
    .map(({ kind, titles_json: titles }) => [kind, JSON.parse(titles)])),
  album: db.prepare("SELECT id, caption, month, location, mime_type AS mime, image, normalized FROM room_album_photos ORDER BY id").all(),
  weather: db.prepare("SELECT label, latitude, longitude FROM weather_settings WHERE id = 1").get() ?? null
}));

export async function exportContent() {
  const content = readContent();
  const album = [];
  for (const photo of content.album) {
    const clean = photo.normalized ? photo : await cleanPhoto(photo.mime, photo.image);
    album.push({ id: photo.id, caption: photo.caption, month: photo.month, location: photo.location, image: `data:${clean.mime};base64,${clean.image.toString("base64")}` });
  }
  return { schemaVersion: 2, exportedAt: new Date().toISOString(), ...content, album };
}

function normalizeItems(items, parse) {
  const ids = new Set();
  return items.map((item, index) => {
    if (!record(item) || (typeof item.id !== "string" && !Number.isSafeInteger(item.id))) throw validationError("内容 ID 无效");
    const id = String(item.id);
    if (!/^[\p{L}\p{N}._~-]{1,160}$/u.test(id) || ids.has(id)) throw validationError("内容 ID 无效或重复");
    ids.add(id);
    return { ...parse(item, index), id };
  });
}

export async function normalizeSnapshot(payload) {
  if (!record(payload) || ![1, 2].includes(payload.schemaVersion) || !Array.isArray(payload.posts) || !Array.isArray(payload.todos)) {
    throw validationError("内容快照格式不正确");
  }
  const posts = normalizeItems(payload.posts, ({ id, date, ...post }, index) => validatePost({
    ...post, publishedOn: post.publishedOn || String(date || "").replaceAll(".", "-"),
    status: post.status ?? "published", featured: post.featured ?? false, sortOrder: post.sortOrder ?? index,
    media: post.media ?? {}
  }));
  const todos = normalizeItems(payload.todos, ({ id, due, ...todo }, index) => {
    const normalized = validateTodo({ ...todo, dueDate: todo.dueDate || due, sortOrder: todo.sortOrder ?? index });
    if (!normalized.text) throw validationError("清单文字不能为空");
    return { ...normalized, done: normalized.done ?? false };
  });
  const snapshot = { schemaVersion: payload.schemaVersion, posts, todos };
  if (snapshot.schemaVersion === 1) return snapshot;

  const { roomRecommendations, album, weather } = payload;
  if (!record(roomRecommendations) || Object.keys(roomRecommendations).length !== kinds.length ||
      !Array.isArray(album) || (weather !== null && !record(weather))) throw validationError("房间收藏、相册或天气快照格式不正确");
  snapshot.roomRecommendations = Object.fromEntries(kinds.map((kind) => [kind, validateRoomTitles(roomRecommendations[kind])]));
  snapshot.weather = weather === null ? null : validateWeatherSettings(weather);
  snapshot.album = [];
  const photoIds = new Set();
  for (const photo of album) {
    if (!record(photo) || !Number.isSafeInteger(photo.id) || photo.id < 1 || photoIds.has(photo.id)) throw validationError("照片 ID 无效或重复");
    photoIds.add(photo.id);
    const details = albumDetails(photo);
    const { mime, image } = await decodePhoto(photo.image);
    snapshot.album.push({ id: photo.id, ...details, mime, image });
  }
  return snapshot;
}

const findImport = db.prepare("SELECT 1 FROM content_imports WHERE source_sha256 = ?");
const existingContent = db.prepare("SELECT EXISTS(SELECT 1 FROM posts) OR EXISTS(SELECT 1 FROM todos) AS found");
const existingExtras = db.prepare(`SELECT EXISTS(SELECT 1 FROM room_recommendations WHERE version > 1)
  OR EXISTS(SELECT 1 FROM room_album_photos) OR EXISTS(SELECT 1 FROM weather_settings) AS found`);
const insertPost = db.prepare(`INSERT INTO posts (id,title,excerpt,body,published_on,status,is_featured,sort_order,media_json,created_at,updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
const insertTodo = db.prepare("INSERT INTO todos (id,text,due_date,done,sort_order,created_at,updated_at) VALUES (?,?,?,?,?,?,?)");
const insertPhoto = db.prepare("INSERT INTO room_album_photos (id, caption, month, location, mime_type, image, normalized) VALUES (?, ?, ?, ?, ?, ?, 1)");
const insertWeather = db.prepare("INSERT INTO weather_settings (id, label, latitude, longitude) VALUES (1, ?, ?, ?)");
const setRoom = db.prepare("UPDATE room_recommendations SET titles_json = ?, version = version + 1 WHERE kind = ?");
const recordImport = db.prepare(`INSERT INTO content_imports (source_sha256,schema_version,post_count,todo_count,imported_by,imported_at)
  VALUES (?,?,?,?,?,?)`);

const importTransaction = db.transaction((snapshot, digest, { dryRun, importedBy }) => {
  const { schemaVersion, posts, todos, roomRecommendations, album, weather } = snapshot;
  const alreadyImported = Boolean(findImport.get(digest) || (schemaVersion === 1 &&
    findImport.get(digestOf({ schemaVersion, posts: posts.map(({ id, ...post }) => post), todos }))));
  const hasContent = Boolean(existingContent.get().found || (schemaVersion === 2 && existingExtras.get().found));
  const result = { dryRun, imported: false, alreadyImported, hasContent, posts: posts.length, todos: todos.length };
  if (schemaVersion === 2) Object.assign(result, { roomRecommendations: kinds.length, photos: album.length, weather: Boolean(weather) });
  if (alreadyImported || dryRun) return result;
  if (hasContent) throw Object.assign(new Error("数据库已有内容，已拒绝覆盖"), { code: "CONTENT_IMPORT_NOT_EMPTY", status: 409 });

  const timestamp = new Date().toISOString();
  for (const post of posts) insertPost.run(post.id, post.title, post.excerpt, post.body, post.publishedOn, post.status,
    Number(post.featured), post.sortOrder, JSON.stringify(post.media), timestamp, timestamp);
  db.exec(restoreSummerSong);
  for (const todo of todos) insertTodo.run(todo.id, todo.text, todo.dueDate, Number(todo.done), todo.sortOrder, timestamp, timestamp);
  if (schemaVersion === 2) {
    for (const kind of kinds) setRoom.run(JSON.stringify(roomRecommendations[kind]), kind);
    for (const photo of album) insertPhoto.run(photo.id, photo.caption, photo.month, photo.location, photo.mime, photo.image);
    if (weather) insertWeather.run(weather.label, weather.latitude, weather.longitude);
  }
  recordImport.run(digest, schemaVersion, posts.length, todos.length, importedBy ?? null, timestamp);
  result.imported = true;
  return result;
});

export async function importContent(payload, options = {}) {
  const snapshot = await normalizeSnapshot(payload);
  if (snapshot.posts.filter((post) => post.featured).length > 1) throw validationError("快照包含多篇精选文章");
  const digest = digestOf({ ...snapshot, ...(snapshot.album && {
    album: snapshot.album.map(({ image, ...photo }) => ({ ...photo, sha256: crypto.createHash("sha256").update(image).digest("hex") }))
  }) });
  return importTransaction.immediate(snapshot, digest, options);
}
