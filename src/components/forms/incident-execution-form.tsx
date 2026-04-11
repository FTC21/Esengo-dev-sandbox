"use client";

import { useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  incidentId: string;
  incidentStatus: string;
  onSuccess?: () => void;
};

type ActionDef = {
  action: string;
  label: string;
  eventHandle: string;
  hasPayload: boolean;
};

const INCIDENT_ACTION_MAP: Record<string, ActionDef[]> = {
  reported: [
    {
      action: "investigation_started",
      label: "Demarrer l'enquete",
      eventHandle: "incident_investigation_started",
      hasPayload: true,
    },
  ],
  under_investigation: [
    {
      action: "blocked",
      label: "Bloquer",
      eventHandle: "incident_blocked",
      hasPayload: true,
    },
    {
      action: "resolved",
      label: "Resoudre",
      eventHandle: "incident_resolved",
      hasPayload: true,
    },
  ],
  blocked: [
    {
      action: "investigation_started",
      label: "Reprendre l'enquete",
      eventHandle: "incident_investigation_started",
      hasPayload: true,
    },
  ],
  resolved: [
    {
      action: "closed",
      label: "Cloturer",
      eventHandle: "incident_closed",
      hasPayload: true,
    },
    {
      action: "reopened",
      label: "Reouvrir",
      eventHandle: "incident_reopened",
      hasPayload: true,
    },
  ],
  closed: [
    {
      action: "reopened",
      label: "Reouvrir",
      eventHandle: "incident_reopened",
      hasPayload: true,
    },
  ],
  reopened: [
    {
      action: "investigation_started",
      label: "Reprendre l'enquete",
      eventHandle: "incident_investigation_started",
      hasPayload: true,
    },
  ],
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
  if (error instanceof TRPCClientError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Erreur lors de l'action.";
}

export function IncidentExecutionForm({
  incidentId,
  incidentStatus,
  onSuccess,
}: Props) {
  const [selectedAction, setSelectedAction] = useState<ActionDef | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [investigatorNotes, setInvestigatorNotes] = useState("");
  const [blockedReasonCategory, setBlockedReasonCategory] = useState("");
  const [escalationRequired, setEscalationRequired] = useState(false);
  const [resolutionDescription, setResolutionDescription] = useState("");
  const [estimatedLossValue, setEstimatedLossValue] = useState<number | undefined>(
    undefined,
  );
  const [closureValidationStatus, setClosureValidationStatus] = useState<
    "validated" | "pending_review" | ""
  >("");
  const [reopenReason, setReopenReason] = useState("");

  const availableActions = INCIDENT_ACTION_MAP[incidentStatus] ?? [];

  function handleSuccess() {
    setFeedback({ type: "success", message: "Action effectuee ✓" });
    setSelectedAction(null);
    onSuccess?.();
  }

  function handleError(error: unknown) {
    setFeedback({ type: "error", message: getErrorMessage(error) });
  }

  const submitInvestigationStarted =
    api.capture.submitIncidentInvestigationStarted.useMutation({
      onSuccess: handleSuccess,
      onError: handleError,
    });
  const submitBlocked = api.capture.submitIncidentBlocked.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitResolved = api.capture.submitIncidentResolved.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitClosed = api.capture.submitIncidentClosed.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitReopened = api.capture.submitIncidentReopened.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });

  const isPending =
    submitInvestigationStarted.isPending ||
    submitBlocked.isPending ||
    submitResolved.isPending ||
    submitClosed.isPending ||
    submitReopened.isPending;

  function buildBasePayload() {
    return {
      entityId: incidentId,
      eventTimestamp: new Date().toISOString(),
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
    };
  }

  function handleActionClick(actionDef: ActionDef) {
    setFeedback(null);
    setSelectedAction(actionDef);
  }

  function handleConfirm() {
    if (!selectedAction) {
      return;
    }

    const base = buildBasePayload();

    if (selectedAction.eventHandle === "incident_investigation_started") {
      submitInvestigationStarted.mutate({
        ...base,
        payload: {
          investigatorNotes: investigatorNotes || undefined,
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "incident_blocked") {
      if (!blockedReasonCategory.trim()) {
        setFeedback({
          type: "error",
          message: "La raison de blocage est requise.",
        });
        return;
      }

      submitBlocked.mutate({
        ...base,
        payload: {
          blockedReasonCategory,
          escalationRequired,
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "incident_resolved") {
      if (!resolutionDescription.trim() || resolutionDescription.trim().length < 10) {
        setFeedback({
          type: "error",
          message: "La description de resolution doit contenir au moins 10 caracteres.",
        });
        return;
      }

      submitResolved.mutate({
        ...base,
        payload: {
          resolutionDescription,
          estimatedLossValue,
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "incident_closed") {
      if (!closureValidationStatus) {
        setFeedback({
          type: "error",
          message: "Le statut de validation est requis.",
        });
        return;
      }

      submitClosed.mutate({
        ...base,
        payload: {
          closureValidationStatus,
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "incident_reopened") {
      if (!reopenReason.trim()) {
        setFeedback({
          type: "error",
          message: "Le motif de reouverture est requis.",
        });
        return;
      }

      submitReopened.mutate({
        ...base,
        payload: {
          reopenReason,
        },
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Execution de l&apos;incident</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {feedback && (
          <div
            className={`rounded-lg border p-4 text-sm font-medium ${
              feedback.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {availableActions.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Aucune action disponible pour ce statut.
          </p>
        )}

        {availableActions.length > 0 && !selectedAction && (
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
        )}

        {selectedAction?.eventHandle === "incident_investigation_started" && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Demarrer l&apos;enquete</p>
            <div className="space-y-2">
              <label className="text-sm">Notes de l&apos;enqueteur (optionnel)</label>
              <Textarea
                value={investigatorNotes}
                onChange={(event) => setInvestigatorNotes(event.target.value)}
                placeholder="Notes..."
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-12 w-full sm:flex-1"
                onClick={() => setSelectedAction(null)}
              >
                Annuler
              </Button>
              <Button className="h-12 w-full sm:flex-1" onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Traitement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        )}

        {selectedAction?.eventHandle === "incident_blocked" && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Bloquer l&apos;incident</p>
            <div className="space-y-2">
              <label className="text-sm">Raison de blocage *</label>
              <Input
                className="h-12 w-full"
                value={blockedReasonCategory}
                onChange={(event) => setBlockedReasonCategory(event.target.value)}
                placeholder="Raison..."
              />
            </div>
            <div className="flex flex-col gap-3 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="text-sm">Escalade requise</label>
              <Switch
                checked={escalationRequired}
                onCheckedChange={setEscalationRequired}
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-12 w-full sm:flex-1"
                onClick={() => setSelectedAction(null)}
              >
                Annuler
              </Button>
              <Button className="h-12 w-full sm:flex-1" onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Traitement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        )}

        {selectedAction?.eventHandle === "incident_resolved" && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Resoudre l&apos;incident</p>
            <div className="space-y-2">
              <label className="text-sm">Description de resolution *</label>
              <Textarea
                value={resolutionDescription}
                onChange={(event) => setResolutionDescription(event.target.value)}
                placeholder="Description..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Perte estimee XOF</label>
              <Input
                className="h-12 w-full"
                type="number"
                value={estimatedLossValue ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "") {
                    setEstimatedLossValue(undefined);
                    return;
                  }
                  const parsed = Number(value);
                  setEstimatedLossValue(Number.isNaN(parsed) ? undefined : parsed);
                }}
                placeholder="0"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-12 w-full sm:flex-1"
                onClick={() => setSelectedAction(null)}
              >
                Annuler
              </Button>
              <Button className="h-12 w-full sm:flex-1" onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Traitement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        )}

        {selectedAction?.eventHandle === "incident_closed" && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Cloturer l&apos;incident</p>
            <div className="space-y-2">
              <label className="text-sm">Statut de validation *</label>
              <Select
                onValueChange={(value) =>
                  setClosureValidationStatus(
                    value as "validated" | "pending_review",
                  )
                }
                value={closureValidationStatus}
              >
                <SelectTrigger className="h-12 w-full">
                  <SelectValue placeholder="Choisir..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="validated">Valide</SelectItem>
                  <SelectItem value="pending_review">En attente de revue</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-12 w-full sm:flex-1"
                onClick={() => setSelectedAction(null)}
              >
                Annuler
              </Button>
              <Button className="h-12 w-full sm:flex-1" onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Traitement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        )}

        {selectedAction?.eventHandle === "incident_reopened" && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Reouvrir l&apos;incident</p>
            <div className="space-y-2">
              <label className="text-sm">Motif de reouverture *</label>
              <Textarea
                value={reopenReason}
                onChange={(event) => setReopenReason(event.target.value)}
                placeholder="Motif..."
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-12 w-full sm:flex-1"
                onClick={() => setSelectedAction(null)}
              >
                Annuler
              </Button>
              <Button className="h-12 w-full sm:flex-1" onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Traitement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
