// =============================================================================
// BIS Platform - Feed Payload Infrastructure
// Authority: WB3 §6.4.2 (Feed Payload Metadata)
// Prompt: P12 of 24
// =============================================================================

/** Latency class per T41 canonical feed classification. */
export type LatencyClass = "critical" | "high" | "elevated" | "standard" | "low";

/** Governed feed response wrapper (§6.4.2).
 * Every feed response MUST include freshness metadata. */
export interface FeedPayload<T> {
  data: T;
  meta: {
    lastSuccessfulRefresh: string;
    isStale: boolean;
    feedHandle: string;
    latencyClass: LatencyClass;
  };
}

/** Staleness thresholds per latency class (§6.4.4). */
export const STALENESS_THRESHOLDS: Record<LatencyClass, number> = {
  critical: 2 * 60 * 1000,
  high: 2 * 60 * 1000,
  elevated: 5 * 60 * 1000,
  standard: 10 * 60 * 1000,
  low: 24 * 60 * 60 * 1000,
};

/** French degradation messages per latency class (§6.4.5). */
export const DEGRADATION_MESSAGES: Record<LatencyClass, string> = {
  critical: "Données en attente - dernière mise à jour",
  high: "Confiance réduite - vérification en cours",
  elevated: "Vérification en cours",
  standard: "Vue stratégique en attente de rafraîchissement",
  low: "Données historiques - dernière actualisation",
};
