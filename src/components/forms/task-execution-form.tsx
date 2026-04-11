"use client";

import { useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  taskId: string;
  taskStatus: string;
  onSuccess?: () => void;
};

type ActionDef = {
  action: string;
  label: string;
  eventHandle: string;
  hasPayload: boolean;
};

const TASK_ACTION_MAP: Record<string, ActionDef[]> = {
  created: [{ action: "started", label: "Démarrer", eventHandle: "task_started", hasPayload: false }],
  active: [
    { action: "paused", label: "Mettre en pause", eventHandle: "task_paused", hasPayload: true },
    { action: "blocked", label: "Bloquer", eventHandle: "task_blocked", hasPayload: true },
    { action: "completed", label: "Terminer", eventHandle: "task_completed", hasPayload: true },
  ],
  paused: [{ action: "resumed", label: "Reprendre", eventHandle: "task_resumed", hasPayload: false }],
  blocked: [{ action: "resumed", label: "Débloquer", eventHandle: "task_resumed", hasPayload: false }],
  completed: [],
  reopened: [{ action: "started", label: "Démarrer", eventHandle: "task_started", hasPayload: false }],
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

export function TaskExecutionForm({ taskId, taskStatus, onSuccess }: Props) {
  const [selectedAction, setSelectedAction] = useState<ActionDef | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [pauseReason, setPauseReason] = useState("");
  const [pauseNotes, setPauseNotes] = useState("");
  const [blockedReason, setBlockedReason] = useState("");
  const [blockedNotes, setBlockedNotes] = useState("");
  const [actualTimeMinutes, setActualTimeMinutes] = useState<number | undefined>(undefined);
  const [qualityRating, setQualityRating] = useState<number | undefined>(undefined);
  const [completionNotes, setCompletionNotes] = useState("");

  const availableActions = TASK_ACTION_MAP[taskStatus] ?? [];

  function handleSuccess() {
    setFeedback({ type: "success", message: "Action effectuée ✓" });
    setSelectedAction(null);
    onSuccess?.();
  }

  function handleError(error: unknown) {
    setFeedback({ type: "error", message: getErrorMessage(error) });
  }

  const submitStarted = api.capture.submitTaskStarted.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitPaused = api.capture.submitTaskPaused.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitResumed = api.capture.submitTaskResumed.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitBlocked = api.capture.submitTaskBlocked.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });
  const submitCompleted = api.capture.submitTaskCompleted.useMutation({
    onSuccess: handleSuccess,
    onError: handleError,
  });

  const isPending =
    submitStarted.isPending ||
    submitPaused.isPending ||
    submitResumed.isPending ||
    submitBlocked.isPending ||
    submitCompleted.isPending;

  function buildBasePayload() {
    return {
      entityId: taskId,
      eventTimestamp: new Date().toISOString(),
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
    };
  }

  function handleActionClick(actionDef: ActionDef) {
    setFeedback(null);

    if (!actionDef.hasPayload) {
      const base = buildBasePayload();

      if (actionDef.eventHandle === "task_started") {
        submitStarted.mutate(base);
      } else if (actionDef.eventHandle === "task_resumed") {
        submitResumed.mutate({
          ...base,
          payload: {
            resumedFromState: taskStatus as "paused" | "blocked",
          },
        });
      }
      return;
    }

    setSelectedAction(actionDef);
  }

  function handleConfirm() {
    if (!selectedAction) {
      return;
    }

    const base = buildBasePayload();

    if (selectedAction.eventHandle === "task_paused") {
      if (!pauseReason.trim()) {
        setFeedback({ type: "error", message: "La raison de pause est requise." });
        return;
      }

      submitPaused.mutate({
        ...base,
        payload: {
          pauseReasonCategory: pauseReason,
          pauseNotes: pauseNotes || undefined,
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "task_blocked") {
      if (!blockedReason.trim()) {
        setFeedback({ type: "error", message: "La raison de blocage est requise." });
        return;
      }

      submitBlocked.mutate({
        ...base,
        payload: {
          blockedReasonCategory: blockedReason,
          blockedNotes: blockedNotes || undefined,
        },
      });
      return;
    }

    if (selectedAction.eventHandle === "task_completed") {
      submitCompleted.mutate({
        ...base,
        payload: {
          actualTimeMinutes: actualTimeMinutes || undefined,
          qualityRatingScore: qualityRating || undefined,
          completionNotes: completionNotes || undefined,
        },
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Exécution de la tâche</CardTitle>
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
          <p className="text-sm text-muted-foreground">Aucune action disponible pour ce statut.</p>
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

        {selectedAction?.eventHandle === "task_paused" && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Mettre en pause</p>
            <div className="space-y-2">
              <label className="text-sm">Raison de la pause *</label>
              <Input
                className="h-12 w-full"
                value={pauseReason}
                onChange={(event) => setPauseReason(event.target.value)}
                placeholder="Raison..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Notes (optionnel)</label>
              <Textarea
                value={pauseNotes}
                onChange={(event) => setPauseNotes(event.target.value)}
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

        {selectedAction?.eventHandle === "task_blocked" && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Bloquer la tâche</p>
            <div className="space-y-2">
              <label className="text-sm">Raison du blocage *</label>
              <Input
                className="h-12 w-full"
                value={blockedReason}
                onChange={(event) => setBlockedReason(event.target.value)}
                placeholder="Raison..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Notes (optionnel)</label>
              <Textarea
                value={blockedNotes}
                onChange={(event) => setBlockedNotes(event.target.value)}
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

        {selectedAction?.eventHandle === "task_completed" && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Terminer la tâche</p>
            <div className="space-y-2">
              <label className="text-sm">Temps réel (minutes)</label>
              <Input
                className="h-12 w-full"
                type="number"
                value={actualTimeMinutes ?? ""}
                onChange={(event) =>
                  setActualTimeMinutes(event.target.value === "" ? undefined : Number(event.target.value))
                }
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Note qualité (1-5)</label>
              <Select
                onValueChange={(value) => setQualityRating(Number(value))}
                value={qualityRating?.toString() ?? ""}
              >
                <SelectTrigger className="h-12 w-full">
                  <SelectValue placeholder="Évaluation..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 - Insuffisant</SelectItem>
                  <SelectItem value="2">2 - Passable</SelectItem>
                  <SelectItem value="3">3 - Correct</SelectItem>
                  <SelectItem value="4">4 - Bon</SelectItem>
                  <SelectItem value="5">5 - Excellent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm">Notes de complétion</label>
              <Textarea
                value={completionNotes}
                onChange={(event) => setCompletionNotes(event.target.value)}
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
      </CardContent>
    </Card>
  );
}
