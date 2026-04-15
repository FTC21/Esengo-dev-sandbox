import type { PermissionCacheEntry } from "@/shared/types/rbac";

const CACHE_TTL_MS = 5 * 60 * 1000;
const cacheStore = new Map<string, PermissionCacheEntry>();

function cacheKey(userId: string, organizationId: string, sessionHash: string): string {
  return `${userId}:${organizationId}:${sessionHash}`;
}

export function getCachedPermissions(
  userId: string,
  organizationId: string,
  sessionHash: string,
): string[] | null {
  const key = cacheKey(userId, organizationId, sessionHash);
  const entry = cacheStore.get(key);

  if (!entry) return null;
  if (new Date() > entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }

  return entry.permissions;
}

export function setCachedPermissions(
  userId: string,
  organizationId: string,
  sessionHash: string,
  permissions: string[],
): void {
  const now = new Date();
  const key = cacheKey(userId, organizationId, sessionHash);

  cacheStore.set(key, {
    userId,
    organizationId,
    sessionTokenHash: sessionHash,
    permissions,
    resolvedAt: now,
    expiresAt: new Date(now.getTime() + CACHE_TTL_MS),
  });
}

export function invalidatePermissionCache(userId: string, organizationId: string): void {
  const prefix = `${userId}:${organizationId}:`;
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key);
    }
  }
}

export function clearPermissionCache(): void {
  cacheStore.clear();
}
