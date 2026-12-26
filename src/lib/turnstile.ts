import { logger } from "./logger";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export interface TurnstileVerification {
  ok: boolean;
  reason?: string;
}

/**
 * Verifies a Cloudflare Turnstile token server-side.
 * - In production with TURNSTILE_SECRET_KEY configured: strictly enforced.
 * - In local development without TURNSTILE_SECRET_KEY: explicitly bypassed.
 * - In production without TURNSTILE_SECRET_KEY: logs a warning and fails closed
 *   unless ALLOW_MISSING_TURNSTILE_IN_PROD=true is explicitly set.
 */
export async function verifyTurnstileToken(
  token: string,
  remoteIp: string,
  requestId: string
): Promise<TurnstileVerification> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();

  if (!secret) {
    if (process.env.NODE_ENV !== "production") {
      return { ok: true, reason: "dev-bypass" };
    }
    if (process.env.ALLOW_MISSING_TURNSTILE_IN_PROD === "true") {
      logger.warn("turnstile.skipped_missing_secret", { requestId });
      return { ok: true, reason: "explicit-prod-bypass" };
    }
    logger.error("turnstile.secret_missing_in_prod", { requestId });
    return { ok: false, reason: "misconfigured" };
  }

  if (!token) {
    return { ok: false, reason: "missing-token" };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      ...(remoteIp && remoteIp !== "unknown" ? { remoteip: remoteIp } : {}),
    });

    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    });

    if (!response.ok) {
      logger.warn("turnstile.upstream_error", {
        requestId,
        status: response.status,
      });
      return { ok: false, reason: "upstream-error" };
    }

    const result = (await response.json()) as { success?: boolean };
    return { ok: Boolean(result.success), reason: result.success ? undefined : "invalid-token" };
  } catch (err) {
    logger.error("turnstile.network_failure", {
      requestId,
      meta: { error: err instanceof Error ? err.message : "unknown" },
    });
    return { ok: false, reason: "network-error" };
  }
}
