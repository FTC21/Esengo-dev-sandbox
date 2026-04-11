"use client";

import { useMemo, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  opportunityId: string;
  opportunityStatus: string;
  onSuccess?: () => void;
};

type ActionDef = {
  action: string;
  label: string;
  eventHandle: string;
  hasPayload: boolean;
};

const OPPORTUNITY_ACTION_MAP: Record<string, ActionDef[]> = {
  evaluation: [
    {
      action: "proposal_submitted",
      label: "Soumettre une proposition",
      eventHandle: "opportunity_proposal_submitted",
      hasPayload: true,
    },
  ],
  proposal: [
    {
      action: "negotiation_started",
      label: "Démarrer la négociation",
      eventHandle: "opportunity_negotiation_started",
      hasPayload: false,
    },
  ],
  negotiation: [
    {
      action: "closed_won",
      label: "Conclure (gagné)",
      eventHandle: "opportunity_closed_won",
      hasPayload: true,
    },
    {
      action: "closed_lost",
      label: "Conclure (perdu)",
      eventHandle: "opportunity_closed_lost",
      hasPayload: true,
    },
  ],
  closed_won: [],
  closed_lost: [],
};

function getTimezoneOffsetString(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const h = String(Math.floor(abs / 60)).padStart(2, "0");
  const m = String(abs % 60).padStart(2, "0");
  return `${sign}${h}:${m}`;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof TRPCClientError) return error.message;
  if (error instanceof Error) return error.message;
  return "Erreur lors de l'action.";
}

export function OpportunityExecutionForm({
  opportunityId,
  opportunityStatus,
  onSuccess,
}: Props) {
  const [selectedAction, setSelectedAction] = useState<ActionDef | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [proposalValue, setProposalValue] = useState<number | undefined>(undefined);
  const [finalDealValue, setFinalDealValue] = useState<number | undefined>(undefined);
  const [lossReason, setLossReason] = useState("");
  const [lossNotes, setLossNotes] = useState("");

  const availableActions = useMemo(
    () => OPPORTUNITY_ACTION_MAP[opportunityStatus] ?? [],
    [opportunityStatus],
  );

  function buildBasePayload() {
    return {
      entityId: opportunityId,
      eventTimestamp: new Date().toISOString(),
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
    };
  }

  function handleSuccess() {
    setFeedback({ type: "success", message: "Action effectuée ✓" });
    setSelectedAction(null);
    onSuccess?.();
  }

  function handleError(error: unknown) {
    setFeedback({ type: "error", message: getErrorMessage(error) });
  }

  const submitProposalSubmitted = api.capture.submitOpportunityProposalSubmitted.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitNegotiationStarted = api.capture.submitOpportunityNegotiationStarted.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitClosedWon = api.capture.submitOpportunityClosedWon.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitClosedLost = api.capture.submitOpportunityClosedLost.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });

  const isPending =
    submitProposalSubmitted.isPending ||
    submitNegotiationStarted.isPending ||
    submitClosedWon.isPending ||
    submitClosedLost.isPending;

  function handleActionClick(actionDef: ActionDef) {
    setFeedback(null);

    if (!actionDef.hasPayload) {
      const base = buildBasePayload();
      if (actionDef.eventHandle === "opportunity_negotiation_started") {
        submitNegotiationStarted.mutate(base);
      }
      return;
    }

    setSelectedAction(actionDef);
  }

  function handleConfirm() {
    if (!selectedAction) return;
    const base = buildBasePayload();

    if (selectedAction.eventHandle === "opportunity_proposal_submitted") {
      if (proposalValue === undefined || Number.isNaN(proposalValue)) {
        setFeedback({ type: "error", message: "La valeur de la proposition est requise." });
        return;
      }
      if (!Number.isInteger(proposalValue)) {
        setFeedback({ type: "error", message: "Le montant doit être un entier (XOF)." });
        return;
      }

      submitProposalSubmitted.mutate({
        ...base,
        payload: {
          proposalValue,
          proposalCurrency: "XOF",
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "opportunity_closed_won") {
      if (finalDealValue === undefined || Number.isNaN(finalDealValue)) {
        setFeedback({ type: "error", message: "La valeur finale est requise." });
        return;
      }
      if (!Number.isInteger(finalDealValue)) {
        setFeedback({ type: "error", message: "Le montant doit être un entier (XOF)." });
        return;
      }

      submitClosedWon.mutate({
        ...base,
        payload: {
          finalDealValue,
          dealCurrency: "XOF",
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "opportunity_closed_lost") {
      if (!lossReason.trim()) {
        setFeedback({ type: "error", message: "La raison de la perte est requise." });
        return;
      }

      submitClosedLost.mutate({
        ...base,
        payload: {
          lossReason,
          lossNotes: lossNotes.trim() ? lossNotes : undefined,
        },
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Suivi de l&apos;opportunité</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {feedback ? (
          <div
            className={`rounded-lg border p-4 text-sm font-medium ${
              feedback.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        {availableActions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aucune action disponible pour ce statut.
          </p>
        ) : null}

        {availableActions.length > 0 && !selectedAction ? (
          <div className="space-y-2">
            {availableActions.map((actionDef) => (
              <Button
                key={actionDef.action}
                variant="outline"
                className="h-12 w-full"
                onClick={() => handleActionClick(actionDef)}
                disabled={isPending}
              >
                {isPending ? "Traitement..." : actionDef.label}
              </Button>
            ))}
          </div>
        ) : null}

        {selectedAction?.eventHandle === "opportunity_proposal_submitted" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">Soumettre une proposition</p>
            <div className="space-y-2">
              <label className="text-sm">Valeur de la proposition (XOF) *</label>
              <Input
                className="h-12 w-full"
                type="number"
                step={1}
                min={1}
                value={proposalValue ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "") {
                    setProposalValue(undefined);
                    return;
                  }
                  const parsed = Number(value);
                  setProposalValue(Number.isNaN(parsed) ? undefined : parsed);
                }}
                placeholder="0"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-12 w-full sm:flex-1"
                onClick={() => setSelectedAction(null)}
                disabled={isPending}
              >
                Annuler
              </Button>
              <Button className="h-12 w-full sm:flex-1" onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Traitement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        ) : null}

        {selectedAction?.eventHandle === "opportunity_closed_won" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">Conclure (gagné)</p>
            <div className="space-y-2">
              <label className="text-sm">Valeur finale (XOF) *</label>
              <Input
                className="h-12 w-full"
                type="number"
                step={1}
                min={1}
                value={finalDealValue ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "") {
                    setFinalDealValue(undefined);
                    return;
                  }
                  const parsed = Number(value);
                  setFinalDealValue(Number.isNaN(parsed) ? undefined : parsed);
                }}
                placeholder="0"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-12 w-full sm:flex-1"
                onClick={() => setSelectedAction(null)}
                disabled={isPending}
              >
                Annuler
              </Button>
              <Button className="h-12 w-full sm:flex-1" onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Traitement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        ) : null}

        {selectedAction?.eventHandle === "opportunity_closed_lost" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">Conclure (perdu)</p>
            <div className="space-y-2">
              <label className="text-sm">Raison de la perte *</label>
              <Input
                className="h-12 w-full"
                value={lossReason}
                onChange={(event) => setLossReason(event.target.value)}
                placeholder="Raison..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Notes (optionnel)</label>
              <Textarea
                value={lossNotes}
                onChange={(event) => setLossNotes(event.target.value)}
                placeholder="Notes..."
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-12 w-full sm:flex-1"
                onClick={() => setSelectedAction(null)}
                disabled={isPending}
              >
                Annuler
              </Button>
              <Button className="h-12 w-full sm:flex-1" onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Traitement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

