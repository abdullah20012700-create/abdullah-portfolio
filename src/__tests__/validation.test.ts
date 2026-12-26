// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  buildWhatsAppUrl,
  contactMessageSchema,
  isSafeHttpOrRelativeUrl,
  projectInputSchema,
  sanitizePlainText,
  socialLinksSchema,
  toSafeHref,
  toSafeMailtoHref,
} from "@/lib/validation";

describe("Input validation, link-injection defense & sanitization", () => {
  it("strips control characters and angle brackets from plain text", () => {
    expect(sanitizePlainText("  Hello <script>alert(1)</script>\u0007  ")).toBe(
      "Hello scriptalert(1)/script"
    );
  });

  it("allows https/http URLs and blocks link/protocol/credential/CRLF injection", () => {
    expect(isSafeHttpOrRelativeUrl("https://github.com/example")).toBe(true);
    expect(isSafeHttpOrRelativeUrl("http://localhost:3000")).toBe(true);
    expect(isSafeHttpOrRelativeUrl("/api/cv", true)).toBe(true);
    expect(isSafeHttpOrRelativeUrl("//evil.example", true)).toBe(false);
    expect(isSafeHttpOrRelativeUrl("/%2f/evil.example", true)).toBe(false);
    expect(isSafeHttpOrRelativeUrl("/\\evil.example", true)).toBe(false);
    expect(isSafeHttpOrRelativeUrl("https://trusted.com@evil.example")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("https://example.com\r\nLocation: evil.com")).toBe(
      false
    );
    expect(isSafeHttpOrRelativeUrl("javascript:alert(1)", true)).toBe(false);
    expect(isSafeHttpOrRelativeUrl("data:text/html,<script>alert(1)</script>")).toBe(
      false
    );
    expect(toSafeHref("javascript:alert(1)")).toBe("");
    expect(toSafeHref("https://github.com/example")).toBe("https://github.com/example");
    expect(toSafeMailtoHref("dev@example.com?subject=hack")).toBe("");
    expect(toSafeMailtoHref("dev@example.com")).toBe("mailto:dev@example.com");
  });

  it("validates project payloads and rejects unsafe liveUrl", () => {
    const bad = projectInputSchema.safeParse({
      slug: "Bad Slug!",
      title: { en: "Demo", ar: "تجربة" },
      description: { en: "A project", ar: "مشروع" },
      category: "backend",
      techStack: ["TypeScript"],
      liveUrl: "javascript:void(0)",
      githubUrl: "https://github.com/example/repo",
    });
    expect(bad.success).toBe(false);

    const good = projectInputSchema.safeParse({
      slug: "secure-api",
      title: { en: "Secure API", ar: "واجهة آمنة" },
      description: { en: "Clean Node.js service", ar: "خدمة Node.js نظيفة" },
      category: "backend",
      techStack: ["TypeScript", "Node.js"],
      liveUrl: "https://example.com",
      githubUrl: "https://github.com/example/secure-api",
      featured: true,
      order: 1,
    });
    expect(good.success).toBe(true);
  });

  it("normalizes WhatsApp numbers and builds safe wa.me QR URLs", () => {
    const parsed = socialLinksSchema.safeParse({
      github: "https://github.com/example",
      linkedin: "https://linkedin.com/in/example",
      email: "dev@example.com",
      whatsappNumber: "+20 100-123-4567",
      whatsappMessage: { en: "Hello!", ar: "أهلاً!" },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.whatsappNumber).toBe("201001234567");
      const url = buildWhatsAppUrl(parsed.data.whatsappNumber, "Hello!");
      expect(url).toBe("https://wa.me/201001234567?text=Hello!");
    }
  });

  it("validates contact form messages and blocks link injection in name/subject", () => {
    const invalid = contactMessageSchema.safeParse({
      name: "A",
      email: "not-an-email",
      subject: "Hi",
      message: "short",
    });
    expect(invalid.success).toBe(false);

    const linkInjected = contactMessageSchema.safeParse({
      name: "Visit https://evil.example",
      email: "spam@example.com",
      subject: "Click www.evil.example now",
      message: "This message is long enough to pass length check.",
      website: "",
    });
    expect(linkInjected.success).toBe(false);

    const valid = contactMessageSchema.safeParse({
      name: "Mohamed Ali",
      email: "mohamed@example.com",
      subject: "Backend API Project",
      message: "We would like to build a TypeScript and Node.js backend service.",
      website: "",
    });
    expect(valid.success).toBe(true);
  });
});
