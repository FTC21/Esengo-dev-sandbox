import type { LatencyClass, FeedPayload } from "@/shared/types/feed";
import { STALENESS_THRESHOLDS } from "@/shared/types/feed";

type PrismaQueryRaw = {
  $queryRawUnsafe: <T>(query: string, ...values: unknown[]) => Promise<T>;
};

/** Build a FeedPayload<T> with computed freshness metadata. */
export function wrapFeedPayload<T>(
  data: T,
  feedHandle: string,
  latencyClass: LatencyClass,
  lastRefreshedAt: string | null,
): FeedPayload<T> {
  const threshold = STALENESS_THRESHOLDS[latencyClass];
  const lastRefresh = lastRefreshedAt ? new Date(lastRefreshedAt).getTime() : 0;
  const isStale = Date.now() - lastRefresh > threshold;

  return {
    data,
    meta: {
      lastSuccessfulRefresh: lastRefreshedAt ?? new Date(0).toISOString(),
      isStale,
      feedHandle,
      latencyClass,
    },
  };
}

/** Query the latest refresh timestamp from analytics.refresh_log. */
export async function getLastRefresh(db: PrismaQueryRaw): Promise<string | null> {
  const result = await db.$queryRawUnsafe<Array<{ last_refreshed: string | null }>>(`
    SELECT MAX(finished_at) AS last_refreshed
    FROM analytics.refresh_log
    WHERE status = 'success'
  `);
  return result[0]?.last_refreshed ?? null;
}

/** B-21: Map timeframe to SQL interval string for date range enforcement. */
export const TIMEFRAME_INTERVALS = {
  day: "1 day",
  week: "7 days",
  month: "30 days",
  quarter: "90 days",
} as const;
