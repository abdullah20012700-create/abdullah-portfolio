import { NextResponse } from "next/server";
import { logger } from "./logger";
import { checkRateLimit, getClientIp, getRateLimitConfig } from "./rate-limit";
import { ApiErrorResponse } from "./types";

export function getRequestId(request: Request): string {
  const existing = request.headers.get("x-request-id")?.trim();
  if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
    return existing;
  }
  return crypto.randomUUID();
}

export function jsonError(
  status: number,
  error: string,
  code: string,
  requestId: string,
  details?: Record<string, string[]>,
  extraHeaders?: Record<string, string>
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      error,
      code,
      requestId,
      ...(details ? { details } : {}),
    },
    {
      status,
      headers: {
        "x-request-id": requestId,
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    }
  );
}

/**
 * Verifies same-origin for state-changing requests (defense-in-depth CSRF protection
 * alongside SameSite=Strict cookies).
 */
const SAFE_HOST_PATTERN = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/;

export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Allow non-browser API clients only when Sec-Fetch-Site isn't cross-site
    const fetchSite = request.headers.get("sec-fetch-site");
    return !fetchSite || fetchSite === "same-origin" || fetchSite === "none";
  }

  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))?.trim();
  if (!host || !SAFE_HOST_PATTERN.test(host)) return false;

  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.protocol !== "https:" && parsedOrigin.protocol !== "http:") {
      return false;
    }
    if (parsedOrigin.username !== "" || parsedOrigin.password !== "") {
      return false;
    }
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export async function safeParseJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function enforceRateLimit(
  request: Request,
  scope: "login" | "contact" | "admin" | "public",
  requestId: string,
  route: string,
  method: string
): NextResponse<ApiErrorResponse> | null {
  const ip = getClientIp(request);
  const rlConfig = getRateLimitConfig(scope);
  const rl = checkRateLimit(`${scope}:${ip}`, rlConfig.limit, rlConfig.windowMs);
  if (!rl.allowed) {
    logger.warn(`${scope}.rate_limited`, { requestId, route, method, status: 429 });
    return jsonError(
      429,
      "Too many requests. Please try again later.",
      "RATE_LIMITED",
      requestId,
      undefined,
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }
  return null;
}
