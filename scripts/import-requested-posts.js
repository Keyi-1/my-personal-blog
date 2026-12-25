import fs from "node:fs";
import path from "node:path";
import { db } from "../server/db.js";
import { restoreSummerSong } from "../server/content/summer-song.js";

const sources = [
  ["T:/Documents/Obsidian Vault/写在20岁的暑假.md", "note-01", "写在20岁的暑假", "关于20岁的失恋、1/4吊子的人生，以及喂给自己的鸡汤。"],
  ["T:/Documents/Obsidian Vault/Markdown 语法.md", "note-02", "Obsidian中的Markdown语法", "学用 Obsidian 时记录的 Markdown 语法。"]
];
const now = new Date().toISOString();
const readPost = ([file, id, title, excerpt], sortOrder) => {
  const source = fs.readFileSync(path.resolve(file), "utf8");
  const date = source.match(/^date:\s*(\d{4}-\d{2}-\d{2})\s*$/m)?.[1];
  if (!date) throw new Error(`${file} 缺少有效 date`);
  const body = source.replace(/^---[\s\S]*?---\s*/, "").replace(/!\[\[([^\]]+)\]\]/g, "![$1](assets/$1)").trim();
  return { id, title, excerpt, body, publishedOn: date, status: "published", featured: false, sortOrder, media: {} };
};
const posts = sources.map(readPost);
const write = db.transaction(() => {
  for (const post of posts) {
    const old = db.prepare("SELECT version FROM posts WHERE id=?").get(post.id);
    if (old) {
      db.prepare("UPDATE posts SET title=?,excerpt=?,body=?,published_on=?,status=?,sort_order=?,media_json=?,deleted_at=NULL,version=version+1,updated_at=? WHERE id=?").run(post.title,post.excerpt,post.body,post.publishedOn,post.status,post.sortOrder,JSON.stringify(post.media),now,post.id);
    } else {
      db.prepare("INSERT INTO posts (id,title,excerpt,body,published_on,status,is_featured,sort_order,media_json,version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").run(post.id,post.title,post.excerpt,post.body,post.publishedOn,post.status,0,post.sortOrder,JSON.stringify(post.media),1,now,now);
    }
  }
  db.exec(restoreSummerSong);
});
write();
console.log(posts.map((post) => `${post.id}: ${post.title}`).join("\n"));
db.close();
