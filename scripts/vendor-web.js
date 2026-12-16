import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const packages = path.join(root, "node_modules");
const target = path.join(root, "public/vendor/web");

async function copy(packageName, source, destination) {
  const output = path.join(target, destination);
  await mkdir(path.dirname(output), { recursive: true });
  await copyFile(path.join(packages, packageName, source), output);
}

const assets = [
  ["dompurify", "dist/purify.min.js", "purify.min.js"],
  ["marked", "lib/marked.umd.js", "marked.umd.js"],
  ["lucide", "dist/umd/lucide.min.js", "lucide.min.js"],
  ["@highlightjs/cdn-assets", "highlight.min.js", "highlight.min.js"],
  ["katex", "dist/katex.min.js", "katex.min.js"],
  ["katex", "dist/katex.min.css", "katex.min.css"],
  ["katex", "dist/contrib/auto-render.min.js", "auto-render.min.js"]
];
const fonts = [
  ["@fontsource/dm-mono", "400.css"],
  ["@fontsource/dm-mono", "500.css"],
  ["@fontsource-variable/space-grotesk", "index.css"]
];

for (const [packageName, source, destination] of assets) await copy(packageName, source, destination);
const katexFonts = await readdir(path.join(packages, "katex/dist/fonts"));
for (const font of katexFonts) await copy("katex", `dist/fonts/${font}`, `fonts/${font}`);

const fontStyles = [];
for (const [packageName, source] of fonts) {
  const css = await readFile(path.join(packages, packageName, source), "utf8");
  for (const [reference] of css.matchAll(/files\/[\w.-]+/g)) await copy(packageName, reference, reference);
  fontStyles.push(css.replaceAll("Space Grotesk Variable", "Space Grotesk"));
}
await writeFile(path.join(target, "site-fonts.css"), fontStyles.join("\n"));
await build({
  entryPoints: [path.join(root, "public/models.js")],
  outfile: path.join(target, "keyi-scenes.min.js"),
  bundle: true,
  loader: { ".webp": "dataurl" },
  format: "iife",
  globalName: "KeyiScenes",
  minify: true,
  target: "es2020"
});
for (const packageName of new Set(["three", ...[...assets, ...fonts].map(([name]) => name)])) {
  await copy(packageName, "LICENSE", `licenses/${packageName.replaceAll("/", "-").replace(/^@/, "")}.txt`);
}
