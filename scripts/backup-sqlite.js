import fs from "node:fs/promises";
import path from "node:path";
import Database from "better-sqlite3";
import { config } from "../server/config.js";

const directory = path.resolve(process.argv[2] || "backups");
const relative = path.relative(config.publicDir, directory);
if (!relative || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative))) {
  throw new Error("数据库备份不能保存到网站公开目录");
}
await fs.mkdir(directory, { recursive: true, mode: 0o700 });
const name = `site-${new Date().toISOString().replaceAll(":", "-")}-${process.pid}.sqlite`;
const temporary = path.join(directory, `.${name}.partial`);
const output = path.join(directory, name);
const reservation = await fs.open(temporary, "wx", 0o600);
await reservation.close();

try {
  const source = new Database(config.databasePath, { readonly: true, fileMustExist: true });
  try {
    await source.backup(temporary);
  } finally {
    source.close();
  }
  const copy = new Database(temporary, { fileMustExist: true });
  try {
    // Publish a self-contained file, even when the source uses WAL.
    copy.pragma("journal_mode = DELETE");
    if (copy.pragma("quick_check", { simple: true }) !== "ok") throw new Error("SQLite 备份完整性检查未通过");
  } finally {
    copy.close();
  }
  await fs.rename(temporary, output);
  console.log(`SQLite 备份已保存至 ${output}`);
} finally {
  for (const suffix of ["", "-wal", "-shm", "-journal"]) await fs.rm(`${temporary}${suffix}`, { force: true });
}
