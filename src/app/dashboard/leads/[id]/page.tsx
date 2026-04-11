"use client";

import { use, useState } from "react";
import type { inferRouterOutputs } from "@trpc/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/trpc";
import type { AppRouter } from "@/server/trpc/router";
import { EntityDetailSkeleton } from "@/components/feedback/skeletons";
import { LeadQualificationForm } from "@/components/forms/lead-qualification-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type LeadDetail = inferRouterOutputs<AppRouter>["lead"]["getLead"];

function QualifiedLeadCreateOpportunityCard({
  leadId,
  lead,
}: {
  leadId: string;
  lead: LeadDetail;
}) {
  const router = useRouter();
  const currenciesQuery = api.lookup.listCurrencies.useQuery();
  const currencies = currenciesQuery.data;

  const [oppEstimatedValue, setOppEstimatedValue] = useState<number | undefined>(() => {
    if (lead.estimatedDealValue == null) return undefined;
    const n = Number(lead.estimatedDealValue);
    return Number.isNaN(n) ? undefined : Math.round(n);
  });
  const [oppFeedback, setOppFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );

  const createOpp = api.opportunity.createOpportunity.useMutation({
    onSuccess: (data) => {
      setOppFeedback({ type: "success", message: "Opportunité créée ✓" });
      setTimeout(() => {
        router.push(`/dashboard/opportunities/${data.id}`);
      }, 1000);
    },
    onError: (error) => {
      setOppFeedback({
        type: "error",
        message: error.message || "Erreur lors de la création.",
      });
    },
  });

  function handleCreateOpportunity() {
    setOppFeedback(null);

    const xofCurrency = currencies?.find((c) => c.handle === "XOF" || c.handle === "xof");
    if (!xofCurrency) {
      setOppFeedback({
        type: "error",
        message: "Devise XOF introuvable dans la configuration.",
      });
      return;
    }

    const estimated =
      oppEstimatedValue !== undefined && !Number.isNaN(oppEstimatedValue)
        ? Math.round(oppEstimatedValue)
        : undefined;

    createOpp.mutate({
      leadId,
      clientId: lead.clientId ?? undefined,
      currencyId: xofCurrency.id,
      ...(estimated !== undefined ? { estimatedValue: estimated } : {}),
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Créer une opportunité</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Ce prospect est qualifié. Vous pouvez créer une opportunité commerciale.
        </p>

        {oppFeedback ? (
          <div
            className={`rounded-lg border p-4 text-sm font-medium ${
              oppFeedback.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {oppFeedback.message}
          </div>
        ) : null}

        <div className="space-y-2">
          <label className="text-sm" htmlFor="opp-estimated-value">
            Valeur estimée (XOF)
          </label>
          <Input
            id="opp-estimated-value"
            type="number"
            className="h-12 w-full"
            value={oppEstimatedValue ?? ""}
            onChange={(e) => {
              const raw = e.target.value;
              setOppEstimatedValue(raw === "" ? undefined : Number(raw));
            }}
            placeholder="Montant en XOF"
          />
        </div>

        <Button
          className="h-12 w-full"
          type="button"
          onClick={handleCreateOpportunity}
          disabled={createOpp.isPending}
        >
          {createOpp.isPending ? "Création en cours..." : "Créer l'opportunité"}
        </Button>
      </CardContent>
    </Card>
  );
}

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

const leadStatusLabelMap: Record<string, string> = {
  created: "Créé",
  qualified: "Qualifié",
  disqualified: "Disqualifié",
};

const leadStatusBadgeClassMap: Record<string, string> = {
  created: "bg-blue-100 text-blue-800",
  qualified: "bg-green-100 text-green-800",
  disqualified: "bg-red-100 text-red-800",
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

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const utils = api.useUtils();
  const leadQuery = api.lead.getLead.useQuery({ id });

  const lead = leadQuery.data;

  if (leadQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <EntityDetailSkeleton />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/dashboard/leads"
          className={cn(buttonVariants({ variant: "outline" }), "h-12 w-full justify-center sm:w-auto")}
        >
          Retour aux prospects
        </Link>
      </div>

      {leadQuery.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {leadQuery.error.message}
        </p>
      ) : null}

      {lead ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Détails du prospect</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-800">
                {sourceChannelLabelMap[lead.sourceChannel] ?? lead.sourceChannel}
              </span>
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                  leadStatusBadgeClassMap[lead.status] ?? "bg-gray-100 text-gray-800"
                }`}
              >
                {leadStatusLabelMap[lead.status] ?? lead.status}
              </span>
            </div>

            <div className="grid gap-2">
              <p className="wrap-break-word text-sm text-muted-foreground">
                Client: <span className="text-foreground">{lead.client?.name ?? "Nouveau prospect"}</span>
              </p>
              {typeof lead.estimatedDealValue === "number" ? (
                <p className="wrap-break-word text-sm text-muted-foreground">
                  Valeur estimée: <span className="text-foreground">{formatXof(lead.estimatedDealValue)}</span>
                </p>
              ) : null}
              {typeof lead.probability === "number" ? (
                <p className="wrap-break-word text-sm text-muted-foreground">
                  Probabilité: <span className="text-foreground">{lead.probability}%</span>
                </p>
              ) : null}
              {lead.notes ? (
                <p className="wrap-break-word text-sm text-muted-foreground">
                  Notes: <span className="text-foreground">{lead.notes}</span>
                </p>
              ) : null}
              <p className="wrap-break-word text-sm text-muted-foreground">
                Département: <span className="text-foreground">{lead.department?.name ?? "—"}</span>
              </p>
              <p className="wrap-break-word text-sm text-muted-foreground">
                Créé par: <span className="text-foreground">{lead.createdByUser?.name ?? "—"}</span>
              </p>
              <p className="wrap-break-word text-sm text-muted-foreground">
                Créé le: <span className="text-foreground">{formatDate(lead.createdAt)}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {lead ? (
        <LeadQualificationForm
          leadId={lead.id}
          leadStatus={lead.status}
          onSuccess={() => {
            void utils.lead.getLead.invalidate({ id: lead.id });
          }}
        />
      ) : null}

      {lead?.status === "qualified" ? (
        <QualifiedLeadCreateOpportunityCard key={lead.id} leadId={id} lead={lead} />
      ) : null}
    </div>
  );
}

