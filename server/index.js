import { config } from "./config.js";
import { db } from "./db.js";
import { cleanExpiredSessions } from "./auth/service.js";
import { createApp } from "./app.js";

const cleanup = () => cleanExpiredSessions();
cleanup();
const cleanupTimer = setInterval(cleanup, 60 * 60 * 1000);
const server = createApp().listen(config.port, () => console.log(`Keyi site listening on http://localhost:${config.port}`));
const shutdown = () => { clearInterval(cleanupTimer); server.close(() => db.close()); };
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
