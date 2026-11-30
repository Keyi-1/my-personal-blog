import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const escapeText = source.slice(source.indexOf("function escapeText("), source.indexOf("function normalizeMarkdownLinkSyntax("));
const renderer = source.slice(source.indexOf("function markdownToHtml("), source.indexOf("function slugifyHeading("));

test("Markdown falls back to escaped text when local sanitization cannot run", () => {
  const markdown = "<em>Plain preview fixture</em>\n& more";
  const expected = "<p>&lt;em&gt;Plain preview fixture&lt;/em&gt;<br>&amp; more</p>";
  for (const DOMPurify of [undefined, { isSupported: false }, {
    isSupported: true,
    sanitize() { throw new Error("unavailable"); }
  }]) {
    const context = {
      markdown, window: { DOMPurify, marked: { parse: () => "<strong>raw HTML</strong>" } },
      mediaMarkdownToHtml: (value) => value, normalizeMarkdownLinkSyntax: (value) => value
    };
    assert.equal(runInNewContext(`${escapeText}\n${renderer}\nmarkdownToHtml(markdown)`, context), expected);
  }
});
