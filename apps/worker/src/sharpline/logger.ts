export function log(level: "info" | "warn" | "error", message: string, meta: Record<string, unknown> = {}) {
  console[level === "error" ? "error" : level === "warn" ? "warn" : "log"](JSON.stringify({
    ts: new Date().toISOString(),
    service: "sharpline-agent",
    level,
    message,
    ...meta,
  }));
}
