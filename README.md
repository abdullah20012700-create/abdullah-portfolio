# Bilingual Interactive CV & Portfolio (AR RTL / EN LTR)

Production-ready, frosted-glass (**Crisp White & Icy Sky Blue**) interactive CV & Portfolio for a **Backend & Full-Stack Developer** (`JS • TS • Node.js • Full-Stack Apps`), built with **Next.js App Router, TypeScript, Tailwind CSS, Zod, Jose JWT, bcrypt, Supabase (PostgreSQL), and Vitest**.

## Key Features
- **Luxury Frosted-Ice Glassmorphism:** Crisp white → icy sky blue gradients (`#F8FAFC` → `#E0F2FE`) with deep Royal Blue accents (`#0284C7`, `#1E40AF`) and uniform Lucide icons.
- **Seamless Bilingual AR (RTL) / EN (LTR):** Instant toggle switching all copy, direction, fonts (`Cairo` / `Inter`), downloadable CV language, and WhatsApp QR message.
- **Interactive Floating AI Cloud Companion:** Animated SVG/CSS cloud gliding smoothly via spring/cubic-bezier transitions + `IntersectionObserver`, greeting visitors in AR/EN and updating per section (collapsible on mobile).
- **Hidden Owner-Only CMS:** Zero public Edit/Admin/Dashboard links anywhere. Accessible strictly at `/<ADMIN_ROUTE_SLUG>` with `bcrypt` password verification, short-lived `HttpOnly`, `Secure`, `SameSite=Strict` JWT cookies, same-origin CSRF checks, and strict server-side authorization on every write endpoint.
- **Anti-Bot & Security Hardening:** CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Robots-Tag: noindex`, sliding-window rate limiting, honeypot fields, Cloudflare Turnstile verification, and Zod input/URL sanitization.
- **DevOps & Observability:** Structured JSON logging with request IDs & secret redaction, `/api/health`, Sentry & privacy-friendly analytics scaffolds, Vitest tests, GitHub Actions CI/CD, `BACKLOG.md`, `REVIEW_CHECKLIST.md`, and `ROLLBACK.md`.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env.local` from template:**
   ```bash
   cp .env.example .env.local
   ```

3. **Generate required secrets:**
   ```bash
   # Secret admin route slug (do NOT commit or expose publicly)
   node -e "console.log('admin-' + require('crypto').randomBytes(12).toString('hex'))"

   # JWT signing secret (min 32 chars)
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

   # bcrypt password hash (cost 12)
   npm run hash-password -- "YourVeryStrongPassword!2026"
   ```

4. **Run locally:**
   ```bash
   npm run dev
   ```
   - Public site: `http://localhost:3000`
   - Hidden CMS: `http://localhost:3000/<your-ADMIN_ROUTE_SLUG>`
   - Health check: `http://localhost:3000/api/health`

## Database Setup (Production — Supabase / PostgreSQL)
1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
2. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server-only!) to your hosting environment variables.
3. Without Supabase vars, local dev safely persists edits to atomic JSON (`data/portfolio.json`) with a one-step rollback backup (`data/portfolio.backup.json`).

## Quality & Verification Commands
```bash
npm run lint
npm run typecheck
npm test
npm run audit:check
npm run build
```

## Security Note on `robots.txt`
`src/app/robots.ts` intentionally disallows `/admin`, `/dashboard`, `/cms-gate`, and `/api/admin/` **without** embedding the actual `ADMIN_ROUTE_SLUG` (which would leak the secret URL to scanners). The secret route itself sends `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` and `<meta name="robots" content="noindex,nofollow">`.

## Documentation
- [`BACKLOG.md`](./BACKLOG.md) — Prioritized product & security backlog
- [`REVIEW_CHECKLIST.md`](./REVIEW_CHECKLIST.md) — Code & security review checklist
- [`ROLLBACK.md`](./ROLLBACK.md) — Instant Vercel/Netlify rollback & DB backup/restore runbook
