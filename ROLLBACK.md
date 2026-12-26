# Rollback & Disaster Recovery Runbook (`ROLLBACK.md`)

Follow this guide to recover quickly from a bad deployment or accidental content/database change with minimal or zero downtime.

---

## 1. Instant Zero-Downtime Application Rollback

### Option A — Vercel (Recommended)
1. Open the **Vercel Dashboard** → your project → **Deployments**.
2. Locate the last known-good **Production** deployment (verified green in CI/CD).
3. Click the **`...`** menu → **Instant Rollback** (or **Promote to Production**).
4. Confirm the rollback. Vercel switches traffic atomically at the edge (~1–5 seconds, zero downtime).
5. **CLI alternative:**
   ```bash
   vercel ls --prod
   vercel promote <good-deployment-url> --yes
   ```
6. Verify health & headers:
   ```bash
   curl -sf https://<your-domain>/api/health | jq .
   curl -sI https://<your-domain>/ | grep -iE "content-security-policy|strict-transport-security|x-frame-options"
   ```

### Option B — Netlify
1. Open **Netlify Dashboard** → your site → **Deploys**.
2. Select the last known-good published deploy.
3. Click **Publish deploy** to immediately restore it with zero downtime.
4. Verify `GET /api/health` returns `{"status":"ok",...}`.

### Option C — Git Revert (Permanent Fix)
After stabilizing traffic via Instant Rollback:
```bash
git log --oneline -n 10
git revert <bad-commit-sha> --no-edit
git push origin main
```
Let `.github/workflows/ci-cd.yml` run full lint, typecheck, tests, security audit, and build before promoting the revert.

---

## 2. Database / Portfolio Content Backup & Restore

### Supabase / PostgreSQL (Production)

#### Automated Backups
- Enable **Daily Backups** (or **Point-in-Time Recovery / PITR**) in **Supabase Dashboard → Project Settings → Database → Backups**.

#### Manual Logical Backup (Run Before Major CMS/Schema Changes)
```bash
export DATABASE_URL="postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres"
pg_dump "$DATABASE_URL" --data-only --table=portfolio_content --table=projects \
  > "backup-portfolio-$(date +%Y%m%d-%H%M%S).sql"
```
Store encrypted backups outside the repository (e.g., encrypted S3 bucket or password manager vault). Never commit `.sql` backups containing personal info to Git.

#### JSON Export Snapshot (Quick Owner Backup)
```bash
curl -sf https://<your-domain>/api/portfolio > "portfolio-snapshot-$(date +%Y%m%d).json"
```

#### Restore Procedure (Supabase)
1. Stop making CMS edits until restore completes.
2. Restore from snapshot SQL (inside a transaction for atomicity):
   ```bash
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'EOF'
   BEGIN;
   TRUNCATE TABLE projects;
   DELETE FROM portfolio_content WHERE id = 1;
   \i backup-portfolio-YYYYMMDD-HHMMSS.sql
   COMMIT;
   EOF
   ```
3. Or restore via **Supabase Dashboard → Backups → Restore** (for full database/PITR rollback).
4. Verify `GET /api/portfolio` returns the expected bilingual content and projects count.

### Local JSON Storage (Development)
1. Copy `data/portfolio.seed.json` to recover defaults, or restore from `data/portfolio.backup.json`:
   ```bash
   cp data/portfolio.backup.json data/portfolio.json
   ```
2. Restart the dev server and check `GET /api/portfolio`.

---

## 3. Secret Rotation After Any Suspected Compromise
1. Generate a new `SESSION_SECRET` (`openssl rand -hex 32`) — invalidates all existing admin JWT sessions immediately.
2. Generate a new `ADMIN_PASSWORD_HASH` via `node scripts/hash-password.mjs "<new-strong-password>"`.
3. Generate a new `ADMIN_ROUTE_SLUG` (`admin-<random-hex>`) so the old URL immediately returns `404`.
4. Rotate `SUPABASE_SERVICE_ROLE_KEY` and `TURNSTILE_SECRET_KEY` if exposed.
5. Update environment variables in Vercel/Netlify and trigger a redeploy.
6. Check logs for unexpected `POST`/`PUT`/`DELETE` activity under `/api/admin/*`.
