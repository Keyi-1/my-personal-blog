import { db } from "../server/db.js";

const body = `印象里高中在漫游数学社的时候，社团里有放过《孤独摇滚！》。当时觉得这番可无聊了，高中女孩子的内心碎碎念有什么好看的。

暑假看完MYGO以后突然觉得这种日常番有意思了，这种相互扶持、为了梦想突破自我的俗套剧情，竟然因为可爱用心甚至别致的人物刻画而变得有趣了起来。高中生平平淡淡的幸福也很珍贵啊。

**真香**，高中的我好没品。`;
const now = new Date().toISOString();
const dueDate = (days) => { const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() + days); return date.toISOString().slice(0, 10); };
db.transaction(() => {
  db.prepare("UPDATE posts SET is_featured = 0, updated_at = ? WHERE deleted_at IS NULL").run(now);
  const old = db.prepare("SELECT id, version FROM posts WHERE id = ?").get("featured");
  if (old) {
    db.prepare("UPDATE posts SET title=?, excerpt=?, body=?, published_on=?, status='published', is_featured=1, sort_order=0, media_json='{}', version=version+1, deleted_at=NULL, updated_at=? WHERE id=? AND version=?")
      .run("其实这篇还没想好写什么，嘿嘿", "不知道写什么，就先放一张《孤独摇滚！》的截图好力", body, "2026-08-26", now, "featured", old.version);
  } else {
    db.prepare("INSERT INTO posts (id,title,excerpt,body,published_on,status,is_featured,sort_order,media_json,version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .run("featured", "其实这篇还没想好写什么，嘿嘿", "不知道写什么，就先放一张《孤独摇滚！》的截图好力", body, "2026-08-26", "published", 1, 0, "{}", 1, now, now);
  }
})();
if (!db.prepare("SELECT 1 FROM todos LIMIT 1").get()) {
  const todos = [["1", "完成个人网站第一版", dueDate(0), 1], ["2", "写一篇关于最近游戏的文章", dueDate(3), 0], ["3", "整理六月拍摄的照片", dueDate(6), 0], ["4", "读完手边的书", dueDate(12), 0]];
  const insertTodo = db.prepare("INSERT INTO todos (id,text,due_date,done,sort_order,created_at,updated_at) VALUES (?,?,?,?,?,?,?)");
  db.transaction(() => todos.forEach(([id, text, due, done], sortOrder) => insertTodo.run(id, text, due, done, sortOrder, now, now)))();
}
console.log(db.prepare("SELECT id, title, published_on, is_featured, version FROM posts WHERE id = 'featured'").get());
db.close();
