import { NextResponse } from "next/server";
import { getRequestId } from "@/lib/api-utils";
import { isEmailNotificationConfigured } from "@/lib/email";
import { logger } from "@/lib/logger";
import { getNormalizedAdminSlug } from "@/lib/security";
import { getStorageMode, isContactDeliveryAvailable } from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/storage/supabase-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const start = Date.now();
  const payload = {
    status: "ok",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    storageMode: getStorageMode(),
    capabilities: {
      supabase: isSupabaseConfigured(),
      adminAuth: Boolean(
        getNormalizedAdminSlug() &&
          process.env.ADMIN_PASSWORD_HASH?.trim() &&
          (process.env.SESSION_SECRET?.length ?? 0) >= 32
      ),
      turnstile: Boolean(
        process.env.TURNSTILE_SECRET_KEY?.trim() &&
          process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
      ),
      emailAlerts: isEmailNotificationConfigured(),
      contactDelivery: isContactDeliveryAvailable(),
    },
    version: "1.0.0",
    requestId,
  };

  logger.info("health.check", {
    requestId,
    route: "/api/health",
    method: "GET",
    status: 200,
    durationMs: Date.now() - start,
  });

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
      "x-request-id": requestId,
    },
  });
}
