// ⚠️ ADAPT AFTER STEP 0: Verify stage handles + validation profiles.
// =============================================================================
// BIS Platform - Lead Capture Form Policy Manifest (UXA §10.10)
// Authority: UXA v3.1 (A++ LOCKED)
// Prompt: UX-05 of 21
//
// This is the CANONICAL EXAMPLE manifest. Surface prompts (UX-08+)
// will create additional manifests following this exact structure.
// =============================================================================

import type { FormPolicyManifest } from "@/shared/types/form-policy";

/** Lead Capture manifest - demonstrates stage-aware field resolution.
 *
 *  At "state_lead_captured" (initial):
 *  - clientId is FORGIVING (optional at capture)
 *  - sourceChannel is BLOCKING (required at capture)
 *  - estimatedDealValue is PROGRESSIVE (behind toggle)
 *
 *  At "state_lead_qualified" (after review):
 *  - clientId becomes BLOCKING (required for qualification)
 *  - estimatedDealValue unchanged (still progressive + forgiving)
 *
 *  At "state_opportunity_proposal" (deal stage):
 *  - estimatedDealValue becomes ALWAYS VISIBLE + BLOCKING
 *
 *  This is R7 in action: fields start forgiving and tighten
 *  as the workflow progresses. */
export const LEAD_CAPTURE_MANIFEST: FormPolicyManifest = {
  manifestVersion: "1.0.0",
  // manifestHash is a placeholder. After fields are finalized, compute via:
  //   const hash = await computeManifestHash(manifest);
  // Then paste the hex string here. Until computed, verifyManifestHash
  // will return false - this is expected during development.
  manifestHash: "PLACEHOLDER_COMPUTE_AFTER_FIELDS_FINALIZED",
  surfaceId: "form_lead_capture",
  workflowType: "lead_qualification",
  generatedAt: "2026-04-15T00:00:00.000Z", // Fixed at manifest authoring time
  fields: {
    sourceChannel: {
      handle: "sourceChannel",
      label: "Canal d'origine",
      placeholder: "Sélectionner la source",
      helpText: "Comment le prospect a été contacté",
      controlType: "select",
      validationProfile: "required_select_one",
      defaultStrategy: "last_used",
      blockingMode: "blocking",
      visibilityRule: "always",
      trustState: "user_filled",
    },
    clientId: {
      handle: "clientId",
      label: "Client",
      placeholder: "Rechercher un client...",
      helpText: "Le client associé à ce prospect",
      controlType: "search-select-create",
      validationProfile: "optional_fk",
      defaultStrategy: "none",
      blockingMode: "forgiving",
      visibilityRule: "always",
      trustState: "user_filled",
      // ⚠️ ADAPT: Use actual stage handles from Step 0.
      stageOverrides: {
        state_lead_qualified: {
          blockingMode: "blocking",
          validationProfile: "required_fk",
        },
      },
    },
    probability: {
      handle: "probability",
      label: "Probabilité",
      placeholder: "",
      helpText: "Niveau de confiance dans la conversion",
      controlType: "select",
      validationProfile: "required_select_one",
      defaultStrategy: "ctx.default_50",
      blockingMode: "forgiving",
      visibilityRule: "always",
      trustState: "system_auto",
    },
    estimatedDealValue: {
      handle: "estimatedDealValue",
      label: "Valeur estimée (XOF)",
      placeholder: "Ex: 5 000 000",
      helpText: "Montant estimé du contrat potentiel",
      controlType: "currency",
      validationProfile: "optional_number_positive",
      defaultStrategy: "none",
      blockingMode: "forgiving",
      visibilityRule: "progressive",
      trustState: "user_filled",
      stageOverrides: {
        state_opportunity_proposal: {
          blockingMode: "blocking",
          validationProfile: "required_xof_amount",
          visibilityRule: "always",
        },
      },
    },
    notes: {
      handle: "notes",
      label: "Notes",
      placeholder: "Détails supplémentaires...",
      helpText: "Informations complémentaires sur le prospect",
      controlType: "textarea",
      validationProfile: "optional_string_max2000",
      defaultStrategy: "none",
      blockingMode: "forgiving",
      visibilityRule: "progressive",
      trustState: "user_filled",
    },
  },
};
