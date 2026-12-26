import { NextResponse } from "next/server";
import { getRequestId, jsonError, safeParseJson, verifySameOrigin } from "@/lib/api-utils";
import { logger } from "@/lib/logger";
import { captureServerException } from "@/lib/monitoring/sentry";
import { checkRateLimit, getClientIp, getRateLimitConfig } from "@/lib/rate-limit";
import { isContactDeliveryAvailable, persistContactMessage } from "@/lib/storage";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { contactMessageSchema, formatZodErrors } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const start = Date.now();
  const ip = getClientIp(request);

  if (!verifySameOrigin(request)) {
    return jsonError(403, "Invalid request origin", "FORBIDDEN_ORIGIN", requestId);
  }

  const rlConfig = getRateLimitConfig("contact");
  const rl = checkRateLimit(`contact:${ip}`, rlConfig.limit, rlConfig.windowMs);
  if (!rl.allowed) {
    logger.warn("contact.rate_limited", { requestId, route: "/api/contact", method: "POST", status: 429 });
    return jsonError(
      429,
      "Too many messages sent. Please try again later.",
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

  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "Please check the highlighted fields",
      "VALIDATION_ERROR",
      requestId,
      formatZodErrors(parsed.error)
    );
  }

  // Honeypot trap: silently succeed for bots without storing data
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    logger.warn("contact.honeypot_triggered", {
      requestId,
      route: "/api/contact",
      method: "POST",
      status: 200,
    });
    return NextResponse.json({ ok: true, requestId }, { status: 200 });
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken ?? "", ip, requestId);
  if (!turnstile.ok) {
    logger.warn("contact.turnstile_failed", {
      requestId,
      route: "/api/contact",
      method: "POST",
      status: 400,
      meta: { reason: turnstile.reason },
    });
    return jsonError(400, "Human verification failed. Please retry.", "CAPTCHA_FAILED", requestId);
  }

  if (!isContactDeliveryAvailable()) {
    logger.error("contact.delivery_unconfigured", {
      requestId,
      route: "/api/contact",
      method: "POST",
      status: 503,
    });
    return jsonError(
      503,
      "Contact form is temporarily unavailable. Please use WhatsApp or direct email.",
      "SERVICE_UNAVAILABLE",
      requestId
    );
  }

  try {
    await persistContactMessage(
      {
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
      },
      requestId
    );

    logger.info("contact.submitted", {
      requestId,
      route: "/api/contact",
      method: "POST",
      status: 201,
      durationMs: Date.now() - start,
      meta: { subjectLength: parsed.data.subject.length },
    });

    return NextResponse.json(
      { ok: true, requestId },
      { status: 201, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const isUnconfigured =
      err instanceof Error && err.message === "CONTACT_DELIVERY_UNCONFIGURED";
    if (isUnconfigured) {
      return jsonError(
        503,
        "Contact form is temporarily unavailable. Please use WhatsApp or direct email.",
        "SERVICE_UNAVAILABLE",
        requestId
      );
    }
    captureServerException(err, { requestId, route: "/api/contact", method: "POST" });
    return jsonError(500, "Unable to send message right now", "CONTACT_ERROR", requestId);
  }
}
