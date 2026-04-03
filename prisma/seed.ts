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
import { PrismaClient } from "../src/generated/prisma/client";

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

  // --- Events first (deepest children) ---
  await prisma.auditEntry.deleteMany();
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
    { handle: "active", labelFr: "Actif", labelEn: "Active", description: "Record is operationally active" },
    { handle: "completed", labelFr: "Terminé", labelEn: "Completed", description: "Action or lifecycle completed successfully" },
    { handle: "failed", labelFr: "Échoué", labelEn: "Failed", description: "Action failed or outcome negative" },
    { handle: "pending", labelFr: "En attente", labelEn: "Pending", description: "Awaiting action or trigger" },
    { handle: "in_progress", labelFr: "En cours", labelEn: "In Progress", description: "Currently being executed" },
    { handle: "cancelled", labelFr: "Annulé", labelEn: "Cancelled", description: "Cancelled before completion" },
    { handle: "blocked", labelFr: "Bloqué", labelEn: "Blocked", description: "Progress halted by dependency or constraint" },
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
    { handle: "draft", labelFr: "Brouillon", labelEn: "Draft", description: "Initial state before submission" },
    { handle: "submitted", labelFr: "Soumis", labelEn: "Submitted", description: "Submitted for review" },
    { handle: "under_review", labelFr: "En révision", labelEn: "Under Review", description: "Being reviewed by approver" },
    { handle: "approved", labelFr: "Approuvé", labelEn: "Approved", description: "Approved by authorized role" },
    { handle: "rejected", labelFr: "Rejeté", labelEn: "Rejected", description: "Rejected — requires revision" },
    { handle: "escalated", labelFr: "Escaladé", labelEn: "Escalated", description: "Escalated to higher authority" },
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
    { handle: "critical", labelFr: "Critique", labelEn: "Critical", sortOrder: 4 },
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
    { handle: "property_visit", labelFr: "Visite de bien", labelEn: "Property Visit", description: "Site visit to a listed property" },
    { handle: "client_meeting", labelFr: "Rendez-vous client", labelEn: "Client Meeting", description: "Scheduled meeting with prospect or client" },
    { handle: "contract_preparation", labelFr: "Préparation de contrat", labelEn: "Contract Preparation", description: "Legal document drafting or review" },
    { handle: "market_research", labelFr: "Étude de marché", labelEn: "Market Research", description: "Neighborhood pricing, competition analysis" },
    { handle: "property_listing", labelFr: "Mise en ligne de bien", labelEn: "Property Listing", description: "Creating or updating a property advertisement" },
    { handle: "administrative", labelFr: "Tâche administrative", labelEn: "Administrative Task", description: "Internal paperwork, filing, compliance" },
    { handle: "maintenance_coordination", labelFr: "Coordination maintenance", labelEn: "Maintenance Coordination", description: "Coordinating repairs or property maintenance" },
    { handle: "payment_follow_up", labelFr: "Suivi de paiement", labelEn: "Payment Follow-Up", description: "Tracking rent collection or purchase installments" },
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
    { handle: "XOF", labelFr: "Franc CFA (BCEAO)", labelEn: "CFA Franc (BCEAO)", symbol: "FCFA" },
    { handle: "EUR", labelFr: "Euro", labelEn: "Euro", symbol: "€" },
    { handle: "USD", labelFr: "Dollar américain", labelEn: "US Dollar", symbol: "$" },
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
    { handle: "administration", labelFr: "Administration", labelEn: "Administration" },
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
    { handle: "landlord", labelFr: "Propriétaire bailleur", labelEn: "Landlord" },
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
    { handle: "residential_apartment", labelFr: "Appartement résidentiel", labelEn: "Residential Apartment" },
    { handle: "residential_villa", labelFr: "Villa résidentielle", labelEn: "Residential Villa" },
    { handle: "commercial_office", labelFr: "Bureau commercial", labelEn: "Commercial Office" },
    { handle: "commercial_retail", labelFr: "Local commercial", labelEn: "Retail Space" },
    { handle: "land_plot", labelFr: "Terrain", labelEn: "Land Plot" },
    { handle: "mixed_use", labelFr: "Usage mixte", labelEn: "Mixed-Use Property" },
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
    { handle: "office_equipment", labelFr: "Matériel de bureau", labelEn: "Office Equipment" },
    { handle: "marketing_material", labelFr: "Support marketing", labelEn: "Marketing Material" },
    { handle: "signage", labelFr: "Panneau de signalisation", labelEn: "Property Signage" },
  ];
  for (const ast of assetTypes) {
    await prisma.refAssetType.upsert({
      where: { handle: ast.handle },
      update: {},
      create: ast,
    });
  }

  console.log("✅ Step 1: Reference tables seeded (11 registries, ~65 values).");
}

// ============================================================================
// STEP 2: Activity Categories (Table 13 — activity_category)
// ============================================================================

async function seedActivityCategories() {
  console.log("📦 Step 2: Seeding activity categories...");

  const categories = [
    { handle: "commercial_operations", labelFr: "Opérations commerciales", labelEn: "Commercial Operations", description: "Sales, lead management, client engagement" },
    { handle: "rental_management", labelFr: "Gestion locative", labelEn: "Rental Management", description: "Tenant relations, lease management, rent collection" },
    { handle: "property_operations", labelFr: "Opérations immobilières", labelEn: "Property Operations", description: "Visits, listings, maintenance coordination" },
    { handle: "administrative_support", labelFr: "Support administratif", labelEn: "Administrative Support", description: "Filing, compliance, internal documentation" },
    { handle: "risk_and_compliance", labelFr: "Risques et conformité", labelEn: "Risk & Compliance", description: "Incident management, quality control, audits" },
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

  const templates = [
    {
      handle: "wf_task_standard",
      labelFr: "Cycle de vie tâche standard",
      labelEn: "Standard Task Lifecycle",
      entityType: "task",
      statesJson: ["created", "started", "paused", "blocked", "completed", "reopened"],
      transitionsJson: [
        { from: "created", to: "started" },
        { from: "started", to: "paused" },
        { from: "started", to: "blocked" },
        { from: "started", to: "completed" },
        { from: "paused", to: "started" },
        { from: "blocked", to: "started" },
        { from: "completed", to: "reopened" },
        { from: "reopened", to: "started" },
      ],
    },
    {
      handle: "wf_incident_standard",
      labelFr: "Cycle de vie incident standard",
      labelEn: "Standard Incident Lifecycle",
      entityType: "incident",
      statesJson: ["reported", "investigation_started", "blocked", "resolved", "closed", "reopened"],
      transitionsJson: [
        { from: "reported", to: "investigation_started" },
        { from: "investigation_started", to: "blocked" },
        { from: "investigation_started", to: "resolved" },
        { from: "blocked", to: "investigation_started" },
        { from: "resolved", to: "closed" },
        { from: "closed", to: "reopened" },
        { from: "reopened", to: "investigation_started" },
      ],
    },
    {
      handle: "wf_lead_qualification",
      labelFr: "Qualification de prospect",
      labelEn: "Lead Qualification",
      entityType: "lead",
      statesJson: ["created", "qualified", "disqualified"],
      transitionsJson: [
        { from: "created", to: "qualified" },
        { from: "created", to: "disqualified" },
      ],
    },
    {
      handle: "wf_opportunity_pipeline",
      labelFr: "Pipeline commercial",
      labelEn: "Commercial Pipeline",
      entityType: "opportunity",
      statesJson: ["evaluation", "proposal", "negotiation", "closed_won", "closed_lost"],
      transitionsJson: [
        { from: "evaluation", to: "proposal" },
        { from: "proposal", to: "negotiation" },
        { from: "negotiation", to: "closed_won" },
        { from: "negotiation", to: "closed_lost" },
        { from: "proposal", to: "closed_lost" },
      ],
    },
  ];

  for (const t of templates) {
    await prisma.workflowTemplate.upsert({
      where: { handle: t.handle },
      update: {},
      create: t,
    });
  }

  console.log("✅ Step 3: Workflow templates seeded (4 templates).");
}

// ============================================================================
// STEP 4: Roles (Table 35 — 7 MVP roles)
// ============================================================================

async function seedRoles() {
  console.log("📦 Step 4: Seeding roles...");

  const roles = [
    { handle: "role_worker", name: "Agent terrain", category: "operational", scope: "self", bisTier: "basic" },
    { handle: "role_supervisor", name: "Superviseur", category: "operational_control", scope: "team", bisTier: "basic" },
    { handle: "role_manager", name: "Responsable", category: "management", scope: "department", bisTier: "mid" },
    { handle: "role_department_head", name: "Chef de département", category: "executive", scope: "department", bisTier: "mid" },
    { handle: "role_executive", name: "Directeur", category: "strategic", scope: "enterprise", bisTier: "premium" },
    { handle: "role_ceo", name: "Directeur Général", category: "strategic_governance", scope: "enterprise", bisTier: "premium" },
    { handle: "role_system_admin", name: "Administrateur système", category: "administration", scope: "governance", bisTier: "premium" },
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

// ============================================================================
// STEP 5: Organizations (3 tenants — Alpha, Beta, BIS Platform)
// ============================================================================

async function seedOrganizations() {
  console.log("📦 Step 5: Seeding organizations...");

  // Get reference IDs
  const countryCi = await prisma.refCountry.findUniqueOrThrow({ where: { handle: "CI" } });
  const currencyXof = await prisma.refCurrency.findUniqueOrThrow({ where: { handle: "XOF" } });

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

  const alpha = await prisma.organization.findUniqueOrThrow({ where: { slug: "alpha-immobilier" } });
  const beta = await prisma.organization.findUniqueOrThrow({ where: { slug: "beta-proprietes" } });
  const commercial = await prisma.refDepartmentType.findUniqueOrThrow({ where: { handle: "commercial" } });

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

  const alpha = await prisma.organization.findUniqueOrThrow({ where: { slug: "alpha-immobilier" } });
  const beta = await prisma.organization.findUniqueOrThrow({ where: { slug: "beta-proprietes" } });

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

async function main() {
  console.log("🚀 BIS Seed Script — Starting...\n");

  await clean();
  console.log("");

  // Chunk 1: Foundation (Steps 1-7)
  await seedReferenceData();
  await seedActivityCategories();
  await seedWorkflowTemplates();
  await seedRoles();
  await seedOrganizations();
  await seedDepartments();
  await seedTeams();

  // Chunk 2: Entities (Steps 8-13) — coming next session
  // await seedUsers();
  // await seedClients();
  // await seedSites();
  // await seedProjects();
  // await seedAssets();

  // Chunk 3: Events (Steps 14-17) — following session
  // await seedEntityRecords();
  // await seedOperationalEvents();
  // await seedTier1Events();
  // await seedWorkflowMetaEvents();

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
