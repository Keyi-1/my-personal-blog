import crypto from "node:crypto";
import { db } from "../db.js";
const now = () => new Date().toISOString();
export const featurePost = db.transaction(id => {
  if (!db.prepare("SELECT 1 FROM posts WHERE id=? AND status='published' AND deleted_at IS NULL").get(id)) return false;
  const stamp = now();
  db.prepare("UPDATE posts SET is_featured=0, version=version+1, updated_at=? WHERE is_featured=1 AND deleted_at IS NULL AND id!=?").run(stamp, id);
  db.prepare("UPDATE posts SET is_featured=1, version=version+1, updated_at=? WHERE id=? AND is_featured=0").run(stamp, id);
  return true;
});
function calculateReadingMinutes(markdown) {
  const plainText = markdown
    .replace(/^---[ \t]*\r?\n[\s\S]*?\n---[ \t]*(?:\r?\n|$)/, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[`#>*_~|]/g, "");
  const cjkCharacters = (plainText.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const otherWords = (plainText.replace(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, " ").match(/[A-Za-z0-9][A-Za-z0-9'-]*/g) || []).length;
  return Math.max(1, Math.ceil(cjkCharacters / 300 + otherWords / 200));
}

const map = (row, detail = true) => row && ({
  id: row.id, title: row.title, excerpt: row.excerpt, publishedOn: row.published_on,
  status: row.status, featured: Boolean(row.is_featured), sortOrder: row.sort_order,
  readingMinutes: calculateReadingMinutes(row.body),
  ...(detail ? {
    body: row.body, media: JSON.parse(row.media_json), version: row.version, updatedAt: row.updated_at
  } : {})
});
export const listPublicPosts = () => db.prepare(`
  SELECT id, title, excerpt, body, published_on, status, is_featured, sort_order
  FROM posts WHERE status = 'published' AND deleted_at IS NULL
  ORDER BY published_on DESC, sort_order ASC, id ASC
`).all().map((row) => map(row, false));
export const getPublicPost = (id) => map(db.prepare("SELECT * FROM posts WHERE id = ? AND status = 'published' AND deleted_at IS NULL").get(id));
export const listAdminPosts = () => db.prepare("SELECT * FROM posts ORDER BY deleted_at IS NOT NULL, published_on DESC, sort_order ASC, id ASC").all().map((row) => ({ ...map(row), deletedAt: row.deleted_at }));
const write = (data, id, version, adminId) => { const timestamp = now(); const run = db.transaction(() => { if (data.featured) db.prepare("UPDATE posts SET is_featured = 0, updated_at = ? WHERE deleted_at IS NULL").run(timestamp); const result = db.prepare("UPDATE posts SET title=?, excerpt=?, body=?, published_on=?, status=?, is_featured=?, sort_order=?, media_json=?, version=version+1, updated_at=?, deleted_at=NULL WHERE id=? AND version=?").run(data.title, data.excerpt, data.body, data.publishedOn, data.status, data.featured ? 1 : 0, data.sortOrder, JSON.stringify(data.media), timestamp, id, version); if (!result.changes) throw Object.assign(new Error("内容已被其他页面修改，请刷新后重试"), { code: "CONTENT_CONFLICT", status: 409 }); return getPublicPost(id) || listAdminPosts().find((post) => post.id === id); }); return run(); };
export const createPost = (data) => { const id = `note-${crypto.randomUUID()}`; const timestamp = now(); const run = db.transaction(() => { if (data.featured) db.prepare("UPDATE posts SET is_featured = 0, updated_at = ? WHERE deleted_at IS NULL").run(timestamp); db.prepare("INSERT INTO posts (id,title,excerpt,body,published_on,status,is_featured,sort_order,media_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").run(id,data.title,data.excerpt,data.body,data.publishedOn,data.status,data.featured?1:0,data.sortOrder,JSON.stringify(data.media),timestamp,timestamp); return getPublicPost(id) || listAdminPosts().find((post) => post.id === id); })(); return run; };
export const updatePost = (id, data) => write(data, id, data.version, null);
export const deletePost = (id, version) => { const result = db.prepare("UPDATE posts SET deleted_at=?, version=version+1, updated_at=? WHERE id=? AND version=?").run(now(), now(), id, version); if (!result.changes) throw Object.assign(new Error("内容已被其他页面修改，请刷新后重试"), { code: "CONTENT_CONFLICT", status: 409 }); };
export const restorePost = (id, version) => { const result = db.prepare("UPDATE posts SET deleted_at=NULL, version=version+1, updated_at=? WHERE id=? AND version=?").run(now(), id, version); if (!result.changes) throw Object.assign(new Error("内容已被其他页面修改，请刷新后重试"), { code: "CONTENT_CONFLICT", status: 409 }); };
