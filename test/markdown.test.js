import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import * as marked from "marked";
import katex from "katex";

const source = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const escapeText = source.slice(source.indexOf("function escapeText("), source.indexOf("function normalizeMarkdownLinkSyntax("));
const renderer = source.slice(source.indexOf("const markdownMathDelimiters"), source.indexOf("function slugifyHeading("));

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

test("Markdown preserves TeX across line breaks and before KaTeX rendering", () => {
  const markdown = [
    String.raw`求和形式：$$`,
    String.raw`I(X;Y)=\sum_{x}\sum_{y}p(x,y)\log_2\frac{p(x,y)}{p(x)p(y)}`,
    "$$",
    "",
    String.raw`$$ m(s)=\frac{\sum_{\substack{w\in\mathcal W\\w\models s}}p(w)}{\sum_{w\in\mathcal W}p(w)} $$`,
    "",
    String.raw`$$ \|\mu_D-\mu_{\hat D}\|_2^2+\operatorname{Tr}\!\left[\Sigma_D+\Sigma_{\hat D}\right] $$`,
    "",
    String.raw`其中 \(x_1\) 满足 $x_1<y_2$。`
  ].join("\n");
  const context = {
    markdown, window: { marked, DOMPurify: { isSupported: true, sanitize: (html) => html } },
    mediaMarkdownToHtml: (value) => value, normalizeMarkdownLinkSyntax: (value) => value
  };
  const html = runInNewContext(`${escapeText}\n${renderer}\nmarkdownToHtml(markdown)`, context);
  const formulas = [...html.matchAll(/<(span|div) class="markdown-math">([^<]+)<\/\1>/g)].map(([, , tex]) => tex);
  assert.equal(formulas.length, 5);
  assert.match(html, /x_1&lt;y_2/);
  for (const tex of formulas) {
    const display = tex.startsWith("$$");
    const offset = display || tex.startsWith("\\(") ? 2 : 1;
    assert.doesNotThrow(() => katex.renderToString(tex.slice(offset, -offset).replaceAll("&lt;", "<"), {
      displayMode: display,
      throwOnError: true
    }));
  }
  assert.match(formulas[0], /\$\$\nI\(X;Y\)/);
  assert.ok(formulas[1].includes(String.raw`\mathcal W\\w\models`));
  assert.ok(formulas[2].includes(String.raw`\|\mu_D`));
});
