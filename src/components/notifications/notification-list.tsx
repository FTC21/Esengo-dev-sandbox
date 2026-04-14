"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/trpc";

type NotificationItem = {
  id: string;
  titleFr: string;
  bodyFr: string;
  severity: string;
  category: string;
  signalId: string | null;
  readAt: string | null;
  threadKey: string;
  createdAt: string;
};

const SEVERITY_STYLES: Record<string, { dot: string }> = {
  critical: { dot: "bg-red-500" },
  high: { dot: "bg-amber-500" },
  medium: { dot: "bg-yellow-500" },
  low: { dot: "bg-blue-400" },
};

const CATEGORY_LABELS: Record<string, string> = {
  signal: "Signal",
  infrastructure: "Infrastructure",
  governance: "Gouvernance",
  system: "Systeme",
};

const FILTER_OPTIONS = [
  { value: "all", label: "Tous" },
  { value: "signal", label: "Signaux" },
  { value: "infrastructure", label: "Infrastructure" },
  { value: "unread", label: "Non lus" },
] as const;

export function NotificationList({
  initialData,
}: {
  initialData: { items: NotificationItem[]; nextCursor: string | null };
}) {
  const [items, setItems] = useState(initialData.items);
  const [filter, setFilter] = useState<string>("all");
  const [nextCursor, setNextCursor] = useState(initialData.nextCursor);

  const queryParams = useMemo(() => {
    const params: {
      limit: number;
      category?: "signal" | "infrastructure" | "governance" | "system";
      unreadOnly?: boolean;
    } = { limit: 20 };

    if (filter === "unread") {
      params.unreadOnly = true;
    } else if (filter !== "all") {
      params.category = filter as "signal" | "infrastructure" | "governance" | "system";
    }

    return params;
  }, [filter]);

  const listQuery = api.notification.list.useQuery(queryParams, {
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
  const utils = api.useUtils();
  const markRead = api.notification.markRead.useMutation();
  const markAllRead = api.notification.markAllRead.useMutation();

  useEffect(() => {
    if (listQuery.data) {
      const mapped = listQuery.data.items.map((item) => ({
        ...item,
        readAt: item.readAt ? item.readAt.toISOString() : null,
        createdAt: item.createdAt.toISOString(),
      }));
      setItems(mapped);
      setNextCursor(listQuery.data.nextCursor);
    }
  }, [listQuery.data]);

  const handleMarkRead = (id: string) => {
    setItems((prev) =>
      prev.map((notif) =>
        notif.id === id ? { ...notif, readAt: new Date().toISOString() } : notif,
      ),
    );
    void markRead.mutateAsync({ id }).catch(() => undefined);
  };

  const handleMarkAllRead = async () => {
    await markAllRead.mutateAsync();
    setItems((prev) => prev.map((notif) => ({ ...notif, readAt: new Date().toISOString() })));
  };

  const handleLoadMore = async () => {
    if (!nextCursor) return;
    const more = await utils.notification.list.fetch({
      ...queryParams,
      cursor: nextCursor,
    });
    setItems((prev) => [
      ...prev,
      ...more.items.map((item) => ({
        ...item,
        readAt: item.readAt ? item.readAt.toISOString() : null,
        createdAt: item.createdAt.toISOString(),
      })),
    ]);
    setNextCursor(more.nextCursor);
  };

  const displayItems = filter === "unread" ? items.filter((notif) => !notif.readAt) : items;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                filter === option.value
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleMarkAllRead}
          className="text-xs text-blue-600 hover:text-blue-800"
        >
          Tout marquer comme lu
        </button>
      </div>

      <div className="space-y-2">
        {displayItems.map((notif) => {
          const style = SEVERITY_STYLES[notif.severity] ?? SEVERITY_STYLES.low;
          const isUnread = !notif.readAt;
          const href = notif.signalId ? `/manager/signals/${notif.signalId}` : "/notifications";

          return (
            <Link
              key={notif.id}
              href={href}
              onMouseDown={() => {
                if (isUnread) {
                  handleMarkRead(notif.id);
                }
              }}
              className={`block rounded-lg border px-4 py-3 transition-colors hover:bg-gray-100 ${
                isUnread
                  ? "border-l-4 border-l-blue-500 border-gray-200 bg-white shadow-sm"
                  : "border-gray-100 bg-gray-50"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-2 h-2 w-2 shrink-0 rounded-full ${style.dot} ${
                    isUnread ? "" : "opacity-40"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm ${
                      isUnread ? "font-semibold text-gray-900" : "font-normal text-gray-600"
                    }`}
                  >
                    {notif.titleFr}
                  </p>
                  <p
                    className={`mt-0.5 truncate text-xs ${
                      isUnread ? "text-gray-600" : "text-gray-400"
                    }`}
                  >
                    {notif.bodyFr}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs text-gray-400">
                      {CATEGORY_LABELS[notif.category] ?? notif.category}
                    </span>
                    <span className="text-xs text-gray-400">·</span>
                    <span className="text-xs text-gray-400">
                      {formatRelativeTime(notif.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}

        {displayItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-400">Aucune notification</p>
        ) : null}
      </div>

      {nextCursor ? (
        <button
          type="button"
          onClick={() => void handleLoadMore()}
          className="mt-4 w-full py-2 text-center text-sm text-blue-600 hover:text-blue-800"
        >
          Charger plus
        </button>
      ) : null}
    </div>
  );
}

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "a l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `il y a ${days}j`;
  return new Date(dateStr).toLocaleDateString("fr-CI", {
    day: "2-digit",
    month: "short",
  });
}
