import { NextResponse } from "next/server";
import { enforceRateLimit, getRequestId } from "@/lib/api-utils";
import { requireAdminSessionFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const limited = enforceRateLimit(request, "admin", requestId, "/api/auth/session", "GET");
  if (limited) return limited;

  const session = await requireAdminSessionFromRequest(request);

  return NextResponse.json(
    {
      authenticated: Boolean(session),
      expiresAt: session?.exp ? new Date(session.exp * 1000).toISOString() : null,
      requestId,
    },
    {
      status: 200,
      headers: {
        "x-request-id": requestId,
        "Cache-Control": "no-store",
      },
    }
  );
}
