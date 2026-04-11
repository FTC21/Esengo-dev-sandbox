"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CheckSquare,
  Home,
  Plus,
  User,
  type LucideIcon,
} from "lucide-react";
import { CaptureActionSheet } from "@/components/layout/capture-action-sheet";

type TabItem =
  | { isCapture: true }
  | {
      isCapture?: false;
      route: string;
      label: string;
      icon: LucideIcon;
    };

const tabs: TabItem[] = [
  { route: "/dashboard", label: "Accueil", icon: Home },
  { route: "/dashboard/tasks", label: "Tâches", icon: CheckSquare },
  { isCapture: true },
  { route: "/dashboard/alerts", label: "Alertes", icon: Bell },
  { route: "/dashboard/profile", label: "Profil", icon: User },
];

function normalizePath(pathname: string): string {
  return pathname.replace(/\/$/, "") || "/dashboard";
}

export function BottomTabBar() {
  const pathname = usePathname() ?? "/dashboard";
  const normalizedPath = normalizePath(pathname);
  const [isCaptureOpen, setIsCaptureOpen] = useState(false);

  return (
    <>
      <CaptureActionSheet open={isCaptureOpen} onOpenChange={setIsCaptureOpen} />

      <nav
        className="fixed right-0 bottom-0 left-0 z-50 border-t border-border bg-background md:hidden"
        aria-label="Navigation principale"
      >
        <div className="flex h-16 items-center justify-around px-2">
          {tabs.map((tab) => {
            if ("isCapture" in tab && tab.isCapture) {
              return (
                <button
                  key="capture"
                  type="button"
                  onClick={() => setIsCaptureOpen(true)}
                  className="-mt-4 flex flex-col items-center justify-center gap-0.5 rounded-full bg-primary p-3 text-primary-foreground shadow-lg"
                  aria-label="Enregistrer une activité"
                >
                  <Plus className="h-6 w-6" />
                </button>
              );
            }

            const { route, label, icon: Icon } = tab;
            const isActive =
              route === "/dashboard"
                ? normalizedPath === "/dashboard"
                : normalizedPath === route ||
                  normalizedPath.startsWith(`${route}/`);

            return (
              <Link
                key={route}
                href={route}
                className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-xs ${
                  isActive
                    ? "font-medium text-primary"
                    : "text-muted-foreground"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
