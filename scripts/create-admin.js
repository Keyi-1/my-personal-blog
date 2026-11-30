import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { Writable } from "node:stream";
import argon2 from "argon2";
import { db } from "../server/db.js";

const usernameFlag = process.argv.indexOf("--username");
const cliUsername = usernameFlag >= 0 ? process.argv[usernameFlag + 1] : "";
let mute = false;
const promptOutput = new Writable({
  write(chunk, encoding, callback) {
    if (mute) callback();
    else output.write(chunk, encoding, callback);
  }
});
const rl = readline.createInterface({ input, output: promptOutput, terminal: Boolean(input.isTTY) });
const username = (cliUsername || await rl.question("管理员用户名（默认 keyi）：") || "keyi").trim().toLowerCase();
let password;
output.write("管理员密码（请使用密码管理器生成的高强度密码）：");
mute = true;
try {
  password = await rl.question("");
} finally {
  mute = false;
  output.write("\n");
  rl.close();
}
if (!/^[a-z0-9_-]{3,32}$/.test(username)) throw new Error("用户名只能包含小写字母、数字、下划线或短横线（3-32 位）");
if (password.length < 8 || password.length > 1024) throw new Error("密码长度必须为 8 到 1024 个字符");
const hash = await argon2.hash(password, { type: argon2.argon2id });
const timestamp = new Date().toISOString();
const existing = db.prepare("SELECT id FROM admins WHERE username = ?").get(username);
if (existing) {
  db.prepare("UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?").run(hash, timestamp, existing.id);
  db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(existing.id);
  console.log(`管理员 ${username} 已重置，旧会话已全部退出。`);
} else {
  db.prepare("INSERT INTO admins (username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)").run(username, hash, timestamp, timestamp);
  console.log(`管理员 ${username} 创建成功。`);
}
db.close();
