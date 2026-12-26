import { NextResponse } from "next/server";
import { getRequestId, jsonError, safeParseJson, verifySameOrigin } from "@/lib/api-utils";
import { requireAdminSessionFromRequest } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { captureServerException } from "@/lib/monitoring/sentry";
import { checkRateLimit, getClientIp, getRateLimitConfig } from "@/lib/rate-limit";
import { saveProject } from "@/lib/storage";
import { formatZodErrors, projectInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const start = Date.now();
  const ip = getClientIp(request);

  if (!verifySameOrigin(request)) {
    return jsonError(403, "Invalid request origin", "FORBIDDEN_ORIGIN", requestId);
  }

  const session = await requireAdminSessionFromRequest(request);
  if (!session) {
    logger.warn("admin.unauthorized_project_create", {
      requestId,
      route: "/api/admin/projects",
      method: "POST",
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
    const id = `proj-${crypto.randomUUID().slice(0, 8)}`;
    const created = await saveProject({ id, ...parsed.data });

    logger.info("admin.project_created", {
      requestId,
      route: "/api/admin/projects",
      method: "POST",
      status: 201,
      durationMs: Date.now() - start,
      meta: { projectId: id, slug: created.slug },
    });

    return NextResponse.json(created, {
      status: 201,
      headers: { "x-request-id": requestId, "Cache-Control": "no-store" },
    });
  } catch (err) {
    captureServerException(err, { requestId, route: "/api/admin/projects", method: "POST" });
    return jsonError(500, "Failed to create project", "STORAGE_ERROR", requestId);
  }
}
