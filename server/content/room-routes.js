import express from "express";
import { db } from "../db.js";
import { requireAdmin, requireCsrf, sameOrigin } from "../auth/middleware.js";

const router = express.Router();
const guard = [requireAdmin, requireCsrf, sameOrigin];
const maxImageBytes = 5 * 1024 * 1024;
const getRecommendation = db.prepare("SELECT titles_json, version FROM room_recommendations WHERE kind = ?");
const updateRecommendation = db.prepare("UPDATE room_recommendations SET titles_json = ?, version = version + 1 WHERE kind = ? AND version = ?");
const listPhotos = db.prepare("SELECT id, caption FROM room_album_photos ORDER BY id DESC");
const getPhoto = db.prepare("SELECT mime_type, image FROM room_album_photos WHERE id = ?");
const addPhoto = db.prepare("INSERT INTO room_album_photos (caption, mime_type, image) VALUES (?, ?, ?)");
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
  if (!Number.isInteger(version) || version < 1 || !Array.isArray(titles) || titles.length > 100 ||
      titles.some((title) => typeof title !== "string" || !title.trim() || title.length > 120 || /[\r\n]/.test(title))) {
    return fail(res, 400, "VALIDATION_ERROR", "清单最多可保存 100 个标题，每个标题最多 120 个字符");
  }
  const cleanTitles = titles.map((title) => title.trim());
  const result = updateRecommendation.run(JSON.stringify(cleanTitles), kind, version);
  if (!result.changes) return fail(res, 409, "VERSION_CONFLICT", "清单已在其他窗口更新，请重新打开面板后再编辑");
  res.json({ titles: cleanTitles, version: version + 1 });
});

function decodePhoto(value) {
  if (typeof value !== "string" || value.length > Math.ceil(maxImageBytes / 3) * 4 + 32) return null;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;
  const [, type, encoded] = match;
  const image = Buffer.from(encoded, "base64");
  if (image.length < 12 || image.length > maxImageBytes || image.toString("base64") !== encoded) return null;
  const isJpeg = image.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const isPng = image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = image.toString("ascii", 0, 4) === "RIFF" && image.toString("ascii", 8, 12) === "WEBP";
  if ((type === "image/jpeg" && isJpeg) || (type === "image/png" && isPng) || (type === "image/webp" && isWebp)) {
    return { type, image };
  }
  return null;
}

router.get("/album", (_req, res) => {
  res.json({ photos: listPhotos.all() });
});

router.get("/album/:id", (req, res) => {
  const photo = getPhoto.get(req.params.id);
  if (!photo) return fail(res, 404, "NOT_FOUND", "照片不存在");
  res.set("Cache-Control", "no-cache").type(photo.mime_type).send(photo.image);
});

router.post("/album", guard, (req, res) => {
  const { caption = "", image } = req.body || {};
  if (typeof caption !== "string" || caption.length > 120) return fail(res, 400, "VALIDATION_ERROR", "照片说明最多 120 个字符");
  const photo = decodePhoto(image);
  if (!photo) return fail(res, 400, "VALIDATION_ERROR", "请上传 5 MB 以内的 JPG、PNG 或 WebP 照片");
  const result = addPhoto.run(caption.trim(), photo.type, photo.image);
  res.status(201).json({ photo: { id: result.lastInsertRowid, caption: caption.trim() } });
});

router.delete("/album/:id", guard, (req, res) => {
  if (!removePhoto.run(req.params.id).changes) return fail(res, 404, "NOT_FOUND", "照片不存在");
  res.status(204).end();
});

export default router;
