"use client";

import { api } from "@/lib/trpc";
import { TrustWarningBanner } from "@/components/dq/trust-warning-banner";

export function TrustBannerWrapper() {
  const { data } = api.analytics.getReportingTrust.useQuery(undefined, {
    refetchInterval: 120_000,
  });
  if (!data) return null;
  return <TrustWarningBanner dti={data.data.dti.overall} />;
}
