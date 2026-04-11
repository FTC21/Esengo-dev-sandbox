"use client";

import { useEffect, useState } from "react";
import { useConnectivityStatus } from "@/lib/connectivity";
import { getPendingCount, isQueueFull } from "@/lib/retry-queue";

export function ConnectivityBanner() {
  const { state } = useConnectivityStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [queueFull, setQueueFull] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setPendingCount(getPendingCount());
      setQueueFull(isQueueFull());
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  if (queueFull) {
    return (
      <div className="fixed top-0 left-0 right-0 z-[60] bg-red-700 px-4 py-3 text-center text-sm font-medium text-white">
        ⛔ File d&apos;attente saturée — veuillez résoudre les éléments en échec ou attendre la synchronisation.
      </div>
    );
  }

  if (state === "offline") {
    return (
      <div className="fixed top-0 left-0 right-0 z-[60] bg-red-600 px-4 py-2 text-center text-sm font-medium text-white">
        🔴 Hors ligne
        {pendingCount > 0 && <span className="ml-2">• {pendingCount} en attente</span>}
      </div>
    );
  }

  if (state === "reconnecting") {
    return (
      <div className="fixed top-0 left-0 right-0 z-[60] bg-blue-500 px-4 py-2 text-center text-sm font-medium text-white">
        🔄 Reconnexion en cours...
      </div>
    );
  }

  if (state === "connected") {
    return (
      <div className="fixed top-0 left-0 right-0 z-[60] bg-green-600 px-4 py-2 text-center text-sm font-medium text-white">
        ✅ Connecté
      </div>
    );
  }

  if (state === "degraded") {
    return (
      <div className="fixed top-2 right-2 z-[60] flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
        ⚠️ Instable
        {pendingCount > 0 && <span className="opacity-90">• {pendingCount}</span>}
      </div>
    );
  }

  if (state === "connecting") {
    return (
      <div
        className="fixed top-0 left-0 right-0 z-[60] bg-slate-600 px-4 py-2 text-center text-sm font-medium text-white"
        aria-live="polite"
        aria-label="Connexion en cours"
      >
        <span className="text-white/95">(Connexion)</span>
      </div>
    );
  }

  return null;
}
