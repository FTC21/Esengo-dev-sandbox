"use client";

import { useEffect, useState } from "react";

const staleThresholdMs = 15 * 60 * 1000;

export function FreshnessBadge({ lastRefreshedAt }: { lastRefreshedAt: string | null }) {
  const [minutesAgo, setMinutesAgo] = useState<number | null>(null);
  const [isStale, setIsStale] = useState(false);

  useEffect(() => {
    if (!lastRefreshedAt) return;
    const refreshedAt = lastRefreshedAt;

    function update() {
      const diff = Date.now() - new Date(refreshedAt).getTime();
      setMinutesAgo(Math.round(diff / 60_000));
      setIsStale(diff > staleThresholdMs);
    }

    update();
    const intervalId = setInterval(update, 30_000);
    return () => clearInterval(intervalId);
  }, [lastRefreshedAt]);

  if (minutesAgo === null) {
    return <p className="mt-1 text-xs text-gray-400">Donnees non disponibles</p>;
  }

  return (
    <p className={`mt-1 text-xs ${isStale ? "text-amber-600" : "text-gray-400"}`}>
      {isStale ? "⚠ " : ""}Derniere mise a jour il y a {minutesAgo} min
    </p>
  );
}
