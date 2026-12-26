// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getCv } from "@/app/api/cv/route";
import { GET as getHealth } from "@/app/api/health/route";
import { POST as submitContact } from "@/app/api/contact/route";
import { resetRateLimitsForTests } from "@/lib/rate-limit";

vi.mock("@/lib/github", () => ({
  mergeGitHubProjects: vi.fn(async (projects) => projects),
}));

describe("Public API routes (/api/health, /api/contact, /api/cv)", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns health readiness capabilities without exposing secrets", async () => {
    const req = new Request("http://localhost:3000/api/health");
    const res = await getHealth(req);
    expect(res.status).toBe(200);

    const json = (await res.json()) as {
      status: string;
      storageMode: string;
      capabilities: Record<string, boolean>;
    };

    expect(json.status).toBe("ok");
    expect(json.storageMode).toBe("local-json");
    expect(typeof json.capabilities.supabase).toBe("boolean");
    expect(typeof json.capabilities.adminAuth).toBe("boolean");
    expect(typeof json.capabilities.contactDelivery).toBe("boolean");
  });

  it("returns 400 on invalid contact submission and 200 silently for honeypot", async () => {
    const invalidReq = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
      body: JSON.stringify({ name: "A", email: "bad", subject: "x", message: "short" }),
    });
    expect((await submitContact(invalidReq)).status).toBe(400);

    const honeypotReq = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
      body: JSON.stringify({
        name: "Bot Name",
        email: "bot@example.com",
        subject: "Spam offer",
        message: "This is an automated message caught by honeypot.",
        website: "https://spam.example",
      }),
    });
    expect((await submitContact(honeypotReq)).status).toBe(200);
  });

  it("fails loudly with 503 in production when no contact delivery backend is configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLOW_MISSING_TURNSTILE_IN_PROD", "true");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("RESEND_API_KEY", "");

    const req = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
      body: JSON.stringify({
        name: "Client Name",
        email: "client@example.com",
        subject: "Backend API Inquiry",
        message: "Hello Abdullah, we want to discuss building a Node.js API.",
        website: "",
      }),
    });

    const res = await submitContact(req);
    expect(res.status).toBe(503);
  });

  it("generates downloadable Arabic CV and previewable English CV", async () => {
    const arRes = await getCv(new Request("http://localhost:3000/api/cv?lang=ar"));
    expect(arRes.status).toBe(200);
    expect(arRes.headers.get("content-disposition")).toContain('attachment; filename="CV-Arabic.html"');
    const arHtml = await arRes.text();
    expect(arHtml).toContain('dir="rtl"');

    const previewRes = await getCv(
      new Request("http://localhost:3000/api/cv?lang=en&mode=preview")
    );
    expect(previewRes.status).toBe(200);
    expect(previewRes.headers.get("content-disposition")).toContain(
      'inline; filename="CV-English.html"'
    );
    const previewHtml = await previewRes.text();
    expect(previewHtml).toContain("Print / Save as PDF");
  });
});
