export type LogLevel = "debug" | "info" | "warn" | "error";

const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "admin_password_hash",
  "admin_route_slug",
  "session_secret",
  "token",
  "jwt",
  "cookie",
  "set-cookie",
  "authorization",
  "turnstiletoken",
  "cf-turnstile-response",
  "secret",
  "apikey",
  "service_role_key",
  "supabase_service_role_key",
  "resend_api_key",
  "email", // avoid logging contact PII
  "message", // avoid logging raw contact form message bodies (PII)
]);

export function redactSensitiveData(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[MAX_DEPTH]";
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.length > 500 ? `${value.slice(0, 500)}…[truncated]` : value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactSensitiveData(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(key.toLowerCase())) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactSensitiveData(val, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  event: string;
  requestId?: string;
  route?: string;
  method?: string;
  status?: number;
  durationMs?: number;
  meta?: Record<string, unknown>;
}

function writeLog(entry: LogEntry): void {
  const payload = JSON.stringify({
    ...entry,
    meta: entry.meta ? redactSensitiveData(entry.meta) : undefined,
  });

  if (entry.level === "error") {
    console.error(payload);
  } else if (entry.level === "warn") {
    console.warn(payload);
  } else {
    // Use warn-free structured output via process.stdout in Node when available
    if (typeof process !== "undefined" && process.stdout?.write) {
      process.stdout.write(`${payload}\n`);
    } else {
      console.warn(payload);
    }
  }
}

export const logger = {
  info(event: string, context: Omit<LogEntry, "timestamp" | "level" | "event"> = {}) {
    writeLog({ timestamp: new Date().toISOString(), level: "info", event, ...context });
  },
  warn(event: string, context: Omit<LogEntry, "timestamp" | "level" | "event"> = {}) {
    writeLog({ timestamp: new Date().toISOString(), level: "warn", event, ...context });
  },
  error(event: string, context: Omit<LogEntry, "timestamp" | "level" | "event"> = {}) {
    writeLog({ timestamp: new Date().toISOString(), level: "error", event, ...context });
  },
};
