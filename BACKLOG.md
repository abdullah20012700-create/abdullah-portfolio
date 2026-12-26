# Product & Security Backlog (`BACKLOG.md`)

Prioritized backlog for the bilingual (AR RTL / EN LTR) interactive CV & Portfolio platform.

Priority Legend: **P0** (Launch Blocker) · **P1** (High / Core Value) · **P2** (Polish & Hardening) · **P3** (Future Enhancements)

---

## Epic 1: MVP — Bilingual Portfolio & Frosted-Ice UI

| ID | Priority | Item | Acceptance Criteria | Status |
|---|---|---|---|---|
| MVP-01 | P0 | Design system: Crisp White & Icy Sky Blue (`#F8FAFC` → `#E0F2FE`) + Royal Blue (`#0284C7`, `#1E40AF`) frosted-glass theme | Cards, navbar, modals, and panels use semi-transparent white, `backdrop-blur-lg`, subtle borders, and layered shadows; passes WCAG AA contrast for body/headings. | Planned |
| MVP-02 | P0 | Bilingual AR (RTL) / EN (LTR) switching | Clicking the language toggle updates copy, `document.documentElement.lang`, `document.documentElement.dir`, and persists choice in `localStorage` without layout shift or broken alignment. | Planned |
| MVP-03 | P0 | Hero, Education (MIS — Alexandria University), Skills Grid, Projects Showcase, Contact Hub | All 5 sections render dynamically from backend data, use uniform Lucide icons, and provide working Downloadable CV, live demo, GitHub, and social links. | Planned |
| MVP-04 | P0 | Scannable WhatsApp QR Code generator | QR code updates automatically whenever the owner updates the WhatsApp number in the CMS; supports both Arabic and English default greeting messages. | Planned |
| MVP-05 | P1 | Interactive Floating AI Cloud Companion | Cute animated SVG/CSS cloud glides smoothly via spring/cubic-bezier transitions + `IntersectionObserver`, greets with exact AR/EN copy, updates message per section, and collapses to a subtle bubble on mobile. | Planned |
| MVP-06 | P1 | Responsive & accessible polish | Clean rendering across mobile (`375px`), tablet (`768px`), and desktop (`1280px+`); keyboard-focusable controls; `prefers-reduced-motion` respected. | Planned |

---

## Epic 2: Security Hardening & Anti-Bot

| ID | Priority | Item | Acceptance Criteria | Status |
|---|---|---|---|---|
| SEC-01 | P0 | Security headers & CSP | Responses include `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`. | Planned |
| SEC-02 | P0 | Hidden Admin Route protection | Public UI contains zero Edit/Admin/Dashboard links; only `/${ADMIN_ROUTE_SLUG}` serves the CMS (constant-time check in middleware); direct hits to `/admin` or `/cms-gate` return `404`. | Planned |
| SEC-03 | P0 | Strong owner authentication | Password verified against `bcrypt` hash (`ADMIN_PASSWORD_HASH`); session stored in short-lived `HttpOnly`, `Secure` (prod), `SameSite=Strict` JWT cookie signed with `HS256` (`jose`). | Planned |
| SEC-04 | P0 | Strict server-side authorization & CSRF check | Every `POST`/`PUT`/`DELETE` under `/api/admin/*` verifies JWT cookie (`401` if missing/invalid) and enforces same-origin `Origin`/`Host` validation (`403` on mismatch). | Planned |
| SEC-05 | P0 | Input validation & XSS/Injection prevention | All payloads validated with Zod on client & server; URLs restricted to safe protocols (`https:`, `http:`, `mailto:`); plain-text inputs stripped of control chars/HTML tags; React escapes output by default. | Planned |
| SEC-06 | P0 | Rate limiting, Honeypot & Turnstile | Sliding-window rate limiting protects `/api/auth/login`, `/api/contact`, and `/api/admin/*`; hidden honeypot + Cloudflare Turnstile verification protect login and contact submissions. | Planned |
| SEC-07 | P1 | Anti-indexing without secret leakage | `robots.txt` disallows `/admin` & `/api/admin` without exposing `ADMIN_ROUTE_SLUG`; the hidden CMS route emits `X-Robots-Tag: noindex, nofollow, noarchive` and `<meta name="robots" content="noindex,nofollow">`. | Planned |
| SEC-08 | P1 | Zero secrets in frontend bundle | Only `NEXT_PUBLIC_*` variables referenced in client components; `.env.example` documents all required vars; `.env*` git-ignored. | Planned |

---

## Epic 3: Owner-Only Hidden Admin CMS & Persistence

| ID | Priority | Item | Acceptance Criteria | Status |
|---|---|---|---|---|
| CMS-01 | P0 | Dual storage repository (Supabase/PostgreSQL + local atomic JSON) | Uses Supabase (`@supabase/supabase-js`) in production when credentials are configured, with `supabase/schema.sql` RLS policies; falls back to atomic JSON writes locally for dev/tests. | Planned |
| CMS-02 | P0 | Profile, Bio, Title & Education editor | Owner can edit bilingual name, title, summary, CV URL, degree, university, graduation year, and location with live validation and instant persistence. | Planned |
| CMS-03 | P0 | Skills management | Owner can add, edit, reorder/categorize, and delete skills across Frontend, Backend, Databases, and DevOps categories. | Planned |
| CMS-04 | P0 | Projects CRUD | Owner can add, edit, and delete projects with bilingual titles/descriptions, tech tags, live demo URL, GitHub URL, category, and featured flag. | Planned |
| CMS-05 | P0 | Links & WhatsApp number editor | Owner can edit GitHub, LinkedIn, Email, and WhatsApp number, with live QR code preview confirming the updated WhatsApp link. | Planned |

---

## Epic 4: Quality, Observability & DevOps

| ID | Priority | Item | Acceptance Criteria | Status |
|---|---|---|---|---|
| OPS-01 | P0 | Automated tests (Vitest + Testing Library) | Covers Zod schemas/XSS sanitization, auth guards (`401` unauthorized writes), rate limiter & logger redaction, bilingual RTL/LTR toggle, AI Cloud state switching, and absence of admin links on public page. | Planned |
| OPS-02 | P0 | CI/CD Pipeline (`.github/workflows/ci-cd.yml`) | Runs ESLint, TypeScript `tsc --noEmit`, Vitest suite, `npm audit --audit-level=high`, and `next build` on every Push/PR; blocks deploy on failure. | Planned |
| OPS-03 | P1 | Structured JSON logging & `/api/health` | Logs include ISO timestamp, level, `requestId`, route, duration, and redacted metadata; `/api/health` returns status, uptime, version, and storage mode without secrets. | Planned |
| OPS-04 | P1 | Sentry & privacy-friendly analytics scaffolds | Env-gated Sentry capture helper and Plausible/Umami analytics loader (zero tracking scripts loaded when unconfigured). | Planned |
| OPS-05 | P1 | Rollback & backup runbook (`ROLLBACK.md`) | Documents instant zero-downtime Vercel/Netlify rollback plus automated/manual Supabase & JSON backup/restore steps. | Planned |

---

## Epic 5: Future Enhancements (Post-Launch)

| ID | Priority | Item | Acceptance Criteria | Status |
|---|---|---|---|---|
| FUT-01 | P2 | Distributed rate limiting (Upstash Redis) | Replace in-memory limiter in serverless multi-region production with `@upstash/ratelimit`. | Backlog |
| FUT-02 | P2 | Owner MFA / Passkey (WebAuthn) | Optional TOTP or Passkey second factor in the hidden Admin CMS. | Backlog |
| FUT-03 | P2 | Direct CV PDF upload to Supabase Storage | Upload signed PDF versions from the Admin CMS and version previous CVs. | Backlog |
| FUT-04 | P3 | CMS audit log & draft preview | Track timestamped content changes and allow previewing drafts before publishing. | Backlog |
| FUT-05 | P3 | Interactive AI Cloud quick-chat | Optional rate-limited LLM endpoint allowing visitors to ask about skills/experience grounded strictly in portfolio data. | Backlog |
