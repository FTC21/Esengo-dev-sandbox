"use client";

import type { inferRouterOutputs } from "@trpc/server";
import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/trpc";
import type { AppRouter } from "@/server/trpc/router";
import { IncidentReportForm } from "@/components/forms/incident-report-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const PAGE_SIZE = 20;
type IncidentListItem =
  inferRouterOutputs<AppRouter>["incident"]["listMyIncidentsInfinite"]["items"][number];

const severityClassByLevel: Record<string, string> = {
  low: "bg-gray-100 text-gray-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
};

const severityLabelByLevel: Record<string, string> = {
  low: "Faible",
  medium: "Moyenne",
  high: "Elevee",
  critical: "Critique",
};

function formatIncidentDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleString("fr-FR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function truncateDescription(value: string, maxLength = 100): string {
  return value.length > maxLength
    ? `${value.slice(0, maxLength - 1)}...`
    : value;
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    reported: "Signalé",
    in_progress: "En cours",
    resolved: "Résolu",
    closed: "Cloturé",
  };
  return labels[status] ?? status;
}

export function IncidentsPanel() {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const utils = api.useUtils();

  const incidentsQuery = api.incident.listMyIncidentsInfinite.useInfiniteQuery(
    {
      limit: PAGE_SIZE,
      sortField: "createdAt",
      sortOrder: "desc",
    },
    {
      initialCursor: null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
  );

  const incidents: IncidentListItem[] =
    incidentsQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const hasNextPage = incidentsQuery.hasNextPage;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="hidden text-2xl font-semibold tracking-tight text-foreground md:block">
          Incidents
        </h2>
        <Button
          className="h-12 w-full sm:w-auto"
          onClick={() => setIsFormVisible((prev) => !prev)}
        >
          {isFormVisible ? "Masquer le formulaire" : "Signaler un incident"}
        </Button>
      </div>

      {isFormVisible ? (
        <IncidentReportForm
          onSuccess={() => {
            void utils.incident.listMyIncidentsInfinite.invalidate();
          }}
        />
      ) : null}

      {incidentsQuery.isLoading ? (
        <p className="text-sm text-muted-foreground">
          Chargement des incidents...
        </p>
      ) : null}
      {incidentsQuery.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {incidentsQuery.error.message}
        </p>
      ) : null}

      {!incidentsQuery.isLoading &&
      !incidentsQuery.error &&
      incidents.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun incident signalé.</p>
      ) : null}

      <div className="space-y-3">
        {incidents.map((incident) => (
          <Link href={`/dashboard/incidents/${incident.id}`} key={incident.id}>
            <Card className="cursor-pointer transition-colors hover:bg-accent/50">
              <CardContent className="space-y-3 p-4">
                <p className="text-sm text-foreground">
                  {truncateDescription(incident.description)}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                      severityClassByLevel[incident.severityLevel] ??
                      "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {severityLabelByLevel[incident.severityLevel] ??
                      incident.severityLevel}
                  </span>
                  <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-800">
                    {getStatusLabel(incident.status)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {incident.department.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatIncidentDate(incident.createdAt)}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {hasNextPage ? (
        <Button
          className="h-12 w-full"
          variant="outline"
          onClick={() => void incidentsQuery.fetchNextPage()}
          disabled={incidentsQuery.isFetchingNextPage}
        >
          {incidentsQuery.isFetchingNextPage ? "Chargement..." : "Charger plus"}
        </Button>
      ) : null}
    </section>
  );
}
