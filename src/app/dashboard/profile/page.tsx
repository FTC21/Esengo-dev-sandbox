"use client";

import { useEffect, useState } from "react";
import {
  getQueue,
  clearFailedEntries,
  removeFromQueue,
  MAX_RETRIES,
  type QueuedMutation,
} from "@/lib/retry-queue";
import { useConnectivityStatus } from "@/lib/connectivity";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ProfilePage() {
  const { state: connectivity } = useConnectivityStatus();
  const [queue, setQueue] = useState<QueuedMutation[]>([]);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    const refresh = () => setQueue(getQueue());
    refresh();
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, []);

  const pendingCount = queue.filter((e) => e.status !== "failed").length;
  const failedCount = queue.filter((e) => e.status === "failed").length;

  function handleClearFailed() {
    clearFailedEntries();
    setQueue(getQueue());
    setConfirmClearOpen(false);
  }

  function handleDiscardEntry(id: string) {
    removeFromQueue(id);
    setQueue(getQueue());
  }

  const connectivityBadge = {
    connecting: { label: "(Connexion)", className: "bg-slate-200 text-slate-800" },
    online: { label: "En ligne", className: "bg-green-100 text-green-800" },
    degraded: { label: "Connexion instable", className: "bg-amber-100 text-amber-800" },
    offline: { label: "Hors ligne", className: "bg-red-100 text-red-800" },
    reconnecting: { label: "Reconnexion...", className: "bg-blue-100 text-blue-800" },
    connected: { label: "Connecté", className: "bg-green-100 text-green-800" },
  }[connectivity];

  function formatProcedure(path: string): string {
    const map: Record<string, string> = {
      "capture.submitTaskCreated": "Tâche créée",
      "capture.submitTaskStarted": "Tâche démarrée",
      "capture.submitTaskCompleted": "Tâche terminée",
      "capture.submitTaskPaused": "Tâche mise en pause",
      "capture.submitTaskResumed": "Tâche reprise",
      "capture.submitTaskBlocked": "Tâche bloquée",
      "capture.submitTaskUpdated": "Tâche mise à jour",
      "capture.submitTaskReopened": "Tâche réouverte",
      "capture.submitIncidentReported": "Incident signalé",
      "capture.submitIncidentInvestigationStarted": "Enquête démarrée",
      "capture.submitIncidentBlocked": "Incident bloqué",
      "capture.submitIncidentResolved": "Incident résolu",
      "capture.submitIncidentClosed": "Incident clôturé",
      "capture.submitIncidentReopened": "Incident réouvert",
      "capture.submitLeadCreated": "Prospect créé",
      "capture.submitLeadQualified": "Prospect qualifié",
      "capture.submitLeadDisqualified": "Prospect disqualifié",
      "capture.submitOpportunityEvaluationStarted": "Évaluation opportunité",
      "capture.submitOpportunityProposalSubmitted": "Proposition soumise",
      "capture.submitOpportunityNegotiationStarted": "Négociation démarrée",
      "capture.submitOpportunityClosedWon": "Opportunité gagnée",
      "capture.submitOpportunityClosedLost": "Opportunité perdue",
      "capture.submitClientInteraction": "Interaction client",
      "capture.submitAssetUsage": "Utilisation d'actif",
      "capture.submitProjectUpdate": "Mise à jour projet",
      "capture.submitAttendanceCheckIn": "Pointage arrivée",
      "capture.submitAttendanceCheckOut": "Pointage départ",
    };
    return map[path] ?? path;
  }

  function formatDate(iso: string): string {
    return new Date(iso).toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Mon profil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Connectivité:</span>
            <Badge className={connectivityBadge.className}>{connectivityBadge.label}</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">File de synchronisation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">En attente:</span>
              <Badge variant="secondary">{pendingCount}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">En échec:</span>
              <Badge variant={failedCount > 0 ? "destructive" : "secondary"}>{failedCount}</Badge>
            </div>
          </div>

          {queue.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {"Aucun élément en file d'attente."}
            </p>
          ) : (
            <div className="space-y-2">
              {queue.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{formatProcedure(entry.procedurePath)}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(entry.firstAttemptAt)} • Tentative {entry.attemptCount}/{MAX_RETRIES}
                    </p>
                    {entry.lastError && <p className="text-xs text-red-600">{entry.lastError}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {entry.status === "pending" && (
                      <Badge className="bg-amber-100 text-amber-800">⏳ En attente</Badge>
                    )}
                    {entry.status === "retrying" && (
                      <Badge className="bg-blue-100 text-blue-800">🔄 En cours</Badge>
                    )}
                    {entry.status === "failed" && (
                      <>
                        <Badge variant="destructive">❌ Échoué</Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8"
                          onClick={() => handleDiscardEntry(entry.id)}
                        >
                          Supprimer
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {failedCount > 0 && (
            <Button
              variant="destructive"
              className="h-12 w-full"
              onClick={() => setConfirmClearOpen(true)}
            >
              Supprimer tous les éléments en échec ({failedCount})
            </Button>
          )}
        </CardContent>
      </Card>

      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Vous êtes sur le point de supprimer {failedCount} élément(s) en échec. Ces soumissions seront
            définitivement perdues.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="h-12 w-full sm:w-auto"
              onClick={() => setConfirmClearOpen(false)}
            >
              Annuler
            </Button>
            <Button variant="destructive" className="h-12 w-full sm:w-auto" onClick={handleClearFailed}>
              Supprimer définitivement
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
