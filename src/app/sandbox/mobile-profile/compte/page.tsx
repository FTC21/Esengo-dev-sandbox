import { cn } from "@/lib/utils";
import {
  destructiveRowInteractive,
  focusRing,
  rowInteractive,
} from "../_components/styles";
import { MobileSubPage } from "../_components/mobile-sub-page";

const COMPTE_ROWS = [
  { label: "Changer le mot de passe", value: undefined, destructive: false },
  { label: "Sessions actives", value: "2 appareils", destructive: false },
  {
    label: "Dernière connexion",
    value: "Aujourd'hui, 08:42",
    destructive: false,
  },
] as const;

export default function ComptePage() {
  return (
    <MobileSubPage title="Compte et sécurité">
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <ul>
          {COMPTE_ROWS.map((row, index) => (
            <li key={row.label}>
              <button
                type="button"
                className={cn(
                  "flex min-h-[52px] w-full items-center justify-between gap-3 px-4 text-left",
                  rowInteractive,
                  focusRing,
                  index < COMPTE_ROWS.length && "border-b border-[#E2E8F0]",
                )}
              >
                <span className="text-sm font-medium text-[#131b2e]">
                  {row.label}
                </span>
                {row.value ? (
                  <span className="shrink-0 text-sm text-[#434655]">
                    {row.value}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={cn(
                "flex min-h-[52px] w-full items-center px-4 text-left text-sm font-medium text-[#dc2626]",
                destructiveRowInteractive,
                focusRing,
              )}
            >
              Se déconnecter de tous les appareils
            </button>
          </li>
        </ul>
      </div>
    </MobileSubPage>
  );
}
