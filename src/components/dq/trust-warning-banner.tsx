"use client";

/** Non-dismissible trust banner when DTI < 60% (§7.3.2). */
export function TrustWarningBanner({ dti }: { dti: number }) {
  if (dti >= 60) return null;

  const isCritical = dti < 40;

  return (
    <div
      className={`border-b px-4 py-3 text-center text-sm font-medium ${
        isCritical
          ? "border-red-200 bg-red-100 text-red-800"
          : "border-orange-200 bg-orange-100 text-orange-800"
      }`}
      role="alert"
    >
      Indice de confiance des donnees: {dti.toFixed(1)}% - Certains indicateurs peuvent ne pas
      refleter la realite operationnelle.
    </div>
  );
}
