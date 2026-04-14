import type { ChangedFields } from "@/shared/types/audit";

/** Compute before/after diff between two record states. */
export function computeChangedFields(
  before: Record<string, unknown> | null,
  after: Record<string, unknown>,
): ChangedFields | null {
  if (!before) return null;

  const diff: ChangedFields = {};

  for (const key of Object.keys(after)) {
    if (key.startsWith("_")) continue;

    const beforeVal = before[key];
    const afterVal = after[key];

    if (JSON.stringify(beforeVal) !== JSON.stringify(afterVal)) {
      diff[key] = { before: beforeVal, after: afterVal };
    }
  }

  return Object.keys(diff).length > 0 ? diff : null;
}

const REDACTED_FIELDS = ["password", "passwordHash", "clientSecret"] as const;
const PII_MASKED_FIELDS = ["phone"] as const;

export function redactSensitiveFields(diff: ChangedFields): ChangedFields {
  const redacted: ChangedFields = { ...diff };

  for (const field of REDACTED_FIELDS) {
    if (field in redacted) {
      redacted[field] = { before: "[REDACTED]", after: "[REDACTED]" };
    }
  }

  for (const field of PII_MASKED_FIELDS) {
    if (field in redacted) {
      redacted[field] = {
        before: maskPii(redacted[field].before),
        after: maskPii(redacted[field].after),
      };
    }
  }

  return redacted;
}

function maskPii(value: unknown): string {
  if (typeof value !== "string" || value.length < 4) return "****";
  return `****${value.slice(-4)}`;
}
