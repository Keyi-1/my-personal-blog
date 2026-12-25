import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const app = readFileSync("public/app.js", "utf8");
const context = { URL, URLSearchParams };
runInNewContext(readFileSync("public/vendor/web/marked.umd.js", "utf8"), context);
const parser = runInNewContext(
  app.slice(app.indexOf("function escapeText"), app.indexOf("function normalizeMarkdownLinkSyntax")) +
  app.slice(app.indexOf("const markdownMathDelimiters"), app.indexOf("function markdownToHtml")) +
  "createMathMarkdownParser(marked.Marked)", context
);
const embed = '<iframe src="//player.bilibili.com/player.html?isOutside=true&aid=117462825764779&bvid=BV1LDnG6JEkw&cid=42853793961&p=1" scrolling="no" border="0" frameborder="no" framespacing="0" allowfullscreen="true"></iframe>';

test("Bilibili accepts a standalone embed, the pasted image wrapper and a video link", () => {
  for (const line of [embed, "![](" + embed + ")", "https://www.bilibili.com/video/BV1LDnG6JEkw/?p=2"]) {
    const html = parser.parse("正文\n" + line + "\n下一段");
    assert.match(html, /class="bilibili-video"/);
    assert.match(html, /bvid=BV1LDnG6JEkw/);
    assert.match(html, /autoplay=0/);
    assert.match(html, line.includes("iframe") ? /cid=42853793961/ : /p=2/);
    assert.doesNotMatch(html, /<iframe|!\[\]/);
  }
});

test("Bilibili does not turn code examples or untrusted URLs into players", () => {
  for (const line of ["~~~\n" + embed + "\n~~~", embed.replace("bilibili.com", "bilibili.com.example.org"), embed.replace("BV1", "bad")]) {
    assert.doesNotMatch(parser.parse(line), /class="bilibili-video"/);
  }
  assert.match(parser.parse("![photo](photo.jpg)"), /<img/);
});
