# Code Review & Security Review Checklist (`REVIEW_CHECKLIST.md`)

Use this checklist before merging any PR or promoting a deployment to production.

---

## 1. Authentication & Authorization
- [ ] **No public admin leaks:** Public pages, navbars, footers, HTML comments, and client bundles contain **zero** links or references to the hidden admin route, login endpoints, or `ADMIN_ROUTE_SLUG`.
- [ ] **Constant-time slug check:** Middleware compares the requested path against `ADMIN_ROUTE_SLUG` using a timing-safe comparison and returns `404` for `/admin`, `/cms-gate`, or wrong slugs.
- [ ] **Password hashing:** Owner password is stored strictly as a `bcrypt` hash (`ADMIN_PASSWORD_HASH`, cost ≥ 12) — never plaintext.
- [ ] **Cookie hygiene:** Session JWT is short-lived (≤ 2h), signed with a ≥ 32-char `SESSION_SECRET`, and set with `HttpOnly`, `Secure` (production), `SameSite=Strict`, and `Path=/`.
- [ ] **Server-side auth guards:** Every `POST`/`PUT`/`DELETE` endpoint under `/api/admin/*` calls `requireAdminSession()` and returns `401` if unauthenticated.
- [ ] **CSRF protection:** State-changing endpoints verify that `Origin` matches the request host (or allow same-origin server calls) and return `403` on mismatch.
- [ ] **Logout invalidation:** Logout clears the cookie with matching flags (`Max-Age=0`).

## 2. Input Validation, XSS & Injection Prevention
- [ ] **Shared Zod schemas:** All incoming API bodies and client forms validate strictly with Zod (explicit max lengths, array caps, `.strict()` or explicit picks).
- [ ] **Safe URLs only:** All editable links (`liveUrl`, `githubUrl`, `cvUrl`, `linkedin`, `github`) reject `javascript:`, `data:`, `vbscript:`, and malformed URLs — only `https:`/`http:` (and `mailto:` for email) are permitted.
- [ ] **No unsafe HTML sinks:** No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` anywhere in application code.
- [ ] **Parameterized queries / RLS:** Supabase adapter uses typed query builders (never string-interpolated SQL) and `supabase/schema.sql` enables Row Level Security (RLS) so public anon keys cannot mutate data.
- [ ] **Safe file storage (dev):** Local JSON store uses `fs.writeFile` to a temp file + atomic `fs.rename` and refuses to run in production serverless unless explicitly opted in.

## 3. Anti-Bot, Headers & Secrets
- [ ] **Security headers active:** Verify `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- [ ] **Rate limiting:** Login, contact, and admin write endpoints enforce per-IP sliding-window limits and return `429` with `Retry-After`.
- [ ] **Bot defense:** Login and contact forms include a hidden honeypot field and server-side Cloudflare Turnstile verification in production.
- [ ] **Robots policy:** `robots.txt` blocks `/admin` and `/api/admin` **without leaking** the actual secret `ADMIN_ROUTE_SLUG`; hidden CMS responses return `X-Robots-Tag: noindex, nofollow, noarchive`.
- [ ] **Secrets hygiene:** Grep confirms zero API keys, `SERVICE_ROLE_KEY`, `SESSION_SECRET`, or `ADMIN_PASSWORD_HASH` in `src/components/**` or `NEXT_PUBLIC_*` vars.

## 4. Logging & Observability
- [ ] **Structured JSON logs:** Server routes log via `logger` with `requestId`, method, route, status, and duration.
- [ ] **No PII/secret leakage:** Passwords, cookies, tokens, Authorization headers, Turnstile tokens, and raw contact messages are never logged.
- [ ] **Health check:** `GET /api/health` returns `200` with status, uptime, and storage mode — no secrets or stack traces.

## 5. Responsive Design, Bilingual RTL/LTR & UX
- [ ] **Arabic RTL / English LTR parity:** Every visible label, ARIA label, placeholder, AI Cloud bubble, and validation error updates cleanly in both languages.
- [ ] **Directional polish:** Logical CSS (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`) used where alignment depends on RTL/LTR.
- [ ] **Mobile usability:** Floating AI Cloud collapses cleanly into a non-intrusive bubble on small viewports without blocking CTAs or project links.
- [ ] **Accessibility:** Proper heading hierarchy (`h1` → `h2` → `h3`), keyboard focus rings, contrast ratios, and `prefers-reduced-motion` support.
- [ ] **QR Code sanity:** Scanning the WhatsApp QR code opens `https://wa.me/<digits>?text=...` with the updated owner number.

## 6. Performance & Code Quality
- [ ] **Type safety:** `npm run typecheck` passes with zero errors (`strict: true`).
- [ ] **Lint & audit:** `npm run lint` passes and `npm audit --audit-level=high` reports no unresolved high/critical issues.
- [ ] **Tests green:** `npm test` passes (validation, auth guards, rate limiter, UI & AI Cloud switching).
- [ ] **Build succeeds:** `npm run build` completes cleanly with minimal client bundle size.
