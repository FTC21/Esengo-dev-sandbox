"use client";

import { useState } from "react";
import { api } from "@/lib/trpc";

const ACTION_STYLES: Record<string, { label: string; color: string }> = {
  CREATE: { label: "Creation", color: "bg-green-100 text-green-800" },
  UPDATE: { label: "Modification", color: "bg-amber-100 text-amber-800" },
  SOFT_DELETE: { label: "Suppression", color: "bg-red-100 text-red-800" },
};

const TABLE_LABELS: Record<string, string> = {
  task: "Tache",
  incident: "Incident",
  lead: "Prospect",
  opportunity: "Opportunite",
  user: "Utilisateur",
  team: "Equipe",
  department: "Departement",
  organization: "Organisation",
  signal: "Signal",
  kpi_target: "Objectif KPI",
  notification: "Notification",
  operational_event: "Evenement operationnel",
  auth_event: "Authentification",
  permission_change: "Permission",
  remediation_action: "Remediation",
  target_change: "Changement d'objectif",
};

type ChangedValues = { before: unknown; after: unknown };

export function AuditViewer() {
  const [draftTableName, setDraftTableName] = useState<string>("");
  const [draftAction, setDraftAction] = useState<"" | "CREATE" | "UPDATE" | "SOFT_DELETE">("");
  const [tableName, setTableName] = useState<string>("");
  const [action, setAction] = useState<"" | "CREATE" | "UPDATE" | "SOFT_DELETE">("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const searchQuery = api.audit.search.useInfiniteQuery(
    {
      ...(tableName ? { tableName } : {}),
      ...(action ? { action } : {}),
      limit: 50,
    },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    },
  );

  const handleSearch = async () => {
    setTableName(draftTableName);
    setAction(draftAction);
    setExpandedId(null);
    await searchQuery.refetch();
  };

  const handleLoadMore = async () => {
    if (!searchQuery.hasNextPage) return;
    await searchQuery.fetchNextPage();
  };

  const entries = (searchQuery.data?.pages ?? [])
    .flatMap((page) => page.items)
    .map((item) => ({
      ...item,
      changedFields: (item.changedFields as Record<string, ChangedValues> | null) ?? null,
    }));

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-3">
        <select
          value={draftTableName}
          onChange={(e) => setDraftTableName(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Toutes les tables</option>
          {Object.entries(TABLE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={draftAction}
          onChange={(e) => setDraftAction(e.target.value as "" | "CREATE" | "UPDATE" | "SOFT_DELETE")}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Toutes les actions</option>
          <option value="CREATE">Creation</option>
          <option value="UPDATE">Modification</option>
          <option value="SOFT_DELETE">Suppression</option>
        </select>
        <button
          onClick={handleSearch}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
        >
          Rechercher
        </button>
      </div>

      <div className="space-y-2">
        {entries.map((entry) => {
          const style = ACTION_STYLES[entry.action] ?? ACTION_STYLES.UPDATE;
          const isExpanded = expandedId === entry.id;

          return (
            <div key={entry.id} className="rounded-lg border border-gray-200">
              <button
                onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${style.color}`}>
                    {style.label}
                  </span>
                  <span className="font-medium text-gray-800">
                    {TABLE_LABELS[entry.tableName] ?? entry.tableName}
                  </span>
                  <span className="text-xs text-gray-400">{entry.recordId}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <span>{entry.performedByUser?.name ?? "Systeme"}</span>
                  <span>{new Date(entry.timestamp).toLocaleString("fr-CI")}</span>
                  <span>{isExpanded ? "▲" : "▼"}</span>
                </div>
              </button>

              {isExpanded && entry.changedFields && (
                <div className="border-t border-gray-100 px-4 pb-3">
                  <table className="mt-2 w-full text-xs">
                    <thead>
                      <tr className="text-gray-500">
                        <th className="w-1/4 py-1 text-left">Champ</th>
                        <th className="w-5/12 py-1 text-left">Avant</th>
                        <th className="w-5/12 py-1 text-left">Apres</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(entry.changedFields).map(([field, values]) => (
                        <tr key={field} className="border-t border-gray-50">
                          <td className="py-1 font-medium text-gray-700">{field}</td>
                          <td className="py-1 text-red-600">{JSON.stringify(values.before) ?? "-"}</td>
                          <td className="py-1 text-green-600">{JSON.stringify(values.after) ?? "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {isExpanded && !entry.changedFields && (
                <div className="border-t border-gray-100 px-4 pb-3">
                  <p className="mt-2 text-xs text-gray-400">Aucune donnee de changement (creation)</p>
                </div>
              )}
            </div>
          );
        })}

        {entries.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-400">Aucune entree d'audit trouvee</p>
        )}
      </div>

      {searchQuery.hasNextPage && (
        <button
          onClick={handleLoadMore}
          className="mt-4 w-full py-2 text-center text-sm text-blue-600 hover:text-blue-800"
        >
          Charger plus
        </button>
      )}
    </div>
  );
}
