import Link from "next/link";
import {
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Settings,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  destructiveRowInteractive,
  focusRing,
  pageFont,
  pressMotion,
  rowInteractive,
} from "./_components/styles";

const ICON_SHORTCUTS = [
  {
    label: "Performance",
    href: "/sandbox/agent-performance",
    icon: BarChart3,
  },
  {
    label: "Notifications",
    href: "/sandbox/mobile-profile/notifications",
    icon: Bell,
  },
  {
    label: "Paramètres",
    href: "/sandbox/mobile-profile/parametres",
    icon: Settings,
  },
  {
    label: "Aide",
    href: "/sandbox/mobile-profile/aide",
    icon: HelpCircle,
  },
] as const;

const DRILL_DOWN_ROWS = [
  {
    label: "Compte et sécurité",
    href: "/sandbox/mobile-profile/compte",
  },
  {
    label: "Langue et région",
    href: "/sandbox/mobile-profile/langue",
    value: "Français",
  },
  {
    label: "Mon rôle et accès",
    href: "/sandbox/mobile-profile/role",
  },
] as const;

export default function MobileProfileHubPage() {
  return (
    <div
      className="min-h-screen bg-[#faf8ff] pb-10 text-sm text-[#434655]"
      style={pageFont}
    >
      <div className="mx-auto w-full max-w-[430px] px-4 pt-4">
        {/* Top bar */}
        <header className="mb-6 flex items-center justify-between">
          <Link
            href="/sandbox"
            className={cn(
              "inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-[#004ac6]",
              pressMotion,
              focusRing,
              "rounded-lg px-1 hover:bg-[#f2f3ff]",
            )}
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            Retour
          </Link>
          <button
            type="button"
            aria-label="Fermer"
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full text-[#434655]",
              pressMotion,
              focusRing,
              "hover:bg-[#f2f3ff]",
            )}
          >
            <X className="h-5 w-5" strokeWidth={1.5} aria-hidden />
          </button>
        </header>

        {/* Identity header */}
        <section className="flex flex-col items-center text-center">
          <div
            className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#eaedff] text-2xl font-bold text-[#004ac6]"
            aria-hidden
          >
            AT
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#131b2e]">
            Aminata Traoré
          </h1>
          <p className="mt-1 text-sm text-[#434655]">
            Négociatrice · Équipe Ventes · Abidjan
          </p>
          <p className="mt-2 text-xs text-[#434655]">
            aminata.traore@agence.ci · +225 07 00 00 00 00
          </p>
          <button
            type="button"
            className={cn(
              "mt-4 rounded-full border border-[#E2E8F0] px-5 py-2.5 text-sm font-medium text-[#131b2e]",
              pressMotion,
              focusRing,
              "hover:border-[#004ac6] hover:text-[#004ac6]",
            )}
          >
            Modifier le profil
          </button>
        </section>

        {/* Icon shortcuts */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          <div className="grid grid-cols-4">
            {ICON_SHORTCUTS.map((item, index) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex min-h-[72px] flex-col items-center justify-center gap-1.5 py-3",
                    rowInteractive,
                    focusRing,
                    index > 0 && "border-l border-[#E2E8F0]",
                  )}
                >
                  <Icon
                    className="h-6 w-6 text-[#131b2e]"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  <span className="text-xs text-[#434655]">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Drill-down list */}
        <section className="mt-6">
          <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
            <ul>
              {DRILL_DOWN_ROWS.map((row, index) => (
                <li key={row.href}>
                  <Link
                    href={row.href}
                    className={cn(
                      "flex min-h-[52px] items-center gap-3 px-4",
                      rowInteractive,
                      focusRing,
                      index < DRILL_DOWN_ROWS.length - 1 &&
                        "border-b border-[#E2E8F0]",
                    )}
                  >
                    <span className="min-w-0 flex-1 text-sm font-medium text-[#131b2e]">
                      {row.label}
                    </span>
                    {"value" in row && row.value ? (
                      <span className="shrink-0 text-sm text-[#434655]">
                        {row.value}
                      </span>
                    ) : null}
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[#434655]"
                      strokeWidth={1.5}
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Sign out */}
        <section className="mt-6">
          <button
            type="button"
            className={cn(
              "flex min-h-[52px] w-full items-center rounded-2xl border border-[#E2E8F0] bg-white px-4 text-left text-sm font-medium text-[#dc2626]",
              destructiveRowInteractive,
              focusRing,
            )}
          >
            Se déconnecter
          </button>
        </section>
      </div>
    </div>
  );
}
