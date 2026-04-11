"use client";

import { useMemo, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  leadId: string;
  leadStatus: string;
  onSuccess?: () => void;
};

type ActionDef = {
  action: string;
  label: string;
  eventHandle: string;
  hasPayload: boolean;
};

const LEAD_ACTION_MAP: Record<string, ActionDef[]> = {
  created: [
    {
      action: "qualified",
      label: "Qualifier",
      eventHandle: "lead_qualified",
      hasPayload: true,
    },
    {
      action: "disqualified",
      label: "Disqualifier",
      eventHandle: "lead_disqualified",
      hasPayload: true,
    },
  ],
  qualified: [],
  disqualified: [],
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

export function LeadQualificationForm({ leadId, leadStatus, onSuccess }: Props) {
  const [selectedAction, setSelectedAction] = useState<ActionDef | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [qualificationCriteriaMet, setQualificationCriteriaMet] = useState("");
  const [disqualificationReason, setDisqualificationReason] = useState("");
  const [disqualificationNotes, setDisqualificationNotes] = useState("");

  const availableActions = useMemo(() => LEAD_ACTION_MAP[leadStatus] ?? [], [leadStatus]);

  function buildBasePayload() {
    return {
      entityId: leadId,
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

  const submitLeadQualified = api.capture.submitLeadQualified.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });

  const submitLeadDisqualified = api.capture.submitLeadDisqualified.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });

  const isPending = submitLeadQualified.isPending || submitLeadDisqualified.isPending;

  function handleActionClick(actionDef: ActionDef) {
    setFeedback(null);
    setSelectedAction(actionDef);
  }

  function handleConfirm() {
    if (!selectedAction) return;

    const base = buildBasePayload();

    if (selectedAction.eventHandle === "lead_qualified") {
      if (!qualificationCriteriaMet.trim()) {
        setFeedback({
          type: "error",
          message: "Les critères de qualification sont requis.",
        });
        return;
      }

      submitLeadQualified.mutate({
        ...base,
        payload: {
          qualificationCriteriaMet,
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "lead_disqualified") {
      if (!disqualificationReason.trim()) {
        setFeedback({
          type: "error",
          message: "La raison de disqualification est requise.",
        });
        return;
      }

      submitLeadDisqualified.mutate({
        ...base,
        payload: {
          disqualificationReason,
          disqualificationNotes: disqualificationNotes.trim() ? disqualificationNotes : undefined,
        },
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Qualification du prospect</CardTitle>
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

        {selectedAction?.eventHandle === "lead_qualified" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">Qualifier</p>
            <div className="space-y-2">
              <label className="text-sm">Critères de qualification remplis *</label>
              <Textarea
                value={qualificationCriteriaMet}
                onChange={(event) => setQualificationCriteriaMet(event.target.value)}
                placeholder="Décrivez brièvement les critères..."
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

        {selectedAction?.eventHandle === "lead_disqualified" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">Disqualifier</p>
            <div className="space-y-2">
              <label className="text-sm">Raison de disqualification *</label>
              <Input
                className="h-12 w-full"
                value={disqualificationReason}
                onChange={(event) => setDisqualificationReason(event.target.value)}
                placeholder="Raison..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Notes (optionnel)</label>
              <Textarea
                value={disqualificationNotes}
                onChange={(event) => setDisqualificationNotes(event.target.value)}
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

