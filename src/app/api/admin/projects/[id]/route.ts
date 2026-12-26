import { NextResponse } from "next/server";
import { getRequestId, jsonError, safeParseJson, verifySameOrigin } from "@/lib/api-utils";
import { requireAdminSessionFromRequest } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { captureServerException } from "@/lib/monitoring/sentry";
import { checkRateLimit, getClientIp, getRateLimitConfig } from "@/lib/rate-limit";
import { removeProject, saveProject } from "@/lib/storage";
import { formatZodErrors, projectInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[a-zA-Z0-9_-]{2,64}$/;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  const requestId = getRequestId(request);
  const start = Date.now();
  const ip = getClientIp(request);
  const { id } = await context.params;

  if (!verifySameOrigin(request)) {
    return jsonError(403, "Invalid request origin", "FORBIDDEN_ORIGIN", requestId);
  }

  const session = await requireAdminSessionFromRequest(request);
  if (!session) {
    logger.warn("admin.unauthorized_project_update", {
      requestId,
      route: "/api/admin/projects/[id]",
      method: "PUT",
      status: 401,
    });
    return jsonError(401, "Unauthorized", "UNAUTHORIZED", requestId);
  }

  if (!ID_PATTERN.test(id)) {
    return jsonError(400, "Invalid project ID", "INVALID_ID", requestId);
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

  const body = await safeParseJson(request);
  if (!body) {
    return jsonError(400, "Invalid JSON payload", "INVALID_JSON", requestId);
  }

  const parsed = projectInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "Validation failed",
      "VALIDATION_ERROR",
      requestId,
      formatZodErrors(parsed.error)
    );
  }

  try {
    const updated = await saveProject({ id, ...parsed.data });
    logger.info("admin.project_updated", {
      requestId,
      route: "/api/admin/projects/[id]",
      method: "PUT",
      status: 200,
      durationMs: Date.now() - start,
      meta: { projectId: id },
    });

    return NextResponse.json(updated, {
      status: 200,
      headers: { "x-request-id": requestId, "Cache-Control": "no-store" },
    });
  } catch (err) {
    captureServerException(err, { requestId, route: "/api/admin/projects/[id]", method: "PUT" });
    return jsonError(500, "Failed to update project", "STORAGE_ERROR", requestId);
  }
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
    logger.warn("admin.unauthorized_project_delete", {
      requestId,
      route: "/api/admin/projects/[id]",
      method: "DELETE",
      status: 401,
    });
    return jsonError(401, "Unauthorized", "UNAUTHORIZED", requestId);
  }

  if (!ID_PATTERN.test(id)) {
    return jsonError(400, "Invalid project ID", "INVALID_ID", requestId);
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
    const deleted = await removeProject(id);
    if (!deleted) {
      return jsonError(404, "Project not found", "NOT_FOUND", requestId);
    }

    logger.info("admin.project_deleted", {
      requestId,
      route: "/api/admin/projects/[id]",
      method: "DELETE",
      status: 200,
      durationMs: Date.now() - start,
      meta: { projectId: id },
    });

    return NextResponse.json(
      { ok: true, id, requestId },
      { status: 200, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } }
    );
  } catch (err) {
    captureServerException(err, { requestId, route: "/api/admin/projects/[id]", method: "DELETE" });
    return jsonError(500, "Failed to delete project", "STORAGE_ERROR", requestId);
  }
}
