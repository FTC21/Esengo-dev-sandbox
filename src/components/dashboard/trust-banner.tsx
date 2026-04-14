"use client";

interface TrustBannerProps {
  trustState: "green" | "amber" | "red";
  ageMinutes: number;
  systemSignalCount: number;
}

const TRUST_STYLES = {
  green: null,
  amber: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-700",
    message: "Confiance réduite - vérification en cours",
  },
  red: {
    bg: "bg-red-50",
    border: "border-red-200",
    text: "text-red-700",
    message: "Données non fiables - vérification recommandée",
  },
} as const;

export function TrustBanner({ trustState, ageMinutes, systemSignalCount }: TrustBannerProps) {
  const style = TRUST_STYLES[trustState];
  if (!style) return null;

  return (
    <div className={`mb-4 rounded-lg border px-4 py-3 text-sm ${style.bg} ${style.border} ${style.text}`}>
      <p className="font-medium">{style.message}</p>
      <p className="mt-1 text-xs opacity-75">
        Dernière mise à jour il y a {ageMinutes} min
        {systemSignalCount > 0 && ` · ${systemSignalCount} alerte(s) système`}
      </p>
    </div>
  );
}
