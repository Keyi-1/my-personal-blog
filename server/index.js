import { config } from "./config.js";
import { db } from "./db.js";
import { cleanExpiredSessions } from "./auth/service.js";
import { createApp } from "./app.js";

const cleanup = () => cleanExpiredSessions();
cleanup();
const cleanupTimer = setInterval(cleanup, 60 * 60 * 1000);
const server = createApp().listen(config.port, "127.0.0.1", () => console.log(`Keyi site listening on http://127.0.0.1:${config.port}`));
const shutdown = () => { clearInterval(cleanupTimer); server.close(() => db.close()); };
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
