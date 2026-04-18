import type { QuickAddConfig } from "@/components/forms/quick-add-modal";

// =============================================================================
// BIS Platform — Quick-Add Entity Configurations (UXA PAT-03)
// Authority: UXA v3.1 (A++ LOCKED) — Prompt UX-02 of 21
// Multi-sector: [U] Universal — sectors add entries per sector config
// =============================================================================

/** Minimal creation fields per entity type.
 *
 *  STEP 0 ADAPTATION:
 *  - Client uses 'name' per BIS schema per Step 0.5
 *  - Site uses 'name' per Step 0.6
 *  - If schema changes, update both this config AND the zod schema
 *    in quick-create.ts to match.
 *
 *  New sectors add entity configs here. No component code changes. */
export const QUICK_ADD_CONFIGS: Record<string, QuickAddConfig> = {
  client: {
    entityType: "client",
    title: "Créer un client",
    fields: [
      {
        name: "name",
        label: "Nom complet",
        type: "text",
        placeholder: "Ex: Konaté Ibrahim",
        required: true,
      },
      {
        name: "phone",
        label: "Téléphone",
        type: "tel",
        placeholder: "+225 07 00 00 00",
        required: false,
      },
    ],
  },
  site: {
    entityType: "site",
    title: "Créer un site",
    fields: [
      {
        name: "name",
        label: "Nom du site",
        type: "text",
        placeholder: "Ex: Bureau Plateau",
        required: true,
      },
      {
        name: "address",
        label: "Adresse",
        type: "text",
        placeholder: "Ex: Rue des Jardins, Plateau",
        required: false,
      },
    ],
  },
};
