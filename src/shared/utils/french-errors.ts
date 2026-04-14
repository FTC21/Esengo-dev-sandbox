// =============================================================================
// BIS Platform — French Error Formatter (B-18)
// Authority: WB3 §3.4.8 (Feedback State Machine)
// Prompt: P13 of 24
// =============================================================================

/** Zod error code -> French user-facing message */
const ZOD_ERROR_MAP: Record<string, string> = {
  invalid_type: "Ce champ est invalide",
  invalid_literal: "Valeur non autorisee",
  invalid_union: "Aucune option valide",
  invalid_enum_value: "Option non reconnue",
  unrecognized_keys: "Champs non reconnus",
  invalid_arguments: "Arguments invalides",
  invalid_return_type: "Erreur de retour",
  invalid_date: "Date invalide",
  invalid_string: "Format invalide",
  too_small: "Champ obligatoire",
  too_big: "Ce champ depasse la limite autorisee",
  invalid_intersection_types: "Types incompatibles",
  not_multiple_of: "Valeur non autorisee",
  not_finite: "La valeur doit etre un nombre fini",
  custom: "Erreur de validation",
};

/** Specific field-level overrides for better UX */
const FIELD_ERROR_MAP: Record<string, Record<string, string>> = {
  email: { invalid_string: "Adresse e-mail invalide" },
  phone: { invalid_string: "Numero de telephone invalide" },
  title: { too_small: "Le titre est requis" },
  description: { too_small: "La description est requise" },
  assignedToUserId: { too_small: "L'agent assigne est requis" },
  clientId: { too_small: "Le client est requis" },
  siteId: { too_small: "Le site est requis" },
  dueDate: { invalid_date: "La date d'echeance est invalide" },
};

/** Translate a Zod validation error into a French user-facing message. */
export function formatZodError(
  fieldPath: string,
  errorCode: string,
  _defaultMessage: string,
): string {
  const fieldOverride = FIELD_ERROR_MAP[fieldPath]?.[errorCode];
  if (fieldOverride) {
    return fieldOverride;
  }

  const globalMessage = ZOD_ERROR_MAP[errorCode];
  if (globalMessage) {
    return globalMessage;
  }

  return "Erreur de validation";
}

/** Format a full Zod error object (from tRPC) into French field errors. */
export function formatZodErrors(
  zodErrors: Array<{ path: string[]; code: string; message: string }>,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const err of zodErrors) {
    const field = err.path.join(".");
    result[field] = formatZodError(
      err.path[err.path.length - 1] ?? "",
      err.code,
      err.message,
    );
  }
  return result;
}
