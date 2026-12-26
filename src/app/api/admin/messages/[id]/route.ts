import { NextResponse } from "next/server";
import { getRequestId, jsonError, verifySameOrigin } from "@/lib/api-utils";
import { requireAdminSessionFromRequest } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { captureServerException } from "@/lib/monitoring/sentry";
import { checkRateLimit, getClientIp, getRateLimitConfig } from "@/lib/rate-limit";
import { removeContactMessage } from "@/lib/storage";

export const dynamic = "force-dynamic";

const MESSAGE_ID_PATTERN = /^[a-zA-Z0-9_-]{2,64}$/;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  const requestId = getRequestId(request);
  const start = Date.now();
  const ip = getClientIp(request);
  const { id } = await context.params;

  if (!verifySameOrigin(request)) {
    return jsonError(403, "Invalid request origin", "FORBIDDEN_ORIGIN", requestId);
  }

  const session = await requireAdminSessionFromRequest(request);
  if (!session) {
    logger.warn("admin.unauthorized_message_delete", {
      requestId,
      route: "/api/admin/messages/[id]",
      method: "DELETE",
      status: 401,
    });
    return jsonError(401, "Unauthorized", "UNAUTHORIZED", requestId);
  }

  if (!MESSAGE_ID_PATTERN.test(id)) {
    return jsonError(400, "Invalid message ID", "INVALID_ID", requestId);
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
    const deleted = await removeContactMessage(id);
    if (!deleted) {
      return jsonError(404, "Message not found", "NOT_FOUND", requestId);
    }

    logger.info("admin.message_deleted", {
      requestId,
      route: "/api/admin/messages/[id]",
      method: "DELETE",
      status: 200,
      durationMs: Date.now() - start,
      meta: { messageId: id },
    });

    return NextResponse.json(
      { ok: true, id, requestId },
      { status: 200, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } }
    );
  } catch (err) {
    captureServerException(err, {
      requestId,
      route: "/api/admin/messages/[id]",
      method: "DELETE",
    });
    return jsonError(500, "Failed to delete message", "STORAGE_ERROR", requestId);
  }
}
