import type { ValidationResult, ValidationRule } from "@/shared/types/validation";

function pass(ruleHandle: string, severity: "error" | "warning"): ValidationResult {
  return { valid: true, ruleHandle, severity, messageFr: "" };
}

function asDate(value: unknown): Date | null {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 18 T30 validation rules (§7.2.3). */
export const VALIDATION_RULES: ValidationRule[] = [
  // ENTITY-LEVEL RULES (1-8)
  {
    handle: "val_due_date_future",
    appliesTo: ["task"],
    layer: "business",
    severity: "error",
    validate: ({ data, action }) => {
      if (action === "update" && !data.dueDate) return pass("val_due_date_future", "error");
      const dueDate = asDate(data.dueDate);
      if (!dueDate) return pass("val_due_date_future", "error");
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return {
        valid: dueDate >= today,
        ruleHandle: "val_due_date_future",
        severity: "error",
        messageFr: "La date d'echeance ne peut pas etre dans le passe.",
        affectedField: "dueDate",
      };
    },
  },
  {
    handle: "val_assigned_user_same_org",
    appliesTo: ["task", "incident"],
    layer: "business",
    severity: "error",
    validate: async ({ data, ctx }) => {
      if (!data.assignedUserId && !data.assignedToUserId) return pass("val_assigned_user_same_org", "error");
      const { prisma } = await import("@/lib/prisma");
      const user = await prisma.user.findFirst({
        where: {
          id: String(data.assignedUserId ?? data.assignedToUserId),
          organizationId: ctx.organizationId,
          isActive: true,
        },
        select: { id: true },
      });
      return {
        valid: user !== null,
        ruleHandle: "val_assigned_user_same_org",
        severity: "error",
        messageFr: "L'utilisateur assigne doit appartenir a la meme organisation.",
        affectedField: "assignedUserId",
      };
    },
  },
  {
    handle: "val_escalation_level_hierarchy",
    appliesTo: ["incident"],
    layer: "business",
    severity: "error",
    validate: ({ data, existing }) => {
      if (!existing || !data.escalationLevel) return pass("val_escalation_level_hierarchy", "error");
      const levels = ["L1", "L2", "L3"];
      const currentIdx = levels.indexOf(String(existing.escalationLevel ?? ""));
      const newIdx = levels.indexOf(String(data.escalationLevel));
      return {
        valid: newIdx > currentIdx,
        ruleHandle: "val_escalation_level_hierarchy",
        severity: "error",
        messageFr: "Le niveau d'escalade doit suivre la sequence L1 -> L2 -> L3.",
        affectedField: "escalationLevel",
      };
    },
  },
  {
    handle: "val_opportunity_value_positive",
    appliesTo: ["opportunity"],
    layer: "business",
    severity: "error",
    validate: ({ data }) => {
      const value = data.estimatedValue ?? data.estimatedDealValue;
      if (value === undefined || value === null) return pass("val_opportunity_value_positive", "error");
      const numeric = Number(value);
      return {
        valid: numeric > 0 && Number.isInteger(numeric),
        ruleHandle: "val_opportunity_value_positive",
        severity: "error",
        messageFr: "La valeur estimee doit etre un montant positif en F CFA (entier).",
        affectedField: data.estimatedValue !== undefined ? "estimatedValue" : "estimatedDealValue",
      };
    },
  },
  {
    handle: "val_lead_email_format",
    appliesTo: ["lead"],
    layer: "business",
    severity: "warning",
    validate: ({ data }) => {
      if (!data.contactEmail && !data.email) return pass("val_lead_email_format", "warning");
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const value = String(data.contactEmail ?? data.email);
      return {
        valid: emailRegex.test(value),
        ruleHandle: "val_lead_email_format",
        severity: "warning",
        messageFr: "Le format de l'adresse e-mail semble invalide.",
        affectedField: data.contactEmail ? "contactEmail" : "email",
      };
    },
  },
  {
    handle: "val_lead_phone_format",
    appliesTo: ["lead"],
    layer: "business",
    severity: "warning",
    validate: ({ data }) => {
      if (!data.contactPhone && !data.phone) return pass("val_lead_phone_format", "warning");
      const phoneRegex = /^(\+?\d{10,15}|0[1579]\d{8})$/;
      const value = String(data.contactPhone ?? data.phone).replace(/\s/g, "");
      return {
        valid: phoneRegex.test(value),
        ruleHandle: "val_lead_phone_format",
        severity: "warning",
        messageFr: "Le format du numero de telephone semble invalide.",
        affectedField: data.contactPhone ? "contactPhone" : "phone",
      };
    },
  },
  {
    handle: "val_completion_requires_actual_time",
    appliesTo: ["task"],
    layer: "business",
    severity: "error",
    validate: ({ data, existing }) => {
      const isCompletionTransition = data.status === "completed" && existing?.status !== "completed";
      if (!isCompletionTransition) return pass("val_completion_requires_actual_time", "error");
      return {
        valid: Number(data.actualTimeMinutes ?? existing?.actualTimeMinutes ?? 0) > 0,
        ruleHandle: "val_completion_requires_actual_time",
        severity: "error",
        messageFr: "Le temps reel passe est requis pour marquer une tache comme terminee.",
        affectedField: "actualTimeMinutes",
      };
    },
  },
  {
    handle: "val_resolution_requires_notes",
    appliesTo: ["incident"],
    layer: "business",
    severity: "error",
    validate: ({ data, existing }) => {
      const isResolution = data.status === "resolved" && existing?.status !== "resolved";
      if (!isResolution) return pass("val_resolution_requires_notes", "error");
      const notes = String(data.resolutionNotes ?? existing?.resolutionNotes ?? "");
      return {
        valid: notes.trim().length > 0,
        ruleHandle: "val_resolution_requires_notes",
        severity: "error",
        messageFr: "Les notes de resolution sont requises pour cloturer un incident.",
        affectedField: "resolutionNotes",
      };
    },
  },

  // EVENT-LEVEL RULES (9-14)
  {
    handle: "val_event_date_not_future",
    appliesTo: ["operational_event"],
    layer: "business",
    severity: "error",
    validate: ({ data }) => {
      const eventDate = asDate(data.eventDate ?? data.eventTimestamp);
      if (!eventDate) return pass("val_event_date_not_future", "error");
      const maxFuture = new Date();
      maxFuture.setHours(maxFuture.getHours() + 24);
      return {
        valid: eventDate <= maxFuture,
        ruleHandle: "val_event_date_not_future",
        severity: "error",
        messageFr: "La date de l'evenement ne peut pas etre plus de 24h dans le futur.",
        affectedField: data.eventDate ? "eventDate" : "eventTimestamp",
      };
    },
  },
  {
    handle: "val_event_org_match",
    appliesTo: ["operational_event"],
    layer: "business",
    severity: "error",
    validate: ({ data, ctx }) => ({
      valid: !data.organizationId || data.organizationId === ctx.organizationId,
      ruleHandle: "val_event_org_match",
      severity: "error",
      messageFr: "L'organisation de l'evenement ne correspond pas a votre espace de travail.",
      affectedField: "organizationId",
    }),
  },
  {
    handle: "val_event_handle_registered",
    appliesTo: ["operational_event"],
    layer: "business",
    severity: "error",
    validate: ({ data }) => {
      const registeredHandles = [
        "task_created", "task_started", "task_paused", "task_resumed", "task_blocked", "task_updated", "task_completed", "task_reopened",
        "incident_reported", "incident_investigation_started", "incident_blocked", "incident_resolved", "incident_closed", "incident_reopened",
        "attendance_checked_in", "attendance_checked_out", "client_interaction_logged", "asset_usage_recorded",
        "lead_created", "lead_qualified", "lead_disqualified",
        "opportunity_evaluation_started", "opportunity_proposal_submitted", "opportunity_negotiation_started", "opportunity_closed_won", "opportunity_closed_lost",
        "project_update_submitted", "workflow_state_changed", "validation_failed", "validation_passed", "data_corrected",
      ];
      return {
        valid: registeredHandles.includes(String(data.eventHandle ?? "")),
        ruleHandle: "val_event_handle_registered",
        severity: "error",
        messageFr: "Le type d'evenement n'est pas reconnu.",
        affectedField: "eventHandle",
      };
    },
  },
  {
    handle: "val_event_payload_complete",
    appliesTo: ["operational_event"],
    layer: "business",
    severity: "error",
    validate: ({ data }) => {
      if (!data.payload || Object.keys(data.payload as object).length === 0) {
        return {
          valid: false,
          ruleHandle: "val_event_payload_complete",
          severity: "error",
          messageFr: "Le contenu de l'evenement est incomplet.",
          affectedField: "payload",
        };
      }
      return pass("val_event_payload_complete", "error");
    },
  },
  {
    handle: "val_event_numeric_range",
    appliesTo: ["operational_event"],
    layer: "business",
    severity: "error",
    validate: ({ data }) => {
      const payload = data.payload as Record<string, unknown> | undefined;
      if (!payload) return pass("val_event_numeric_range", "error");
      if (payload.quantity !== undefined && Number(payload.quantity) <= 0) {
        return {
          valid: false,
          ruleHandle: "val_event_numeric_range",
          severity: "error",
          messageFr: "La quantite doit etre superieure a zero.",
          affectedField: "payload.quantity",
        };
      }
      if (
        payload.percentage !== undefined &&
        (Number(payload.percentage) < 0 || Number(payload.percentage) > 100)
      ) {
        return {
          valid: false,
          ruleHandle: "val_event_numeric_range",
          severity: "error",
          messageFr: "Le pourcentage doit etre entre 0 et 100.",
          affectedField: "payload.percentage",
        };
      }
      return pass("val_event_numeric_range", "error");
    },
  },
  {
    handle: "val_event_currency_xof",
    appliesTo: ["operational_event"],
    layer: "business",
    severity: "error",
    validate: ({ data }) => {
      const payload = data.payload as Record<string, unknown> | undefined;
      if (!payload?.amount) return pass("val_event_currency_xof", "error");
      const amount = Number(payload.amount);
      return {
        valid: amount > 0 && Number.isInteger(amount),
        ruleHandle: "val_event_currency_xof",
        severity: "error",
        messageFr: "Le montant doit etre un entier positif en F CFA (pas de decimales).",
        affectedField: "payload.amount",
      };
    },
  },

  // CROSS-ENTITY RULES (15-18)
  {
    handle: "val_parent_entity_active",
    appliesTo: ["task", "incident", "lead", "opportunity", "operational_event"],
    layer: "business",
    severity: "error",
    validate: async ({ data, ctx }) => {
      const { prisma } = await import("@/lib/prisma");
      if (data.teamId) {
        const team = await prisma.team.findFirst({
          where: {
            id: String(data.teamId),
            organizationId: ctx.organizationId,
            isActive: true,
          },
          select: { id: true },
        });
        if (!team) {
          return {
            valid: false,
            ruleHandle: "val_parent_entity_active",
            severity: "error",
            messageFr: "L'equipe referencee est inactive ou introuvable.",
            affectedField: "teamId",
          };
        }
      }
      if (data.departmentId) {
        const department = await prisma.department.findFirst({
          where: {
            id: String(data.departmentId),
            organizationId: ctx.organizationId,
            isActive: true,
          },
          select: { id: true },
        });
        if (!department) {
          return {
            valid: false,
            ruleHandle: "val_parent_entity_active",
            severity: "error",
            messageFr: "Le departement reference est inactif ou introuvable.",
            affectedField: "departmentId",
          };
        }
      }
      return pass("val_parent_entity_active", "error");
    },
  },
  {
    handle: "val_unique_submission_token",
    appliesTo: ["operational_event"],
    layer: "business",
    severity: "error",
    validate: async ({ data, ctx }) => {
      if (!data.submissionToken) return pass("val_unique_submission_token", "error");
      const { prisma } = await import("@/lib/prisma");
      const existing = await prisma.operationalEvent.findFirst({
        where: {
          organizationId: ctx.organizationId,
          // submissionToken may not exist yet in schema; keep lookup safe
          payload: {
            path: ["submissionToken"],
            equals: String(data.submissionToken),
          },
        },
        select: { id: true },
      });
      return {
        valid: existing === null,
        ruleHandle: "val_unique_submission_token",
        severity: "error",
        messageFr: "Cette soumission a deja ete traitee (doublon detecte).",
        affectedField: "submissionToken",
      };
    },
  },
  {
    handle: "val_state_transition_valid",
    appliesTo: ["task", "incident", "lead", "opportunity"],
    layer: "business",
    severity: "error",
    validate: async ({ data, existing, entityType }) => {
      if (!existing || !data.status) return pass("val_state_transition_valid", "error");
      try {
        const workflow = await import("@/modules/workflow/state-machine");
        if (typeof workflow.getAllowedTransitions !== "function") return pass("val_state_transition_valid", "error");
        const allowed = await workflow.getAllowedTransitions(
          entityType,
          String(existing.status),
        );
        if (!allowed) return pass("val_state_transition_valid", "error");
        return {
          valid: allowed.includes(String(data.status)),
          ruleHandle: "val_state_transition_valid",
          severity: "error",
          messageFr: `Transition d'etat invalide : "${existing.status}" -> "${data.status}".`,
          affectedField: "status",
        };
      } catch {
        return pass("val_state_transition_valid", "error");
      }
    },
  },
  {
    handle: "val_concurrent_edit_guard",
    appliesTo: ["task", "incident", "lead", "opportunity"],
    layer: "business",
    severity: "error",
    validate: ({ data, existing }) => {
      if (!existing || !data.updatedAt) return pass("val_concurrent_edit_guard", "error");
      const clientUpdatedAt = asDate(data.updatedAt);
      const serverUpdatedAt = asDate(existing.updatedAt);
      if (!clientUpdatedAt || !serverUpdatedAt) return pass("val_concurrent_edit_guard", "error");
      return {
        valid: clientUpdatedAt.getTime() === serverUpdatedAt.getTime(),
        ruleHandle: "val_concurrent_edit_guard",
        severity: "error",
        messageFr: "Cette fiche a ete modifiee par un autre utilisateur. Veuillez rafraichir et reessayer.",
        affectedField: "updatedAt",
      };
    },
  },
];
