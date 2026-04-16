// ============================================================================
// BIS PLATFORM — SEED DATA SCRIPT
// ============================================================================
// Source: Seed Data Specification v2 (14 corrections from v1)
// Follows: CONVENTIONS.md v2.1, Prisma Schema v2
// Execution: pnpm dlx prisma db seed
//
// Design rules:
//   - Dependency-ordered (Table 16 FK chains)
//   - Idempotent (upsert keyed on handle/unique fields)
//   - Entity-before-event (Step 14 before Step 15)
//   - Bilingual labels (French primary, English secondary)
//   - clean() runs first — full reset on every execution
// ============================================================================

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient } from "@supabase/supabase-js";
import { Prisma, PrismaClient, EntityType, RecordStatus } from "../src/generated/prisma/client";
import { PermissionHandle } from "../src/shared/constants/permissions";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.",
  );
}
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run prisma seed.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

// ============================================================================
// CLEAN — Hard reset in reverse dependency order
// ============================================================================
// This is the ONLY place where deleteMany() is acceptable (CONVENTIONS.md B10).
// Production code must use soft-delete via recordStatus.
// ============================================================================

async function clean() {
  console.log("🧹 Cleaning database...");
  // Delete Supabase Auth users
  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
  if (authUsers?.users) {
    for (const au of authUsers.users) {
      await supabaseAdmin.auth.admin.deleteUser(au.id);
    }
  }
  console.log("✅ Supabase Auth users deleted.");

  // audit.audit_entry is immutable (no DELETE/UPDATE). Use TRUNCATE in seed reset only.
  await prisma.$executeRawUnsafe("TRUNCATE TABLE audit.audit_entry RESTART IDENTITY CASCADE");

  // --- Events first (deepest children) ---
  await prisma.assetEvent.deleteMany();
  await prisma.siteEvent.deleteMany();
  await prisma.clientEvent.deleteMany();
  await prisma.projectEvent.deleteMany();
  await prisma.operationalEvent.deleteMany();

  // --- Core operational entities (referenced by events) ---
  await prisma.opportunity.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.task.deleteMany();

  // --- Contextual & resource entities ---
  await prisma.asset.deleteMany();
  await prisma.project.deleteMany();
  await prisma.site.deleteMany();
  await prisma.client.deleteMany();

  // --- Org hierarchy (children before parents) ---
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.team.deleteMany();
  await prisma.department.deleteMany();
  await prisma.organization.deleteMany();

  // --- Classification & process ---
  await prisma.workflowTemplate.deleteMany();
  await prisma.activityCategory.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  // --- Reference tables (no FK dependencies, safe to delete last) ---
  await prisma.refAssetType.deleteMany();
  await prisma.refSiteType.deleteMany();
  await prisma.refClientType.deleteMany();
  await prisma.refDepartmentType.deleteMany();
  await prisma.refUnit.deleteMany();
  await prisma.refCurrency.deleteMany();
  await prisma.refCountry.deleteMany();
  await prisma.refActivityType.deleteMany();
  await prisma.refPriority.deleteMany();
  await prisma.refWorkflowStatus.deleteMany();
  await prisma.refStatus.deleteMany();

  console.log("✅ Database cleaned.");
}

// ============================================================================
// STEP 1: Reference Tables (Table 14 — 11 registries)
// ============================================================================

async function seedReferenceData() {
  console.log("📦 Step 1: Seeding reference tables...");

  // --- 1.1 ref_status (Operational Business States) ---
  const statuses = [
    {
      handle: "active",
      labelFr: "Actif",
      labelEn: "Active",
      description: "Record is operationally active",
    },
    {
      handle: "completed",
      labelFr: "Terminé",
      labelEn: "Completed",
      description: "Action or lifecycle completed successfully",
    },
    {
      handle: "failed",
      labelFr: "Échoué",
      labelEn: "Failed",
      description: "Action failed or outcome negative",
    },
    {
      handle: "pending",
      labelFr: "En attente",
      labelEn: "Pending",
      description: "Awaiting action or trigger",
    },
    {
      handle: "in_progress",
      labelFr: "En cours",
      labelEn: "In Progress",
      description: "Currently being executed",
    },
    {
      handle: "cancelled",
      labelFr: "Annulé",
      labelEn: "Cancelled",
      description: "Cancelled before completion",
    },
    {
      handle: "blocked",
      labelFr: "Bloqué",
      labelEn: "Blocked",
      description: "Progress halted by dependency or constraint",
    },
  ];
  for (const s of statuses) {
    await prisma.refStatus.upsert({
      where: { handle: s.handle },
      update: {},
      create: s,
    });
  }

  // --- 1.2 ref_workflow_status (Governance/Approval States) ---
  const workflowStatuses = [
    {
      handle: "draft",
      labelFr: "Brouillon",
      labelEn: "Draft",
      description: "Initial state before submission",
    },
    {
      handle: "submitted",
      labelFr: "Soumis",
      labelEn: "Submitted",
      description: "Submitted for review",
    },
    {
      handle: "under_review",
      labelFr: "En révision",
      labelEn: "Under Review",
      description: "Being reviewed by approver",
    },
    {
      handle: "approved",
      labelFr: "Approuvé",
      labelEn: "Approved",
      description: "Approved by authorized role",
    },
    {
      handle: "rejected",
      labelFr: "Rejeté",
      labelEn: "Rejected",
      description: "Rejected — requires revision",
    },
    {
      handle: "escalated",
      labelFr: "Escaladé",
      labelEn: "Escalated",
      description: "Escalated to higher authority",
    },
  ];
  for (const ws of workflowStatuses) {
    await prisma.refWorkflowStatus.upsert({
      where: { handle: ws.handle },
      update: {},
      create: ws,
    });
  }

  // --- 1.3 ref_priority ---
  const priorities = [
    { handle: "low", labelFr: "Basse", labelEn: "Low", sortOrder: 1 },
    { handle: "medium", labelFr: "Moyenne", labelEn: "Medium", sortOrder: 2 },
    { handle: "high", labelFr: "Haute", labelEn: "High", sortOrder: 3 },
    {
      handle: "critical",
      labelFr: "Critique",
      labelEn: "Critical",
      sortOrder: 4,
    },
  ];
  for (const p of priorities) {
    await prisma.refPriority.upsert({
      where: { handle: p.handle },
      update: {},
      create: p,
    });
  }

  // --- 1.4 ref_activity_type (Real Estate Contextualized) ---
  const activityTypes = [
    {
      handle: "property_visit",
      labelFr: "Visite de bien",
      labelEn: "Property Visit",
      description: "Site visit to a listed property",
    },
    {
      handle: "client_meeting",
      labelFr: "Rendez-vous client",
      labelEn: "Client Meeting",
      description: "Scheduled meeting with prospect or client",
    },
    {
      handle: "contract_preparation",
      labelFr: "Préparation de contrat",
      labelEn: "Contract Preparation",
      description: "Legal document drafting or review",
    },
    {
      handle: "market_research",
      labelFr: "Étude de marché",
      labelEn: "Market Research",
      description: "Neighborhood pricing, competition analysis",
    },
    {
      handle: "property_listing",
      labelFr: "Mise en ligne de bien",
      labelEn: "Property Listing",
      description: "Creating or updating a property advertisement",
    },
    {
      handle: "administrative",
      labelFr: "Tâche administrative",
      labelEn: "Administrative Task",
      description: "Internal paperwork, filing, compliance",
    },
    {
      handle: "maintenance_coordination",
      labelFr: "Coordination maintenance",
      labelEn: "Maintenance Coordination",
      description: "Coordinating repairs or property maintenance",
    },
    {
      handle: "payment_follow_up",
      labelFr: "Suivi de paiement",
      labelEn: "Payment Follow-Up",
      description: "Tracking rent collection or purchase installments",
    },
  ];
  for (const at of activityTypes) {
    await prisma.refActivityType.upsert({
      where: { handle: at.handle },
      update: {},
      create: at,
    });
  }

  // --- 1.5 ref_country ---
  const countries = [
    { handle: "CI", labelFr: "Côte d'Ivoire", labelEn: "Ivory Coast" },
    { handle: "SN", labelFr: "Sénégal", labelEn: "Senegal" },
    { handle: "CM", labelFr: "Cameroun", labelEn: "Cameroon" },
    { handle: "BF", labelFr: "Burkina Faso", labelEn: "Burkina Faso" },
  ];
  for (const c of countries) {
    await prisma.refCountry.upsert({
      where: { handle: c.handle },
      update: {},
      create: c,
    });
  }

  // --- 1.6 ref_currency ---
  const currencies = [
    {
      handle: "XOF",
      labelFr: "Franc CFA (BCEAO)",
      labelEn: "CFA Franc (BCEAO)",
      symbol: "FCFA",
    },
    { handle: "EUR", labelFr: "Euro", labelEn: "Euro", symbol: "€" },
    {
      handle: "USD",
      labelFr: "Dollar américain",
      labelEn: "US Dollar",
      symbol: "$",
    },
  ];
  for (const cur of currencies) {
    await prisma.refCurrency.upsert({
      where: { handle: cur.handle },
      update: {},
      create: cur,
    });
  }

  // --- 1.7 ref_unit ---
  const units = [
    { handle: "sqm", labelFr: "Mètre carré", labelEn: "Square meter" },
    { handle: "hours", labelFr: "Heures", labelEn: "Hours" },
    { handle: "units", labelFr: "Unités", labelEn: "Units" },
    { handle: "km", labelFr: "Kilomètres", labelEn: "Kilometers" },
  ];
  for (const u of units) {
    await prisma.refUnit.upsert({
      where: { handle: u.handle },
      update: {},
      create: u,
    });
  }

  // --- 1.8 ref_department_type ---
  const deptTypes = [
    { handle: "commercial", labelFr: "Commercial", labelEn: "Commercial" },
    { handle: "operations", labelFr: "Opérations", labelEn: "Operations" },
    {
      handle: "administration",
      labelFr: "Administration",
      labelEn: "Administration",
    },
    { handle: "finance", labelFr: "Finance", labelEn: "Finance" },
  ];
  for (const dt of deptTypes) {
    await prisma.refDepartmentType.upsert({
      where: { handle: dt.handle },
      update: {},
      create: dt,
    });
  }

  // --- 1.9 ref_client_type (Real Estate) ---
  const clientTypes = [
    { handle: "buyer", labelFr: "Acheteur", labelEn: "Buyer" },
    { handle: "seller", labelFr: "Vendeur", labelEn: "Seller" },
    { handle: "tenant", labelFr: "Locataire", labelEn: "Tenant" },
    {
      handle: "landlord",
      labelFr: "Propriétaire bailleur",
      labelEn: "Landlord",
    },
    { handle: "investor", labelFr: "Investisseur", labelEn: "Investor" },
    { handle: "corporate", labelFr: "Entreprise", labelEn: "Corporate Client" },
  ];
  for (const ct of clientTypes) {
    await prisma.refClientType.upsert({
      where: { handle: ct.handle },
      update: {},
      create: ct,
    });
  }

  // --- 1.10 ref_site_type (Real Estate) ---
  const siteTypes = [
    {
      handle: "residential_apartment",
      labelFr: "Appartement résidentiel",
      labelEn: "Residential Apartment",
    },
    {
      handle: "residential_villa",
      labelFr: "Villa résidentielle",
      labelEn: "Residential Villa",
    },
    {
      handle: "commercial_office",
      labelFr: "Bureau commercial",
      labelEn: "Commercial Office",
    },
    {
      handle: "commercial_retail",
      labelFr: "Local commercial",
      labelEn: "Retail Space",
    },
    { handle: "land_plot", labelFr: "Terrain", labelEn: "Land Plot" },
    {
      handle: "mixed_use",
      labelFr: "Usage mixte",
      labelEn: "Mixed-Use Property",
    },
  ];
  for (const st of siteTypes) {
    await prisma.refSiteType.upsert({
      where: { handle: st.handle },
      update: {},
      create: st,
    });
  }

  // --- 1.11 ref_asset_type ---
  const assetTypes = [
    { handle: "vehicle", labelFr: "Véhicule", labelEn: "Vehicle" },
    {
      handle: "office_equipment",
      labelFr: "Matériel de bureau",
      labelEn: "Office Equipment",
    },
    {
      handle: "marketing_material",
      labelFr: "Support marketing",
      labelEn: "Marketing Material",
    },
    {
      handle: "signage",
      labelFr: "Panneau de signalisation",
      labelEn: "Property Signage",
    },
  ];
  for (const ast of assetTypes) {
    await prisma.refAssetType.upsert({
      where: { handle: ast.handle },
      update: {},
      create: ast,
    });
  }

  console.log(
    "✅ Step 1: Reference tables seeded (11 registries, ~65 values).",
  );
}

// ============================================================================
// STEP 2: Activity Categories (Table 13 — activity_category)
// ============================================================================

async function seedActivityCategories() {
  console.log("📦 Step 2: Seeding activity categories...");

  const categories = [
    {
      handle: "commercial_operations",
      labelFr: "Opérations commerciales",
      labelEn: "Commercial Operations",
      description: "Sales, lead management, client engagement",
    },
    {
      handle: "rental_management",
      labelFr: "Gestion locative",
      labelEn: "Rental Management",
      description: "Tenant relations, lease management, rent collection",
    },
    {
      handle: "property_operations",
      labelFr: "Opérations immobilières",
      labelEn: "Property Operations",
      description: "Visits, listings, maintenance coordination",
    },
    {
      handle: "administrative_support",
      labelFr: "Support administratif",
      labelEn: "Administrative Support",
      description: "Filing, compliance, internal documentation",
    },
    {
      handle: "risk_and_compliance",
      labelFr: "Risques et conformité",
      labelEn: "Risk & Compliance",
      description: "Incident management, quality control, audits",
    },
  ];

  for (const cat of categories) {
    await prisma.activityCategory.upsert({
      where: { handle: cat.handle },
      update: {},
      create: cat,
    });
  }

  console.log("✅ Step 2: Activity categories seeded (5 categories).");
}

// ============================================================================
// STEP 3: Workflow Templates (Table 13 — workflow_template)
// ============================================================================

async function seedWorkflowTemplates() {
  console.log("📦 Step 3: Seeding workflow templates...");

  await prisma.workflowTemplate.upsert({
    where: { handle: "wf_task_standard" },
    update: {},
    create: {
      handle: "wf_task_standard",
      labelFr: "Cycle de vie standard des tâches",
      labelEn: "Standard Task Lifecycle",
      entityType: "task",
      isActive: true,
      statesJson: [
        { handle: "state_created", labelFr: "Créé", stateType: "initial", isFinal: false },
        { handle: "state_in_progress", labelFr: "En cours", stateType: "active", isFinal: false },
        { handle: "state_paused", labelFr: "En pause", stateType: "paused", isFinal: false },
        { handle: "state_blocked", labelFr: "Bloqué", stateType: "blocked", isFinal: false },
        { handle: "state_completed", labelFr: "Terminé", stateType: "resolved", isFinal: false },
        { handle: "state_reopened", labelFr: "Réouvert", stateType: "reopened", isFinal: false },
      ],
      transitionsJson: [
        { handle: "transition_create_task", fromState: null, toState: "state_created", triggerEvent: "task_created", executionModality: "manual_transition", guardConditions: [], permissionRequirements: [] },
        { handle: "transition_start_task", fromState: "state_created", toState: "state_in_progress", triggerEvent: "task_started", executionModality: "manual_transition", guardConditions: [], permissionRequirements: [] },
        { handle: "transition_pause_task", fromState: "state_in_progress", toState: "state_paused", triggerEvent: "task_paused", executionModality: "manual_transition", guardConditions: [], permissionRequirements: [] },
        { handle: "transition_block_task", fromState: "state_in_progress", toState: "state_blocked", triggerEvent: "task_blocked", executionModality: "manual_transition", guardConditions: [], permissionRequirements: [] },
        { handle: "transition_resume_from_pause", fromState: "state_paused", toState: "state_in_progress", triggerEvent: "task_resumed", executionModality: "manual_transition", guardConditions: [], permissionRequirements: [] },
        { handle: "transition_resume_from_block", fromState: "state_blocked", toState: "state_in_progress", triggerEvent: "task_resumed", executionModality: "manual_transition", guardConditions: ["verify_blocker_resolution"], permissionRequirements: [] },
        { handle: "transition_complete_task", fromState: "state_in_progress", toState: "state_completed", triggerEvent: "task_completed", executionModality: "manual_transition", guardConditions: ["require_actual_time"], permissionRequirements: [] },
        { handle: "transition_reopen_task", fromState: "state_completed", toState: "state_reopened", triggerEvent: "task_reopened", executionModality: "manual_transition", guardConditions: ["require_reopen_reason"], permissionRequirements: ["perm_reopen_closed_records"] },
        { handle: "transition_restart_reopened", fromState: "state_reopened", toState: "state_in_progress", triggerEvent: "task_started", executionModality: "manual_transition", guardConditions: [], permissionRequirements: [] },
      ],
    },
  });

  await prisma.workflowTemplate.upsert({
    where: { handle: "wf_incident_standard" },
    update: {},
    create: {
      handle: "wf_incident_standard",
      labelFr: "Cycle de vie standard des incidents",
      labelEn: "Standard Incident Lifecycle",
      entityType: "incident",
      isActive: true,
      statesJson: [
        { handle: "state_created", labelFr: "Créé", stateType: "initial", isFinal: false },
        { handle: "state_in_progress", labelFr: "En cours", stateType: "active", isFinal: false },
        { handle: "state_blocked", labelFr: "Bloqué", stateType: "blocked", isFinal: false },
        { handle: "state_completed", labelFr: "Résolu", stateType: "resolved", isFinal: false },
        { handle: "state_closed", labelFr: "Clôturé", stateType: "final", isFinal: false },
        { handle: "state_reopened", labelFr: "Réouvert", stateType: "reopened", isFinal: false },
      ],
      transitionsJson: [
        { handle: "transition_report_incident", fromState: null, toState: "state_created", triggerEvent: "incident_reported", executionModality: "manual_transition", guardConditions: [], permissionRequirements: [] },
        { handle: "transition_start_investigation", fromState: "state_created", toState: "state_in_progress", triggerEvent: "incident_investigation_started", executionModality: "manual_transition", guardConditions: [], permissionRequirements: ["perm_trigger_workflow_transition"] },
        { handle: "transition_block_incident", fromState: "state_in_progress", toState: "state_blocked", triggerEvent: "incident_blocked", executionModality: "manual_transition", guardConditions: [], permissionRequirements: ["perm_trigger_workflow_transition"] },
        { handle: "transition_resume_incident", fromState: "state_blocked", toState: "state_in_progress", triggerEvent: "incident_investigation_started", executionModality: "manual_transition", guardConditions: ["verify_incident_blocker_resolution"], permissionRequirements: ["perm_trigger_workflow_transition"] },
        { handle: "transition_resolve_incident", fromState: "state_in_progress", toState: "state_completed", triggerEvent: "incident_resolved", executionModality: "manual_transition", guardConditions: ["require_resolution_summary"], permissionRequirements: ["perm_trigger_workflow_transition"] },
        { handle: "transition_close_incident", fromState: "state_completed", toState: "state_closed", triggerEvent: "incident_closed", executionModality: "manual_transition", guardConditions: ["require_closure_validation"], permissionRequirements: ["perm_approve_workflow_action"] },
        { handle: "transition_reopen_from_resolved", fromState: "state_completed", toState: "state_reopened", triggerEvent: "incident_reopened", executionModality: "manual_transition", guardConditions: ["require_reopen_reason"], permissionRequirements: ["perm_reopen_closed_records"] },
        { handle: "transition_reopen_from_closed", fromState: "state_closed", toState: "state_reopened", triggerEvent: "incident_reopened", executionModality: "manual_transition", guardConditions: ["require_reopen_reason"], permissionRequirements: ["perm_reopen_closed_records"] },
        { handle: "transition_restart_reopened", fromState: "state_reopened", toState: "state_in_progress", triggerEvent: "incident_investigation_started", executionModality: "manual_transition", guardConditions: [], permissionRequirements: ["perm_trigger_workflow_transition"] },
      ],
    },
  });

  await prisma.workflowTemplate.upsert({
    where: { handle: "wf_lead_qualification" },
    update: {},
    create: {
      handle: "wf_lead_qualification",
      labelFr: "Qualification de prospects",
      labelEn: "Lead Qualification Pipeline",
      entityType: EntityType.lead,
      isActive: true,
      statesJson: [
        {
          handle: "state_lead_captured",
          labelFr: "Lead capture",
          stateType: "initial",
          isFinal: false,
        },
        {
          handle: "state_lead_under_review",
          labelFr: "Lead en evaluation",
          stateType: "active",
          isFinal: false,
        },
        {
          handle: "state_lead_qualified",
          labelFr: "Lead qualifie",
          stateType: "resolved",
          isFinal: false,
        },
        {
          handle: "state_lead_disqualified",
          labelFr: "Lead disqualifie",
          stateType: "final",
          isFinal: false,
        },
      ],
      transitionsJson: [
        {
          handle: "transition_capture_lead",
          fromState: null,
          toState: "state_lead_captured",
          triggerEvent: "lead_created",
          executionModality: "manual_transition",
          guardConditions: [],
          permissionRequirements: [],
        },
        {
          handle: "transition_start_review",
          fromState: "state_lead_captured",
          toState: "state_lead_under_review",
          triggerEvent: "client_interaction_logged",
          executionModality: "manual_transition",
          guardConditions: ["require_lead_linkage"],
          permissionRequirements: [],
        },
        {
          handle: "transition_qualify_lead",
          fromState: "state_lead_under_review",
          toState: "state_lead_qualified",
          triggerEvent: "lead_qualified",
          executionModality: "manual_transition",
          guardConditions: ["require_qualification_criteria"],
          permissionRequirements: [],
        },
        {
          handle: "transition_disqualify_lead",
          fromState: "state_lead_under_review",
          toState: "state_lead_disqualified",
          triggerEvent: "lead_disqualified",
          executionModality: "manual_transition",
          guardConditions: ["require_disqualification_reason"],
          permissionRequirements: [],
        },
      ],
    },
  });

  await prisma.workflowTemplate.upsert({
    where: { handle: "wf_opportunity_pipeline" },
    update: {},
    create: {
      handle: "wf_opportunity_pipeline",
      labelFr: "Pipeline commercial",
      labelEn: "Opportunity Pipeline",
      entityType: EntityType.opportunity,
      isActive: true,
      statesJson: [
        {
          handle: "state_opportunity_evaluation",
          labelFr: "Evaluation",
          stateType: "initial",
          isFinal: false,
        },
        {
          handle: "state_opportunity_proposal",
          labelFr: "Proposition",
          stateType: "active",
          isFinal: false,
        },
        {
          handle: "state_opportunity_negotiation",
          labelFr: "Negociation",
          stateType: "active",
          isFinal: false,
        },
        {
          handle: "state_opportunity_closed_won",
          labelFr: "Gagne",
          stateType: "resolved",
          isFinal: false,
        },
        {
          handle: "state_opportunity_closed_lost",
          labelFr: "Perdu",
          stateType: "final",
          isFinal: false,
        },
      ],
      transitionsJson: [
        {
          handle: "transition_start_evaluation",
          fromState: null,
          toState: "state_opportunity_evaluation",
          triggerEvent: "opportunity_evaluation_started",
          executionModality: "manual_transition",
          guardConditions: ["require_exclusive_qualified_lead"],
          permissionRequirements: [],
        },
        {
          handle: "transition_submit_proposal",
          fromState: "state_opportunity_evaluation",
          toState: "state_opportunity_proposal",
          triggerEvent: "opportunity_proposal_submitted",
          executionModality: "manual_transition",
          guardConditions: ["require_estimated_deal_value"],
          permissionRequirements: [],
        },
        {
          handle: "transition_start_negotiation",
          fromState: "state_opportunity_proposal",
          toState: "state_opportunity_negotiation",
          triggerEvent: "opportunity_negotiation_started",
          executionModality: "manual_transition",
          guardConditions: [],
          permissionRequirements: [],
        },
        {
          handle: "transition_close_won",
          fromState: "state_opportunity_negotiation",
          toState: "state_opportunity_closed_won",
          triggerEvent: "opportunity_closed_won",
          executionModality: "manual_transition",
          guardConditions: ["require_final_deal_value"],
          permissionRequirements: [],
        },
        {
          handle: "transition_close_lost_from_eval",
          fromState: "state_opportunity_evaluation",
          toState: "state_opportunity_closed_lost",
          triggerEvent: "opportunity_closed_lost",
          executionModality: "manual_transition",
          guardConditions: ["require_structured_loss"],
          permissionRequirements: [],
        },
        {
          handle: "transition_close_lost_from_proposal",
          fromState: "state_opportunity_proposal",
          toState: "state_opportunity_closed_lost",
          triggerEvent: "opportunity_closed_lost",
          executionModality: "manual_transition",
          guardConditions: ["require_structured_loss"],
          permissionRequirements: [],
        },
        {
          handle: "transition_close_lost_from_negotiation",
          fromState: "state_opportunity_negotiation",
          toState: "state_opportunity_closed_lost",
          triggerEvent: "opportunity_closed_lost",
          executionModality: "manual_transition",
          guardConditions: ["require_structured_loss"],
          permissionRequirements: [],
        },
      ],
    },
  });

  console.log("✅ Step 3: Workflow templates seeded (4 templates).");
}

// ============================================================================
// STEP 4: Roles (Table 35 — 7 MVP roles)
// ============================================================================

async function seedRoles() {
  console.log("📦 Step 4: Seeding roles...");

  const roles = [
    {
      handle: "role_worker",
      name: "Agent terrain",
      category: "operational",
      scope: "self",
      bisTier: "basic",
    },
    {
      handle: "role_supervisor",
      name: "Superviseur",
      category: "operational_control",
      scope: "team",
      bisTier: "basic",
    },
    {
      handle: "role_manager",
      name: "Responsable",
      category: "management",
      scope: "department",
      bisTier: "mid",
    },
    {
      handle: "role_department_head",
      name: "Chef de département",
      category: "executive",
      scope: "department",
      bisTier: "mid",
    },
    {
      handle: "role_executive",
      name: "Directeur",
      category: "strategic",
      scope: "enterprise",
      bisTier: "premium",
    },
    {
      handle: "role_ceo",
      name: "Directeur Général",
      category: "strategic_governance",
      scope: "enterprise",
      bisTier: "premium",
    },
    {
      handle: "role_system_admin",
      name: "Administrateur système",
      category: "administration",
      scope: "governance",
      bisTier: "premium",
    },
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { handle: r.handle },
      update: {},
      create: r,
    });
  }

  console.log("✅ Step 4: Roles seeded (7 MVP roles).");
}

async function seedPermissions() {
  console.log("📦 Step 4b: Seeding permissions...");

  const permissions = [
    // VISIBILITY — 4
    {
      handle: "perm_view_own_records",
      name: "View Own Records",
      category: "visibility",
      sensitivity: "low",
      requiresAudit: false,
      isOverrideCapable: false,
    },
    {
      handle: "perm_view_team_records",
      name: "View Team Records",
      category: "visibility",
      sensitivity: "medium",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_view_department_records",
      name: "View Department Records",
      category: "visibility",
      sensitivity: "medium",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_view_enterprise_records",
      name: "View Enterprise Records",
      category: "visibility",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: false,
    },

    // EXECUTION — 3
    {
      handle: "perm_create_operational_events",
      name: "Create Operational Events",
      category: "execution",
      sensitivity: "low",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_update_editable_records",
      name: "Update Editable Records",
      category: "execution",
      sensitivity: "medium",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_submit_forms",
      name: "Submit Forms",
      category: "execution",
      sensitivity: "low",
      requiresAudit: true,
      isOverrideCapable: false,
    },

    // WORKFLOW & APPROVAL — 3
    {
      handle: PermissionHandle.TRIGGER_WORKFLOW_TRANSITION,
      name: "Trigger Workflow Transition",
      category: "workflow",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_approve_workflow_action",
      name: "Approve Workflow Action",
      category: "approval",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_reject_workflow_action",
      name: "Reject Workflow Action",
      category: "approval",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: false,
    },

    // EXCEPTION & CORRECTION — 4
    {
      handle: "perm_reopen_closed_records",
      name: "Reopen Closed Records",
      category: "exception",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: true,
    },
    {
      handle: "perm_override_validation_rule",
      name: "Override Validation Rule",
      category: "override",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: true,
    },
    {
      handle: "perm_correct_erroneous_records",
      name: "Correct Erroneous Records",
      category: "correction",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: true,
    },
    {
      handle: "perm_resolve_sync_conflicts",
      name: "Resolve Sync Conflicts",
      category: "correction",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: true,
    },

    // EXCEPTION MANAGEMENT — 1
    {
      handle: "perm_manage_quarantine_items",
      name: "Manage Quarantine Items",
      category: "exception",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: true,
    },

    // INTEGRATION & BATCH — 2
    {
      handle: "perm_run_bulk_operations",
      name: "Run Bulk Operations",
      category: "batch",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_use_api_integration",
      name: "API Integration Access",
      category: "integration",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: false,
    },

    // AUDIT & DATA MOVEMENT — 3
    {
      handle: "perm_view_audit_records",
      name: "View Audit Records",
      category: "audit",
      sensitivity: "high",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_view_restricted_logs",
      name: "View Restricted Logs",
      category: "audit",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_export_sensitive_data",
      name: "Export Sensitive Data",
      category: "data_movement",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: true,
    },

    // ADMINISTRATION — 5
    {
      handle: "perm_manage_permissions",
      name: "Manage Permissions",
      category: "administration",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_manage_reference_data",
      name: "Manage Reference Data",
      category: "administration",
      sensitivity: "medium",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_manage_validation_rules",
      name: "Manage Validation Rules",
      category: "administration",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_manage_monitoring_thresholds",
      name: "Manage Thresholds",
      category: "administration",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_access_security_controls",
      name: "Access Security Controls",
      category: "administration",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: false,
    },

    // WB3-ORIGINATED (PROVISIONAL) — 3
    {
      handle: "perm_manage_users",
      name: "Manage Users",
      category: "administration",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_manage_roles",
      name: "Manage Roles",
      category: "administration",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: false,
    },
    {
      handle: "perm_override_workflow_rules",
      name: "Override Workflow Rules",
      category: "override",
      sensitivity: "critical",
      requiresAudit: true,
      isOverrideCapable: true,
    },
  ];

  for (const p of permissions) {
    await prisma.permission.upsert({
      where: { handle: p.handle },
      update: {},
      create: p,
    });
  }

  console.log(
    "✅ Step 4b: Permissions seeded (28 permissions across 8 categories).",
  );
}

async function seedRolePermissions() {
  console.log("📦 Step 4c: Seeding role-permission mappings...");

  // Define permission sets per role (additive hierarchy for operational roles)
  const roleMappings: Record<string, string[]> = {
    // OPERATIONAL — Worker (baseline)
    role_worker: [
      "perm_view_own_records",
      "perm_create_operational_events",
      "perm_submit_forms",
      "perm_update_editable_records",
    ],

    // OPERATIONAL CONTROL — Supervisor (Worker + team visibility + workflow trigger)
    role_supervisor: [
      "perm_view_own_records",
      "perm_create_operational_events",
      "perm_submit_forms",
      "perm_update_editable_records",
      "perm_view_team_records",
      "perm_trigger_workflow_transition",
    ],

    // MANAGEMENT — Manager (Supervisor + approval + correction)
    role_manager: [
      "perm_view_own_records",
      "perm_create_operational_events",
      "perm_submit_forms",
      "perm_update_editable_records",
      "perm_view_team_records",
      "perm_trigger_workflow_transition",
      "perm_approve_workflow_action",
      "perm_reject_workflow_action",
      "perm_correct_erroneous_records",
    ],

    // EXECUTIVE — Department Head (Manager + department visibility + reopen)
    role_department_head: [
      "perm_view_own_records",
      "perm_create_operational_events",
      "perm_submit_forms",
      "perm_update_editable_records",
      "perm_view_team_records",
      "perm_view_department_records",
      PermissionHandle.TRIGGER_WORKFLOW_TRANSITION,
      "perm_approve_workflow_action",
      "perm_reject_workflow_action",
      "perm_correct_erroneous_records",
      "perm_reopen_closed_records",
    ],

    // STRATEGIC — Executive (enterprise read-only)
    role_executive: ["perm_view_enterprise_records"],

    // STRATEGIC GOVERNANCE — CEO (enterprise + admin governance visibility)
    role_ceo: [
      "perm_view_enterprise_records",
      "perm_view_audit_records",
      "perm_manage_users",
      "perm_manage_roles",
      "perm_correct_erroneous_records",
    ],

    // ADMINISTRATION — System Admin (governance permissions only, no operational)
    role_system_admin: [
      "perm_manage_permissions",
      "perm_manage_reference_data",
      "perm_manage_validation_rules",
      "perm_manage_monitoring_thresholds",
      "perm_manage_users",
      "perm_manage_roles",
      "perm_correct_erroneous_records",
      "perm_view_audit_records",
      "perm_view_restricted_logs",
    ],
  };

  // Get all roles and permissions from database
  const allRoles = await prisma.role.findMany();
  const allPermissions = await prisma.permission.findMany();

  let count = 0;

  for (const [roleHandle, permHandles] of Object.entries(roleMappings)) {
    const role = allRoles.find((r) => r.handle === roleHandle);
    if (!role) {
      console.warn(`  ⚠ Role not found: ${roleHandle}`);
      continue;
    }

    for (const permHandle of permHandles) {
      const permission = allPermissions.find((p) => p.handle === permHandle);
      if (!permission) {
        console.warn(`  ⚠ Permission not found: ${permHandle}`);
        continue;
      }

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
      count++;
    }
  }

  console.log(
    `✅ Step 4c: Role-permission mappings seeded (${count} mappings across 7 MVP roles).`,
  );
}

// ============================================================================
// STEP 5: Organizations (3 tenants — Alpha, Beta, BIS Platform)
// ============================================================================

async function seedOrganizations() {
  console.log("📦 Step 5: Seeding organizations...");

  // Get reference IDs
  const countryCi = await prisma.refCountry.findUniqueOrThrow({
    where: { handle: "CI" },
  });
  const currencyXof = await prisma.refCurrency.findUniqueOrThrow({
    where: { handle: "XOF" },
  });

  await prisma.organization.upsert({
    where: { slug: "alpha-immobilier" },
    update: {},
    create: {
      name: "Alpha Immobilier SARL",
      slug: "alpha-immobilier",
      rccm: "CI-ABJ-2024-B-18847",
      countryId: countryCi.id,
      currencyId: currencyXof.id,
      tier: "starter",
    },
  });

  await prisma.organization.upsert({
    where: { slug: "beta-proprietes" },
    update: {},
    create: {
      name: "Beta Propriétés SA",
      slug: "beta-proprietes",
      rccm: "CI-ABJ-2023-B-15203",
      countryId: countryCi.id,
      currencyId: currencyXof.id,
      tier: "starter",
    },
  });

  await prisma.organization.upsert({
    where: { slug: "bis-platform" },
    update: {},
    create: {
      name: "BIS Platform Operations",
      slug: "bis-platform",
      countryId: countryCi.id,
      currencyId: currencyXof.id,
      tier: "premium",
    },
  });

  console.log("✅ Step 5: Organizations seeded (3 tenants).");
}

// ============================================================================
// STEP 6: Departments (4 agency departments — 2 per tenant)
// ============================================================================

async function seedDepartments() {
  console.log("📦 Step 6: Seeding departments...");

  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });
  const commercial = await prisma.refDepartmentType.findUniqueOrThrow({
    where: { handle: "commercial" },
  });

  // Alpha departments
  await prisma.department.create({
    data: {
      organizationId: alpha.id,
      departmentTypeId: commercial.id,
      name: "Département Ventes",
    },
  });

  await prisma.department.create({
    data: {
      organizationId: alpha.id,
      departmentTypeId: commercial.id,
      name: "Département Location",
    },
  });

  // Beta departments
  await prisma.department.create({
    data: {
      organizationId: beta.id,
      departmentTypeId: commercial.id,
      name: "Département Résidentiel Premium",
    },
  });

  await prisma.department.create({
    data: {
      organizationId: beta.id,
      departmentTypeId: commercial.id,
      name: "Département Gestion Locative",
    },
  });

  console.log("✅ Step 6: Departments seeded (4 departments).");
}

// ============================================================================
// STEP 7: Teams (4 teams — 2 per tenant)
// ============================================================================

async function seedTeams() {
  console.log("📦 Step 7: Seeding teams...");

  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });

  // Get departments by name + org
  const alphaVentes = await prisma.department.findFirstOrThrow({
    where: { name: "Département Ventes", organizationId: alpha.id },
  });
  const alphaLocation = await prisma.department.findFirstOrThrow({
    where: { name: "Département Location", organizationId: alpha.id },
  });
  const betaResidentiel = await prisma.department.findFirstOrThrow({
    where: { name: "Département Résidentiel Premium", organizationId: beta.id },
  });
  const betaLocatif = await prisma.department.findFirstOrThrow({
    where: { name: "Département Gestion Locative", organizationId: beta.id },
  });

  // Alpha teams
  await prisma.team.create({
    data: {
      departmentId: alphaVentes.id,
      organizationId: alpha.id,
      name: "Équipe Cocody-Riviera",
    },
  });

  await prisma.team.create({
    data: {
      departmentId: alphaLocation.id,
      organizationId: alpha.id,
      name: "Équipe Plateau-Zone4",
    },
  });

  // Beta teams
  await prisma.team.create({
    data: {
      departmentId: betaResidentiel.id,
      organizationId: beta.id,
      name: "Équipe Ambassades",
    },
  });

  await prisma.team.create({
    data: {
      departmentId: betaLocatif.id,
      organizationId: beta.id,
      name: "Équipe Villas",
    },
  });

  console.log("✅ Step 7: Teams seeded (4 teams).");
}

// ============================================================================
// MAIN — Orchestrator
// ============================================================================

// ============================================================================
// CHUNK 2 — Steps 8-13: Users, Clients, Sites, Projects, Assets
// ============================================================================
// ============================================================================
// STEP 8: Users (11 total — 5 per tenant + 1 system admin)
// ============================================================================
// Creates users in BOTH Supabase Auth AND Prisma.
// Supabase Auth UUID becomes the Prisma user.id (CONVENTIONS.md — User.id
// is NOT auto-generated, it matches Supabase Auth).
// ============================================================================

const SEED_PASSWORD = "BIS-test-2026!";

async function seedUsers() {
  console.log("📦 Step 8: Seeding users (Supabase Auth + Prisma)...");

  // Get org references
  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });
  const bisPlatform = await prisma.organization.findUniqueOrThrow({
    where: { slug: "bis-platform" },
  });

  // Get role references
  const roleWorker = await prisma.role.findUniqueOrThrow({
    where: { handle: "role_worker" },
  });
  const roleSupervisor = await prisma.role.findUniqueOrThrow({
    where: { handle: "role_supervisor" },
  });
  const roleManager = await prisma.role.findUniqueOrThrow({
    where: { handle: "role_manager" },
  });
  const roleDeptHead = await prisma.role.findUniqueOrThrow({
    where: { handle: "role_department_head" },
  });
  const roleExecutive = await prisma.role.findUniqueOrThrow({
    where: { handle: "role_executive" },
  });
  const roleCeo = await prisma.role.findUniqueOrThrow({
    where: { handle: "role_ceo" },
  });
  const roleAdmin = await prisma.role.findUniqueOrThrow({
    where: { handle: "role_system_admin" },
  });

  // Get department references
  const alphaVentes = await prisma.department.findFirstOrThrow({
    where: { name: "Département Ventes", organizationId: alpha.id },
  });
  const alphaLocation = await prisma.department.findFirstOrThrow({
    where: { name: "Département Location", organizationId: alpha.id },
  });
  const betaResidentiel = await prisma.department.findFirstOrThrow({
    where: { name: "Département Résidentiel Premium", organizationId: beta.id },
  });
  const betaLocatif = await prisma.department.findFirstOrThrow({
    where: { name: "Département Gestion Locative", organizationId: beta.id },
  });

  // Get team references
  const cocodyRiviera = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Cocody-Riviera", organizationId: alpha.id },
  });
  const plateauZone4 = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Plateau-Zone4", organizationId: alpha.id },
  });
  const ambassades = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Ambassades", organizationId: beta.id },
  });
  const villas = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Villas", organizationId: beta.id },
  });

  // User definitions: all 11 users from Seed Data Spec v2
  const users = [
    // --- Alpha Immobilier (5 users) ---
    {
      email: "kouadio.yao@alpha-immo.ci",
      name: "Kouadio Yao Jean",
      organizationId: alpha.id,
      departmentId: alphaVentes.id,
      teamId: cocodyRiviera.id,
      roleId: roleWorker.id,
    },
    {
      email: "traore.aminata@alpha-immo.ci",
      name: "Traoré Aminata",
      organizationId: alpha.id,
      departmentId: alphaLocation.id,
      teamId: plateauZone4.id,
      roleId: roleWorker.id,
    },
    {
      email: "kone.ibrahim@alpha-immo.ci",
      name: "Koné Ibrahim",
      organizationId: alpha.id,
      departmentId: alphaVentes.id,
      teamId: cocodyRiviera.id,
      roleId: roleSupervisor.id,
    },
    {
      email: "bamba.fatou@alpha-immo.ci",
      name: "Bamba Fatou",
      organizationId: alpha.id,
      departmentId: alphaVentes.id,
      teamId: null,
      roleId: roleManager.id,
    },
    {
      email: "ouattara.marc@alpha-immo.ci",
      name: "Ouattara Marc",
      organizationId: alpha.id,
      departmentId: null,
      teamId: null,
      roleId: roleCeo.id,
    },
    // --- Beta Propriétés (5 users) ---
    {
      email: "nguessan.aya@beta-prop.ci",
      name: "N'Guessan Aya",
      organizationId: beta.id,
      departmentId: betaResidentiel.id,
      teamId: ambassades.id,
      roleId: roleWorker.id,
    },
    {
      email: "dembele.moussa@beta-prop.ci",
      name: "Dembélé Moussa",
      organizationId: beta.id,
      departmentId: betaLocatif.id,
      teamId: villas.id,
      roleId: roleWorker.id,
    },
    {
      email: "coulibaly.mariam@beta-prop.ci",
      name: "Coulibaly Mariam",
      organizationId: beta.id,
      departmentId: betaLocatif.id,
      teamId: villas.id,
      roleId: roleSupervisor.id,
    },
    {
      email: "diallo.sekou@beta-prop.ci",
      name: "Diallo Sékou",
      organizationId: beta.id,
      departmentId: betaResidentiel.id,
      teamId: null,
      roleId: roleDeptHead.id,
    },
    {
      email: "konate.aissata@beta-prop.ci",
      name: "Konaté Aïssata",
      organizationId: beta.id,
      departmentId: null,
      teamId: null,
      roleId: roleExecutive.id,
    },
    // --- BIS Platform (1 system admin) ---
    {
      email: "admin@bis-platform.ci",
      name: "Admin Système BIS",
      organizationId: bisPlatform.id,
      departmentId: null,
      teamId: null,
      roleId: roleAdmin.id,
    },
  ];

  for (const u of users) {
    // Step 1: Create user in Supabase Auth (or find existing)
    let authUserId: string;

    // Check if auth user already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = existingUsers?.users?.find(
      (au) => au.email === u.email,
    );

    if (existingUser) {
      authUserId = existingUser.id;
      console.log(`  ↳ Auth user exists: ${u.email}`);
    } else {
      const { data: newAuthUser, error } =
        await supabaseAdmin.auth.admin.createUser({
          email: u.email,
          password: SEED_PASSWORD,
          email_confirm: true, // Skip email confirmation for seed users
          user_metadata: {
            name: u.name,
            organization_id: u.organizationId,
            role: u.roleId,
          },
        });

      if (error) {
        console.error(
          `  ❌ Failed to create auth user ${u.email}:`,
          error.message,
        );
        continue;
      }
      authUserId = newAuthUser.user.id;
      console.log(`  ✓ Auth user created: ${u.email}`);
    }

    // Step 2: Create user in Prisma (app schema)
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        id: authUserId, // Supabase Auth UUID as PK
        email: u.email,
        name: u.name,
        organizationId: u.organizationId,
        departmentId: u.departmentId,
        teamId: u.teamId,
        roleId: u.roleId,
      },
    });
  }

  console.log("✅ Step 8: Users seeded (11 users — Auth + Prisma).");
}

// ============================================================================
// STEP 9: Clients (7 total)
// ============================================================================

async function seedClients() {
  console.log("📦 Step 9: Seeding clients...");

  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });

  // Get client type references
  const buyer = await prisma.refClientType.findUniqueOrThrow({
    where: { handle: "buyer" },
  });
  const seller = await prisma.refClientType.findUniqueOrThrow({
    where: { handle: "seller" },
  });
  const tenant = await prisma.refClientType.findUniqueOrThrow({
    where: { handle: "tenant" },
  });
  const landlord = await prisma.refClientType.findUniqueOrThrow({
    where: { handle: "landlord" },
  });
  const corporate = await prisma.refClientType.findUniqueOrThrow({
    where: { handle: "corporate" },
  });

  const clients = [
    // Alpha clients
    {
      organizationId: alpha.id,
      clientTypeId: buyer.id,
      name: "M. Konan Kouamé",
      phone: "+225 07 12 34 56 78",
      notes: "Looking for 4-room apartment in Cocody Riviera Golf",
    },
    {
      organizationId: alpha.id,
      clientTypeId: seller.id,
      name: "Mme Aka Adjoua",
      phone: "+225 05 98 76 54 32",
      notes: "Selling duplex villa in Cocody Angré",
    },
    {
      organizationId: alpha.id,
      clientTypeId: corporate.id,
      name: "SCI Plateau Invest",
      phone: "+225 27 20 33 44 55",
      notes: "Seeking commercial office space in Plateau",
    },
    {
      organizationId: alpha.id,
      clientTypeId: tenant.id,
      name: "M. Touré Lassina",
      phone: "+225 01 45 67 89 01",
      notes: "Renting 3-room apartment in Zone 4",
    },
    // Beta clients
    {
      organizationId: beta.id,
      clientTypeId: buyer.id,
      name: "M. Sangaré Bakary",
      phone: "+225 07 55 66 77 88",
      notes: "High-net-worth buyer seeking luxury villa in Ambassades",
    },
    {
      organizationId: beta.id,
      clientTypeId: corporate.id,
      name: "Groupe Sahel SA",
      phone: "+225 27 22 11 33 44",
      notes: "Regional company seeking executive villa rental",
    },
    {
      organizationId: beta.id,
      clientTypeId: landlord.id,
      name: "Mme Fofana Kadiatou",
      phone: "+225 05 22 33 44 55",
      notes: "Owns 3 villas in Deux Plateaux, wants rental management",
    },
  ];

  for (const c of clients) {
    await prisma.client.create({ data: c });
  }

  console.log("✅ Step 9: Clients seeded (7 clients).");
}

// ============================================================================
// STEP 10: Sites / Properties (7 total)
// ============================================================================

async function seedSites() {
  console.log("📦 Step 10: Seeding sites/properties...");

  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });

  // Get site type references
  const resApt = await prisma.refSiteType.findUniqueOrThrow({
    where: { handle: "residential_apartment" },
  });
  const resVilla = await prisma.refSiteType.findUniqueOrThrow({
    where: { handle: "residential_villa" },
  });
  const comOffice = await prisma.refSiteType.findUniqueOrThrow({
    where: { handle: "commercial_office" },
  });

  const sites = [
    // Alpha properties (prices market-validated)
    {
      organizationId: alpha.id,
      siteTypeId: resApt.id,
      name: "Appt T4 Résidence Les Palmiers, Riviera Golf",
      neighborhood: "Cocody Riviera Golf",
      details:
        "4 pièces, 120 m², 3ème étage, résidence sécurisée avec gardien, 85 000 000 XOF",
    },
    {
      organizationId: alpha.id,
      siteTypeId: resVilla.id,
      name: "Villa Duplex Cité Harmony, Angré",
      neighborhood: "Cocody Angré",
      details:
        "5 pièces, 280 m², piscine, jardin, garage 2 voitures, 180 000 000 XOF",
    },
    {
      organizationId: alpha.id,
      siteTypeId: comOffice.id,
      name: "Bureau Immeuble Nour Al-Hayat, Plateau",
      neighborhood: "Plateau (Rue du Commerce)",
      details:
        "95 m², open space, climatisé, ascenseur, groupe électrogène, 1 500 000 XOF/mois",
    },
    {
      organizationId: alpha.id,
      siteTypeId: resApt.id,
      name: "Appt T3 Résidence Le Rocher, Zone 4",
      neighborhood: "Marcory Zone 4",
      details:
        "3 pièces, 80 m², 2ème étage, proche boulevard VGE, 500 000 XOF/mois",
    },
    // Beta properties (prices market-validated)
    {
      organizationId: beta.id,
      siteTypeId: resVilla.id,
      name: "Villa Prestige Les Ambassades",
      neighborhood: "Cocody Ambassades",
      details:
        "6 pièces, 450 m², piscine, jardin arboré, garage 3 voitures, quartier diplomatique, 350 000 000 XOF",
    },
    {
      organizationId: beta.id,
      siteTypeId: resVilla.id,
      name: "Villa Meublée Résidence Émeraude, Deux Plateaux",
      neighborhood: "Deux Plateaux Vallon",
      details:
        "4 pièces, 220 m², meublée, splits + chauffe-eau, 2 500 000 XOF/mois",
    },
    {
      organizationId: beta.id,
      siteTypeId: resVilla.id,
      name: "Villa Résidence Palm, Deux Plateaux",
      neighborhood: "Deux Plateaux",
      details: "5 pièces, 300 m², vue lac, cour clôturée, 3 200 000 XOF/mois",
    },
  ];

  for (const s of sites) {
    await prisma.site.create({ data: s });
  }

  console.log("✅ Step 10: Sites seeded (7 properties).");
}

// ============================================================================
// STEP 11: Projects (2 total)
// ============================================================================

async function seedProjects() {
  console.log("📦 Step 11: Seeding projects...");

  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });

  const alphaVentes = await prisma.department.findFirstOrThrow({
    where: { name: "Département Ventes", organizationId: alpha.id },
  });
  const betaLocatif = await prisma.department.findFirstOrThrow({
    where: { name: "Département Gestion Locative", organizationId: beta.id },
  });

  await prisma.project.create({
    data: {
      organizationId: alpha.id,
      departmentId: alphaVentes.id,
      name: "Campagne Cocody Q1 2026",
      description: "Q1 sales campaign targeting Cocody residential market",
    },
  });

  await prisma.project.create({
    data: {
      organizationId: beta.id,
      departmentId: betaLocatif.id,
      name: "Portefeuille Locatif Premium",
      description: "Managing and expanding the premium villa rental portfolio",
    },
  });

  console.log("✅ Step 11: Projects seeded (2 projects).");
}

// ============================================================================
// STEP 13: Assets (3 total)
// ============================================================================

async function seedAssets() {
  console.log("📦 Step 12: Seeding assets...");

  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });

  const vehicle = await prisma.refAssetType.findUniqueOrThrow({
    where: { handle: "vehicle" },
  });
  const marketing = await prisma.refAssetType.findUniqueOrThrow({
    where: { handle: "marketing_material" },
  });

  await prisma.asset.create({
    data: {
      organizationId: alpha.id,
      assetTypeId: vehicle.id,
      name: "Toyota Hilux — AB 1234 CI",
      description: "Company vehicle for property visits and inspections",
    },
  });

  await prisma.asset.create({
    data: {
      organizationId: alpha.id,
      assetTypeId: marketing.id,
      name: "Stock flyers Zone 4 Q1",
      description:
        "Marketing materials for rental listings (500 units printed)",
    },
  });

  await prisma.asset.create({
    data: {
      organizationId: beta.id,
      assetTypeId: vehicle.id,
      name: "Toyota Land Cruiser Prado — AB 5678 CI",
      description: "Premium vehicle for client tours in Cocody",
    },
  });

  console.log("✅ Step 12: Assets seeded (3 assets).");
}

// ============================================================================

// ============================================================================
// CHUNK 3 — Steps 14-16: Entity Records + Operational Events + Tier 1 Events
// ============================================================================
// Add these functions to prisma/seed.ts AFTER the Chunk 2 functions
// and BEFORE the main() function.
// Then uncomment the Chunk 3 calls in main().
// ============================================================================

// Helper: Create a UTC date from Abidjan local time (UTC±0, no DST)
function daysAgo(days: number, hour: number = 8): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

const LEGACY_SIMULATION_WINDOW_END_EXCLUSIVE = new Date("2026-03-24T00:00:00.000Z");
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function toRelativeDaysAgo(legacyDateOnly: string): number {
  const legacyDate = new Date(`${legacyDateOnly}T00:00:00.000Z`);
  const delta = Math.floor(
    (LEGACY_SIMULATION_WINDOW_END_EXCLUSIVE.getTime() - legacyDate.getTime()) /
      ONE_DAY_MS,
  );

  if (delta < 1 || delta > 21) {
    throw new Error(
      `Legacy seed date ${legacyDateOnly} is outside the expected 3-week simulation window.`,
    );
  }

  return delta;
}

function dt(dateStr: string): Date {
  const [datePart, timePart] = dateStr.split("T");
  const [hour, minute] = timePart.split(":").map(Number);
  const d = daysAgo(toRelativeDaysAgo(datePart), hour);
  d.setMinutes(minute, 0, 0);
  return d;
}

// Helper: Extract just the date portion for eventDate field
function dateOnly(dateStr: string): Date {
  const d = daysAgo(toRelativeDaysAgo(dateStr.split("T")[0]), 0);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ============================================================================
// STEP 14: Entity Records — created BEFORE lifecycle events
// ============================================================================
// Entity-before-event pattern: tasks, incidents, leads, opportunities must
// exist as database records before any operational_event references them.
// ============================================================================

async function seedEntityRecords() {
  console.log(
    "📦 Step 14: Seeding entity records (tasks, incidents, leads, opportunities)...",
  );

  // --- Get references ---
  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });

  const alphaVentes = await prisma.department.findFirstOrThrow({
    where: { name: "Département Ventes", organizationId: alpha.id },
  });
  const alphaLocation = await prisma.department.findFirstOrThrow({
    where: { name: "Département Location", organizationId: alpha.id },
  });
  const betaResidentiel = await prisma.department.findFirstOrThrow({
    where: { name: "Département Résidentiel Premium", organizationId: beta.id },
  });
  const betaLocatif = await prisma.department.findFirstOrThrow({
    where: { name: "Département Gestion Locative", organizationId: beta.id },
  });

  // Users
  const kouadio = await prisma.user.findUniqueOrThrow({
    where: { email: "kouadio.yao@alpha-immo.ci" },
  });
  const traore = await prisma.user.findUniqueOrThrow({
    where: { email: "traore.aminata@alpha-immo.ci" },
  });
  const kone = await prisma.user.findUniqueOrThrow({
    where: { email: "kone.ibrahim@alpha-immo.ci" },
  });
  const bamba = await prisma.user.findUniqueOrThrow({
    where: { email: "bamba.fatou@alpha-immo.ci" },
  });
  const nguessan = await prisma.user.findUniqueOrThrow({
    where: { email: "nguessan.aya@beta-prop.ci" },
  });
  const dembele = await prisma.user.findUniqueOrThrow({
    where: { email: "dembele.moussa@beta-prop.ci" },
  });
  const coulibaly = await prisma.user.findUniqueOrThrow({
    where: { email: "coulibaly.mariam@beta-prop.ci" },
  });
  const diallo = await prisma.user.findUniqueOrThrow({
    where: { email: "diallo.sekou@beta-prop.ci" },
  });

  // Priorities
  const high = await prisma.refPriority.findUniqueOrThrow({
    where: { handle: "high" },
  });
  const medium = await prisma.refPriority.findUniqueOrThrow({
    where: { handle: "medium" },
  });
  const low = await prisma.refPriority.findUniqueOrThrow({
    where: { handle: "low" },
  });
  const critical = await prisma.refPriority.findUniqueOrThrow({
    where: { handle: "critical" },
  });

  // Workflow templates
  const wfTask = await prisma.workflowTemplate.findUniqueOrThrow({
    where: { handle: "wf_task_standard" },
  });
  const wfIncident = await prisma.workflowTemplate.findUniqueOrThrow({
    where: { handle: "wf_incident_standard" },
  });
  const wfLeadQualification = await prisma.workflowTemplate.findUniqueOrThrow({
    where: { handle: "wf_lead_qualification" },
  });
  const wfOpportunityPipeline = await prisma.workflowTemplate.findUniqueOrThrow({
    where: { handle: "wf_opportunity_pipeline" },
  });

  // Clients
  const clients = await prisma.client.findMany();
  const konan = clients.find((c) => c.name === "M. Konan Kouamé")!;
  const sciPlateau = clients.find((c) => c.name === "SCI Plateau Invest")!;
  const sangare = clients.find((c) => c.name === "M. Sangaré Bakary")!;

  // Currency
  const xof = await prisma.refCurrency.findUniqueOrThrow({
    where: { handle: "XOF" },
  });

  // --- 14.1 Task Entity Records (6 tasks) ---
  console.log("  Creating 6 task records...");

  await prisma.task.create({
    data: {
      organizationId: alpha.id,
      departmentId: alphaVentes.id,
      teamId: (
        await prisma.team.findFirstOrThrow({
          where: { name: "Équipe Cocody-Riviera" },
        })
      ).id,
      assignedUserId: kouadio.id,
      createdByUserId: kone.id,
      priorityId: high.id,
      workflowTemplateId: wfTask.id,
      title: "Organiser visite Appt T4 Riviera Golf pour M. Konan",
      category: "property_visit",
      status: "created",
      dueDate: new Date("2026-03-05"),
    },
  });

  await prisma.task.create({
    data: {
      organizationId: alpha.id,
      departmentId: alphaLocation.id,
      teamId: (
        await prisma.team.findFirstOrThrow({
          where: { name: "Équipe Plateau-Zone4" },
        })
      ).id,
      assignedUserId: traore.id,
      createdByUserId: bamba.id,
      priorityId: medium.id,
      workflowTemplateId: wfTask.id,
      title: "Inspection trimestrielle Appt T3 Zone 4",
      category: "maintenance_coordination",
      status: "created",
      dueDate: new Date("2026-03-10"),
    },
  });

  await prisma.task.create({
    data: {
      organizationId: alpha.id,
      departmentId: alphaVentes.id,
      assignedUserId: kouadio.id,
      createdByUserId: kone.id,
      priorityId: low.id,
      workflowTemplateId: wfTask.id,
      title: "Préparer dossier comparatif marché Cocody",
      category: "market_research",
      status: "created",
      dueDate: new Date("2026-03-13"),
    },
  });

  await prisma.task.create({
    data: {
      organizationId: beta.id,
      departmentId: betaResidentiel.id,
      teamId: (
        await prisma.team.findFirstOrThrow({
          where: { name: "Équipe Ambassades" },
        })
      ).id,
      assignedUserId: nguessan.id,
      createdByUserId: diallo.id,
      priorityId: critical.id,
      workflowTemplateId: wfTask.id,
      title: "Organiser visite privée Villa Prestige Ambassades",
      category: "property_visit",
      status: "created",
      dueDate: new Date("2026-03-06"),
    },
  });

  await prisma.task.create({
    data: {
      organizationId: beta.id,
      departmentId: betaLocatif.id,
      teamId: (
        await prisma.team.findFirstOrThrow({ where: { name: "Équipe Villas" } })
      ).id,
      assignedUserId: dembele.id,
      createdByUserId: coulibaly.id,
      priorityId: high.id,
      workflowTemplateId: wfTask.id,
      title: "Préparer état des lieux Villa Meublée Deux Plateaux",
      category: "contract_preparation",
      status: "created",
      dueDate: new Date("2026-03-07"),
    },
  });

  await prisma.task.create({
    data: {
      organizationId: beta.id,
      departmentId: betaLocatif.id,
      teamId: (
        await prisma.team.findFirstOrThrow({ where: { name: "Équipe Villas" } })
      ).id,
      assignedUserId: dembele.id,
      createdByUserId: coulibaly.id,
      priorityId: medium.id,
      workflowTemplateId: wfTask.id,
      title: "Suivi premier loyer Groupe Sahel SA",
      category: "payment_follow_up",
      status: "created",
      dueDate: new Date("2026-03-20"),
    },
  });

  // --- 14.2 Incident Entity Records (2 incidents) ---
  console.log("  Creating 2 incident records...");

  await prisma.incident.create({
    data: {
      organizationId: alpha.id,
      departmentId: alphaLocation.id,
      reportedByUserId: traore.id,
      severityLevel: "high",
      category: "maintenance",
      description:
        "Fuite d'eau importante salle de bain Appt T3 Zone 4 — plafond voisin endommagé",
      status: "reported",
      workflowTemplateId: wfIncident.id,
    },
  });

  await prisma.incident.create({
    data: {
      organizationId: beta.id,
      departmentId: betaLocatif.id,
      reportedByUserId: dembele.id,
      severityLevel: "medium",
      category: "security",
      description:
        "Portail cassé Résidence Palm Deux Plateaux — signalé par gardien",
      status: "reported",
      workflowTemplateId: wfIncident.id,
    },
  });

  // Seed-time linkage only: backfill workflow templates for local entities.
  await prisma.task.updateMany({
    where: {
      organizationId: { in: [alpha.id, beta.id] },
      workflowTemplateId: null,
    },
    data: { workflowTemplateId: wfTask.id },
  });

  await prisma.incident.updateMany({
    where: {
      organizationId: { in: [alpha.id, beta.id] },
      workflowTemplateId: null,
    },
    data: { workflowTemplateId: wfIncident.id },
  });

  // --- 14.3 Lead Entity Records (4 leads) ---
  console.log("  Creating 4 lead records...");

  await prisma.lead.create({
    data: {
      organizationId: alpha.id,
      departmentId: alphaVentes.id,
      createdByUserId: kouadio.id,
      clientId: konan.id,
      sourceChannel: "referral",
      estimatedDealValue: 85000000,
      status: "created",
      notes:
        "M. Konan Kouamé — referred by friend, looking for Cocody apartment",
    },
  });

  await prisma.lead.create({
    data: {
      organizationId: alpha.id,
      departmentId: alphaLocation.id,
      createdByUserId: traore.id,
      clientId: sciPlateau.id,
      sourceChannel: "cold_call",
      estimatedDealValue: 18000000,
      status: "created",
      notes:
        "SCI Plateau Invest — prospect for Plateau commercial space (annual rental)",
    },
  });

  await prisma.lead.create({
    data: {
      organizationId: beta.id,
      departmentId: betaResidentiel.id,
      createdByUserId: nguessan.id,
      clientId: sangare.id,
      sourceChannel: "referral",
      estimatedDealValue: 350000000,
      status: "created",
      notes: "M. Sangaré — expatriate returning, looking for luxury villa",
    },
  });

  await prisma.lead.create({
    data: {
      organizationId: beta.id,
      departmentId: betaLocatif.id,
      createdByUserId: nguessan.id,
      sourceChannel: "website",
      estimatedDealValue: 36000000,
      status: "created",
      notes: "Prospect for villa rental via website inquiry (annual value)",
    },
  });

  // --- 14.4 Opportunity Entity Records (3 opportunities) ---
  console.log("  Creating 3 opportunity records...");

  const leads = await prisma.lead.findMany();
  const leadA1 = leads.find((l) => l.clientId === konan.id)!;
  const leadB1 = leads.find((l) => l.clientId === sangare.id)!;
  const leadB2 = leads.find((l) => l.notes?.includes("website inquiry"))!;

  await prisma.opportunity.create({
    data: {
      organizationId: alpha.id,
      departmentId: alphaVentes.id,
      leadId: leadA1.id,
      accountManagerId: kouadio.id,
      clientId: konan.id,
      currencyId: xof.id,
      estimatedValue: 85000000,
      status: "evaluation",
    },
  });

  await prisma.opportunity.create({
    data: {
      organizationId: beta.id,
      departmentId: betaResidentiel.id,
      leadId: leadB1.id,
      accountManagerId: nguessan.id,
      clientId: sangare.id,
      currencyId: xof.id,
      estimatedValue: 350000000,
      status: "evaluation",
    },
  });

  await prisma.lead.updateMany({
    where: {
      organizationId: { in: [alpha.id, beta.id] },
      workflowTemplateId: null,
    },
    data: { workflowTemplateId: wfLeadQualification.id },
  });

  await prisma.opportunity.updateMany({
    where: {
      organizationId: { in: [alpha.id, beta.id] },
      workflowTemplateId: null,
    },
    data: { workflowTemplateId: wfOpportunityPipeline.id },
  });

  await prisma.opportunity.create({
    data: {
      organizationId: beta.id,
      departmentId: betaLocatif.id,
      leadId: leadB2.id,
      accountManagerId: nguessan.id,
      currencyId: xof.id,
      estimatedValue: 36000000,
      status: "evaluation",
    },
  });

  console.log(
    "✅ Step 14: Entity records seeded (6 tasks, 2 incidents, 4 leads, 3 opportunities).",
  );
}

// ============================================================================
// STEP 15: Tier 2 Operational Events (operational_event table)
// ============================================================================
// All events carry the 20-field Table 15 base schema.
// Event-specific data goes in the JSONB payload column.
// ============================================================================

async function seedOperationalEvents() {
  console.log("📦 Step 15: Seeding operational events...");

  // --- Get all references needed ---
  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });

  const alphaVentes = await prisma.department.findFirstOrThrow({
    where: { name: "Département Ventes", organizationId: alpha.id },
  });
  const alphaLocation = await prisma.department.findFirstOrThrow({
    where: { name: "Département Location", organizationId: alpha.id },
  });
  const betaResidentiel = await prisma.department.findFirstOrThrow({
    where: { name: "Département Résidentiel Premium", organizationId: beta.id },
  });
  const betaLocatif = await prisma.department.findFirstOrThrow({
    where: { name: "Département Gestion Locative", organizationId: beta.id },
  });

  const cocodyTeam = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Cocody-Riviera" },
  });
  const plateauTeam = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Plateau-Zone4" },
  });
  const ambassadesTeam = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Ambassades" },
  });
  const villasTeam = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Villas" },
  });

  const kouadio = await prisma.user.findUniqueOrThrow({
    where: { email: "kouadio.yao@alpha-immo.ci" },
  });
  const traore = await prisma.user.findUniqueOrThrow({
    where: { email: "traore.aminata@alpha-immo.ci" },
  });
  const kone = await prisma.user.findUniqueOrThrow({
    where: { email: "kone.ibrahim@alpha-immo.ci" },
  });
  const bamba = await prisma.user.findUniqueOrThrow({
    where: { email: "bamba.fatou@alpha-immo.ci" },
  });
  const nguessan = await prisma.user.findUniqueOrThrow({
    where: { email: "nguessan.aya@beta-prop.ci" },
  });
  const dembele = await prisma.user.findUniqueOrThrow({
    where: { email: "dembele.moussa@beta-prop.ci" },
  });
  const coulibaly = await prisma.user.findUniqueOrThrow({
    where: { email: "coulibaly.mariam@beta-prop.ci" },
  });
  const diallo = await prisma.user.findUniqueOrThrow({
    where: { email: "diallo.sekou@beta-prop.ci" },
  });

  const statusActive = await prisma.refStatus.findUniqueOrThrow({
    where: { handle: "active" },
  });
  const statusCompleted = await prisma.refStatus.findUniqueOrThrow({
    where: { handle: "completed" },
  });
  const statusInProgress = await prisma.refStatus.findUniqueOrThrow({
    where: { handle: "in_progress" },
  });
  const statusPending = await prisma.refStatus.findUniqueOrThrow({
    where: { handle: "pending" },
  });
  const statusBlocked = await prisma.refStatus.findUniqueOrThrow({
    where: { handle: "blocked" },
  });

  const atPropertyVisit = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "property_visit" },
  });
  const atClientMeeting = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "client_meeting" },
  });
  const atMaintenance = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "maintenance_coordination" },
  });
  const atMarketResearch = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "market_research" },
  });
  const atContract = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "contract_preparation" },
  });
  const atPayment = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "payment_follow_up" },
  });
  const atAdmin = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "administrative" },
  });

  const unitKm = await prisma.refUnit.findUniqueOrThrow({
    where: { handle: "km" },
  });
  // Get entity records for FK references
  const tasks = await prisma.task.findMany();
  const taskA1 = tasks.find((t) => t.title.includes("Riviera Golf"))!;
  const taskA2 = tasks.find((t) => t.title.includes("trimestrielle"))!;
  const taskA3 = tasks.find((t) => t.title.includes("comparatif"))!;
  const taskB1 = tasks.find((t) => t.title.includes("Villa Prestige"))!;
  const taskB2 = tasks.find((t) => t.title.includes("état des lieux"))!;
  const taskB3 = tasks.find((t) => t.title.includes("premier loyer"))!;

  const incidents = await prisma.incident.findMany();
  const incidentA1 = incidents.find((i) => i.category === "maintenance")!;
  const incidentB1 = incidents.find((i) => i.category === "security")!;

  const leads = await prisma.lead.findMany();
  const leadA1 = leads.find(
    (l) => l.sourceChannel === "referral" && l.organizationId === alpha.id,
  )!;
  const leadA2 = leads.find((l) => l.sourceChannel === "cold_call")!;
  const leadB1 = leads.find(
    (l) => l.sourceChannel === "referral" && l.organizationId === beta.id,
  )!;
  const leadB2 = leads.find((l) => l.sourceChannel === "website")!;

  const opps = await prisma.opportunity.findMany();
  const oppA1 = opps.find((o) => o.organizationId === alpha.id)!;
  const oppB1 = opps.find((o) => o.estimatedValue?.toString() === "350000000")!;
  const oppB2 = opps.find((o) => o.estimatedValue?.toString() === "36000000")!;

  // Base event builder
  function ev(overrides: {
    orgId: string;
    deptId: string;
    teamId?: string | null;
    userId: string;
    createdByUserId?: string | null;
    eventHandle: string;
    sourceModule: string;
    activityTypeId: string;
    statusId: string;
    entityType: EntityType;
    entityId?: string | null;
    timestamp: string;
    sourceApp: string;
    timezoneOffset?: string;
    sessionId?: string;
    deviceId?: string;
    clientIpAddress?: string;
    languageCode?: string;
    notesInternal?: string;
    recordStatus?: RecordStatus;
    payload?: Prisma.InputJsonValue;
    valueNumeric?: number;
    unitId?: string;
    valueText?: string;
  }) {
    return {
      organizationId: overrides.orgId,
      departmentId: overrides.deptId,
      teamId: overrides.teamId ?? null,
      userId: overrides.userId,
      createdByUserId: overrides.createdByUserId ?? null,
      eventHandle: overrides.eventHandle,
      sourceModuleHandle: overrides.sourceModule,
      activityTypeId: overrides.activityTypeId,
      statusId: overrides.statusId,
      entityType: overrides.entityType,
      entityId: overrides.entityId ?? null,
      eventTimestamp: dt(overrides.timestamp),
      eventDate: dateOnly(overrides.timestamp),
      sourceApp: overrides.sourceApp,
      timezoneOffset: overrides.timezoneOffset ?? null,
      sessionId: overrides.sessionId ?? null,
      deviceId: overrides.deviceId ?? null,
      clientIpAddress: overrides.clientIpAddress ?? null,
      languageCode: overrides.languageCode ?? null,
      notesInternal: overrides.notesInternal ?? null,
      recordStatus: overrides.recordStatus ?? RecordStatus.active,
      payload: overrides.payload,
      valueNumeric: overrides.valueNumeric ?? null,
      unitId: overrides.unitId ?? null,
      valueText: overrides.valueText ?? null,
    };
  }

  const events = [
    // ================================================================
    // ALPHA IMMOBILIER — Scenario A1: Successful Property Sale
    // ================================================================
    // A1-1: Kouadio checks in
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-03T08:15",
      sourceApp: "mobile_app",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kouadio-20260303-am",
      deviceId: "mobile-kouadio-a55",
      clientIpAddress: "102.136.18.44",
      languageCode: "fr",
    }),
    // A1-2: Lead created
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "lead_created",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusActive.id,
      entityType: EntityType.lead,
      entityId: leadA1.id,
      timestamp: "2026-03-03T08:30",
      sourceApp: "mobile_app",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kouadio-20260303-am",
      deviceId: "mobile-kouadio-a55",
      clientIpAddress: "102.136.18.44",
      languageCode: "fr",
      payload: { source_channel: "referral", estimated_deal_value: 85000000 },
    }),
    // A1-3: Task created by supervisor
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kone.id,
      eventHandle: "task_created",
      sourceModule: "operational_task_execution",
      activityTypeId: atPropertyVisit.id,
      statusId: statusActive.id,
      entityType: EntityType.task,
      entityId: taskA1.id,
      timestamp: "2026-03-03T09:00",
      sourceApp: "web_portal",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kone-20260303-admin",
      deviceId: "web-kone-latitude7420",
      clientIpAddress: "41.82.95.210",
      languageCode: "fr",
      notesInternal: "Assignment validated by sales supervisor.",
      payload: {
        assigned_to: kouadio.id,
        priority: "high",
        due_date: "2026-03-05",
      },
    }),
    // A1-4: Task started
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "task_started",
      sourceModule: "operational_task_execution",
      activityTypeId: atPropertyVisit.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskA1.id,
      timestamp: "2026-03-03T09:15",
      sourceApp: "mobile_app",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kouadio-20260303-am",
      deviceId: "mobile-kouadio-a55",
      clientIpAddress: "102.136.18.44",
      languageCode: "fr",
    }),
    // A1-5: Kouadio checks out
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-03T17:30",
      sourceApp: "mobile_app",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kouadio-20260303-pm",
      deviceId: "mobile-kouadio-a55",
      clientIpAddress: "102.136.18.48",
      languageCode: "fr",
      payload: { worked_hours: 9.25 },
    }),
    // A1-6: Kouadio checks in day 2
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-05T08:00",
      sourceApp: "mobile_app",
    }),
    // A1-7: Task paused (client late)
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "task_paused",
      sourceModule: "operational_task_execution",
      activityTypeId: atPropertyVisit.id,
      statusId: statusPending.id,
      entityType: EntityType.task,
      entityId: taskA1.id,
      timestamp: "2026-03-05T10:00",
      sourceApp: "mobile_app",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kouadio-20260305-field",
      deviceId: "mobile-kouadio-a55",
      clientIpAddress: "102.136.19.12",
      languageCode: "fr",
      payload: {
        pause_reason_category: "awaiting_input",
        pause_notes: "Client stuck in traffic, Riviera Golf",
      },
    }),
    // A1-8: Task resumed
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "task_resumed",
      sourceModule: "operational_task_execution",
      activityTypeId: atPropertyVisit.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskA1.id,
      timestamp: "2026-03-05T10:45",
      sourceApp: "mobile_app",
      payload: { resumed_from_state: "paused" },
    }),
    // A1-9: Task completed
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "task_completed",
      sourceModule: "operational_task_execution",
      activityTypeId: atPropertyVisit.id,
      statusId: statusCompleted.id,
      entityType: EntityType.task,
      entityId: taskA1.id,
      timestamp: "2026-03-05T11:30",
      sourceApp: "mobile_app",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kouadio-20260305-field",
      deviceId: "mobile-kouadio-a55",
      clientIpAddress: "102.136.19.12",
      languageCode: "fr",
      payload: {
        actual_time_minutes: 150,
        quality_rating_score: 4,
        completion_validation_status: "validated",
      },
    }),
    // A1-10: Lead qualified
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kone.id,
      eventHandle: "lead_qualified",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusCompleted.id,
      entityType: EntityType.lead,
      entityId: leadA1.id,
      timestamp: "2026-03-05T14:00",
      sourceApp: "web_portal",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kone-20260305-review",
      deviceId: "web-kone-latitude7420",
      clientIpAddress: "41.82.95.213",
      languageCode: "fr",
      notesInternal: "Qualification reviewed against financing proof.",
      payload: {
        qualification_criteria_met:
          "Budget confirmé ≥80M XOF, délai Q1 2026, financement pré-approuvé par SGBCI",
      },
    }),
    // A1-11: Opportunity evaluation started
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "opportunity_evaluation_started",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppA1.id,
      timestamp: "2026-03-06T09:00",
      sourceApp: "web_portal",
    }),
    // A1-12: Opportunity proposal submitted
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "opportunity_proposal_submitted",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppA1.id,
      timestamp: "2026-03-08T14:00",
      sourceApp: "web_portal",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kouadio-20260308-dealdesk",
      deviceId: "web-kouadio-macbookpro14",
      clientIpAddress: "154.66.112.31",
      languageCode: "fr",
      payload: { proposal_value: 82000000, proposal_currency: "XOF" },
    }),
    // A1-13: Opportunity negotiation started
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "opportunity_negotiation_started",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppA1.id,
      timestamp: "2026-03-10T10:00",
      sourceApp: "web_portal",
    }),
    // A1-14: Opportunity closed won
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "opportunity_closed_won",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusCompleted.id,
      entityType: EntityType.opportunity,
      entityId: oppA1.id,
      timestamp: "2026-03-14T16:00",
      sourceApp: "web_portal",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kouadio-20260314-closure",
      deviceId: "web-kouadio-macbookpro14",
      clientIpAddress: "154.66.112.46",
      languageCode: "fr",
      notesInternal: "Deal closed after final legal verification.",
      payload: { final_deal_value: 83500000, deal_currency: "XOF" },
    }),
    // A1-15: Kouadio checks out day 2
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-05T17:45",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.75 },
    }),

    // ================================================================
    // ALPHA — Scenario A2: Rental with Incident
    // ================================================================
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: bamba.id,
      eventHandle: "task_created",
      sourceModule: "operational_task_execution",
      activityTypeId: atMaintenance.id,
      statusId: statusActive.id,
      entityType: EntityType.task,
      entityId: taskA2.id,
      timestamp: "2026-03-04T08:30",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "task_started",
      sourceModule: "operational_task_execution",
      activityTypeId: atMaintenance.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskA2.id,
      timestamp: "2026-03-07T09:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "incident_reported",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusActive.id,
      entityType: EntityType.incident,
      entityId: incidentA1.id,
      timestamp: "2026-03-07T10:30",
      sourceApp: "mobile_app",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-traore-20260307-maint",
      deviceId: "mobile-traore-redmi12",
      clientIpAddress: "102.136.33.72",
      languageCode: "fr",
      payload: { severity_level: "high", category: "maintenance" },
      valueText:
        "Fuite d'eau importante dans la salle de bain — plafond du voisin en dessous endommagé",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "task_blocked",
      sourceModule: "operational_task_execution",
      activityTypeId: atMaintenance.id,
      statusId: statusBlocked.id,
      entityType: EntityType.task,
      entityId: taskA2.id,
      timestamp: "2026-03-07T11:00",
      sourceApp: "mobile_app",
      payload: {
        blocked_reason_category: "dependency",
        related_incident_id: incidentA1.id,
      },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: kone.id,
      eventHandle: "incident_investigation_started",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusInProgress.id,
      entityType: EntityType.incident,
      entityId: incidentA1.id,
      timestamp: "2026-03-07T14:00",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: kone.id,
      eventHandle: "incident_blocked",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusBlocked.id,
      entityType: EntityType.incident,
      entityId: incidentA1.id,
      timestamp: "2026-03-08T09:00",
      sourceApp: "web_portal",
      payload: {
        blocked_reason_category: "resource_gap",
        escalation_required: false,
      },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: kone.id,
      eventHandle: "incident_resolved",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusCompleted.id,
      entityType: EntityType.incident,
      entityId: incidentA1.id,
      timestamp: "2026-03-10T11:00",
      sourceApp: "mobile_app",
      timezoneOffset: "+00:00",
      sessionId: "sess-alpha-kone-20260310-resolution",
      deviceId: "mobile-kone-iphone13",
      clientIpAddress: "41.202.143.101",
      languageCode: "fr",
      notesInternal: "Resolution cost confirmed with maintenance vendor invoice.",
      payload: {
        resolution_description:
          "Fuite réparée par plombier Ets. Diakité, joints remplacés, test étanchéité OK",
      },
      valueNumeric: 175000,
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: bamba.id,
      eventHandle: "incident_closed",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusCompleted.id,
      entityType: EntityType.incident,
      entityId: incidentA1.id,
      timestamp: "2026-03-11T09:00",
      sourceApp: "web_portal",
      payload: { closure_validation_status: "validated" },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "task_completed",
      sourceModule: "operational_task_execution",
      activityTypeId: atMaintenance.id,
      statusId: statusCompleted.id,
      entityType: EntityType.task,
      entityId: taskA2.id,
      timestamp: "2026-03-11T10:00",
      sourceApp: "mobile_app",
      payload: {
        actual_time_minutes: 90,
        quality_rating_score: 3,
        completion_validation_status: "validated",
      },
    }),

    // ================================================================
    // ALPHA — Scenario A3: Lost Deal
    // ================================================================
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "lead_created",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusActive.id,
      entityType: EntityType.lead,
      entityId: leadA2.id,
      timestamp: "2026-03-06T09:30",
      sourceApp: "mobile_app",
      payload: { source_channel: "cold_call", estimated_deal_value: 18000000 },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: bamba.id,
      eventHandle: "lead_disqualified",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusCompleted.id,
      entityType: EntityType.lead,
      entityId: leadA2.id,
      timestamp: "2026-03-09T10:00",
      sourceApp: "web_portal",
      payload: { disqualification_reason: "budget" },
      valueText:
        "Budget client 8M XOF/an — minimum requis 15M XOF/an pour bureau Plateau 95m²",
    }),

    // ================================================================
    // ALPHA — Scenario A4: Task Modification + Reopening
    // ================================================================
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kone.id,
      eventHandle: "task_created",
      sourceModule: "operational_task_execution",
      activityTypeId: atMarketResearch.id,
      statusId: statusActive.id,
      entityType: EntityType.task,
      entityId: taskA3.id,
      timestamp: "2026-03-10T08:30",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "task_started",
      sourceModule: "operational_task_execution",
      activityTypeId: atMarketResearch.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskA3.id,
      timestamp: "2026-03-10T14:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: bamba.id,
      eventHandle: "task_updated",
      sourceModule: "operational_task_execution",
      activityTypeId: atMarketResearch.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskA3.id,
      timestamp: "2026-03-11T09:00",
      sourceApp: "web_portal",
      payload: {
        change_type: "priority_change",
        previous_value: "low",
        new_value: "high",
      },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "task_completed",
      sourceModule: "operational_task_execution",
      activityTypeId: atMarketResearch.id,
      statusId: statusCompleted.id,
      entityType: EntityType.task,
      entityId: taskA3.id,
      timestamp: "2026-03-12T16:00",
      sourceApp: "mobile_app",
      payload: {
        actual_time_minutes: 480,
        quality_rating_score: 3,
        completion_validation_status: "rejected",
      },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: bamba.id,
      eventHandle: "task_reopened",
      sourceModule: "operational_task_execution",
      activityTypeId: atMarketResearch.id,
      statusId: statusActive.id,
      entityType: EntityType.task,
      entityId: taskA3.id,
      timestamp: "2026-03-13T09:00",
      sourceApp: "web_portal",
      payload: {
        reopen_reason:
          "Données de prix incomplètes pour Riviera 3 et Riviera Faya — manque comparables récents",
        rework_category: "quality_issue",
      },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "task_completed",
      sourceModule: "operational_task_execution",
      activityTypeId: atMarketResearch.id,
      statusId: statusCompleted.id,
      entityType: EntityType.task,
      entityId: taskA3.id,
      timestamp: "2026-03-14T17:00",
      sourceApp: "mobile_app",
      payload: {
        actual_time_minutes: 240,
        quality_rating_score: 5,
        completion_validation_status: "validated",
      },
    }),

    // ================================================================
    // ALPHA — Scenario A6: Traoré Attendance (6 check-in/out pairs)
    // ================================================================
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-04T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-04T17:30",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-05T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-05T17:30",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-07T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-07T17:30",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-10T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-10T17:30",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-11T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-11T17:30",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),

    // ================================================================
    // ALPHA — Governance edge cases (1 quarantined, 1 archived)
    // ================================================================
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "validation_failed",
      sourceModule: "data_quality_monitoring",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.governance,
      timestamp: "2026-03-09T10:00",
      sourceApp: "system_automation",
      recordStatus: RecordStatus.quarantined,
      payload: {
        validation_rule: "required_field_check",
        affected_field: "department_id",
      },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "data_corrected",
      sourceModule: "data_quality_monitoring",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.governance,
      timestamp: "2026-03-09T10:05",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "validation_passed",
      sourceModule: "data_quality_monitoring",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.governance,
      timestamp: "2026-03-18T14:00",
      sourceApp: "system_automation",
    }),
    // Archived duplicate
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "asset_usage_recorded",
      sourceModule: "resource_asset_usage_tracking",
      activityTypeId: atPropertyVisit.id,
      statusId: statusActive.id,
      entityType: EntityType.governance,
      timestamp: "2026-03-15T11:00",
      sourceApp: "mobile_app",
      recordStatus: RecordStatus.archived,
      valueNumeric: 45,
      unitId: unitKm.id,
      valueText:
        "Duplicate entry — agent submitted twice. Archived to exclude from KPIs.",
    }),

    // ================================================================
    // BETA — Scenario B1: Premium Villa Sale
    // ================================================================
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "lead_created",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusActive.id,
      entityType: EntityType.lead,
      entityId: leadB1.id,
      timestamp: "2026-03-03T08:30",
      sourceApp: "mobile_app",
      payload: { source_channel: "referral", estimated_deal_value: 350000000 },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: diallo.id,
      eventHandle: "task_created",
      sourceModule: "operational_task_execution",
      activityTypeId: atPropertyVisit.id,
      statusId: statusActive.id,
      entityType: EntityType.task,
      entityId: taskB1.id,
      timestamp: "2026-03-04T14:00",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "task_started",
      sourceModule: "operational_task_execution",
      activityTypeId: atPropertyVisit.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskB1.id,
      timestamp: "2026-03-05T10:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "task_completed",
      sourceModule: "operational_task_execution",
      activityTypeId: atPropertyVisit.id,
      statusId: statusCompleted.id,
      entityType: EntityType.task,
      entityId: taskB1.id,
      timestamp: "2026-03-06T15:00",
      sourceApp: "mobile_app",
      payload: {
        actual_time_minutes: 180,
        quality_rating_score: 5,
        completion_validation_status: "validated",
      },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: diallo.id,
      eventHandle: "lead_qualified",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusCompleted.id,
      entityType: EntityType.lead,
      entityId: leadB1.id,
      timestamp: "2026-03-07T09:00",
      sourceApp: "web_portal",
      payload: {
        qualification_criteria_met:
          "Budget confirmé >300M XOF, préférence quartier Ambassades",
      },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_evaluation_started",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppB1.id,
      timestamp: "2026-03-07T10:00",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_proposal_submitted",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppB1.id,
      timestamp: "2026-03-10T14:00",
      sourceApp: "web_portal",
      payload: { proposal_value: 340000000, proposal_currency: "XOF" },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_negotiation_started",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppB1.id,
      timestamp: "2026-03-12T10:00",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_closed_won",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusCompleted.id,
      entityType: EntityType.opportunity,
      entityId: oppB1.id,
      timestamp: "2026-03-18T11:00",
      sourceApp: "web_portal",
      payload: { final_deal_value: 335000000, deal_currency: "XOF" },
    }),

    // ================================================================
    // BETA — Scenario B2: Villa Rental Onboarding
    // ================================================================
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: coulibaly.id,
      eventHandle: "task_created",
      sourceModule: "operational_task_execution",
      activityTypeId: atContract.id,
      statusId: statusActive.id,
      entityType: EntityType.task,
      entityId: taskB2.id,
      timestamp: "2026-03-04T09:00",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "task_started",
      sourceModule: "operational_task_execution",
      activityTypeId: atContract.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskB2.id,
      timestamp: "2026-03-05T09:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "task_paused",
      sourceModule: "operational_task_execution",
      activityTypeId: atContract.id,
      statusId: statusPending.id,
      entityType: EntityType.task,
      entityId: taskB2.id,
      timestamp: "2026-03-05T14:00",
      sourceApp: "mobile_app",
      payload: {
        pause_reason_category: "awaiting_input",
        pause_notes: "Waiting for landlord Mme Fofana to provide keys",
      },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "task_resumed",
      sourceModule: "operational_task_execution",
      activityTypeId: atContract.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskB2.id,
      timestamp: "2026-03-06T09:00",
      sourceApp: "mobile_app",
      payload: { resumed_from_state: "paused" },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "task_completed",
      sourceModule: "operational_task_execution",
      activityTypeId: atContract.id,
      statusId: statusCompleted.id,
      entityType: EntityType.task,
      entityId: taskB2.id,
      timestamp: "2026-03-06T16:00",
      sourceApp: "mobile_app",
      payload: {
        actual_time_minutes: 420,
        quality_rating_score: 4,
        completion_validation_status: "validated",
      },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: coulibaly.id,
      eventHandle: "task_created",
      sourceModule: "operational_task_execution",
      activityTypeId: atPayment.id,
      statusId: statusActive.id,
      entityType: EntityType.task,
      entityId: taskB3.id,
      timestamp: "2026-03-10T09:00",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "task_started",
      sourceModule: "operational_task_execution",
      activityTypeId: atPayment.id,
      statusId: statusInProgress.id,
      entityType: EntityType.task,
      entityId: taskB3.id,
      timestamp: "2026-03-17T09:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "task_completed",
      sourceModule: "operational_task_execution",
      activityTypeId: atPayment.id,
      statusId: statusCompleted.id,
      entityType: EntityType.task,
      entityId: taskB3.id,
      timestamp: "2026-03-17T15:00",
      sourceApp: "mobile_app",
      payload: {
        actual_time_minutes: 30,
        quality_rating_score: 5,
        completion_validation_status: "validated",
      },
    }),

    // ================================================================
    // BETA — Scenario B3: Incident
    // ================================================================
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "incident_reported",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusActive.id,
      entityType: EntityType.incident,
      entityId: incidentB1.id,
      timestamp: "2026-03-11T08:00",
      sourceApp: "mobile_app",
      payload: { severity_level: "medium", category: "security" },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: coulibaly.id,
      eventHandle: "incident_investigation_started",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusInProgress.id,
      entityType: EntityType.incident,
      entityId: incidentB1.id,
      timestamp: "2026-03-11T10:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: coulibaly.id,
      eventHandle: "incident_resolved",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusCompleted.id,
      entityType: EntityType.incident,
      entityId: incidentB1.id,
      timestamp: "2026-03-12T14:00",
      sourceApp: "mobile_app",
      payload: {
        resolution_description: "Gate repaired by Ets. Soudure Konaté",
      },
      valueNumeric: 85000,
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: diallo.id,
      eventHandle: "incident_closed",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusCompleted.id,
      entityType: EntityType.incident,
      entityId: incidentB1.id,
      timestamp: "2026-03-13T09:00",
      sourceApp: "web_portal",
      payload: { closure_validation_status: "validated" },
    }),

    // ================================================================
    // BETA — Scenario B4: Lost Opportunity
    // ================================================================
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: nguessan.id,
      eventHandle: "lead_created",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusActive.id,
      entityType: EntityType.lead,
      entityId: leadB2.id,
      timestamp: "2026-03-08T09:00",
      sourceApp: "mobile_app",
      payload: { source_channel: "website", estimated_deal_value: 36000000 },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: diallo.id,
      eventHandle: "lead_qualified",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusCompleted.id,
      entityType: EntityType.lead,
      entityId: leadB2.id,
      timestamp: "2026-03-11T14:00",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_evaluation_started",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppB2.id,
      timestamp: "2026-03-12T09:00",
      sourceApp: "web_portal",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_proposal_submitted",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppB2.id,
      timestamp: "2026-03-15T10:00",
      sourceApp: "web_portal",
      payload: { proposal_value: 3000000, proposal_period: "monthly" },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_closed_lost",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusCompleted.id,
      entityType: EntityType.opportunity,
      entityId: oppB2.id,
      timestamp: "2026-03-19T11:00",
      sourceApp: "web_portal",
      payload: { loss_reason_category: "competitor" },
      valueText:
        "Client a choisi agence concurrente — villa similaire avec piscine privée incluse dans le loyer",
    }),

    // ================================================================
    // BETA — Scenario B5: Attendance (N'Guessan + Dembélé)
    // ================================================================
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-03T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-03T18:00",
      sourceApp: "mobile_app",
      payload: { worked_hours: 10.0 },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-04T08:15",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-04T17:45",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-05T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-05T18:00",
      sourceApp: "mobile_app",
      payload: { worked_hours: 10.0 },
    }),
    // Dembélé attendance
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-05T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-05T17:30",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-06T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-06T17:00",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.0 },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-11T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-11T17:30",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "attendance_checked_in",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusActive.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-17T08:00",
      sourceApp: "mobile_app",
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "attendance_checked_out",
      sourceModule: "attendance_workforce_tracking",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.workforce,
      timestamp: "2026-03-17T17:30",
      sourceApp: "mobile_app",
      payload: { worked_hours: 9.5 },
    }),

    // Beta governance
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "workflow_state_changed",
      sourceModule: "workflow_state_transition",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.governance,
      timestamp: "2026-03-09T11:00",
      sourceApp: "system_automation",
      payload: {
        entity_type: "lead",
        previous_state: "created",
        new_state: "qualified",
      },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      eventHandle: "validation_passed",
      sourceModule: "data_quality_monitoring",
      activityTypeId: atAdmin.id,
      statusId: statusCompleted.id,
      entityType: EntityType.governance,
      timestamp: "2026-03-11T09:00",
      sourceApp: "system_automation",
    }),
  ];

  const dailyWorkdayDates = [
    "2026-03-10",
    "2026-03-11",
    "2026-03-12",
    "2026-03-13",
    "2026-03-14",
    "2026-03-15",
    "2026-03-16",
    "2026-03-17",
    "2026-03-18",
    "2026-03-19",
  ] as const;

  const ts = (date: string, hour: number, minute: number) =>
    `${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

  const dailySeedProfiles = [
    {
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      taskId: taskA1.id,
      incidentId: incidentA1.id,
      leadId: leadA1.id,
      opportunityId: oppA1.id,
      taskActivityTypeId: atPropertyVisit.id,
      opportunityActivityTypeId: atContract.id,
      sourceApp: "mobile_app",
    },
    {
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      taskId: taskA2.id,
      incidentId: incidentA1.id,
      leadId: leadA2.id,
      opportunityId: oppA1.id,
      taskActivityTypeId: atMaintenance.id,
      opportunityActivityTypeId: atClientMeeting.id,
      sourceApp: "mobile_app",
    },
    {
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      taskId: taskB1.id,
      incidentId: incidentB1.id,
      leadId: leadB1.id,
      opportunityId: oppB1.id,
      taskActivityTypeId: atPropertyVisit.id,
      opportunityActivityTypeId: atContract.id,
      sourceApp: "mobile_app",
    },
    {
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: dembele.id,
      taskId: taskB2.id,
      incidentId: incidentB1.id,
      leadId: leadB2.id,
      opportunityId: oppB2.id,
      taskActivityTypeId: atContract.id,
      opportunityActivityTypeId: atClientMeeting.id,
      sourceApp: "mobile_app",
    },
  ] as const;

  for (const [dayIndex, day] of dailyWorkdayDates.entries()) {
    for (const profile of dailySeedProfiles) {
      events.push(
        ev({
          orgId: profile.orgId,
          deptId: profile.deptId,
          teamId: profile.teamId,
          userId: profile.userId,
          eventHandle: "attendance_checked_in",
          sourceModule: "attendance_workforce_tracking",
          activityTypeId: atAdmin.id,
          statusId: statusActive.id,
          entityType: EntityType.workforce,
          timestamp: ts(day, 8, 0),
          sourceApp: profile.sourceApp,
        }),
        ev({
          orgId: profile.orgId,
          deptId: profile.deptId,
          teamId: profile.teamId,
          userId: profile.userId,
          eventHandle: "task_created",
          sourceModule: "operational_task_execution",
          activityTypeId: profile.taskActivityTypeId,
          statusId: statusActive.id,
          entityType: EntityType.task,
          entityId: profile.taskId,
          timestamp: ts(day, 8, 35),
          sourceApp: profile.sourceApp,
          payload: { batch_seed: true, sequence: "daily_primary_created" },
        }),
        ev({
          orgId: profile.orgId,
          deptId: profile.deptId,
          teamId: profile.teamId,
          userId: profile.userId,
          eventHandle: "task_started",
          sourceModule: "operational_task_execution",
          activityTypeId: profile.taskActivityTypeId,
          statusId: statusInProgress.id,
          entityType: EntityType.task,
          entityId: profile.taskId,
          timestamp: ts(day, 9, 20),
          sourceApp: profile.sourceApp,
        }),
        ev({
          orgId: profile.orgId,
          deptId: profile.deptId,
          teamId: profile.teamId,
          userId: profile.userId,
          eventHandle: "task_completed",
          sourceModule: "operational_task_execution",
          activityTypeId: profile.taskActivityTypeId,
          statusId: statusCompleted.id,
          entityType: EntityType.task,
          entityId: profile.taskId,
          timestamp: ts(day, 14, 20),
          sourceApp: profile.sourceApp,
          payload: {
            actual_time_minutes: 280,
            completion_validation_status: "validated",
            batch_seed: true,
          },
        }),
        ev({
          orgId: profile.orgId,
          deptId: profile.deptId,
          teamId: profile.teamId,
          userId: profile.userId,
          eventHandle: "attendance_checked_out",
          sourceModule: "attendance_workforce_tracking",
          activityTypeId: atAdmin.id,
          statusId: statusCompleted.id,
          entityType: EntityType.workforce,
          timestamp: ts(day, 17, 0),
          sourceApp: profile.sourceApp,
          payload: { worked_hours: 9.0, batch_seed: true },
        }),
      );

      if (dayIndex % 2 === 0) {
        events.push(
          ev({
            orgId: profile.orgId,
            deptId: profile.deptId,
            teamId: profile.teamId,
            userId: profile.userId,
            eventHandle: "task_created",
            sourceModule: "operational_task_execution",
            activityTypeId: profile.taskActivityTypeId,
            statusId: statusActive.id,
            entityType: EntityType.task,
            entityId: profile.taskId,
            timestamp: ts(day, 8, 55),
            sourceApp: profile.sourceApp,
            payload: { batch_seed: true, sequence: "daily_secondary_created" },
          }),
          ev({
            orgId: profile.orgId,
            deptId: profile.deptId,
            teamId: profile.teamId,
            userId: profile.userId,
            eventHandle: "task_started",
            sourceModule: "operational_task_execution",
            activityTypeId: profile.taskActivityTypeId,
            statusId: statusInProgress.id,
            entityType: EntityType.task,
            entityId: profile.taskId,
            timestamp: ts(day, 10, 5),
            sourceApp: profile.sourceApp,
          }),
        );
      }

      if (dayIndex % 3 === 0) {
        events.push(
          ev({
            orgId: profile.orgId,
            deptId: profile.deptId,
            teamId: profile.teamId,
            userId: profile.userId,
            eventHandle: "incident_reported",
            sourceModule: "incident_issue_reporting",
            activityTypeId: atMaintenance.id,
            statusId: statusActive.id,
            entityType: EntityType.incident,
            entityId: profile.incidentId,
            timestamp: ts(day, 13, 5),
            sourceApp: profile.sourceApp,
            payload: { severity_level: "medium", batch_seed: true },
          }),
        );
      }
    }
  }

  events.push(
    // Alpha weekly KPI events
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "lead_created",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusActive.id,
      entityType: EntityType.lead,
      entityId: leadA1.id,
      timestamp: ts("2026-03-16", 8, 40),
      sourceApp: "mobile_app",
      payload: { source_channel: "referral", batch_seed: true },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kone.id,
      eventHandle: "lead_qualified",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusCompleted.id,
      entityType: EntityType.lead,
      entityId: leadA1.id,
      timestamp: ts("2026-03-16", 11, 0),
      sourceApp: "web_portal",
      payload: { qualification_criteria_met: "Budget and financing validated" },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "opportunity_evaluation_started",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppA1.id,
      timestamp: ts("2026-03-17", 9, 30),
      sourceApp: "web_portal",
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaVentes.id,
      teamId: cocodyTeam.id,
      userId: kouadio.id,
      eventHandle: "opportunity_closed_won",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusCompleted.id,
      entityType: EntityType.opportunity,
      entityId: oppA1.id,
      timestamp: ts("2026-03-18", 15, 10),
      sourceApp: "web_portal",
      payload: { final_deal_value: 84500000, deal_currency: "XOF", batch_seed: true },
    }),
    ev({
      orgId: alpha.id,
      deptId: alphaLocation.id,
      teamId: plateauTeam.id,
      userId: traore.id,
      eventHandle: "incident_resolved",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusCompleted.id,
      entityType: EntityType.incident,
      entityId: incidentA1.id,
      timestamp: ts("2026-03-18", 16, 0),
      sourceApp: "mobile_app",
      payload: { resolution_description: "Weekly KPI enrichment resolution event" },
    }),
    // Beta weekly KPI events
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "lead_created",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusActive.id,
      entityType: EntityType.lead,
      entityId: leadB1.id,
      timestamp: ts("2026-03-16", 8, 45),
      sourceApp: "mobile_app",
      payload: { source_channel: "referral", batch_seed: true },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: diallo.id,
      eventHandle: "lead_qualified",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusCompleted.id,
      entityType: EntityType.lead,
      entityId: leadB1.id,
      timestamp: ts("2026-03-16", 11, 20),
      sourceApp: "web_portal",
      payload: { qualification_criteria_met: "Profile and budget validated" },
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_evaluation_started",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atClientMeeting.id,
      statusId: statusInProgress.id,
      entityType: EntityType.opportunity,
      entityId: oppB1.id,
      timestamp: ts("2026-03-17", 9, 15),
      sourceApp: "web_portal",
    }),
    ev({
      orgId: beta.id,
      deptId: betaResidentiel.id,
      teamId: ambassadesTeam.id,
      userId: nguessan.id,
      eventHandle: "opportunity_closed_won",
      sourceModule: "lead_opportunity_tracking",
      activityTypeId: atContract.id,
      statusId: statusCompleted.id,
      entityType: EntityType.opportunity,
      entityId: oppB1.id,
      timestamp: ts("2026-03-18", 15, 30),
      sourceApp: "web_portal",
      payload: { final_deal_value: 338000000, deal_currency: "XOF", batch_seed: true },
    }),
    ev({
      orgId: beta.id,
      deptId: betaLocatif.id,
      teamId: villasTeam.id,
      userId: coulibaly.id,
      eventHandle: "incident_resolved",
      sourceModule: "incident_issue_reporting",
      activityTypeId: atMaintenance.id,
      statusId: statusCompleted.id,
      entityType: EntityType.incident,
      entityId: incidentB1.id,
      timestamp: ts("2026-03-18", 16, 10),
      sourceApp: "mobile_app",
      payload: { resolution_description: "Weekly KPI enrichment resolution event" },
    }),
  );

  // Insert all events
  let count = 0;
  for (const event of events) {
    await prisma.operationalEvent.create({ data: event });
    count++;
  }

  console.log(`✅ Step 15: Operational events seeded (${count} events).`);
}

// ============================================================================
// STEP 16: Tier 1 Event-Family Events
// ============================================================================

async function seedTier1Events() {
  console.log("📦 Step 16: Seeding Tier 1 events (project, client, asset)...");

  const alpha = await prisma.organization.findUniqueOrThrow({
    where: { slug: "alpha-immobilier" },
  });
  const beta = await prisma.organization.findUniqueOrThrow({
    where: { slug: "beta-proprietes" },
  });

  const alphaVentes = await prisma.department.findFirstOrThrow({
    where: { name: "Département Ventes", organizationId: alpha.id },
  });
  const alphaLocation = await prisma.department.findFirstOrThrow({
    where: { name: "Département Location", organizationId: alpha.id },
  });
  const betaResidentiel = await prisma.department.findFirstOrThrow({
    where: { name: "Département Résidentiel Premium", organizationId: beta.id },
  });
  const betaLocatif = await prisma.department.findFirstOrThrow({
    where: { name: "Département Gestion Locative", organizationId: beta.id },
  });

  const cocodyTeam = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Cocody-Riviera" },
  });
  const plateauTeam = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Plateau-Zone4" },
  });
  const ambassadesTeam = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Ambassades" },
  });
  const villasTeam = await prisma.team.findFirstOrThrow({
    where: { name: "Équipe Villas" },
  });

  const kouadio = await prisma.user.findUniqueOrThrow({
    where: { email: "kouadio.yao@alpha-immo.ci" },
  });
  const traore = await prisma.user.findUniqueOrThrow({
    where: { email: "traore.aminata@alpha-immo.ci" },
  });
  const bamba = await prisma.user.findUniqueOrThrow({
    where: { email: "bamba.fatou@alpha-immo.ci" },
  });
  const nguessan = await prisma.user.findUniqueOrThrow({
    where: { email: "nguessan.aya@beta-prop.ci" },
  });
  const dembele = await prisma.user.findUniqueOrThrow({
    where: { email: "dembele.moussa@beta-prop.ci" },
  });
  const diallo = await prisma.user.findUniqueOrThrow({
    where: { email: "diallo.sekou@beta-prop.ci" },
  });

  const statusActive = await prisma.refStatus.findUniqueOrThrow({
    where: { handle: "active" },
  });
  const statusCompleted = await prisma.refStatus.findUniqueOrThrow({
    where: { handle: "completed" },
  });
  const atPropertyVisit = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "property_visit" },
  });
  const atClientMeeting = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "client_meeting" },
  });
  const atAdmin = await prisma.refActivityType.findUniqueOrThrow({
    where: { handle: "administrative" },
  });

  const unitKm = await prisma.refUnit.findUniqueOrThrow({
    where: { handle: "km" },
  });
  const unitUnits = await prisma.refUnit.findUniqueOrThrow({
    where: { handle: "units" },
  });

  // Get entity references
  const projects = await prisma.project.findMany();
  const projA1 = projects.find((p) => p.name.includes("Cocody"))!;
  const projB1 = projects.find((p) => p.name.includes("Locatif"))!;

  const clients = await prisma.client.findMany();
  const konan = clients.find((c) => c.name === "M. Konan Kouamé")!;
  const sciPlateau = clients.find((c) => c.name === "SCI Plateau Invest")!;
  const sangare = clients.find((c) => c.name === "M. Sangaré Bakary")!;
  const sahel = clients.find((c) => c.name === "Groupe Sahel SA")!;

  const assets = await prisma.asset.findMany();
  const hilux = assets.find((a) => a.name.includes("Hilux"))!;
  const flyers = assets.find((a) => a.name.includes("flyers"))!;
  const landcruiser = assets.find((a) => a.name.includes("Land Cruiser"))!;

  // Base for Tier 1 events (same 20 base fields)
  function tier1Base(overrides: {
    orgId: string;
    deptId: string;
    teamId?: string | null;
    userId: string;
    eventHandle: string;
    sourceModule: string;
    activityTypeId: string;
    statusId: string;
    timestamp: string;
    sourceApp: string;
  }) {
    return {
      organizationId: overrides.orgId,
      departmentId: overrides.deptId,
      teamId: overrides.teamId ?? null,
      userId: overrides.userId,
      eventHandle: overrides.eventHandle,
      sourceModuleHandle: overrides.sourceModule,
      activityTypeId: overrides.activityTypeId,
      statusId: overrides.statusId,
      eventTimestamp: dt(overrides.timestamp),
      eventDate: dateOnly(overrides.timestamp),
      sourceApp: overrides.sourceApp,
      recordStatus: RecordStatus.active,
    };
  }

  // --- Project Events (6 total — 3 Alpha, 3 Beta) ---
  await prisma.projectEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaVentes.id,
        userId: bamba.id,
        eventHandle: "project_update_submitted",
        sourceModule: "project_initiative_tracking",
        activityTypeId: atAdmin.id,
        statusId: statusActive.id,
        timestamp: "2026-03-07T16:00",
        sourceApp: "web_portal",
      }),
      projectId: projA1.id,
      completionPercentage: 35,
      progressStatusRag: "green",
      progressNotes: "2 visites réalisées, 1 offre en cours",
    },
  });
  await prisma.projectEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaVentes.id,
        userId: bamba.id,
        eventHandle: "project_update_submitted",
        sourceModule: "project_initiative_tracking",
        activityTypeId: atAdmin.id,
        statusId: statusActive.id,
        timestamp: "2026-03-14T16:00",
        sourceApp: "web_portal",
      }),
      projectId: projA1.id,
      completionPercentage: 70,
      progressStatusRag: "green",
      progressNotes: "1 vente conclue (83.5M), 2 prospects actifs",
    },
  });
  await prisma.projectEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaVentes.id,
        userId: bamba.id,
        eventHandle: "project_update_submitted",
        sourceModule: "project_initiative_tracking",
        activityTypeId: atAdmin.id,
        statusId: statusActive.id,
        timestamp: "2026-03-21T16:00",
        sourceApp: "web_portal",
      }),
      projectId: projA1.id,
      completionPercentage: 85,
      progressStatusRag: "amber",
      progressNotes: "Pipeline ralenti — besoin de nouveaux mandats exclusifs",
    },
  });
  await prisma.projectEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaLocatif.id,
        userId: diallo.id,
        eventHandle: "project_update_submitted",
        sourceModule: "project_initiative_tracking",
        activityTypeId: atAdmin.id,
        statusId: statusActive.id,
        timestamp: "2026-03-07T17:00",
        sourceApp: "web_portal",
      }),
      projectId: projB1.id,
      completionPercentage: 40,
      progressStatusRag: "green",
      progressNotes: "État des lieux terminé, bail Groupe Sahel signé",
    },
  });
  await prisma.projectEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaLocatif.id,
        userId: diallo.id,
        eventHandle: "project_update_submitted",
        sourceModule: "project_initiative_tracking",
        activityTypeId: atAdmin.id,
        statusId: statusActive.id,
        timestamp: "2026-03-14T17:00",
        sourceApp: "web_portal",
      }),
      projectId: projB1.id,
      completionPercentage: 60,
      progressStatusRag: "green",
      progressNotes: "Loyer Groupe Sahel reçu, incident portail résolu",
    },
  });
  await prisma.projectEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaLocatif.id,
        userId: diallo.id,
        eventHandle: "project_update_submitted",
        sourceModule: "project_initiative_tracking",
        activityTypeId: atAdmin.id,
        statusId: statusActive.id,
        timestamp: "2026-03-21T17:00",
        sourceApp: "web_portal",
      }),
      projectId: projB1.id,
      completionPercentage: 65,
      progressStatusRag: "amber",
      progressNotes:
        "Opportunité locative perdue — réviser positionnement prix",
    },
  });

  // --- Client Events (7 total — interactions) ---
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaVentes.id,
        teamId: cocodyTeam.id,
        userId: kouadio.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-03T10:30",
        sourceApp: "mobile_app",
      }),
      clientId: konan.id,
      interactionType: "call",
      interactionSubject: "Confirmation visite Riviera Golf",
      sentimentScore: 4,
      followUpRequired: true,
      followUpDate: new Date("2026-03-05"),
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaVentes.id,
        teamId: cocodyTeam.id,
        userId: kouadio.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-03T14:00",
        sourceApp: "mobile_app",
      }),
      clientId: konan.id,
      interactionType: "whatsapp",
      interactionSubject: "Envoi adresse et horaire visite",
      sentimentScore: 4,
      followUpRequired: false,
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaVentes.id,
        teamId: cocodyTeam.id,
        userId: kouadio.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-05T11:45",
        sourceApp: "mobile_app",
      }),
      clientId: konan.id,
      interactionType: "visit",
      interactionSubject: "Visite Appt T4 Résidence Les Palmiers",
      sentimentScore: 5,
      followUpRequired: true,
      followUpDate: new Date("2026-03-07"),
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaLocation.id,
        teamId: plateauTeam.id,
        userId: traore.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-06T15:00",
        sourceApp: "mobile_app",
      }),
      clientId: sciPlateau.id,
      interactionType: "meeting",
      interactionSubject: "Réunion prospection Plateau",
      sentimentScore: 2,
      followUpRequired: false,
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaLocation.id,
        teamId: plateauTeam.id,
        userId: traore.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-07T09:00",
        sourceApp: "mobile_app",
      }),
      clientId: sciPlateau.id,
      interactionType: "whatsapp",
      interactionSubject: "Suivi documents budget",
      sentimentScore: 2,
      followUpRequired: false,
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaResidentiel.id,
        teamId: ambassadesTeam.id,
        userId: nguessan.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-04T10:00",
        sourceApp: "mobile_app",
      }),
      clientId: sangare.id,
      interactionType: "meeting",
      interactionSubject: "Première rencontre bureau Deux Plateaux",
      sentimentScore: 4,
      followUpRequired: true,
      followUpDate: new Date("2026-03-06"),
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaResidentiel.id,
        teamId: ambassadesTeam.id,
        userId: nguessan.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-04T17:00",
        sourceApp: "mobile_app",
      }),
      clientId: sangare.id,
      interactionType: "whatsapp",
      interactionSubject: "Photos villa et confirmation visite",
      sentimentScore: 5,
      followUpRequired: false,
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaResidentiel.id,
        teamId: ambassadesTeam.id,
        userId: nguessan.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-06T15:30",
        sourceApp: "mobile_app",
      }),
      clientId: sangare.id,
      interactionType: "visit",
      interactionSubject: "Visite Villa Prestige Ambassades",
      sentimentScore: 5,
      followUpRequired: true,
      followUpDate: new Date("2026-03-08"),
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaLocatif.id,
        teamId: villasTeam.id,
        userId: dembele.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-07T10:00",
        sourceApp: "mobile_app",
      }),
      clientId: sahel.id,
      interactionType: "meeting",
      interactionSubject: "Signature bail chez notaire",
      sentimentScore: 5,
      followUpRequired: false,
    },
  });
  await prisma.clientEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaLocatif.id,
        teamId: villasTeam.id,
        userId: dembele.id,
        eventHandle: "client_interaction_logged",
        sourceModule: "client_interaction_tracking",
        activityTypeId: atClientMeeting.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-17T11:00",
        sourceApp: "mobile_app",
      }),
      clientId: sahel.id,
      interactionType: "whatsapp",
      interactionSubject: "Confirmation paiement premier loyer",
      sentimentScore: 5,
      followUpRequired: false,
    },
  });

  // --- Asset Events (3 total) ---
  await prisma.assetEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaVentes.id,
        teamId: cocodyTeam.id,
        userId: kouadio.id,
        eventHandle: "asset_usage_recorded",
        sourceModule: "resource_asset_usage_tracking",
        activityTypeId: atPropertyVisit.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-12T10:00",
        sourceApp: "mobile_app",
      }),
      assetId: hilux.id,
      quantityUsed: 45,
      usageUnitId: unitKm.id,
    },
  });
  await prisma.assetEvent.create({
    data: {
      ...tier1Base({
        orgId: alpha.id,
        deptId: alphaLocation.id,
        teamId: plateauTeam.id,
        userId: traore.id,
        eventHandle: "asset_usage_recorded",
        sourceModule: "resource_asset_usage_tracking",
        activityTypeId: atAdmin.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-15T09:00",
        sourceApp: "mobile_app",
      }),
      assetId: flyers.id,
      quantityUsed: 50,
      usageUnitId: unitUnits.id,
      wastePercentage: 10,
    },
  });
  await prisma.assetEvent.create({
    data: {
      ...tier1Base({
        orgId: beta.id,
        deptId: betaResidentiel.id,
        teamId: ambassadesTeam.id,
        userId: nguessan.id,
        eventHandle: "asset_usage_recorded",
        sourceModule: "resource_asset_usage_tracking",
        activityTypeId: atPropertyVisit.id,
        statusId: statusCompleted.id,
        timestamp: "2026-03-14T10:00",
        sourceApp: "mobile_app",
      }),
      assetId: landcruiser.id,
      quantityUsed: 25,
      usageUnitId: unitKm.id,
    },
  });

  console.log(
    "✅ Step 16: Tier 1 events seeded (6 project, 10 client, 3 asset events).",
  );
}

// ============================================================================

async function main() {
  console.log("🚀 BIS Seed Script — Starting...\n");

  await clean();
  console.log("");

  // Chunk 1: Foundation (Steps 1-7)
  await seedReferenceData();
  await seedActivityCategories();
  await seedWorkflowTemplates();
  await seedRoles();
  await seedPermissions();
  await seedRolePermissions();
  await seedOrganizations();
  await seedDepartments();
  await seedTeams();

  // Chunk 2: Entities (Steps 8-13) — coming next session
  await seedUsers();
  await seedClients();
  await seedSites();
  await seedProjects();
  await seedAssets(); // renamed step 13

  // Chunk 3: Events (Steps 14-16) — following session
  await seedEntityRecords();
  await seedOperationalEvents();
  await seedTier1Events();

  console.log("Refreshing materialized views...");
  const materializedViews = await prisma.$queryRaw<Array<{ matviewname: string }>>`
    SELECT matviewname
    FROM pg_matviews
    WHERE schemaname = 'analytics'
    ORDER BY matviewname
  `;

  for (const { matviewname } of materializedViews) {
    await prisma.$executeRawUnsafe(`REFRESH MATERIALIZED VIEW analytics.${matviewname}`);
  }
  console.log("Materialized views refreshed.");

  console.log("\n🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

