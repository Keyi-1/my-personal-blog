import fs from "node:fs";
import { importContent } from "../server/content/snapshot.js";

const [file, operation] = process.argv.slice(2);
if (!file || !["--dry-run", "--apply"].includes(operation)) throw new Error("用法：npm run import-local -- export.json --dry-run|--apply");
const snapshot = JSON.parse(fs.readFileSync(file, "utf8"));
const result = await importContent(snapshot, { dryRun: operation === "--dry-run" });
console.log(JSON.stringify(result, null, 2));
