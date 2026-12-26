import pino from "pino";

// Plain JSON to stdout: Vercel collects it, and it needs no worker threads.
export const logger = pino({ level: process.env.LOG_LEVEL ?? "info", base: { service: "web" } });
