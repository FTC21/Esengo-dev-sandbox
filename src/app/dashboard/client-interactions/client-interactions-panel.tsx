"use client";

import { EntityListSkeleton } from "@/components/feedback/skeletons";
import { ClientInteractionForm } from "@/components/forms/client-interaction-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/trpc";

const interactionTypeLabelMap = {
  call: "Appel",
  meeting: "Rendez-vous",
  visit: "Visite",
  whatsapp: "WhatsApp",
  email: "Email",
  sms: "SMS",
} as const;

function formatFrenchDateTime(dateValue: string | Date): string {
  const date = new Date(dateValue);
  return date.toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatFrenchDate(dateValue: string | Date): string {
  return new Date(dateValue).toLocaleDateString("fr-FR", {
    dateStyle: "medium",
  });
}

function truncateText(value: string, maxLength = 100): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trimEnd()}...`;
}

export function ClientInteractionsPanel() {
  const utils = api.useUtils();
  const { data: recentInteractions, isLoading } = api.capture.listMyRecentInteractions.useQuery({ limit: 10 });

  const shouldShowRecentHeader = isLoading || (recentInteractions?.length ?? 0) > 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2">
        <h2 className="hidden text-2xl font-semibold tracking-tight text-foreground md:block">
          Interaction client
        </h2>
      </div>
      <ClientInteractionForm onSuccess={() => void utils.capture.listMyRecentInteractions.invalidate()} />

      <div className="space-y-3">
        {shouldShowRecentHeader ? (
          <h3 className="text-lg font-semibold text-foreground">Dernieres interactions</h3>
        ) : null}

        {isLoading ? <EntityListSkeleton /> : null}

        {!isLoading && (recentInteractions?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune interaction enregistree.</p>
        ) : null}

        {!isLoading && (recentInteractions?.length ?? 0) > 0
          ? recentInteractions?.map((interaction) => (
              <Card key={interaction.id} className="w-full">
                <CardContent className="space-y-3 p-4">
                  <div className="flex min-h-12 items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">{interaction.client.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {interaction.interactionType
                          ? interactionTypeLabelMap[
                              interaction.interactionType as keyof typeof interactionTypeLabelMap
                            ]
                          : "—"}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs text-muted-foreground">
                      {formatFrenchDateTime(interaction.eventTimestamp)}
                    </p>
                  </div>

                  {interaction.interactionSubject ? (
                    <p className="text-sm text-foreground">{interaction.interactionSubject}</p>
                  ) : null}

                  {interaction.interactionNotes ? (
                    <p className="text-sm text-muted-foreground">{truncateText(interaction.interactionNotes)}</p>
                  ) : null}

                  <div className="flex min-h-12 flex-wrap items-center gap-2">
                    {interaction.sentimentScore ? (
                      <p className="text-sm text-muted-foreground">Sentiment: {interaction.sentimentScore}/5</p>
                    ) : null}

                    {interaction.followUpRequired ? (
                      <>
                        <Badge variant="secondary" className="h-8">
                          Suivi requis
                        </Badge>
                        {interaction.followUpDate ? (
                          <p className="text-sm text-muted-foreground">
                            Suivi le {formatFrenchDate(interaction.followUpDate)}
                          </p>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ))
          : null}
      </div>
    </section>
  );
}
