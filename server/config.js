import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config();

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 3000);
const sessionTtlDays = Number(process.env.SESSION_TTL_DAYS || 7);

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT 必须是有效端口");
if (!Number.isFinite(sessionTtlDays) || sessionTtlDays < 1 || sessionTtlDays > 30) throw new Error("SESSION_TTL_DAYS 必须在 1 到 30 之间");

export const config = {
  rootDir,
  publicDir: path.join(rootDir, "public"),
  databasePath: path.resolve(rootDir, process.env.DATABASE_PATH || "./data/site.db"),
  port,
  sessionTtlDays,
  production: process.env.NODE_ENV === "production",
  trustProxy: Number(process.env.TRUST_PROXY || 0),
  steamApiKey: process.env.STEAM_API_KEY || "",
  steamId: process.env.STEAM_ID || "76561199761105916"
};
