# CONVENTIONS.md — BIS Platform

> **Purpose:** This file is the single rulebook for how BIS code is written.
> Paste it into every AI session (Claude, GPT, Gemini) before asking for code.
> Without it, each session produces different patterns and your codebase becomes inconsistent.
>
> **Location:** Repo root → `/CONVENTIONS.md`
> **Version:** 2.1 — Triangulated (Claude + Gemini + ChatGPT reviews incorporated)
> **Last updated:** April 2026
> **Canonical source:** MSDM (45 tables, A+ Locked) + locked tech stack decisions

---

## Part A — Code Conventions

> These rules govern HOW you write code. They are independent of the business domain.
> They apply to every file, every function, every commit.

### A1. Tech Stack (Locked)

```
Frontend        → Next.js 14+ (App Router) + TypeScript (strict mode)
Styling         → Tailwind CSS + shadcn/ui (no custom CSS files, no CSS modules)
Backend API     → tRPC (type-safe, no REST endpoints except Power BI token)
Validation      → Zod (every tRPC input and output is Zod-validated)
Database        → PostgreSQL via Supabase
ORM             → Prisma (schema-as-code, type-safe queries)
Authentication  → Supabase Auth via @supabase/ssr (JWT carries org + role claims)
Worker Charts   → Recharts or Tremor (lightweight, mobile-first)
Manager/Exec BI → Power BI Embedded (App Owns Data)
Hosting         → Vercel (app) + Supabase Cloud (database/auth)
Package Manager → pnpm
Env Validation  → @t3-oss/env-nextjs (build-time Zod validation of env vars)
API Testing     → Bruno (git-friendly, version-controlled collections)
Background Jobs → pg_cron (MVP), BullMQ only if pg_cron proves insufficient
```

**What was explicitly rejected and must never be introduced:**

- Python/Django backend (second language = double complexity)
- Microservices (premature for a 2-person team)
- GraphQL (tRPC gives type safety without schema overhead)
- Redux / Zustand / external state libraries (React hooks + tRPC cache are sufficient)
- Custom CSS files (Tailwind + shadcn/ui only)
- REST API endpoints for product features (tRPC only for all application logic).
  Route Handlers (`/app/api/...`) are allowed ONLY for integration and infrastructure
  boundaries: webhooks, health checks, auth provider callbacks, file upload endpoints,
  and the Power BI embed token endpoint. No Route Handler should contain business logic.
- Next.js Pages Router / `/pages` directory (App Router only — AI must never generate Pages Router code)
- Client-side data fetching as the default (Server Components are the default; client-side is the exception)
- `@supabase/auth-helpers-nextjs` (deprecated — use `@supabase/ssr` exclusively)

### A2. Folder Structure

```
/src
  /app/                    → Next.js pages and layouts (App Router)
  /modules/
    /auth/                 → Authentication, authorization, tenant management
    /capture/              → Event ingestion, validation, worker UI forms
    /kpi/                  → KPI definitions, calculations, materialized views
    /workflow/             → State machines, transitions, approvals
    /analytics/            → Power BI integration, embed token API, report registry
    /alerts/               → Alert rules, threshold monitoring, notifications
    /reports/              → CSV/PDF export, report templates, scheduled reports
    /audit/                → Immutable audit logging
    /admin/                → Tenant config, feature flags, reference data management
  /server/trpc/            → tRPC router setup and shared middleware
  /components/             → Shared React UI components (shadcn/ui based)
  /lib/                    → Utility functions, Supabase client, Prisma client
  /middleware.ts           → Supabase auth token refresh + route protection
/prisma/                   → schema.prisma and migration files
/supabase/                 → Local Supabase config, seed files, RLS policy SQL
/bruno/                    → API test collections (version-controlled)
/.github/workflows/        → GitHub Actions CI/CD pipeline
/CONVENTIONS.md            → This file
```

Each module owns its own tRPC router, service logic, and business rules.
Prisma remains centralized in a single `/prisma/schema.prisma` file — model blocks
are grouped by module with clear comment headers:

```prisma
// ═══ MODULE: AUTH ═══
model Organization { ... }
model User { ... }
model Role { ... }

// ═══ MODULE: CAPTURE ═══
model OperationalEvent { ... }
model ProjectEvent { ... }

// ═══ MODULE: KPI ═══
model KpiDefinition { ... }
```

Modules do not import from each other's internals — they communicate through
the tRPC layer or shared types in `/lib/`.

### A3. Naming Rules

| Context | Convention | Example |
|---------|-----------|---------|
| Files (general) | kebab-case | `event-capture.ts` |
| React components | PascalCase file + export | `EventCaptureForm.tsx` |
| Functions and variables | camelCase | `getActiveLeads()`, `taskCount` |
| Constants and env vars | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT`, `SUPABASE_URL` |
| Database tables | snake_case (singular) | `organization`, `operational_event` |
| Database columns | snake_case | `organization_id`, `created_at`, `event_handle` |
| tRPC routers | camelCase module name | `authRouter`, `captureRouter` |
| tRPC procedures | camelCase verb+noun | `createTask`, `getLeadById`, `listTeamEvents` |
| Zod schemas | camelCase + "Schema" suffix | `createTaskSchema`, `loginInputSchema` |
| TypeScript types/interfaces | PascalCase | `TaskEvent`, `OrganizationConfig` |
| CSS classes | Tailwind utilities only | `className="flex items-center gap-2"` |

**Never mix conventions.** Database columns are always snake_case. TypeScript is always
camelCase. Prisma's `@@map` bridges the two worlds:

```prisma
model Organization {
  organizationId  String   @id @default(cuid()) @map("organization_id")
  name            String
  slug            String   @unique
  createdAt       DateTime @default(now()) @map("created_at")

  departments     Department[]

  @@map("organization")
}
```

**Important:** Because of `@@map`, Prisma code uses camelCase field names while the
database stores snake_case columns. Always use the Prisma field name in application code:

```typescript
// CORRECT: use Prisma camelCase field names in queries
await prisma.organization.findUnique({
  where: { organizationId: ctx.organizationId },
});

// WRONG: using the raw database column name in Prisma calls
await prisma.organization.findUnique({
  where: { organization_id: ctx.organizationId },  // FAILS — Prisma does not recognize this
});
```

### A4. Imports

```typescript
// ALWAYS: absolute imports with @/ prefix
import { prisma } from "@/lib/prisma";
import { createTRPCRouter } from "@/server/trpc/init";
import { Button } from "@/components/ui/button";

// NEVER: relative imports
import { prisma } from "../../../lib/prisma";  // FORBIDDEN
```

### A5. Components

- Functional components only. No class components.
- React hooks for state. No external state libraries (Redux, Zustand, etc.).
- shadcn/ui for all standard UI elements (buttons, forms, dialogs, tables).
- Custom components go in `/src/components/` if shared, or inside the module
  folder if module-specific.

### A6. tRPC Patterns

Each module exports a router. All routers are merged in `/src/server/trpc/router.ts`:

```typescript
// /src/modules/capture/router.ts
export const captureRouter = createTRPCRouter({
  createEvent: protectedProcedure
    .input(createEventSchema)
    .mutation(async ({ ctx, input }) => {
      // ctx.organizationId is ALWAYS available — loaded from JWT in context creation
      // ctx.permissions is ALWAYS available — loaded from user's role in context creation
      // NEVER accept organizationId from user input
      return ctx.prisma.operationalEvent.create({
        data: {
          ...input,
          organizationId: ctx.organizationId,  // Prisma camelCase — maps to organization_id in DB
          createdByUserId: ctx.userId,          // Prisma camelCase — maps to created_by_user_id in DB
        },
      });
    }),
});
```

**Critical rule:** Every tRPC procedure that touches tenant data MUST extract
`organizationId` from the session context (`ctx`). Never accept it as user input.
This is the primary defense against cross-tenant data leaks.

**How ctx gets populated:** During tRPC context creation (`/src/server/trpc/init.ts`),
the middleware reads the Supabase JWT, extracts `organization_id` and `role` from
the user metadata claims, then loads the role's permissions from the database (cached).
This happens once per request, not per procedure.

### A7. Error Handling

```typescript
// ALWAYS: try/catch in tRPC procedures, typed error objects
try {
  const result = await ctx.prisma.task.update({ ... });
  return result;
} catch (error) {
  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "Failed to update task",
    cause: error,
  });
}

// NEVER: throw raw strings
throw "Something went wrong";  // FORBIDDEN
```

**Standard tRPC error codes used in BIS:**

- `UNAUTHORIZED` — user is not logged in
- `FORBIDDEN` — user lacks the required permission
- `NOT_FOUND` — entity does not exist or is outside the user's tenant scope
- `BAD_REQUEST` — input validation failed (Zod catches most of these automatically)
- `INTERNAL_SERVER_ERROR` — unexpected failure

### A8. Testing

- Test files live next to source files: `event-capture.test.ts` beside `event-capture.ts`
- Unit tests for business logic (KPI calculations, validation rules, state transitions)
- Integration tests for tRPC procedures (test the full request to database to response cycle)
- Do not over-test trivial presentation wrappers or pure UI components
- DO test CRUD endpoints whenever tenant isolation, RBAC, workflow guards, audit
  side effects, or soft-delete behavior are involved — in BIS, even "create lead"
  is governance-critical because it must prove correct scoping and audit logging

### A9. Git and Branching

- `main` branch is always deployable. Protected: requires PR review + CI pass.
- Feature branches: `feature/auth-setup`, `feature/event-capture`, `fix/tenant-rls`
- No `develop` branch (unnecessary for 2 people).
- Every feature merges via PR, even between two people.
- Commit messages: imperative tense, concise. `Add task creation endpoint`, not `Added stuff`.

### A10. Next.js App Router Patterns

By default, EVERY component is a React Server Component (RSC).
Do not use the `"use client"` directive unless absolutely necessary.

**Rules for "use client":**

- Use ONLY for interactivity (forms, onClick, onChange, hooks like useState).
- Use ONLY for browser APIs (window, localStorage).
- Push "use client" as far down the component tree as possible (to the "leaves").
- Example: A Dashboard page is a Server Component. The DateRangePicker and
  the Chart widget inside it are Client Components.

**Data fetching hierarchy:**

1. Server Components fetch data directly using tRPC server callers
   (`api.kpi.getMetrics.query()`).
2. Client Components fetch/mutate data using tRPC React hooks
   (`api.capture.createEvent.useMutation()`).

```typescript
// Server Component (default) — fetches data on the server
export default async function TeamDashboardPage() {
  const metrics = await api.kpi.getTeamMetrics.query();
  return <MetricsGrid data={metrics} />;
}

// Client Component (exception) — only when interactivity is needed
"use client";
export function TaskStartButton({ taskId }: { taskId: string }) {
  const startTask = api.capture.startTask.useMutation();
  return <Button onClick={() => startTask.mutate({ taskId })}>Demarrer</Button>;
}
```

### A11. Supabase SSR Authentication

We strictly use `@supabase/ssr` for authentication.
Do NOT use the deprecated `@supabase/auth-helpers-nextjs`.

```
Middleware (/src/middleware.ts)
  → Refreshes the auth token on every request
  → Protects routes (redirects unauthenticated users to login)
  → Enforces tenant isolation at the edge

Server Components / Server Actions
  → Use createServerClient with cookie caching
  → Can read organization_id and role from JWT synchronously

Client Components
  → Use createBrowserClient
  → For login forms, sign-up flows, and client-side auth state
```

**JWT claims rule:** The `organization_id` and user `role` MUST be embedded
into the Supabase JWT user metadata during user creation/sign-up. This allows
the Next.js server (middleware and tRPC context) to read tenant and role
information synchronously from the token — no extra database call on every request.

**Role freshness caveat:** JWT claims can lag behind database changes until the
token refreshes (Supabase default: 1 hour, our middleware refreshes on every request).
The JWT is used for fast tenant scoping and initial role identification. The database
remains the source of truth for active authorization state. If a user's role changes,
the permission cache must be invalidated and the next request will pick up the new role.

### A12. URL-Driven State for BI Dashboards

For dashboards and data tables, **shareable analytical state** (date ranges,
selected departments, pagination, sorting) MUST live in the URL search parameters,
not in useState.

**Ephemeral UI-only state stays local:** Open/closed panels, temporary unsaved
filters, wizard step progress, and table density mode are local component state.
The rule applies to state that executives would want to bookmark or share.

**Why this matters for BIS:**

- Allows managers and executives to bookmark specific dashboard views.
- Allows sharing a filtered view via URL (e.g., in a WhatsApp message).
- Allows Server Components to read the filters directly from searchParams.

```typescript
// ALWAYS: extract state from URL in Server Components
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { timeframe?: string; department?: string };
}) {
  const data = await api.analytics.getDashboardStats({
    timeframe: searchParams.timeframe ?? "month",
    departmentId: searchParams.department,
  });
  return <MetricsGrid data={data} />;
}

// The DateRangePicker (client component) updates the URL, not React state:
"use client";
import { useRouter, useSearchParams } from "next/navigation";

export function TimeframeSelector() {
  const router = useRouter();
  const params = useSearchParams();

  const setTimeframe = (value: string) => {
    const newParams = new URLSearchParams(params);
    newParams.set("timeframe", value);
    router.push(`?${newParams.toString()}`);
  };
  // ...
}
```

### A13. Environment Variables

All environment variables are validated at build time using `@t3-oss/env-nextjs`.
If a required variable is missing, the build fails — not the runtime.

```
# Required from day 1 (Phase 1)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# Required from Phase 3 (Power BI integration)
AZURE_TENANT_ID=
AZURE_CLIENT_ID=
AZURE_CLIENT_SECRET=
POWERBI_WORKSPACE_ID=
```

**Naming rules:**

- Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser — never put secrets here.
- All other variables are server-only.
- Never hardcode secrets in code. Always reference via `process.env`.

### A14. Language and Localization

BIS targets Cote d'Ivoire — French-first UI for end users.

```
Code layer (developers + AI sessions):
  → All code, comments, variable names, commit messages: ENGLISH
  → All file names, folder names, branch names: ENGLISH

User-facing layer (what agents and managers see):
  → All UI labels, button text, form placeholders: FRENCH
  → All error messages shown to users: FRENCH
  → All notification text: FRENCH

Database reference data:
  → Every reference table has both label_fr and label_en columns
  → UI reads label_fr by default
  → label_en exists for potential future internationalization
```

### A15. Date and Timezone Handling

Cote d'Ivoire operates on UTC+/-0 with no daylight saving time. This simplifies storage.

```
Storage:        ALL timestamps stored as UTC in the database.
Derivation:     event_date is ALWAYS derived server-side from event_timestamp.
                Never derived on the client device (prevents timezone drift).
Display:        Client may format for readability but never alters the stored value.
Serialization:  When passing dates from Server Components to Client Components,
                ALWAYS serialize as ISO 8601 strings (e.g., "2026-03-15T08:30:00Z").
                Never pass raw Date objects across the server/client boundary —
                this causes Next.js hydration mismatch errors.
```

### A16. Mobile-First Design Rule

The Agent Portal is mobile-first. The Manager and Director Portals are desktop-first.

```
Agent Portal:
  → Design and test at 375px width minimum (iPhone SE)
  → Touch targets minimum 44x44px
  → Forms optimized for one-hand use
  → Must work on slow 3G connections (Abidjan field conditions)
  → Desktop is a nice-to-have, not a requirement

Manager Portal:
  → Desktop-first (1280px+ width)
  → Responsive down to tablet (768px)
  → Data-dense layouts with tables and KPI grids

Director Portal:
  → Desktop-first (1440px+ width)
  → Power BI embedded reports optimized for large screens
  → Minimal mobile support (executives review on desktop)
```

### A17. Query Performance Discipline

BIS is an analytics-heavy platform. Bad query habits compound fast.

```
Pagination:     Every list endpoint MUST be paginated. No unbounded queries.
                Default page size: 20. Maximum: 100. Use cursor-based pagination
                for large datasets (events, audit logs).

N+1 prevention: Use Prisma's include/select to fetch related data in one query.
                Never loop over results and query inside the loop.

Analytics-first: When building dashboards or KPI displays, prefer reading from
                the analytics schema (pre-computed materialized views) over
                running live aggregations on the app schema. The app schema
                handles writes; the analytics schema handles reads.

Timeboxing:     Queries against event tables MUST include a date range filter.
                Never query "all events" without a time boundary.
```

---

## Part B — Domain Conventions (MSDM-Driven)

> These rules come directly from the MSDM (Master System Data Model — 45 tables
> defining every entity, field, relationship, event, KPI structure, and permission
> in the BIS platform). The MSDM is locked at A+ canonical.
> These rules do not change unless the MSDM is revised.

### B1. Tenant Isolation — The Number 1 Rule

The canonical tenant identifier is `organization_id`. This was decided in MSDM G-054.

```
CORRECT:   organization_id    → canonical, used everywhere
WRONG:     company_id         → legacy WB2 term, NEVER use in code
WRONG:     tenant_id          → technically accurate but not MSDM vocabulary
```

**Enforcement rules:**

- Every database table that stores tenant-scoped data MUST have an `organization_id` column.
- Every Prisma query MUST include `organization_id` in its WHERE clause.
- `organization_id` is NEVER accepted as user input — it comes from the JWT session context.
- Supabase RLS policies filter by `organization_id` on every table.
- Power BI EffectiveIdentity passes `organization_id` for dataset-level row filtering.
- System admin users belong to a dedicated "BIS Platform Operations" organization.
  Cross-tenant visibility is handled in application logic, not by bypassing RLS.

### B2. Entity Vocabulary — 15 Canonical Entities

These are the 15 entities defined in MSDM Table 13 (Core Entity Registry).
Every Prisma model, tRPC router, folder name, and API endpoint must use
these exact handles. Do not invent synonyms.

**Organizational hierarchy (5):**

| Entity Handle | Prisma Model | Description |
|---------------|-------------|-------------|
| `organization` | `Organization` | Tenant root. Ownership boundary. |
| `department` | `Department` | Primary aggregation unit within an org. |
| `team` | `Team` | Frontline execution group within a department. |
| `user` | `User` | Individual actor. Linked to Supabase Auth. |
| `role` | `Role` | Permission and authority entity (RBAC). |

**Core operational (2):**

| Entity Handle | Prisma Model | Description |
|---------------|-------------|-------------|
| `task` | `Task` | Assignable work item with lifecycle states. |
| `incident` | `Incident` | Operational disruption tracked to resolution. |

**Commercial (2):**

| Entity Handle | Prisma Model | Description |
|---------------|-------------|-------------|
| `lead` | `Lead` | Early-stage prospect, pre-qualification. |
| `opportunity` | `Opportunity` | Qualified deal progressing through pipeline. |

**Contextual and domain (3):**

| Entity Handle | Prisma Model | Description |
|---------------|-------------|-------------|
| `project` | `Project` | Structured initiative grouping tasks/milestones. |
| `client` | `Client` | External stakeholder (buyer, seller, tenant, landlord). |
| `site` | `Site` | Physical property or location. |

**Resource (1):**

| Entity Handle | Prisma Model | Description |
|---------------|-------------|-------------|
| `asset` | `Asset` | Physical or digital resource (vehicle, equipment). |

**Classification and process (2):**

| Entity Handle | Prisma Model | Description |
|---------------|-------------|-------------|
| `activity_category` | `ActivityCategory` | High-level workload grouping for KPI slicing. |
| `workflow_template` | `WorkflowTemplate` | Predefined lifecycle states and transition rules. |

### B3. Event Naming — 31 Canonical Events

Events are defined in MSDM Table 1 (Event Registry). Every event follows this pattern:

```
{entity_handle}_{lifecycle_action}
```

Examples: `task_created`, `task_completed`, `incident_reported`, `lead_qualified`,
`opportunity_closed_won`, `attendance_checked_in`, `asset_usage_recorded`.

**Rules:**

- Event handles are immutable snake_case strings. Never rename them.
- Every event belongs to exactly one module (MSDM Table 10).
- `workflow_state_changed` is a META-EVENT — audit trail only. It must NEVER
  be counted in KPI calculations unless explicitly configured. Entity-specific
  events (`task_completed`, `incident_resolved`) drive KPI logic.
- The `event_handle` field in the database stores these exact strings.
  Use an enum or a controlled reference check at the tRPC ingestion layer.

**Full event list by module:**

```
operational_task_execution (8):
  task_created, task_started, task_paused, task_resumed,
  task_blocked, task_updated, task_completed, task_reopened

attendance_workforce_tracking (2):
  attendance_checked_in, attendance_checked_out

incident_issue_reporting (6):
  incident_reported, incident_investigation_started, incident_blocked,
  incident_resolved, incident_closed, incident_reopened

client_interaction_tracking (1):
  client_interaction_logged

lead_opportunity_tracking (8):
  lead_created, lead_qualified, lead_disqualified,
  opportunity_evaluation_started, opportunity_proposal_submitted,
  opportunity_negotiation_started, opportunity_closed_won, opportunity_closed_lost

project_initiative_tracking (1):
  project_update_submitted

resource_asset_usage_tracking (1):
  asset_usage_recorded

workflow_state_transition (1):
  workflow_state_changed  — META-EVENT ONLY

data_quality_monitoring (3):
  validation_failed, validation_passed, data_corrected
```

### B4. Module Handles — 9 Canonical Modules

MSDM Table 10 defines these module handles. The `source_module_handle` field
on every event record must match one of these exactly:

```
operational_task_execution
attendance_workforce_tracking
incident_issue_reporting
client_interaction_tracking
lead_opportunity_tracking
project_initiative_tracking
resource_asset_usage_tracking
workflow_state_transition
data_quality_monitoring
```

**MSDM modules to code folders mapping:**

| MSDM Module Handle | Code Folder | Why |
|----|----|----|
| `operational_task_execution` | `/modules/capture/` | All event ingestion goes through capture |
| `attendance_workforce_tracking` | `/modules/capture/` | Same — capture handles all event types |
| `incident_issue_reporting` | `/modules/capture/` | Same |
| `client_interaction_tracking` | `/modules/capture/` | Same |
| `lead_opportunity_tracking` | `/modules/capture/` | Same |
| `project_initiative_tracking` | `/modules/capture/` | Same |
| `resource_asset_usage_tracking` | `/modules/capture/` | Same |
| `workflow_state_transition` | `/modules/workflow/` | Meta-events generated by state machine |
| `data_quality_monitoring` | `/modules/audit/` | Validation events are governance |

All operational event capture flows through `/modules/capture/`. The capture module
routes internally by `event_handle`, not by creating 7 separate code modules.

### B5. The Status Semantic Triple — Never Conflate

MSDM Tables 14, 15, and governance notes G-111/G-113 define three distinct
status mechanisms. They coexist on the same record but mean completely different things.
Mixing them up is one of the most dangerous bugs possible in BIS.

```
+---------------------+----------------------+------------------------+
|     status_id       |  workflow_status_id   |    record_status       |
+---------------------+----------------------+------------------------+
| WHAT HAPPENED        | APPROVAL STATE       | RECORD GOVERNANCE      |
| (business outcome)   | (governance decision)| (is it visible?)       |
+---------------------+----------------------+------------------------+
| FK to ref_status     | FK to ref_workflow_  | Inline enum            |
|                      |       status         |                        |
+---------------------+----------------------+------------------------+
| active, completed,   | draft, submitted,    | active, archived,      |
| failed, pending,     | under_review,        | cancelled,             |
| in_progress,         | approved, rejected,  | logically_deleted,     |
| cancelled, blocked   | escalated            | quarantined            |
+---------------------+----------------------+------------------------+
| REQUIRED on every    | OPTIONAL — only when | REQUIRED on every      |
| event record         | governance workflow  | event record           |
|                      | is enforced          | Default = 'active'     |
+---------------------+----------------------+------------------------+
| Example: task is     | Example: same task   | Example: same record   |
| "completed"          | is "approved" by     | is "active" (visible   |
| (it got done)        | the manager          | in dashboards)         |
+---------------------+----------------------+------------------------+
```

**Enforcement in code:**

- Never name a variable just `status` — always be explicit: `statusId`,
  `workflowStatusId`, or `recordStatus`.
- Dashboard queries MUST filter `WHERE record_status = 'active'` to exclude
  archived, deleted, and quarantined records from KPI calculations.
- `quarantined` records are held for data quality review — excluded from
  dashboards until resolved.

### B6. Reference Tables — 11 Controlled Vocabularies

MSDM Table 14 defines 11 reference tables. All use the `ref_` prefix.
Foreign key columns follow the pattern `{reference_table}_id`:

```
ref_status              → status_id
ref_workflow_status     → workflow_status_id
ref_priority            → priority_id
ref_activity_type       → activity_type_id
ref_country             → country_id
ref_currency            → currency_id
ref_unit                → unit_id
ref_department_type     → department_type_id
ref_client_type         → client_type_id
ref_site_type           → site_type_id
ref_asset_type          → asset_type_id
```

**Rules:**

- Reference data is system-level (shared across tenants). No `organization_id` on ref tables.
- Values are controlled vocabularies — agents cannot create new entries.
  Only users with `perm_manage_reference_data` (system admin role) can modify them.
- In code, reference table values should be validated at the tRPC ingestion layer
  using Zod enums or database FK constraints.

### B7. Event Base Schema — 20 Mandatory Fields

MSDM Table 15 defines the base schema that EVERY event record must carry.
When creating Prisma models for event tables, include all 20 fields:

```
IDENTIFIERS (2):
  id                     → UUID, primary key, auto-generated
  organization_id        → FK to organization (tenant anchor, REQUIRED)

EVENT CLASSIFICATION (3):
  event_handle           → varchar, must match Table 1 exactly (REQUIRED)
  activity_type_id       → FK to ref_activity_type (REQUIRED)
  source_module_handle   → varchar, must match Table 10 exactly (REQUIRED)

ACTOR AND RECORDER (2):
  user_id                → FK to user, operational actor (REQUIRED)
  created_by_user_id     → FK to user, recorder if different (OPTIONAL)

ORGANIZATIONAL CONTEXT (2):
  department_id          → FK to department (REQUIRED)
  team_id                → FK to team (OPTIONAL)

STATUS AND GOVERNANCE (2):
  status_id              → FK to ref_status (REQUIRED)
  workflow_status_id     → FK to ref_workflow_status (OPTIONAL)

TEMPORAL (3):
  event_timestamp        → UTC timestamp, when it actually happened (REQUIRED)
  event_date             → date, SERVER-DERIVED from event_timestamp (REQUIRED)
                           NEVER manually entered. NEVER derived on client device.
                           Computed at API gateway / tRPC ingestion layer only.
  record_status          → enum: active|archived|cancelled|logically_deleted|quarantined
                           Default = 'active'. REQUIRED.

QUANTITATIVE AND QUALITATIVE (3):
  value_numeric          → decimal (OPTIONAL, requires unit_id when present)
  unit_id                → FK to ref_unit (REQUIRED when value_numeric is populated)
  value_text             → text, notes/observations (OPTIONAL)

SYSTEM AUDIT (3):
  source_app             → enum: web_portal|mobile_app|tablet_app|API|
                           bulk_import|internal_system|system_automation (REQUIRED)
  created_at             → UTC timestamp, system-generated, immutable (REQUIRED)
  updated_at             → UTC timestamp, auto-updated on modification (OPTIONAL)
```

### B8. G-066 Storage Architecture — Two Tiers

MSDM G-066 Resolution defines how events are physically stored:

**Tier 1 — Dedicated event-family tables** (one table per context entity):

```
project_event     → extends base schema + project_id FK
client_event      → extends base schema + client_id FK
site_event        → extends base schema + site_id FK
asset_event       → extends base schema + asset_id FK
```

**Tier 2 — Shared operational_event table** (multiple entity types in one table):

```
operational_event → extends base schema + entity_type discriminator
                    Stores: task events, incident events, lead events,
                    opportunity events, attendance events, governance events
                    Uses: entity_type + entity_id columns for polymorphic linking
```

**In Prisma terms:** Tier 1 tables are distinct models. Tier 2 is a single model
with an `entity_type` discriminator field and a nullable entity FK pattern.

**Polymorphic caution:** Prisma does not natively support polymorphic relationships.
The `entity_type + entity_id` pattern in Tier 2 requires service-layer validation
to guarantee entity existence and type consistency. Analytics and audit queries must
not rely on weak polymorphic assumptions — always filter by `entity_type` explicitly.
Polymorphic references are allowed ONLY where defined by MSDM G-066, not as a
general-purpose convenience pattern elsewhere in the codebase.

### B9. Three-Schema Architecture

One Supabase PostgreSQL database, three logical schemas:

```
+--------------------------------------------------+
|  app schema (default/public)                      |
|  Operational data: organizations, users, roles,   |
|  events, tasks, clients, sites, reference data.   |
|  Written by: /modules/capture, /modules/auth,     |
|              /modules/workflow, /modules/admin     |
|  Read by: all modules                             |
+--------------------------------------------------+
|  analytics schema                                 |
|  Materialized views, KPI aggregation tables,      |
|  pre-computed rollups for dashboards.              |
|  Written by: pg_cron refresh jobs                 |
|  Read by: /modules/kpi, /modules/analytics,       |
|           Power BI DirectQuery                    |
+--------------------------------------------------+
|  audit schema                                     |
|  Immutable append-only audit log. Every mutation  |
|  in the app schema generates an audit entry.      |
|  Written by: /modules/audit (triggered by         |
|              app schema mutations)                |
|  Read by: /modules/audit (admin/compliance only)  |
|  NEVER modified or deleted. Append-only.          |
+--------------------------------------------------+
```

**Rules:**

- tRPC procedures in `/modules/capture` write to `app` schema only.
- No module writes directly to `analytics` — materialized views are refreshed by pg_cron.
- The `audit` schema is append-only. No UPDATE or DELETE operations. Ever.
- Power BI connects to `analytics` schema only. It never touches `app` or `audit` directly.
- Prisma manages `app` schema models. The `analytics` schema may contain SQL-managed
  objects (materialized views, functions, scheduled jobs) that exist outside Prisma's
  model definitions. These are maintained via SQL migration files, not Prisma schema.

### B10. Soft-Delete — No Hard Deletes

MSDM Table 15 enforces soft-delete through the `record_status` field.

```typescript
// CORRECT: soft-delete by setting record_status
await prisma.operationalEvent.update({
  where: { id: eventId },
  data: { record_status: "logically_deleted" },
});

// FORBIDDEN: hard delete
await prisma.operationalEvent.delete({        // NEVER
  where: { id: eventId },
});
```

**Why:** Hard deletes distort KPI calculations, break audit trails, and violate
the MSDM governance model. A "deleted" record must still exist for audit purposes —
it is simply excluded from dashboards via `record_status` filtering.

**Exception:** The seed script's `clean()` function may use `deleteMany()` to reset
test data. This is the ONLY context where hard deletes are acceptable.

### B11. RBAC — Server-Authoritative Enforcement

MSDM Tables 34-35 define 25 permissions across 12 roles (7 in MVP).
Permission checks happen on the SERVER, never on the client.

```typescript
// CORRECT: check permission in tRPC middleware
export const managerProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (!ctx.permissions.includes("perm_approve_workflow_action")) {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
  return next({ ctx });
});

// WRONG: check permission only in React component
if (user.role === "manager") { showApproveButton(); }  // UI hint only, not security
```

**How ctx.permissions is populated:** During tRPC context creation, the middleware
reads the user's `role` claim from the Supabase JWT, queries the role-permission
mapping from the database (cached per request), and attaches the permission array
to `ctx`. This avoids a DB call per procedure while staying current with role changes.

**Scope hierarchy:** `self -> team -> department -> enterprise -> governance`

A user with `perm_view_team_records` can see records where `team_id` matches
their own team. The server enforces this — the client only hides/shows UI
elements as a convenience, never as a security boundary.

**Segregation of duties (5 forbidden combinations from Table 35):**

1. Execution + Approval: cannot self-approve your own event submissions
2. Execution + Audit: cannot access audit trails for your own data
3. Override + Admin: cannot both override rules and manage who gets override permission
4. Correction + Restricted Logs: cannot correct records and view forensic logs
5. Integration + Admin: API agents cannot hold human admin permissions

### B12. Audit Logging Pattern

Every mutation (create, update, soft-delete) in the `app` schema generates
an audit entry in the `audit` schema:

```typescript
// Pattern for audit entry (MSDM Table 32)
{
  audit_id: uuid,
  table_name: "operational_event",
  record_id: originalRecord.id,
  action: "UPDATE",               // CREATE | UPDATE | SOFT_DELETE
  changed_fields: {
    status_id: { old: "in_progress", new: "completed" }
  },
  performed_by_user_id: ctx.userId,
  organization_id: ctx.organizationId,
  timestamp: new Date(),
}
```

**Rules:**

- Audit entries are IMMUTABLE — never update or delete them.
- The `changed_fields` stores only what changed, not the full record.
- Every audit entry carries `organization_id` for tenant-scoped audit queries.

---

## Part C — Placeholder: WB2-Dependent Conventions

> These sections will be completed when Workbook 2 is finalized.
> They depend on WB2's detailed business logic definitions.

### C1. KPI Computation Patterns (Pending WB2)

WB2 defines the exact formulas, source events, and aggregation logic for each KPI.
When finalized, this section will cover:

- Function naming: `compute_{kpi_handle}()` pattern
- Where computation runs (analytics schema, pg_cron)
- How KPI results are stored and refreshed
- Target vs actual comparison logic

### C2. Workflow Guard Conditions (Pending WB2)

WB2 defines the detailed business rules for state transitions
(e.g., under what conditions can a task move from "blocked" to "resumed"?).
When finalized, this section will cover:

- Guard condition function naming
- State machine implementation pattern
- Approval chain logic

### C3. Dashboard Panel Assignments (Pending WB2)

WB2 defines which KPIs appear on which dashboard panels for each role level.
When finalized, this section will cover:

- Panel-to-KPI mapping rules
- Power BI report naming conventions
- Native React dashboard component conventions for the Agent Portal

### C4. Notification and Alert Conventions (Pending WB2)

WB2 defines when notifications fire and who receives them.
When finalized, this section will cover:

- Alert rule naming conventions
- Notification channel rules (in-app, email, WhatsApp)
- Escalation timing patterns
