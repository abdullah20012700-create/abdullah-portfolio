import { z } from "zod";

/**
 * Strips ASCII control characters and angle-bracket tags from plain-text inputs.
 * Note: React also escapes all rendered text nodes by default.
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

/**
 * Escapes HTML special characters for safe server-side HTML/email rendering.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Allows only safe URL protocols (https, http) or safe single-slash relative paths.
 * Explicitly blocks javascript:, data:, vbscript:, file:, embedded credentials (user:pass@),
 * protocol-relative //, backslashes, encoded slashes (/%2f), and control characters.
 */
export function isSafeHttpOrRelativeUrl(value: string, allowRelative = false): boolean {
  if (/[\u0000-\u001F\u007F\\]/.test(value)) return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (allowRelative && trimmed.startsWith("/")) {
    const lower = trimmed.toLowerCase();
    if (
      trimmed.startsWith("//") ||
      lower.startsWith("/%2f") ||
      lower.startsWith("/%5c")
    ) {
      return false;
    }
    return !/[<>]/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.username !== "" || parsed.password !== "") {
      return false;
    }
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

export function toSafeHref(value: string | undefined, allowRelative = false): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  return isSafeHttpOrRelativeUrl(trimmed, allowRelative) ? trimmed : "";
}

export function toSafeMailtoHref(email: string | undefined): string {
  const trimmed = email?.trim() ?? "";
  if (!trimmed || /[\u0000-\u001F\u007F\s<>?,;&]/.test(trimmed)) return "";
  const parsed = z.string().email().safeParse(trimmed);
  return parsed.success ? `mailto:${trimmed}` : "";
}

const URL_INJECTION_PATTERN = /(?:https?:\/\/|www\.|javascript:|data:|vbscript:)/i;

export function containsUrlLikeText(value: string): boolean {
  return URL_INJECTION_PATTERN.test(value);
}

export function sanitizeWhatsAppDigits(input: string): string {
  return input.replace(/\D/g, "").slice(0, 15);
}

export function buildWhatsAppUrl(number: string, message: string): string {
  const digits = sanitizeWhatsAppDigits(number);
  if (!digits) return "";
  const text = encodeURIComponent(message.trim().slice(0, 280));
  return `https://wa.me/${digits}?text=${text}`;
}

const safeText = (min: number, max: number) =>
  z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(min).max(max));

const safeOptionalUrl = (allowRelative = false) =>
  z
    .string()
    .trim()
    .max(500)
    .refine((val) => isSafeHttpOrRelativeUrl(val, allowRelative), {
      message: allowRelative
        ? "URL must start with https://, http://, or /"
        : "URL must start with https:// or http://",
    });

export const localizedTextSchema = z.object({
  en: safeText(1, 600),
  ar: safeText(1, 600),
});

export const localizedLongTextSchema = z.object({
  en: safeText(1, 1500),
  ar: safeText(1, 1500),
});

export const localizedListSchema = z.object({
  en: z.array(safeText(1, 300)).min(1).max(8),
  ar: z.array(safeText(1, 300)).min(1).max(8),
});

export const profileSchema = z.object({
  name: localizedTextSchema,
  roleTitle: localizedTextSchema,
  tagline: localizedTextSchema,
  bio: localizedLongTextSchema,
  location: localizedTextSchema,
  availability: localizedTextSchema,
  cvUrl: safeOptionalUrl(true).refine((v) => v.length > 0, {
    message: "CV URL is required",
  }),
  yearsExperience: safeText(1, 20),
});

export const educationSchema = z.object({
  degree: localizedTextSchema,
  institution: localizedTextSchema,
  graduationYear: safeText(4, 20),
  location: localizedTextSchema,
  highlights: localizedListSchema,
});

export const skillCategorySchema = z.enum([
  "backend",
  "frontend",
  "database",
  "devops",
]);

export const skillItemSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid skill ID"),
  name: safeText(1, 60),
  category: skillCategorySchema,
  level: z.number().int().min(10).max(100),
});

export const projectCategorySchema = z.enum([
  "backend",
  "fullstack",
  "api",
  "devops",
]);

export const projectInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  title: localizedTextSchema,
  description: localizedLongTextSchema,
  category: projectCategorySchema,
  techStack: z.array(safeText(1, 40)).min(1).max(12),
  liveUrl: safeOptionalUrl(false),
  githubUrl: safeOptionalUrl(false),
  featured: z.boolean().default(false),
  order: z.number().int().min(0).max(999).default(0),
});

export const projectItemSchema = projectInputSchema.extend({
  id: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid project ID"),
});

export const socialLinksSchema = z.object({
  github: safeOptionalUrl(false),
  linkedin: safeOptionalUrl(false),
  email: z.string().trim().email().max(254),
  whatsappNumber: z
    .string()
    .transform(sanitizeWhatsAppDigits)
    .pipe(
      z
        .string()
        .min(8, "WhatsApp number must include country code (8-15 digits)")
        .max(15, "WhatsApp number is too long")
    ),
  whatsappMessage: localizedTextSchema,
});

export const portfolioSettingsUpdateSchema = z.object({
  profile: profileSchema,
  education: educationSchema,
  skills: z.array(skillItemSchema).min(1).max(40),
  social: socialLinksSchema,
});

export const portfolioDataSchema = portfolioSettingsUpdateSchema.extend({
  projects: z.array(projectItemSchema).max(60),
  updatedAt: z.string().min(1),
});

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required").max(200),
  website: z.string().max(200).optional().default(""), // Honeypot: must be empty
  turnstileToken: z.string().max(2048).optional().default(""),
});

export const contactMessageSchema = z.object({
  name: safeText(2, 100).refine((v) => !containsUrlLikeText(v), {
    message: "Links are not allowed in the name field",
  }),
  email: z.string().trim().email("Please enter a valid email address").max(254),
  subject: safeText(3, 140).refine((v) => !containsUrlLikeText(v), {
    message: "Links are not allowed in the subject field",
  }),
  message: safeText(10, 2000),
  website: z.string().max(200).optional().default(""), // Honeypot: must be empty
  turnstileToken: z.string().max(2048).optional().default(""),
});

export function formatZodErrors(error: z.ZodError): Record<string, string[]> {
  const formatted: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "root";
    if (!formatted[key]) {
      formatted[key] = [];
    }
    formatted[key].push(issue.message);
  }
  return formatted;
}
