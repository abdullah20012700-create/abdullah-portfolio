/**
 * Sliding-window rate limiter.
 * For single-instance deployments this works out of the box.
 * For multi-region serverless scaling, swap the backing store with Upstash Redis
 * using the same `RateLimitResult` contract.
 */

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();
const MAX_BUCKETS = 10_000;

export function getClientIp(request: Request): string {
  // Prefer edge-verified headers over client-appendable X-Forwarded-For
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "unknown";
}

function pruneBuckets(now: number, windowMs: number): void {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, entry] of buckets.entries()) {
    const latest = entry.timestamps[entry.timestamps.length - 1] ?? 0;
    if (now - latest > windowMs) {
      buckets.delete(key);
    }
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now()
): RateLimitResult {
  pruneBuckets(now, windowMs);

  const entry = buckets.get(key) ?? { timestamps: [] };
  const valid = entry.timestamps.filter((ts) => now - ts < windowMs);

  if (valid.length >= limit) {
    const oldest = valid[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, { timestamps: valid });
    return {
      allowed: false,
      limit,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  valid.push(now);
  buckets.set(key, { timestamps: valid });

  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - valid.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}

export function getRateLimitConfig(scope: "login" | "contact" | "admin" | "public"): {
  limit: number;
  windowMs: number;
} {
  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000;
  if (scope === "login") {
    return { limit: Number(process.env.RATE_LIMIT_LOGIN_MAX) || 5, windowMs };
  }
  if (scope === "contact") {
    return { limit: Number(process.env.RATE_LIMIT_CONTACT_MAX) || 5, windowMs };
  }
  if (scope === "public") {
    return { limit: Number(process.env.RATE_LIMIT_PUBLIC_MAX) || 60, windowMs };
  }
  return { limit: Number(process.env.RATE_LIMIT_ADMIN_MAX) || 30, windowMs };
}
