import { z } from "zod";

export const kpiTargetUpsertSchema = z
  .object({
    kpiHandle: z.string().min(1),
    targetValue: z.number().optional(),
    targetValueInt: z.bigint().optional(),
    thresholdType: z.enum([
      "lower_bound",
      "upper_bound",
      "range_bound",
      "trend_bound",
      "composite_bound",
    ]),
    warningThreshold: z.number().optional(),
    breachThreshold: z.number().optional(),
    criticalThreshold: z.number().optional(),
    warningLow: z.number().optional(),
    warningHigh: z.number().optional(),
    breachLow: z.number().optional(),
    breachHigh: z.number().optional(),
    toleranceBandPct: z.number().min(0).max(100).default(10),
    targetSource: z.enum([
      "admin_configured",
      "contractual",
      "auto_computed",
      "system_default",
    ]),
    benchmarkType: z.enum([
      "historical",
      "industry",
      "contractual",
      "policy",
      "financial",
      "internal",
      "governance",
      "technical",
    ]),
    benchmarkSource: z.string().optional(),
    adaptability: z.enum(["fixed", "adaptive"]),
    normalizationDir: z.enum(["standard", "inverse"]),
  })
  .refine(
    (data) => {
      if (data.thresholdType === "range_bound") {
        return data.breachLow != null && data.breachHigh != null;
      }
      return data.breachThreshold != null;
    },
    {
      message:
        "Range-bound requires breachLow+breachHigh; others require breachThreshold",
    },
  );

export type KpiTargetUpsertInput = z.infer<typeof kpiTargetUpsertSchema>;
