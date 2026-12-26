import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_GATE_HEADER,
  buildSecurityHeaders,
  deriveAdminGateToken,
  getNormalizedAdminSlug,
  safeEqual,
} from "@/lib/security";

function applyHeaders(response: NextResponse, headers: Record<string, string>): NextResponse {
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}

function isBlockedProbePath(trimmedPath: string): boolean {
  const lower = trimmedPath.toLowerCase();
  if (
    lower === "cms-gate" ||
    lower.startsWith("cms-gate/") ||
    lower === "admin" ||
    lower.startsWith("admin/") ||
    lower === "dashboard" ||
    lower.startsWith("dashboard/") ||
    lower === "wp-admin" ||
    lower.startsWith("wp-admin/") ||
    lower === "wp-login.php" ||
    lower === "phpmyadmin" ||
    lower.startsWith("phpmyadmin/")
  ) {
    return true;
  }
  // Block hidden dotfiles/directories (e.g., .env, .git, .vercel) except .well-known
  const firstSegment = lower.split("/")[0] ?? "";
  if (firstSegment.startsWith(".") && firstSegment !== ".well-known") {
    return true;
  }
  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const rawPathname = request.url;
  const trimmedPath = pathname.replace(/^\/+|\/+$/g, "");
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();

  // Block protocol-relative open redirects (//evil.com), backslashes, and encoded slash probes
  if (
    pathname.startsWith("//") ||
    /\\|%5c/i.test(pathname) ||
    /^https?:\/\/[^/]+\/\//i.test(rawPathname)
  ) {
    const res = new NextResponse("Not Found", { status: 404 });
    return applyHeaders(res, buildSecurityHeaders({ isAdmin: true }));
  }

  // Block direct access to internal CMS route, guessed admin paths, and hidden dotfiles
  if (isBlockedProbePath(trimmedPath)) {
    const res = new NextResponse("Not Found", { status: 404 });
    return applyHeaders(res, buildSecurityHeaders({ isAdmin: true }));
  }

  // Secret hidden Admin CMS route: rewrite /<ADMIN_ROUTE_SLUG> -> /cms-gate
  const secretSlug = getNormalizedAdminSlug();
  if (secretSlug && safeEqual(trimmedPath, secretSlug)) {
    const gateToken = await deriveAdminGateToken();
    if (!gateToken) {
      const res = new NextResponse("Not Found", { status: 404 });
      return applyHeaders(res, buildSecurityHeaders({ isAdmin: true }));
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete("x-middleware-subrequest");
    requestHeaders.set(ADMIN_GATE_HEADER, gateToken);
    requestHeaders.set("x-request-id", requestId);

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = "/cms-gate";

    const res = NextResponse.rewrite(rewriteUrl, {
      request: { headers: requestHeaders },
    });
    res.headers.set("x-request-id", requestId);
    return applyHeaders(res, buildSecurityHeaders({ isAdmin: true }));
  }

  const isAdminApi = pathname.startsWith("/api/admin") || pathname.startsWith("/api/auth");
  const requestHeaders = new Headers(request.headers);
  // Strip spoofable internal headers on all forwarded requests
  requestHeaders.delete(ADMIN_GATE_HEADER);
  requestHeaders.delete("x-middleware-subrequest");
  requestHeaders.set("x-request-id", requestId);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("x-request-id", requestId);

  return applyHeaders(response, buildSecurityHeaders({ isAdmin: isAdminApi }));
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static Next.js assets and favicon.
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|opengraph-image.png).*)",
  ],
};
