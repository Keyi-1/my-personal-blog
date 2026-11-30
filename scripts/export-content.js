import fs from "node:fs";
import path from "node:path";
import { config } from "../server/config.js";
import { exportContent } from "../server/content/snapshot.js";

const output = path.resolve(process.argv[2] || "content-backup.json");
const relative = path.relative(config.publicDir, output);
if (!relative || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative))) {
  throw new Error("内容备份不能保存到网站公开目录");
}
const snapshot = await exportContent();
fs.writeFileSync(output, JSON.stringify(snapshot, null, 2), { flag: "wx", mode: 0o600 });
console.log(`已导出 ${snapshot.posts.length} 篇文章、${snapshot.todos.length} 条清单、${snapshot.album.length} 张照片和房间收藏。天气配置${snapshot.weather ? "已包含" : "未设置"}。`);
