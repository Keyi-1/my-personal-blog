import express from "express";
import crypto from "node:crypto";
import { db } from "../db.js";
import { requireAdmin, requireCsrf, sameOrigin } from "../auth/middleware.js";
import { createPost, deletePost, getPublicPost, listAdminPosts, listPublicPosts, restorePost, updatePost } from "./posts-repository.js";
import { createTodo, deleteTodo, listTodos, updateTodo } from "./todos-repository.js";
import { validatePost, validateTodo, validationError } from "./validation.js";
import roomRoutes from "./room-routes.js";
import weatherRoutes from "./weather-routes.js";
const router = express.Router();
const guard = [requireAdmin, requireCsrf, sameOrigin];
const sendError = (res, error) => res.status(error.status || 500).json({ error: { code: error.code || "INTERNAL_ERROR", message: error.status ? error.message : "服务暂时不可用" } });
router.use("/room", roomRoutes);
router.use("/weather", weatherRoutes);
router.get("/posts", (_req,res) => res.json({ posts: listPublicPosts() }));
router.get("/posts/:id", (req,res) => { const post = getPublicPost(req.params.id); return post ? res.json({ post }) : res.status(404).json({ error: { code: "NOT_FOUND", message: "文章不存在" } }); });
router.get("/admin/posts", guard, (_req,res) => res.json({ posts: listAdminPosts() }));
router.post("/admin/content-import", guard, (req, res) => {
  try {
    const snapshot = req.body?.snapshot;
    if (!snapshot || snapshot.schemaVersion !== 1 || !Array.isArray(snapshot.posts) || !Array.isArray(snapshot.todos)) throw validationError("内容快照格式不正确");
    const posts = snapshot.posts.map((post, index) => { const { id: _id, date: _date, ...fields } = post; return validatePost({ ...fields, publishedOn: post.publishedOn || String(post.date || "").replaceAll(".", "-"), status: post.status || "published", featured: Boolean(post.featured), sortOrder: post.sortOrder ?? index, media: post.media || {} }); });
    const todos = snapshot.todos.map((todo, index) => { const { id: _id, due: _due, ...fields } = todo; return validateTodo({ ...fields, dueDate: todo.dueDate || todo.due, sortOrder: todo.sortOrder ?? index }); });
    posts.forEach((post, index) => { post.id = String(snapshot.posts[index].id); });
    todos.forEach((todo, index) => { todo.id = String(snapshot.todos[index].id); });
    if (posts.some((post) => !post.id) || todos.some((todo) => !todo.id) || new Set(posts.map((post) => post.id)).size !== posts.length || new Set(todos.map((todo) => todo.id)).size !== todos.length) throw validationError("内容存在重复或缺失 ID");
    const digest = crypto.createHash("sha256").update(JSON.stringify({ schemaVersion: 1, posts, todos })).digest("hex");
    if (db.prepare("SELECT 1 FROM content_imports WHERE source_sha256=?").get(digest)) return res.json({ imported: false, alreadyImported: true });
    if (db.prepare("SELECT 1 FROM posts LIMIT 1").get() || db.prepare("SELECT 1 FROM todos LIMIT 1").get()) throw Object.assign(new Error("数据库已有内容，已拒绝覆盖"), { code: "CONTENT_IMPORT_NOT_EMPTY", status: 409 });
    const timestamp = new Date().toISOString();
    db.transaction(() => {
      for (const post of posts) db.prepare("INSERT INTO posts (id,title,excerpt,body,published_on,status,is_featured,sort_order,media_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").run(post.id,post.title,post.excerpt,post.body,post.publishedOn,post.status,post.featured?1:0,post.sortOrder,JSON.stringify(post.media),timestamp,timestamp);
      for (const todo of todos) db.prepare("INSERT INTO todos (id,text,due_date,done,sort_order,created_at,updated_at) VALUES (?,?,?,?,?,?,?)").run(todo.id,todo.text,todo.dueDate,todo.done?1:0,todo.sortOrder,timestamp,timestamp);
      db.prepare("INSERT INTO content_imports (source_sha256,schema_version,post_count,todo_count,imported_by,imported_at) VALUES (?,?,?,?,?,?)").run(digest,1,posts.length,todos.length,req.session.admin_id,timestamp);
    })();
    return res.status(201).json({ imported: true, posts: posts.length, todos: todos.length });
  } catch (e) { return sendError(res, e.code ? e : validationError(e.message)); }
});
router.post("/posts", guard, (req,res) => { try { const input = validatePost({ ...req.body, publishedOn: req.body.publishedOn || new Date().toISOString().slice(0,10), status: req.body.status || "published", featured: Boolean(req.body.featured), sortOrder: Number.isInteger(req.body.sortOrder) ? req.body.sortOrder : 0, media: req.body.media || {} }); return res.status(201).json({ post: createPost(input) }); } catch (e) { return sendError(res, e.code ? e : validationError(e.message)); } });
router.put("/posts/:id", guard, (req,res) => { try { const input = validatePost(req.body); if (!Number.isInteger(req.body.version)) throw validationError("版本号不正确"); return res.json({ post: updatePost(req.params.id, { ...input, version: req.body.version }) }); } catch (e) { return sendError(res, e.code ? e : validationError(e.message)); } });
router.delete("/posts/:id", guard, (req,res) => { try { if (!Number.isInteger(req.body?.version)) throw validationError("版本号不正确"); deletePost(req.params.id, req.body.version); return res.status(204).end(); } catch (e) { return sendError(res, e); } });
router.post("/posts/:id/restore", guard, (req,res) => { try { if (!Number.isInteger(req.body?.version)) throw validationError("版本号不正确"); restorePost(req.params.id, req.body.version); return res.json({ ok: true }); } catch (e) { return sendError(res, e); } });
router.get("/todos", (_req,res) => res.json({ todos: listTodos() }));
router.post("/todos", guard, (req,res) => { try { const input = validateTodo(req.body); if (!input.text || !input.dueDate) throw validationError("清单文字和日期不能为空"); return res.status(201).json({ todo: createTodo({ ...input, done: input.done || false, sortOrder: input.sortOrder ?? listTodos().length }) }); } catch (e) { return sendError(res, e.code ? e : validationError(e.message)); } });
router.patch("/todos/:id", guard, (req,res) => { try { const input = validateTodo(req.body); if (!Number.isInteger(req.body.version)) throw validationError("版本号不正确"); return res.json({ todo: updateTodo(req.params.id, { ...input, version: req.body.version }) }); } catch (e) { return sendError(res, e.code ? e : validationError(e.message)); } });
router.delete("/todos/:id", guard, (req,res) => { try { if (!Number.isInteger(req.body?.version)) throw validationError("版本号不正确"); deleteTodo(req.params.id, req.body.version); return res.status(204).end(); } catch (e) { return sendError(res, e); } });
export default router;
