import { NextResponse } from "next/server";
import { getRequestId, jsonError, safeParseJson, verifySameOrigin } from "@/lib/api-utils";
import { attachSessionCookie, signOwnerSession, verifyOwnerPassword } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { captureServerException } from "@/lib/monitoring/sentry";
import { checkRateLimit, getClientIp, getRateLimitConfig } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const start = Date.now();
  const ip = getClientIp(request);

  if (!verifySameOrigin(request)) {
    return jsonError(403, "Invalid request origin", "FORBIDDEN_ORIGIN", requestId);
  }

  const rlConfig = getRateLimitConfig("login");
  const rl = checkRateLimit(`login:${ip}`, rlConfig.limit, rlConfig.windowMs);
  if (!rl.allowed) {
    logger.warn("auth.login_rate_limited", {
      requestId,
      route: "/api/auth/login",
      method: "POST",
      status: 429,
    });
    return jsonError(
      429,
      "Too many login attempts. Please wait and try again.",
      "RATE_LIMITED",
      requestId,
      undefined,
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }

  const body = await safeParseJson(request);
  if (!body) {
    return jsonError(400, "Invalid JSON payload", "INVALID_JSON", requestId);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Invalid credentials payload", "VALIDATION_ERROR", requestId);
  }

  // Honeypot field must remain empty
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    logger.warn("auth.honeypot_triggered", {
      requestId,
      route: "/api/auth/login",
      method: "POST",
      status: 401,
    });
    return jsonError(401, "Invalid credentials", "INVALID_CREDENTIALS", requestId);
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken ?? "", ip, requestId);
  if (!turnstile.ok) {
    logger.warn("auth.turnstile_failed", {
      requestId,
      route: "/api/auth/login",
      method: "POST",
      status: 400,
      meta: { reason: turnstile.reason },
    });
    return jsonError(400, "Verification failed. Please retry.", "CAPTCHA_FAILED", requestId);
  }

  try {
    const validPassword = await verifyOwnerPassword(parsed.data.password);
    if (!validPassword) {
      logger.warn("auth.login_failed", {
        requestId,
        route: "/api/auth/login",
        method: "POST",
        status: 401,
        durationMs: Date.now() - start,
      });
      return jsonError(401, "Invalid credentials", "INVALID_CREDENTIALS", requestId);
    }

    const token = await signOwnerSession();
    const response = NextResponse.json(
      { authenticated: true, requestId },
      {
        status: 200,
        headers: {
          "x-request-id": requestId,
          "Cache-Control": "no-store",
        },
      }
    );
    attachSessionCookie(response, token);

    logger.info("auth.login_succeeded", {
      requestId,
      route: "/api/auth/login",
      method: "POST",
      status: 200,
      durationMs: Date.now() - start,
    });

    return response;
  } catch (err) {
    captureServerException(err, { requestId, route: "/api/auth/login", method: "POST" });
    return jsonError(500, "Authentication service misconfigured", "AUTH_CONFIG_ERROR", requestId);
  }
}
