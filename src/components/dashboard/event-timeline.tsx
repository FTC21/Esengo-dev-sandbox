"use client";

import { useState } from "react";

interface TimelineEvent {
  id: string;
  eventHandle: string;
  createdAt: string | Date;
  createdByUserId: string | null;
  payload: unknown;
}

const EVENT_LABELS: Record<string, string> = {
  task_created: "Tâche créée",
  task_updated: "Tâche mise à jour",
  task_started: "Tâche démarrée",
  task_completed: "Tâche terminée",
  incident_reported: "Incident déclaré",
  incident_resolved: "Incident résolu",
  lead_created: "Prospect créé",
  lead_qualified: "Prospect qualifié",
  opportunity_evaluation_started: "Évaluation opportunité démarrée",
  opportunity_closed_won: "Opportunité gagnée",
};

export function EventTimeline({ events }: { events: TimelineEvent[] }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? events : events.slice(0, 5);

  if (events.length === 0) {
    return <p className="py-4 text-sm text-gray-400">Aucun événement enregistré</p>;
  }

  return (
    <div className="mt-4">
      <h3 className="mb-3 text-sm font-medium text-gray-700">Historique des événements</h3>
      <div className="space-y-3">
        {visible.map((event) => {
          const label = EVENT_LABELS[event.eventHandle] ?? event.eventHandle;
          const date = new Date(event.createdAt);
          const timeStr = date.toLocaleDateString("fr-CI", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          });

          return (
            <div key={event.id} className="flex items-start gap-3">
              <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-400" />
              <div>
                <p className="text-sm text-gray-800">{label}</p>
                <p className="text-xs text-gray-400">{timeStr}</p>
              </div>
            </div>
          );
        })}
      </div>
      {events.length > 5 && (
        <button onClick={() => setShowAll(!showAll)} className="mt-3 text-xs text-blue-600 hover:text-blue-800">
          {showAll ? "Réduire" : `Voir les ${events.length} événements`}
        </button>
      )}
    </div>
  );
}
