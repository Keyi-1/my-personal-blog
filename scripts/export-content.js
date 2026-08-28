import fs from "node:fs";
import { db } from "../server/db.js";
const posts = db.prepare("SELECT * FROM posts WHERE deleted_at IS NULL ORDER BY is_featured DESC, sort_order ASC, published_on DESC").all().map((row) => ({ id: row.id, title: row.title, excerpt: row.excerpt, body: row.body, publishedOn: row.published_on, status: row.status, featured: Boolean(row.is_featured), sortOrder: row.sort_order, media: JSON.parse(row.media_json) }));
const todos = db.prepare("SELECT * FROM todos WHERE deleted_at IS NULL ORDER BY sort_order ASC, due_date ASC").all().map((row) => ({ id: row.id, text: row.text, dueDate: row.due_date, done: Boolean(row.done), sortOrder: row.sort_order }));
const output = process.argv[2] || "content-backup.json";
fs.writeFileSync(output, JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), posts, todos }, null, 2));
console.log(`已导出 ${posts.length} 篇文章和 ${todos.length} 条 To-do：${output}`);
