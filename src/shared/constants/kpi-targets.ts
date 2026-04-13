// =============================================================================
// BIS Platform — KPI Target Constants
// Authority: WB3 §5.5 (Benchmark & Target Framework)
// Prompt: P09 of 24
// =============================================================================

/** Target precedence ladder (§5.5.3) — explicit priority, NOT alphabetical */
export const TARGET_SOURCE_PRIORITY = {
  admin_configured: 1,
  contractual: 2,
  auto_computed: 3,
  system_default: 4,
} as const;

export type TargetSource = keyof typeof TARGET_SOURCE_PRIORITY;

/** Benchmark types (§5.5.6 — T22 Part E + 3 WB3 extensions) */
export const BENCHMARK_TYPES = [
  "historical",
  "industry",
  "contractual",
  "policy",
  "financial",
  "internal",
  "governance",
  "technical",
] as const;

export type BenchmarkType = (typeof BENCHMARK_TYPES)[number];

/** Threshold types (§5.5.5 — T22 Part B) */
export const THRESHOLD_TYPES = {
  LOWER_BOUND: "lower_bound",
  UPPER_BOUND: "upper_bound",
  RANGE_BOUND: "range_bound",
  TREND_BOUND: "trend_bound",
  COMPOSITE_BOUND: "composite_bound",
} as const;

/** Adaptability modes */
export const ADAPTABILITY = {
  FIXED: "fixed",
  ADAPTIVE: "adaptive",
} as const;

/** Normalization directions (§5.2 + §5.5.7) */
export const NORMALIZATION_DIR = {
  STANDARD: "standard",
  INVERSE: "inverse",
} as const;
