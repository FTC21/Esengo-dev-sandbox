export type AuditAction = "CREATE" | "UPDATE" | "SOFT_DELETE";

export interface ChangedFields {
  [fieldName: string]: {
    before: unknown;
    after: unknown;
  };
}
