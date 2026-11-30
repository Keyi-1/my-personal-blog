const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (value) => {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const text = (value, max, field) => { if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(`${field} 格式不正确`); return value.trim(); };

export function validatePost(input, partial = false) {
  const allowed = new Set(["title", "excerpt", "body", "publishedOn", "status", "featured", "sortOrder", "media", "version"]);
  if (!input || typeof input !== "object" || Object.keys(input).some((key) => !allowed.has(key))) throw new Error("请求字段不受支持");
  const output = {};
  if (!partial || "title" in input) output.title = text(input.title, 160, "标题");
  if (!partial || "excerpt" in input) output.excerpt = typeof input.excerpt === "string" && input.excerpt.length <= 500 ? input.excerpt.trim() : (() => { throw new Error("简介格式不正确"); })();
  if (!partial || "body" in input) output.body = text(input.body, 300000, "正文");
  if (!partial || "publishedOn" in input) { if (!isDate(input.publishedOn)) throw new Error("发布日期格式不正确"); output.publishedOn = input.publishedOn; }
  if (!partial || "status" in input) { if (!["draft", "published"].includes(input.status)) throw new Error("文章状态不正确"); output.status = input.status; }
  if (!partial || "featured" in input) { if (typeof input.featured !== "boolean") throw new Error("精选状态不正确"); output.featured = input.featured; }
  if (!partial || "sortOrder" in input) { if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0) throw new Error("排序值不正确"); output.sortOrder = input.sortOrder; }
  if (!partial || "media" in input) {
    if (!input.media || typeof input.media !== "object" || Array.isArray(input.media)) throw new Error("图片数据不正确");
    const mediaJson = JSON.stringify(input.media);
    if (mediaJson.length > 6000000 || Object.entries(input.media).some(([key, value]) => !/^[^\\/:*?"<>|]{1,180}$/.test(key) || typeof value !== "string" || !/^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(value))) throw new Error("图片数据不正确");
    output.media = input.media;
  }
  if ("version" in input && (!Number.isInteger(input.version) || input.version < 1)) throw new Error("版本号不正确");
  return output;
}

export function validateTodo(input) {
  const allowed = new Set(["text", "dueDate", "done", "sortOrder", "version"]);
  if (!input || typeof input !== "object" || Object.keys(input).some((key) => !allowed.has(key))) throw new Error("请求字段不受支持");
  const output = {};
  if ("text" in input) output.text = text(input.text, 300, "清单文字");
  if ("dueDate" in input) { if (!isDate(input.dueDate)) throw new Error("截止日期格式不正确"); output.dueDate = input.dueDate; }
  if ("done" in input) { if (typeof input.done !== "boolean") throw new Error("完成状态不正确"); output.done = input.done; }
  if ("sortOrder" in input) { if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0) throw new Error("排序值不正确"); output.sortOrder = input.sortOrder; }
  if ("version" in input && (!Number.isInteger(input.version) || input.version < 1)) throw new Error("版本号不正确");
  return output;
}

export const validationError = (message) => Object.assign(new Error(message), { code: "VALIDATION_ERROR", status: 400 });

export function validateRoomTitles(titles) {
  if (!Array.isArray(titles) || titles.length > 100 ||
      titles.some((title) => typeof title !== "string" || !title.trim() || title.length > 120 || /[\r\n]/.test(title))) {
    throw validationError("清单最多可保存 100 个标题，每个标题最多 120 个字符");
  }
  return titles.map((title) => title.trim());
}

export function validateWeatherSettings({ label, latitude, longitude }) {
  if (typeof label !== "string" || !label.trim() || label.trim().length > 60) {
    throw validationError("请填写 60 个字符以内的公开地点名称");
  }
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw validationError("定位数据有误，请重新定位");
  }
  return { label: label.trim(), latitude: Number(latitude.toFixed(1)), longitude: Number(longitude.toFixed(1)) };
}
