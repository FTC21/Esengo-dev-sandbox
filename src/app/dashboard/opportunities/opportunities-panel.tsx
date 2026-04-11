"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const PAGE_SIZE = 20;

const statusBadgeClassMap: Record<string, string> = {
  evaluation: "bg-blue-100 text-blue-800",
  proposal: "bg-yellow-100 text-yellow-800",
  negotiation: "bg-orange-100 text-orange-800",
  closed_won: "bg-green-100 text-green-800",
  closed_lost: "bg-red-100 text-red-800",
};

const statusLabelMap: Record<string, string> = {
  evaluation: "Évaluation",
  proposal: "Proposition",
  negotiation: "Négociation",
  closed_won: "Gagné",
  closed_lost: "Perdu",
};

function formatDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleString("fr-FR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatXof(value: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(value);
}

export function OpportunitiesPanel() {
  const [page, setPage] = useState(1);

  const opportunitiesQuery = api.opportunity.listMyOpportunities.useQuery({
    page,
    pageSize: PAGE_SIZE,
    sortField: "createdAt",
    sortOrder: "desc",
  });

  const opportunities = opportunitiesQuery.data?.items ?? [];
  const hasNextPage = opportunitiesQuery.data?.hasNextPage ?? false;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="hidden text-2xl font-semibold tracking-tight text-foreground md:block">
          Opportunités
        </h2>
      </div>

      {opportunitiesQuery.isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des opportunités...</p>
      ) : null}

      {opportunitiesQuery.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {opportunitiesQuery.error.message}
        </p>
      ) : null}

      {!opportunitiesQuery.isLoading && !opportunitiesQuery.error && opportunities.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune opportunité trouvée.</p>
      ) : null}

      <div className="space-y-3">
        {opportunities.map((opp) => (
          <Link href={`/dashboard/opportunities/${opp.id}`} key={opp.id}>
            <Card className="cursor-pointer transition-colors hover:bg-accent/50">
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                      statusBadgeClassMap[opp.status] ?? "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {statusLabelMap[opp.status] ?? opp.status}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground">
                  {opp.client?.name ?? "Client inconnu"}
                </p>

                {typeof opp.estimatedValue === "number" ? (
                  <p className="text-sm text-foreground">
                    Valeur estimée: {formatXof(opp.estimatedValue)}
                  </p>
                ) : null}

                <p className="text-sm text-muted-foreground">
                  Département: {opp.department?.name ?? "—"}
                </p>

                <p className="text-sm text-muted-foreground">{formatDate(opp.createdAt)}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="h-12 w-full"
          onClick={() => setPage((prev) => prev + 1)}
          disabled={opportunitiesQuery.isFetching}
        >
          {opportunitiesQuery.isFetching ? "Chargement..." : "Charger plus"}
        </Button>
      ) : null}
    </section>
  );
}

