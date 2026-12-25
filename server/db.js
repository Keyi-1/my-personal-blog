import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { config } from "./config.js";
import { restoreSummerSong } from "./content/summer-song.js";

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
export const db = new Database(config.databasePath);
db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");

db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)");
const migrations = [
  [1, `
    CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE, token_hash TEXT NOT NULL UNIQUE, csrf_hash TEXT NOT NULL, created_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, expires_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
  `],
  [2, `
    CREATE TABLE posts (id TEXT PRIMARY KEY, title TEXT NOT NULL, excerpt TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, published_on TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')), is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)), sort_order INTEGER NOT NULL DEFAULT 0, media_json TEXT NOT NULL DEFAULT '{}', version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT);
    CREATE UNIQUE INDEX idx_posts_one_featured ON posts(is_featured) WHERE is_featured = 1 AND deleted_at IS NULL;
    CREATE INDEX idx_posts_public_order ON posts(status, deleted_at, is_featured, sort_order, published_on);
    CREATE TABLE todos (id TEXT PRIMARY KEY, text TEXT NOT NULL, due_date TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)), sort_order INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT);
    CREATE INDEX idx_todos_public_order ON todos(deleted_at, sort_order, due_date);
    CREATE TABLE content_imports (id INTEGER PRIMARY KEY, source_sha256 TEXT NOT NULL UNIQUE, schema_version INTEGER NOT NULL, post_count INTEGER NOT NULL, todo_count INTEGER NOT NULL, imported_by INTEGER REFERENCES admins(id), imported_at TEXT NOT NULL);
  `],
  [3, `
    CREATE TABLE external_cache (cache_key TEXT PRIMARY KEY, payload_json TEXT NOT NULL, fetched_at TEXT NOT NULL, expires_at TEXT NOT NULL, stale_until TEXT NOT NULL);
  `],
  [4, `
    CREATE TABLE room_recommendations (
      kind TEXT PRIMARY KEY CHECK (kind IN ('books', 'films')),
      titles_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1
    );
    INSERT INTO room_recommendations (kind, titles_json) VALUES
      ('books', '["也许你该找个人聊聊","苏菲的世界"]'),
      ('films', '["葬送的芙莉莲","正相反的你和我","我可能不会爱你","星际穿越"]');
    CREATE TABLE room_album_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      caption TEXT NOT NULL DEFAULT '',
      mime_type TEXT NOT NULL,
      image BLOB NOT NULL
    );
  `],
  [5, `
    CREATE TABLE weather_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      label TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL
    );
  `],
  [6, `
    ALTER TABLE room_album_photos ADD COLUMN normalized INTEGER NOT NULL DEFAULT 0 CHECK (normalized IN (0, 1));
  `],
  [7, `
    CREATE TABLE music_room_tracks (
      id INTEGER PRIMARY KEY,
      track_key TEXT NOT NULL UNIQUE,
      source TEXT NOT NULL,
      title TEXT NOT NULL,
      artist TEXT NOT NULL,
      video_id TEXT NOT NULL DEFAULT ''
    );
  `],
  [8, restoreSummerSong],
  [9, `
    ALTER TABLE room_album_photos ADD COLUMN month TEXT NOT NULL DEFAULT '';
    ALTER TABLE room_album_photos ADD COLUMN location TEXT NOT NULL DEFAULT '';
  `],
  [10, `
    ALTER TABLE music_room_tracks ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
    INSERT OR IGNORE INTO music_room_tracks (id, track_key, source, title, artist, video_id) VALUES
      (-1, 'qq:003VRUnS4Pt7XV', 'https://y.qq.com/n/ryqq/songDetail/003VRUnS4Pt7XV', 'Ex-Otogibanashi', '月见八千代', 'qbT7bBYz5YA'),
      (-2, 'qq:0014t6LS3L9DYp', 'https://y.qq.com/n/ryqq/songDetail/0014t6LS3L9DYp', 'ray 超かぐや姫！Version', '辉夜 & 月见八千代', '356MRZ6P5h0');
    UPDATE music_room_tracks SET position = id;
  `],
  [11, `
    CREATE TEMP TABLE chosen_feature AS
      SELECT id FROM posts WHERE status='published' AND deleted_at IS NULL
        AND replace(replace(trim(title), ',', '，'), '?', '？') = '你的爱，廉价吗？'
      ORDER BY published_on DESC, id DESC LIMIT 1;
    UPDATE posts SET is_featured=0, version=version+1
      WHERE deleted_at IS NULL AND is_featured=1 AND EXISTS (SELECT 1 FROM chosen_feature)
        AND id NOT IN chosen_feature;
    UPDATE posts SET is_featured=1, version=version+1 WHERE id IN chosen_feature AND is_featured=0;
    DROP TABLE chosen_feature;
  `]
];
for (const [version, sql] of migrations) {
  if (db.prepare("SELECT 1 FROM schema_migrations WHERE version = ?").get(version)) continue;
  db.transaction(() => {
    db.exec(sql);
    db.prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(version, new Date().toISOString());
  })();
}
