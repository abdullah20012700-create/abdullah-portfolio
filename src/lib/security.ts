export const ADMIN_GATE_HEADER = "x-cms-gate-token";

/**
 * Constant-time string comparison compatible with both Edge and Node runtimes.
 */
export function safeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  const maxLen = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;

  for (let i = 0; i < maxLen; i += 1) {
    const byteA = bufA[i] ?? 0;
    const byteB = bufB[i] ?? 0;
    diff |= byteA ^ byteB;
  }

  return diff === 0;
}

/**
 * Derives an internal gate token using Web Crypto SHA-256 so middleware and the
 * internal CMS page can verify rewrites without sharing mutable state.
 */
export async function deriveAdminGateToken(): Promise<string> {
  const slug = process.env.ADMIN_ROUTE_SLUG ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  if (!slug || !secret) {
    return "";
  }
  const input = new TextEncoder().encode(`cms-gate:v1:${slug}:${secret}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Normalizes a configured secret admin route slug (removes leading/trailing slashes).
 */
export function getNormalizedAdminSlug(): string {
  const raw = (process.env.ADMIN_ROUTE_SLUG ?? "").trim();
  return raw.replace(/^\/+|\/+$/g, "");
}

/**
 * Strict Content-Security-Policy & security headers for production hardening.
 */
export function buildSecurityHeaders(options: { isAdmin?: boolean } = {}): Record<string, string> {
  const isProd = process.env.NODE_ENV === "production";
  const scriptSrc = [
    "'self'",
    // Next.js hydration scripts require inline execution unless full nonce plumbing is enabled
    "'unsafe-inline'",
    ...(isProd ? [] : ["'unsafe-eval'"]),
    "https://challenges.cloudflare.com",
    "https://plausible.io",
  ];

  const umamiScriptUrl = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL;
  if (umamiScriptUrl) {
    try {
      scriptSrc.push(new URL(umamiScriptUrl).origin);
    } catch {
      // Ignore invalid optional analytics URL
    }
  }

  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://challenges.cloudflare.com",
    "connect-src 'self' https://challenges.cloudflare.com https://plausible.io https://*.sentry.io",
    "frame-src https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const headers: Record<string, string> = {
    "Content-Security-Policy": csp,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    "X-DNS-Prefetch-Control": "off",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Permitted-Cross-Domain-Policies": "none",
  };

  if (isProd) {
    headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload";
  }

  if (options.isAdmin) {
    headers["X-Robots-Tag"] = "noindex, nofollow, noarchive, nosnippet";
    headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private";
  }

  return headers;
}
