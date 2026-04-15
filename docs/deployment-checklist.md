# BIS Platform - Deployment Checklist

## First-Time Production Setup

| # | Step | Verification |
|---|------|-------------|
| 1 | Create Supabase Cloud production project | Dashboard accessible |
| 2 | Configure 15 env vars in Vercel | `pnpm build` succeeds |
| 3 | Run `prisma migrate deploy` against production | All migrations applied |
| 4 | Run Supabase migrations (`supabase db push`) | RLS + triggers active |
| 5 | Configure pg_cron jobs (5 scheduled tasks) | Jobs visible in Dashboard |
| 6 | Verify RLS by attempting cross-tenant query | Returns zero rows |
| 7 | Create first organization + admin user | Login succeeds |
| 8 | Run E2E smoke test against production URL | 3/10 core scenarios pass |
| 9 | Configure Twilio sandbox (WhatsApp) | Test message received |
| 10 | Configure SendGrid (Email) | Test email received |

## Per-Release Deployment (Atomic Sequential Gate)

| # | Step | Verification | Who |
|---|------|-------------|-----|
| 1 | CI pipeline passes (`ci.yml`) | All gates green | Automated |
| 2 | E2E pipeline passes (`e2e.yml`) | 10/10 + 3 specialized | Automated |
| 3 | Merge PR to `main` | PR approved by both | Rno + Fabrice |
| 4 | Run `prisma migrate deploy` against prod | Migration applied | Fabrice |
| 5 | Run Supabase migrations (if changed) | Policies active | Fabrice |
| 6 | `vercel promote` - app goes live | Production URL responds | Fabrice |
| 7 | Verify pg_cron jobs still active | Dashboard check | Fabrice |
| 8 | Smoke test: login + create task + verify audit | Core flow works | Rno |

**Critical:** The app is never deployed before migrations succeed. Vercel auto-deploy for `main` is disabled. Use `vercel promote`.

## Migration Safety Rules (§8.2.4)

**Non-Destructive Migration Doctrine (Expand-and-Contract):**

| Forbidden in production | Safe operations |
|------------------------|----------------|
| `DROP COLUMN` on active columns | `ADD COLUMN` with DEFAULT or nullable |
| `RENAME COLUMN` | `CREATE TABLE` (new entity) |
| `ALTER COLUMN ... NOT NULL` on nullable with data | `CREATE INDEX` |
| `DROP TABLE` on active entity | `ADD CONSTRAINT` (if data satisfies) |

**Order:** Prisma migrations run first (create/modify tables), then Supabase migrations (RLS policies and triggers). Supabase migration failures are deployment blockers: do not deploy app code without matching RLS policies.
