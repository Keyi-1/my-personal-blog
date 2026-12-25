import sharp from "sharp";
import { validationError } from "./validation.js";

const maxBytes = 5 * 1024 * 1024;
const maxInputEdge = 8192;
const maxOutputEdge = 1800;
const formats = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" };

const invalidPhoto = () => validationError("请选择 5 MB 以内、边长不超过 8192 像素的 JPG、PNG 或 WebP 照片");

export function albumDetails({ caption = "", month = "", location = "" } = {}) {
  if (typeof month !== "string" || (month && !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month))) {
    throw validationError("拍摄年月请使用 YYYY-MM 格式");
  }
  if (typeof location !== "string" || location.length > 60) throw validationError("地点最多 60 个字符");
  return { caption: albumCaption(caption), month, location: location.trim() };
}

function albumCaption(value) {
  if (typeof value !== "string" || value.length > 120) throw validationError("照片说明最多 120 个字符");
  return value.trim();
}

export async function cleanPhoto(mime, image) {
  if (!Object.hasOwn(formats, mime) || !Buffer.isBuffer(image) || !image.length || image.length > maxBytes) throw invalidPhoto();
  try {
    const input = sharp(image, { limitInputPixels: 25_000_000, failOn: "warning" });
    const { format, width, height, pages = 1 } = await input.metadata();
    if (format !== formats[mime] || !width || !height || Math.max(width, height) > maxInputEdge || pages !== 1) throw invalidPhoto();
    // Copy only rendered pixels. Apply orientation before dropping EXIF, XMP and ICC data.
    const clean = await input.autoOrient().resize(maxOutputEdge, maxOutputEdge, {
      fit: "inside", withoutEnlargement: true
    }).webp({ quality: 88 }).toBuffer();
    if (clean.length > maxBytes) throw invalidPhoto();
    return { mime: "image/webp", image: clean };
  } catch {
    throw invalidPhoto();
  }
}

export function decodePhoto(value) {
  if (typeof value !== "string" || value.length > Math.ceil(maxBytes / 3) * 4 + 32) throw invalidPhoto();
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw invalidPhoto();
  const [, mime, encoded] = match;
  const image = Buffer.from(encoded, "base64");
  if (image.toString("base64") !== encoded) throw invalidPhoto();
  return cleanPhoto(mime, image);
}
