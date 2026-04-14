"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/trpc";
import { CorrectionDetailModal } from "@/components/corrections/correction-detail-modal";

const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  flagged: { label: "Signale", color: "bg-yellow-100 text-yellow-800" },
  approved: { label: "Approuve", color: "bg-green-100 text-green-800" },
  verified: { label: "Verifie", color: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "Rejete", color: "bg-red-100 text-red-800" },
};

type StatusFilter = "" | "flagged" | "approved" | "verified" | "rejected";

export function CorrectionDashboard() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [entityFilter, setEntityFilter] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const utils = api.useUtils();
  const { data: statsData } = api.corrections.stats.useQuery();
  const listQuery = api.corrections.list.useQuery({
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(entityFilter ? { entityType: entityFilter } : {}),
    limit: 50,
  });

  const rejectMutation = api.corrections.reject.useMutation({
    onSuccess: async () => {
      await utils.corrections.list.invalidate();
      await utils.corrections.stats.invalidate();
    },
  });

  const queue = useMemo(() => listQuery.data?.items ?? [], [listQuery.data?.items]);

  return (
    <div className="space-y-6">
      {statsData ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3">
            <div className="text-xs text-yellow-600">En attente</div>
            <div className="text-2xl font-bold text-yellow-800">{statsData.pending}</div>
          </div>
          <div className="rounded-lg border border-green-200 bg-green-50 p-3">
            <div className="text-xs text-green-600">Corriges cette semaine</div>
            <div className="text-2xl font-bold text-green-800">{statsData.correctedThisWeek}</div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="text-xs text-gray-600">Regle principale</div>
            <div className="text-sm font-medium text-gray-800">{statsData.topRules[0]?.labelFr ?? "-"}</div>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Tous les statuts</option>
          {Object.entries(STATUS_STYLES).map(([key, value]) => (
            <option key={key} value={key}>
              {value.label}
            </option>
          ))}
        </select>
        <select
          value={entityFilter}
          onChange={(event) => setEntityFilter(event.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Toutes les entites</option>
          <option value="task">Tache</option>
          <option value="incident">Incident</option>
          <option value="lead">Prospect</option>
          <option value="opportunity">Opportunite</option>
          <option value="operationalEvent">Evenement</option>
          <option value="kpiTarget">KPI target</option>
        </select>
      </div>

      <div className="space-y-2">
        {queue.map((request) => {
          const style = STATUS_STYLES[request.status] ?? STATUS_STYLES.flagged;

          return (
            <div key={request.id} className="rounded-lg border border-gray-200 p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${style.color}`}>{style.label}</span>
                  <span className="text-sm font-medium text-gray-800">
                    {request.entityType} - {request.recordId.slice(0, 8)}...
                  </span>
                </div>
                <span className="text-xs text-gray-400">{new Date(request.flaggedAt).toLocaleString("fr-CI")}</span>
              </div>

              <div className="mb-2 text-xs text-gray-500">
                Regle: {request.errorRuleHandle ?? "non classee"} | Source: {request.detectedBy}
              </div>

              {request.status === "flagged" ? (
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => {
                      setSelectedRequestId(request.id);
                      setShowDetailModal(true);
                    }}
                    className="rounded bg-green-600 px-3 py-1 text-xs text-white"
                  >
                    Approuver
                  </button>
                  <button
                    onClick={async () => {
                      await rejectMutation.mutateAsync({
                        requestId: request.id,
                        rejectionReason: "Rejete par le gestionnaire.",
                      });
                    }}
                    className="rounded bg-red-600 px-3 py-1 text-xs text-white"
                  >
                    Rejeter
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}

        {queue.length === 0 ? <p className="py-8 text-center text-sm text-gray-400">Aucune correction en attente</p> : null}
      </div>

      {showDetailModal && selectedRequestId ? (
        <CorrectionDetailModal
          requestId={selectedRequestId}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedRequestId(null);
          }}
          onComplete={() => {
            setShowDetailModal(false);
            setSelectedRequestId(null);
          }}
        />
      ) : null}
    </div>
  );
}
