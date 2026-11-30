import express from "express";
import { db } from "../db.js";
import { albumCaption, cleanPhoto, decodePhoto } from "./album-image.js";
import { validateRoomTitles } from "./validation.js";
import { requireAdmin, requireCsrf, sameOrigin } from "../auth/middleware.js";

const router = express.Router();
const guard = [requireAdmin, requireCsrf, sameOrigin];
const getRecommendation = db.prepare("SELECT titles_json, version FROM room_recommendations WHERE kind = ?");
const updateRecommendation = db.prepare("UPDATE room_recommendations SET titles_json = ?, version = version + 1 WHERE kind = ? AND version = ?");
const listPhotos = db.prepare("SELECT id, caption FROM room_album_photos ORDER BY id DESC");
const getPhoto = db.prepare("SELECT mime_type, image, normalized FROM room_album_photos WHERE id = ?");
const addPhoto = db.prepare("INSERT INTO room_album_photos (caption, mime_type, image, normalized) VALUES (?, ?, ?, 1)");
const normalizePhoto = db.prepare("UPDATE room_album_photos SET mime_type = ?, image = ?, normalized = 1 WHERE id = ? AND normalized = 0");
const removePhoto = db.prepare("DELETE FROM room_album_photos WHERE id = ?");

function fail(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function recommendation(row) {
  return { titles: JSON.parse(row.titles_json), version: row.version };
}

router.get("/recommendations/:kind", (req, res) => {
  const row = getRecommendation.get(req.params.kind);
  if (!row) return fail(res, 404, "NOT_FOUND", "推荐清单不存在");
  res.json(recommendation(row));
});

router.put("/recommendations/:kind", guard, (req, res) => {
  const kind = req.params.kind;
  if (!getRecommendation.get(kind)) return fail(res, 404, "NOT_FOUND", "推荐清单不存在");
  const { titles, version } = req.body || {};
  if (!Number.isSafeInteger(version) || version < 1) return fail(res, 400, "VALIDATION_ERROR", "版本号不正确");
  let cleanTitles;
  try {
    cleanTitles = validateRoomTitles(titles);
  } catch (error) {
    return fail(res, 400, "VALIDATION_ERROR", error.message);
  }
  const result = updateRecommendation.run(JSON.stringify(cleanTitles), kind, version);
  if (!result.changes) return fail(res, 409, "VERSION_CONFLICT", "清单已在其他窗口更新，请重新打开面板后再编辑");
  res.json({ titles: cleanTitles, version: version + 1 });
});

router.get("/album", (_req, res) => {
  res.json({ photos: listPhotos.all() });
});

const validPhotoId = (id) => /^[1-9]\d{0,15}$/.test(id) && Number.isSafeInteger(Number(id));

router.get("/album/:id", async (req, res, next) => {
  const { id } = req.params;
  const photo = validPhotoId(id) && getPhoto.get(id);
  if (!photo) return fail(res, 404, "NOT_FOUND", "照片不存在");
  try {
    const { mime, image } = photo.normalized ? { mime: photo.mime_type, image: photo.image } : await cleanPhoto(photo.mime_type, photo.image);
    if (!photo.normalized) normalizePhoto.run(mime, image, id);
    res.set("Cache-Control", "no-cache").type(mime).send(image);
  } catch (error) {
    if (error.code === "VALIDATION_ERROR") return fail(res, 404, "NOT_FOUND", "照片无法读取");
    next(error);
  }
});

router.post("/album", guard, async (req, res, next) => {
  try {
    const caption = albumCaption(req.body?.caption ?? "");
    const photo = await decodePhoto(req.body?.image);
    const result = addPhoto.run(caption, photo.mime, photo.image);
    res.status(201).json({ photo: { id: result.lastInsertRowid, caption } });
  } catch (error) {
    if (error.code === "VALIDATION_ERROR") return fail(res, error.status, error.code, error.message);
    next(error);
  }
});

router.delete("/album/:id", guard, (req, res) => {
  if (!validPhotoId(req.params.id) || !removePhoto.run(req.params.id).changes) return fail(res, 404, "NOT_FOUND", "照片不存在");
  res.status(204).end();
});

export default router;
