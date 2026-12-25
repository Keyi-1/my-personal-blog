import express from "express";
import { importContent } from "./snapshot.js";
import { requireAdmin, requireCsrf, sameOrigin } from "../auth/middleware.js";
import { createPost, deletePost, featurePost, getPublicPost, listAdminPosts, listPublicPosts, restorePost, updatePost } from "./posts-repository.js";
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
router.get("/posts/:id", (req, res) => {
  const post = getPublicPost(req.params.id);
  if (!post) return res.status(404).json({ error: { code: "NOT_FOUND", message: "文章不存在" } });
  if (req.query.media === "links") {
    const base = `/api/posts/${encodeURIComponent(post.id)}/media/${post.version}`;
    post.media = Object.fromEntries(Object.keys(post.media).map(key => [key, `${base}?key=${encodeURIComponent(key)}`]));
  }
  return res.json({ post });
});

router.get("/posts/:id/media/:version", (req, res) => {
  const post = getPublicPost(req.params.id);
  const key = req.query.key;
  if (!post || String(post.version) !== req.params.version || typeof key !== "string" || !Object.hasOwn(post.media, key)) {
    return res.sendStatus(404);
  }
  const data = post.media[key];
  const header = /^data:image\/(png|jpe?g|gif|webp);base64,/i.exec(data);
  if (!header) return res.sendStatus(404);
  return res.set("Cache-Control", "private, no-cache")
    .type(header[1].toLowerCase()).send(Buffer.from(data.slice(header[0].length), "base64"));
});
router.get("/admin/posts", guard, (_req,res) => res.json({ posts: listAdminPosts() }));
router.put("/admin/posts/:id/featured", guard, (req, res) => {
  if (!featurePost(req.params.id)) return res.status(404).json({ error: { code: "NOT_FOUND", message: "请选择已发布的文章。" } });
  res.json({ posts: listPublicPosts() });
});
router.post("/admin/content-import", guard, async (req, res, next) => {
  try {
    const snapshot = req.body?.snapshot;
    if (snapshot?.schemaVersion !== 1) throw validationError("内容快照格式不正确");
    const result = await importContent(snapshot, { importedBy: req.session.admin_id });
    return res.status(result.imported ? 201 : 200).json(result);
  } catch (error) {
    if (error.status) return sendError(res, error);
    next(error);
  }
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
