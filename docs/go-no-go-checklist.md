# BIS Platform - Go/No-Go Launch Checklist (§8.4.3)

## Mandatory Gates (ALL Must Pass)

| # | Gate | Threshold | How Verified |
|---|------|-----------|-------------|
| 1 | CI pipeline | All gates green (ci.yml) | Automated - §8.1/§8.2 |
| 2 | E2E scenarios | 10/10 pass | Automated - §8.1 |
| 3 | 3G throttled suite | 4/4 pass | Automated - §8.1 |
| 4 | Cross-tenant probe | 4/4 pass | Automated - §8.1 |
| 5 | KPI invariant Gold Set | Match | Automated - §8.1 |
| 6 | Server code coverage | >=80% /src/server/ | Automated - §8.1 |
| 7 | RLS policies deployed | All 6 migration files applied | Manual - §8.2.7 |
| 8 | Audit triggers active | Append-only enforcement verified | Manual - §7.1 |
| 9 | pg_cron jobs running | 5/5 active in Supabase Dashboard | Manual - §8.2.7 |
| 10 | First tenant onboarded | Steps 1-9 of §8.3.7 complete | Manual - §8.3 |
| 11 | Smoke test on production | Login -> create task -> submit event -> verify audit | Manual - §8.2.8 |
| 12 | 3G form submission | Agent form submits in <3.5s on throttled 3G | Manual - field test |
| 13 | Genesis audit probe | SYS_TENANT_ACTIVATION entry verified | Manual - §8.3.7 |
| 14 | Correction workflow test | Manager executes one correction on production | Manual - §7.4 |

## Advisory Gates (Should Pass, Non-Blocking)

| # | Gate | Threshold | Notes |
|---|------|-----------|-------|
| A1 | DTI score | >=80% on seed data | §7.3 - low DTI = validation gaps |
| A2 | Manager dashboard loads | <3s on 3G simulation | §6.2 - 3G budget |
| A3 | Signal dispatch working | At least 1 signal fires | §5.4 - pipeline proof |
| A4 | WhatsApp sandbox test | 1 test message received | §6.6 - Phase 4 readiness |

## Launch Rollback Plan

| Severity | Action | Mechanism |
|----------|--------|-----------|
| Data corruption | Restore from Supabase PITR | Point-in-time recovery |
| Security breach (RLS) | admin.deactivateOrganization | isActive = false |
| App crash | Vercel rollback | Instant reversion |
| Schema migration failure | prisma migrate resolve + fix | §8.2.4 handling |

**Go/no-go owner:** Rno (architecture). Fabrice (deployment).  
Both must sign off before `vercel promote`.

## Real Estate Starter Pack (§8.4.4)

| Config | Value |
|--------|-------|
| sectorHandle | real_estate |
| lead_opportunity_tracking | true |
| client_interaction_tracking | true |
| Currency | XOF (Franc CFA) |
| Country | CI (Cote d'Ivoire) |
| Locale | fr-CI |
| Timezone | UTC+0 (Abidjan = GMT) |

## Standard Ivorian Agency Template (SIAT)

| Attribute | Default |
|-----------|---------|
| Plan | Plan 1: Operational (starter) |
| Departments | 2: Commercial, Technique |
| Teams | 2-4 (org-dependent) |
| Manager users | 1-2 (L3) |
| Agent users | 3-8 (L1) |

## Tenant Onboarding Steps (§8.3.7)

| # | Step | Verification |
|---|------|-------------|
| 1 | Create Organization | Exists in DB, tier matches |
| 2 | Verify sector config | lead_opportunity_tracking responds |
| 3 | Verify feature flags | Flags match contract |
| 4 | Create departments | Department exists |
| 5 | Create teams (optional) | Teams linked to dept |
| 6 | Create admin user | User can login |
| 7 | Create agent users | Users can login |
| 8 | Verify RLS isolation | Zero cross-tenant leakage |
| 9 | Verify plan gates | Plan 2 feature -> FORBIDDEN |
