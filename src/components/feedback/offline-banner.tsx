"use client";

import { useConnectivity } from "@/hooks/use-connectivity";

const BANNER_CONFIG: Record<
  string,
  { bg: string; text: string; message: string } | null
> = {
  online: null,
  degraded: {
    bg: "bg-amber-500",
    text: "text-white",
    message: "⚠️ Connexion instable",
  },
  offline: {
    bg: "bg-red-600",
    text: "text-white",
    message: "🔴 Hors ligne - les soumissions seront mises en attente",
  },
  reconnecting: {
    bg: "bg-blue-500",
    text: "text-white",
    message: "🔄 Reconnexion en cours...",
  },
};

/** Sticky connectivity banner (§3.5.6). */
export function OfflineBanner() {
  const connectivity = useConnectivity();
  const config = BANNER_CONFIG[connectivity];

  if (!config) return null;

  return (
    <div
      className={`sticky top-14 z-30 px-4 py-2 text-center text-sm font-medium ${config.bg} ${config.text}`}
    >
      {config.message}
    </div>
  );
}
