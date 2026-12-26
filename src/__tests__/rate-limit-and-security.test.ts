// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { redactSensitiveData } from "@/lib/logger";
import { checkRateLimit, getClientIp, resetRateLimitsForTests } from "@/lib/rate-limit";
import { buildSecurityHeaders, safeEqual } from "@/lib/security";

describe("Security headers, rate limiting & logging redaction", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
  });

  it("enforces sliding-window rate limits accurately", () => {
    const now = 1_000_000;
    expect(checkRateLimit("login:1.2.3.4", 2, 60_000, now).allowed).toBe(true);
    expect(checkRateLimit("login:1.2.3.4", 2, 60_000, now + 1000).allowed).toBe(true);

    const blocked = checkRateLimit("login:1.2.3.4", 2, 60_000, now + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // After window expires, requests are allowed again
    expect(checkRateLimit("login:1.2.3.4", 2, 60_000, now + 61_000).allowed).toBe(true);
  });

  it("prefers edge-verified IP headers over client X-Forwarded-For", () => {
    const req = new Request("http://localhost:3000/api/contact", {
      headers: {
        "x-forwarded-for": "10.0.0.99, 192.168.1.1",
        "x-real-ip": "203.0.113.5",
        "x-vercel-forwarded-for": "198.51.100.7",
      },
    });
    expect(getClientIp(req)).toBe("198.51.100.7");

    const realIpReq = new Request("http://localhost:3000/api/contact", {
      headers: {
        "x-forwarded-for": "10.0.0.99",
        "x-real-ip": "203.0.113.5",
      },
    });
    expect(getClientIp(realIpReq)).toBe("203.0.113.5");
  });

  it("compares strings accurately with safeEqual", () => {
    expect(safeEqual("admin-secret-123", "admin-secret-123")).toBe(true);
    expect(safeEqual("admin-secret-123", "admin-secret-124")).toBe(false);
    expect(safeEqual("short", "longer-string")).toBe(false);
  });

  it("builds required hardening headers including X-Robots-Tag for admin", () => {
    const publicHeaders = buildSecurityHeaders();
    expect(publicHeaders["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(publicHeaders["X-Frame-Options"]).toBe("DENY");
    expect(publicHeaders["X-Content-Type-Options"]).toBe("nosniff");
    expect(publicHeaders["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(publicHeaders["Cross-Origin-Resource-Policy"]).toBe("same-origin");
    expect(publicHeaders["X-Permitted-Cross-Domain-Policies"]).toBe("none");
    expect(publicHeaders["X-Robots-Tag"]).toBeUndefined();

    const adminHeaders = buildSecurityHeaders({ isAdmin: true });
    expect(adminHeaders["X-Robots-Tag"]).toContain("noindex");
    expect(adminHeaders["Cache-Control"]).toContain("no-store");
  });

  it("redacts secrets, emails, and contact message bodies in structured logs", () => {
    const redacted = redactSensitiveData({
      password: "super-secret-password",
      authorization: "Bearer xyz",
      email: "private@example.com",
      message: "Private user message",
      route: "/api/auth/login",
    }) as Record<string, unknown>;

    expect(redacted.password).toBe("[REDACTED]");
    expect(redacted.authorization).toBe("[REDACTED]");
    expect(redacted.email).toBe("[REDACTED]");
    expect(redacted.message).toBe("[REDACTED]");
    expect(redacted.route).toBe("/api/auth/login");
  });
});
