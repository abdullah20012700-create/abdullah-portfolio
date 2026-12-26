import { NextResponse } from "next/server";
import { enforceRateLimit, getRequestId, jsonError, verifySameOrigin } from "@/lib/api-utils";
import { clearSessionCookie } from "@/lib/auth";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  if (!verifySameOrigin(request)) {
    return jsonError(403, "Invalid request origin", "FORBIDDEN_ORIGIN", requestId);
  }
  const limited = enforceRateLimit(request, "admin", requestId, "/api/auth/logout", "POST");
  if (limited) return limited;

  const response = NextResponse.json(
    { ok: true, requestId },
    { status: 200, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } }
  );
  clearSessionCookie(response);

  logger.info("auth.logout", {
    requestId,
    route: "/api/auth/logout",
    method: "POST",
    status: 200,
  });

  return response;
}
