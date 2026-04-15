# BIS Platform — Command Reference
# Keep this file in the project root for quick access
# Last updated: April 15, 2026

---

## 🔴 DB RECOVERY (after reset/wipe)

```powershell
# Step 1: Push Prisma schema to local DB (destructive — wipes all data)
npx.cmd prisma db push --force-reset

# Step 2: Regenerate Prisma client
npx.cmd prisma generate

# Step 3: Re-seed all data (11 users, 2 orgs, ~240 records)
npx.cmd prisma db seed

# Step 4: Re-apply SQL migrations (analytics schema, KPI views, audit triggers, DQ tables, CHECK constraints)
# DO NOT use the file loop — multi-statement SQL files need the migration runner
npx.cmd supabase migration up --local

# Step 5: Refresh ALL 75 materialized views (non-concurrent for first time)
# Copy-paste this entire block into PowerShell:

$views = @(
    # KPI 1: task_completion_rate (4)
    "mv_task_completion_rate_worker","mv_task_completion_rate_team","mv_task_completion_rate_dept","mv_task_completion_rate_org",
    # KPI 2: task_volume (4)
    "mv_task_volume_worker","mv_task_volume_team","mv_task_volume_dept","mv_task_volume_org",
    # KPI 3: attendance_rate (3)
    "mv_attendance_rate_worker","mv_attendance_rate_team","mv_attendance_rate_dept",
    # KPI 4: avg_cycle_time (4)
    "mv_avg_cycle_time_worker","mv_avg_cycle_time_team","mv_avg_cycle_time_dept","mv_avg_cycle_time_org",
    # KPI 5: utilization_rate (4 — may fail if deferred)
    "mv_utilization_rate_worker","mv_utilization_rate_team","mv_utilization_rate_dept","mv_utilization_rate_org",
    # KPI 6: net_execution_ratio (4)
    "mv_net_execution_ratio_worker","mv_net_execution_ratio_team","mv_net_execution_ratio_dept","mv_net_execution_ratio_org",
    # KPI 7: blocked_time_ratio (4)
    "mv_blocked_time_ratio_worker","mv_blocked_time_ratio_team","mv_blocked_time_ratio_dept","mv_blocked_time_ratio_org",
    # KPI 8: first_pass_yield (3 — no org)
    "mv_first_pass_yield_worker","mv_first_pass_yield_team","mv_first_pass_yield_dept",
    # KPI 9: rework_rate (3 — no org)
    "mv_rework_rate_worker","mv_rework_rate_team","mv_rework_rate_dept",
    # KPI 10: sla_compliance_rate (3 — no worker)
    "mv_sla_compliance_rate_team","mv_sla_compliance_rate_dept","mv_sla_compliance_rate_org",
    # KPI 11: incident_rate (3)
    "mv_incident_rate_team","mv_incident_rate_dept","mv_incident_rate_org",
    # KPI 12: mttr (3)
    "mv_mttr_team","mv_mttr_dept","mv_mttr_org",
    # KPI 13: incident_reopen_rate (3)
    "mv_incident_reopen_rate_team","mv_incident_reopen_rate_dept","mv_incident_reopen_rate_org",
    # KPI 14: qualification_rate (4)
    "mv_qualification_rate_worker","mv_qualification_rate_team","mv_qualification_rate_dept","mv_qualification_rate_org",
    # KPI 15: win_rate (4)
    "mv_win_rate_worker","mv_win_rate_team","mv_win_rate_dept","mv_win_rate_org",
    # KPI 16: avg_deal_value (4)
    "mv_avg_deal_value_worker","mv_avg_deal_value_team","mv_avg_deal_value_dept","mv_avg_deal_value_org",
    # KPI 17: pipeline_velocity (4)
    "mv_pipeline_velocity_worker","mv_pipeline_velocity_team","mv_pipeline_velocity_dept","mv_pipeline_velocity_org",
    # KPI 18: data_quality_score (2)
    "mv_data_quality_score_dept","mv_data_quality_score_org",
    # KPI 19: correction_rate (2)
    "mv_correction_rate_dept","mv_correction_rate_org",
    # KPI 20: ingestion_latency (2)
    "mv_ingestion_latency_dept","mv_ingestion_latency_org",
    # KPI 21-27: Strategic Composites (7 — org only)
    "mv_execution_health_index_org",
    "mv_total_cost_of_risk_org",
    "mv_data_trust_index_org",
    "mv_team_productivity_score_org",
    "mv_operational_health_score_org",
    "mv_data_integrity_score_org",
    "mv_risk_exposure_index_org"
)

foreach ($v in $views) {
    Write-Host "Refreshing $v..."
    Set-Content -Path temp-refresh.sql -Value "REFRESH MATERIALIZED VIEW analytics.$v;" -Encoding ASCII
    npx.cmd supabase db query --local -f temp-refresh.sql
}
# Note: Some views may fail on empty data — that's expected after fresh seed.
# Composites (KPI 21-27) depend on atomic views being populated first.
```

---

## 🟢 DAILY STARTUP

```powershell
# Start local Supabase (if not running)
npx.cmd supabase start

# Start dev server
pnpm dev
# or: npm run dev

# Verify Supabase is running
npx.cmd supabase status
```

**Local Supabase ports:**
- 55421 = API
- 55422 = Database (Postgres)
- 55423 = Studio (web UI)
- 55424 = Inbucket (email testing)

---

## 🔵 DATABASE QUERIES

```powershell
# ALWAYS use file-based SQL execution (never paste raw SQL in PowerShell)
Set-Content -Path query.sql -Value "YOUR SQL HERE" -Encoding ASCII
npx.cmd supabase db query --local -f query.sql

# Schema discovery (run before writing SQL to get real column names)
Set-Content -Path schema-discovery.sql -Value "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN ('task','incident','lead','opportunity','operational_event','organization') ORDER BY table_name, ordinal_position;" -Encoding ASCII
npx.cmd supabase db query --local -f schema-discovery.sql

# Check all tables
Set-Content -Path list-tables.sql -Value "SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema IN ('public','analytics','audit') ORDER BY table_schema, table_name;" -Encoding ASCII
npx.cmd supabase db query --local -f list-tables.sql
```

---

## 🟡 PRISMA

```powershell
# Generate client after schema changes
npx.cmd prisma generate

# Push schema to DB (no migration file — dev only)
npx.cmd prisma db push

# Create migration (production-ready)
npx.cmd prisma migrate dev --name MIGRATION_NAME

# Check migration status
npx.cmd prisma migrate status

# Re-seed data
npx.cmd prisma db seed

# Open Prisma Studio (visual DB browser)
npx.cmd prisma studio
```

---

## 🟣 GIT

```powershell
# New feature
git add [files]; git commit -m "Added §X.X - description"; git push origin main

# Bug fix
git add [files]; git commit -m "Fixed §X.X - description"; git push origin main

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Undo last pushed commit
git reset --soft HEAD~1
git push origin main --force

# Check status
git status
git log --oneline -5
```

---

## 🔍 DEBUGGING

```powershell
# TypeScript check (no emit)
npx.cmd tsc --noEmit

# Find ctx.db usage (should be ctx.prisma)
Get-ChildItem -Recurse -Filter "*.ts" src/server/ | Select-String -Pattern "ctx\.db\." | Select-Object Filename, LineNumber, Line

# Check if Prisma model exists at runtime
node -e "const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient(); console.log('correctionRequest' in p ? 'EXISTS' : 'MISSING');"

# Search for pattern in codebase
Select-String -Pattern "YOUR_PATTERN" -Path src/server/routers/*.ts
Get-ChildItem -Recurse -Filter "*.ts" src/ | Select-String -Pattern "YOUR_PATTERN"
```

---

## 🧹 TEST DATA MANAGEMENT

```powershell
# Insert test notifications (for Dembélé Moussa)
Set-Content -Path seed-notif.sql -Value "INSERT INTO notification (id, organization_id, recipient_user_id, title_fr, body_fr, severity, category, channel_in_app, delivered_in_app, thread_key, is_active, created_at, updated_at) SELECT 'notif-test-' || g, 'cmnxkrnrf003wiotvkj4gf41o', 'f081f387-46b8-47d4-ad59-4a0c04a8ed15', '[ALERTE] Test', 'Test notification', CASE WHEN g = 1 THEN 'critical' WHEN g = 2 THEN 'high' WHEN g = 3 THEN 'medium' ELSE 'low' END, CASE WHEN g <= 2 THEN 'signal' ELSE 'infrastructure' END, true, true, 'test-thread-' || g, true, NOW() - make_interval(hours => g), NOW() FROM generate_series(1,5) AS g;" -Encoding ASCII
npx.cmd supabase db query --local -f seed-notif.sql

# Clean test notifications
Set-Content -Path clean-notif.sql -Value "DELETE FROM notification WHERE id LIKE 'notif-test-%';" -Encoding ASCII
npx.cmd supabase db query --local -f clean-notif.sql

# Clean test corrections
Set-Content -Path clean-corrections.sql -Value "DELETE FROM correction_request WHERE report_description LIKE '%test%';" -Encoding ASCII
npx.cmd supabase db query --local -f clean-corrections.sql

# Clean audit test entries (requires trigger disable)
Set-Content -Path clean-audit-1.sql -Value "ALTER TABLE audit.audit_entry DISABLE TRIGGER trg_audit_immutable_delete;" -Encoding ASCII
npx.cmd supabase db query --local -f clean-audit-1.sql
Set-Content -Path clean-audit-2.sql -Value "DELETE FROM audit.audit_entry;" -Encoding ASCII
npx.cmd supabase db query --local -f clean-audit-2.sql
Set-Content -Path clean-audit-3.sql -Value "ALTER TABLE audit.audit_entry ENABLE TRIGGER trg_audit_immutable_delete;" -Encoding ASCII
npx.cmd supabase db query --local -f clean-audit-3.sql
```

---

## 🧑‍💻 TEST USERS (Beta Propriétés org)

| Name | Email | Role | User ID |
|------|-------|------|---------|
| Dembélé Moussa | dembele.moussa@beta-prop.ci | Agent terrain | f081f387-46b8-47d4-ad59-4a0c04a8ed15 |
| N'Guessan Aya | nguessan.aya@beta-prop.ci | Agent terrain | b6f04988-e00f-4748-b89f-8716b1584f87 |
| Coulibaly Mariam | coulibaly.mariam@beta-prop.ci | Superviseur (L3) | bd5b619a-874d-418e-9f39-68b1982e294e |
| Diallo Sékou | diallo.sekou@beta-prop.ci | Chef de département (L4) | 0f3aa9c3-9489-4188-a335-1112749b9d36 |
| Konaté Aïssata | konate.aissata@beta-prop.ci | Directeur (L5) | a9716fc6-3ac4-4756-85c0-24025cf6cc7b |

**Organization ID (Beta):** cmnxkrnrf003wiotvkj4gf41o

---

## ⚠️ THINGS TO NEVER DO

- **NEVER** run `supabase db reset` — it wipes Prisma-managed tables
- **NEVER** paste raw SQL directly in PowerShell — use file-based execution
- **NEVER** use `ctx.db` — always `ctx.prisma`
- **NEVER** assume Prisma field names match DB columns (use schema discovery)
- **NEVER** use `grep` in PowerShell — use `Select-String` or `Get-ChildItem | Select-String`
