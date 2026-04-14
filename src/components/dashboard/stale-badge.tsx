import type { FeedPayload } from "@/shared/types/feed";
import { DEGRADATION_MESSAGES } from "@/shared/types/feed";

/** Renders degradation message when feed data is stale (§6.4.5). */
export function StaleBadge<T>({ payload }: { payload: FeedPayload<T> }) {
  if (!payload.meta.isStale) return null;

  const message = DEGRADATION_MESSAGES[payload.meta.latencyClass];
  const refreshTime = new Date(payload.meta.lastSuccessfulRefresh).toLocaleTimeString("fr-CI", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="mb-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
      {message}: {refreshTime}
    </div>
  );
}
