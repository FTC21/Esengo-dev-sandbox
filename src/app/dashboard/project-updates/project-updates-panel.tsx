"use client";

import { EntityListSkeleton } from "@/components/feedback/skeletons";
import { ProjectUpdateForm } from "@/components/forms/project-update-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/trpc";

function formatFrenchDateTime(dateValue: string | Date): string {
  const date = new Date(dateValue);
  return date.toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function truncateText(value: string, maxLength = 100): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trimEnd()}...`;
}

function getRagLabel(value: "green" | "amber" | "red"): string {
  if (value === "green") return "Vert";
  if (value === "amber") return "Orange";
  return "Rouge";
}

function getRagBadgeClassName(value: "green" | "amber" | "red"): string {
  if (value === "green") return "border-green-200 bg-green-50 text-green-800";
  if (value === "amber") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-red-200 bg-red-50 text-red-800";
}

export function ProjectUpdatesPanel() {
  const utils = api.useUtils();
  const { data: recentUpdates, isLoading } =
    api.capture.listMyRecentProjectUpdates.useQuery({ limit: 10 });

  const shouldShowRecentHeader = isLoading || (recentUpdates?.length ?? 0) > 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2">
        <h2 className="hidden text-2xl font-semibold tracking-tight text-foreground md:block">
          Mises à jour projet
        </h2>
      </div>

      <ProjectUpdateForm
        onSuccess={() =>
          void utils.capture.listMyRecentProjectUpdates.invalidate()
        }
      />

      <div className="space-y-3">
        {shouldShowRecentHeader ? (
          <h3 className="text-lg font-semibold text-foreground">
            Dernières mises à jour
          </h3>
        ) : null}

        {isLoading ? <EntityListSkeleton /> : null}

        {!isLoading && (recentUpdates?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aucune mise à jour enregistrée.
          </p>
        ) : null}

        {!isLoading && (recentUpdates?.length ?? 0) > 0
          ? recentUpdates?.map((update) => (
              <Card key={update.id} className="w-full">
                <CardContent className="space-y-3 p-4">
                  <div className="flex min-h-12 items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">
                        {update.project.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Avancement:{" "}
                        {update.completionPercentage !== null
                          ? `${update.completionPercentage}%`
                          : "Non renseigné"}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs text-muted-foreground">
                      {formatFrenchDateTime(update.eventTimestamp)}
                    </p>
                  </div>

                  <div className="flex min-h-12 flex-wrap items-center gap-2">
                    {update.progressStatusRag ? (
                      <Badge
                        className={`h-8 border ${getRagBadgeClassName(update.progressStatusRag as "green" | "amber" | "red")}`}
                      >
                        {getRagLabel(update.progressStatusRag as "green" | "amber" | "red")}
                      </Badge>
                    ) : null}
                  </div>

                  {update.progressNotes ? (
                    <p className="text-sm text-muted-foreground">
                      {truncateText(update.progressNotes)}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))
          : null}
      </div>
    </section>
  );
}
