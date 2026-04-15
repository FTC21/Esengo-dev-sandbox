export function mockCtx(
  overrides: {
    userId?: string;
    organizationId?: string;
    permissions?: string[];
  } = {},
) {
  return {
    userId: overrides.userId ?? "test-user-id",
    organizationId: overrides.organizationId ?? "test-org-id",
    permissions: overrides.permissions ?? [],
  };
}
