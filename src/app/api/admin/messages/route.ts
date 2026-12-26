import { NextResponse } from "next/server";
import { getRequestId, jsonError, verifySameOrigin } from "@/lib/api-utils";
import { requireAdminSessionFromRequest } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { captureServerException } from "@/lib/monitoring/sentry";
import { checkRateLimit, getClientIp, getRateLimitConfig } from "@/lib/rate-limit";
import { getContactMessages } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const start = Date.now();
  const ip = getClientIp(request);

  if (!verifySameOrigin(request)) {
    return jsonError(403, "Invalid request origin", "FORBIDDEN_ORIGIN", requestId);
  }

  const session = await requireAdminSessionFromRequest(request);
  if (!session) {
    logger.warn("admin.unauthorized_messages_list", {
      requestId,
      route: "/api/admin/messages",
      method: "GET",
      status: 401,
    });
    return jsonError(401, "Unauthorized", "UNAUTHORIZED", requestId);
  }

  const rlConfig = getRateLimitConfig("admin");
  const rl = checkRateLimit(`admin:${ip}`, rlConfig.limit, rlConfig.windowMs);
  if (!rl.allowed) {
    return jsonError(
      429,
      "Too many admin requests",
      "RATE_LIMITED",
      requestId,
      undefined,
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }

  try {
    const messages = await getContactMessages();
    logger.info("admin.messages_listed", {
      requestId,
      route: "/api/admin/messages",
      method: "GET",
      status: 200,
      durationMs: Date.now() - start,
      meta: { count: messages.length },
    });

    return NextResponse.json(
      { messages, requestId },
      { status: 200, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } }
    );
  } catch (err) {
    captureServerException(err, { requestId, route: "/api/admin/messages", method: "GET" });
    return jsonError(500, "Failed to load contact messages", "STORAGE_ERROR", requestId);
  }
}
