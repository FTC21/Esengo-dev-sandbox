"use client";

import { EntityListSkeleton } from "@/components/feedback/skeletons";
import { AssetUsageForm } from "@/components/forms/asset-usage-form";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/trpc";

function formatFrenchDateTime(dateValue: string | Date): string {
  const date = new Date(dateValue);
  return date.toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function AssetUsagePanel() {
  const utils = api.useUtils();
  const { data: recentUsage, isLoading } = api.capture.listMyRecentAssetUsage.useQuery({ limit: 10 });

  const shouldShowRecentHeader = isLoading || (recentUsage?.length ?? 0) > 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2">
        <h2 className="hidden text-2xl font-semibold tracking-tight text-foreground md:block">
          Utilisation d&apos;actifs
        </h2>
      </div>

      <AssetUsageForm onSuccess={() => void utils.capture.listMyRecentAssetUsage.invalidate()} />

      <div className="space-y-3">
        {shouldShowRecentHeader ? <h3 className="text-lg font-semibold text-foreground">Dernières utilisations</h3> : null}

        {isLoading ? <EntityListSkeleton /> : null}

        {!isLoading && (recentUsage?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune utilisation enregistrée.</p>
        ) : null}

        {!isLoading && (recentUsage?.length ?? 0) > 0
          ? recentUsage?.map((usage) => (
              <Card key={usage.id} className="w-full">
                <CardContent className="space-y-2 p-4">
                  <div className="flex min-h-12 items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">{usage.asset.name}</p>
                      <p className="text-sm text-muted-foreground">Quantité: {String(usage.quantityUsed)}</p>
                      <p className="text-sm text-muted-foreground">
                        Perte: {usage.wastePercentage !== null ? `${String(usage.wastePercentage)}%` : "Non renseignée"}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs text-muted-foreground">
                      {formatFrenchDateTime(usage.eventTimestamp)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))
          : null}
      </div>
    </section>
  );
}
