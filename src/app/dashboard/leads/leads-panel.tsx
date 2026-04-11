"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/trpc";
import { EntityListSkeleton } from "@/components/feedback/skeletons";
import { LeadCaptureForm } from "@/components/forms/lead-capture-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const PAGE_SIZE = 20;

const sourceChannelLabelMap: Record<string, string> = {
  call: "Appel",
  meeting: "Rendez-vous",
  visit: "Visite",
  whatsapp: "WhatsApp",
  email: "Email",
  sms: "SMS",
  referral: "Recommandation",
  walk_in: "Passage direct",
  website: "Site web",
};

const statusBadgeClassMap: Record<string, string> = {
  created: "bg-blue-100 text-blue-800",
};

const statusLabelMap: Record<string, string> = {
  created: "Créé",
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

export function LeadsPanel() {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [page, setPage] = useState(1);
  const utils = api.useUtils();

  const leadsQuery = api.lead.listMyLeads.useQuery({
    page,
    pageSize: PAGE_SIZE,
    sortField: "createdAt",
    sortOrder: "desc",
  });

  const leads = leadsQuery.data?.items ?? [];
  const hasNextPage = leadsQuery.data?.hasNextPage ?? false;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="hidden text-2xl font-semibold tracking-tight text-foreground md:block">
          Prospects
        </h2>
        <Button type="button" className="h-12 w-full sm:w-auto" onClick={() => setIsFormVisible((prev) => !prev)}>
          {isFormVisible ? "Masquer le formulaire" : "Nouveau prospect"}
        </Button>
      </div>

      {isFormVisible ? (
        <LeadCaptureForm
          onSuccess={() => {
            setPage(1);
            void utils.lead.listMyLeads.invalidate();
          }}
        />
      ) : null}

      {leadsQuery.isLoading ? <EntityListSkeleton /> : null}

      {leadsQuery.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {leadsQuery.error.message}
        </p>
      ) : null}

      {!leadsQuery.isLoading && !leadsQuery.error && leads.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun prospect saisi.</p>
      ) : null}

      <div className="space-y-3">
        {leads.map((lead) => (
          <Link href={`/dashboard/leads/${lead.id}`} key={lead.id}>
            <Card className="cursor-pointer transition-colors hover:bg-accent/50">
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-800">
                    {sourceChannelLabelMap[lead.sourceChannel] ?? lead.sourceChannel}
                  </span>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                      statusBadgeClassMap[lead.status] ?? "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {statusLabelMap[lead.status] ?? lead.status}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground">
                  {lead.client?.name ?? "Nouveau prospect"}
                </p>

                {typeof lead.estimatedDealValue === "number" ? (
                  <p className="text-sm text-foreground">
                    Valeur estimée: {formatXof(lead.estimatedDealValue)}
                  </p>
                ) : null}

                {typeof lead.probability === "number" ? (
                  <p className="text-sm text-foreground">Probabilité: {lead.probability}%</p>
                ) : null}

                <p className="text-sm text-muted-foreground">{formatDate(lead.createdAt)}</p>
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
          disabled={leadsQuery.isFetching}
        >
          {leadsQuery.isFetching ? "Chargement..." : "Charger plus"}
        </Button>
      ) : null}
    </section>
  );
}
