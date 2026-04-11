"use client";

import { use } from "react";
import Link from "next/link";
import { api } from "@/lib/trpc";
import { EntityDetailSkeleton } from "@/components/feedback/skeletons";
import { OpportunityExecutionForm } from "@/components/forms/opportunity-execution-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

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

function formatCurrency(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return String(value);
  }
}

export default function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const utils = api.useUtils();
  const oppQuery = api.opportunity.getOpportunity.useQuery({ id });

  const opp = oppQuery.data;
  const currency = opp?.currency?.handle ?? "XOF";

  if (oppQuery.isLoading) {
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
          href="/dashboard/opportunities"
          className={cn(buttonVariants({ variant: "outline" }), "h-12 w-full justify-center sm:w-auto")}
        >
          Retour aux opportunités
        </Link>
      </div>

      {oppQuery.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {oppQuery.error.message}
        </p>
      ) : null}

      {opp ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Détails de l&apos;opportunité</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                  statusBadgeClassMap[opp.status] ?? "bg-gray-100 text-gray-800"
                }`}
              >
                {statusLabelMap[opp.status] ?? opp.status}
              </span>
              <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-800">
                Lead: {opp.lead?.status ?? "—"}
              </span>
            </div>

            <div className="grid gap-2">
              <p className="wrap-break-word text-sm text-muted-foreground">
                Client: <span className="text-foreground">{opp.client?.name ?? "—"}</span>
              </p>
              <p className="wrap-break-word text-sm text-muted-foreground">
                Account manager: <span className="text-foreground">{opp.accountManager?.name ?? "—"}</span>
              </p>
              <p className="wrap-break-word text-sm text-muted-foreground">
                Département: <span className="text-foreground">{opp.department?.name ?? "—"}</span>
              </p>
              {typeof opp.estimatedValue === "number" ? (
                <p className="wrap-break-word text-sm text-muted-foreground">
                  Valeur estimée: <span className="text-foreground">{formatCurrency(opp.estimatedValue, currency)}</span>
                </p>
              ) : null}
              {typeof opp.proposalValue === "number" ? (
                <p className="wrap-break-word text-sm text-muted-foreground">
                  Valeur de proposition: <span className="text-foreground">{formatCurrency(opp.proposalValue, currency)}</span>
                </p>
              ) : null}
              {typeof opp.finalDealValue === "number" ? (
                <p className="wrap-break-word text-sm text-muted-foreground">
                  Valeur finale: <span className="text-foreground">{formatCurrency(opp.finalDealValue, currency)}</span>
                </p>
              ) : null}
              <p className="wrap-break-word text-sm text-muted-foreground">
                Devise: <span className="text-foreground">{currency}</span>
              </p>
              {opp.status === "closed_lost" && opp.lossReason ? (
                <p className="wrap-break-word text-sm text-muted-foreground">
                  Raison de perte: <span className="text-foreground">{opp.lossReason}</span>
                </p>
              ) : null}
              <p className="wrap-break-word text-sm text-muted-foreground">
                Créé le: <span className="text-foreground">{formatDate(opp.createdAt)}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {opp ? (
        <OpportunityExecutionForm
          opportunityId={opp.id}
          opportunityStatus={opp.status}
          onSuccess={() => {
            void utils.opportunity.getOpportunity.invalidate({ id: opp.id });
          }}
        />
      ) : null}
    </div>
  );
}

