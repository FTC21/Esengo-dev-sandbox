"use client";

import { use } from "react";
import Link from "next/link";
import { IncidentExecutionForm } from "@/components/forms/incident-execution-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/trpc";

const statusLabelMap: Record<string, string> = {
  reported: "Signale",
  under_investigation: "Sous enquete",
  blocked: "Bloque",
  resolved: "Resolu",
  closed: "Cloture",
  reopened: "Reouvert",
};

const statusColorMap: Record<string, string> = {
  reported: "bg-blue-100 text-blue-800",
  under_investigation: "bg-yellow-100 text-yellow-800",
  blocked: "bg-red-100 text-red-800",
  resolved: "bg-green-100 text-green-800",
  closed: "bg-gray-200 text-gray-800",
  reopened: "bg-purple-100 text-purple-800",
};

const severityLabelMap: Record<string, string> = {
  low: "Faible",
  medium: "Moyenne",
  high: "Elevee",
  critical: "Critique",
};

const severityColorMap: Record<string, string> = {
  low: "bg-gray-100 text-gray-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
};

function formatDate(value: Date | string): string {
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCategoryLabel(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function IncidentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const utils = api.useUtils();

  const incidentQuery = api.incident.getIncident.useQuery(
    { id },
    {
      enabled: typeof id === "string" && id.length > 0,
    },
  );

  if (incidentQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <div className="h-10 w-44 animate-pulse rounded-md bg-muted" />
        <Card>
          <CardHeader className="space-y-2">
            <div className="h-7 w-2/3 animate-pulse rounded-md bg-muted" />
            <div className="h-5 w-28 animate-pulse rounded-md bg-muted" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-4 w-full animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (incidentQuery.isError || !incidentQuery.data) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <Link href="/dashboard/incidents" className="block w-full sm:w-auto">
          <Button variant="outline" className="h-12 w-full sm:w-auto">
            Retour aux incidents
          </Button>
        </Link>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-red-700">
              {incidentQuery.error?.message ?? "Impossible de charger cet incident."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const incident = incidentQuery.data;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/dashboard/incidents" className="block w-full sm:w-auto">
          <Button variant="outline" className="h-12 w-full sm:w-auto">
            Retour aux incidents
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <CardTitle className="wrap-break-word text-2xl font-semibold">
              Detail de l&apos;incident
            </CardTitle>
            <div className="flex flex-wrap gap-2">
              <span
                className={`w-fit rounded-full px-2 py-1 text-xs font-medium ${
                  severityColorMap[incident.severityLevel] ?? "bg-gray-100 text-gray-800"
                }`}
              >
                {severityLabelMap[incident.severityLevel] ?? incident.severityLevel}
              </span>
              <span
                className={`w-fit rounded-full px-2 py-1 text-xs font-medium ${
                  statusColorMap[incident.status] ?? "bg-gray-100 text-gray-800"
                }`}
              >
                {statusLabelMap[incident.status] ?? incident.status}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="wrap-break-word">
            <span className="font-medium">Description:</span> {incident.description}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Categorie:</span>{" "}
            {formatCategoryLabel(incident.category)}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Departement:</span>{" "}
            {incident.department?.name ?? "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Equipe:</span> {incident.team?.name ?? "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Signale par:</span>{" "}
            {incident.reportedByUser?.name ?? "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Cree le:</span> {formatDate(incident.createdAt)}
          </p>
        </CardContent>
      </Card>

      <IncidentExecutionForm
        incidentId={incident.id}
        incidentStatus={incident.status}
        onSuccess={() => void utils.incident.getIncident.invalidate({ id: incident.id })}
      />
    </div>
  );
}
