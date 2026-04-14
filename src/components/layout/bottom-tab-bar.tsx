"use client";

import { useEffect, useState } from "react";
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
import { NotificationBadge } from "@/components/layout/notification-badge";
import { getPendingCount } from "@/lib/retry-queue";

type TabItem =
  | { isCapture: true }
  | {
      isCapture?: false;
      route: string;
      label: string;
      icon: LucideIcon;
    };

function getTabs(portal: "dashboard" | "agent"): TabItem[] {
  if (portal === "agent") {
    return [
      { route: "/agent/dashboard", label: "Accueil", icon: Home },
      { route: "/agent/tasks", label: "Taches", icon: CheckSquare },
      { isCapture: true },
      { route: "/agent/notifications", label: "Alertes", icon: Bell },
      { route: "/agent/profile", label: "Profil", icon: User },
    ];
  }

  return [
    { route: "/dashboard", label: "Accueil", icon: Home },
    { route: "/dashboard/tasks", label: "Taches", icon: CheckSquare },
    { isCapture: true },
    { route: "/dashboard/alerts", label: "Alertes", icon: Bell },
    { route: "/dashboard/profile", label: "Profil", icon: User },
  ];
}

function normalizePath(pathname: string, portal: "dashboard" | "agent"): string {
  const basePath = portal === "agent" ? "/agent/dashboard" : "/dashboard";
  return pathname.replace(/\/$/, "") || basePath;
}

interface BottomTabBarProps {
  portal?: "dashboard" | "agent";
  withSpacer?: boolean;
}

export function BottomTabBar({
  portal = "dashboard",
  withSpacer = false,
}: BottomTabBarProps) {
  const pathname = usePathname() ?? (portal === "agent" ? "/agent/dashboard" : "/dashboard");
  const tabs = getTabs(portal);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const normalizedPath = normalizePath(pathname, portal);
  const [isCaptureOpen, setIsCaptureOpen] = useState(false);
  const [pendingSync, setPendingSync] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPendingSync(getPendingCount());
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    const initialHeight = viewport?.height ?? window.innerHeight;

    function handleResize() {
      const currentHeight = viewport?.height ?? window.innerHeight;
      setIsKeyboardOpen(initialHeight - currentHeight > 150);
    }

    viewport?.addEventListener("resize", handleResize);
    return () => viewport?.removeEventListener("resize", handleResize);
  }, []);

  if (isKeyboardOpen) {
    return null;
  }

  return (
    <>
      <CaptureActionSheet
        open={isCaptureOpen}
        onOpenChange={setIsCaptureOpen}
        portal={portal}
      />

      <nav
        className="fixed right-0 bottom-0 left-0 z-50 border-t border-border bg-background md:hidden"
        aria-label="Navigation principale"
      >
        <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2 pb-[env(safe-area-inset-bottom)]">
          {tabs.map((tab) => {
            if ("isCapture" in tab && tab.isCapture) {
              return (
                <button
                  key="capture"
                  type="button"
                  onClick={() => setIsCaptureOpen(true)}
                  className="-mt-4 flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full bg-primary text-primary-foreground shadow-lg"
                  aria-label="Enregistrer une activité"
                >
                  <Plus className="h-6 w-6" />
                </button>
              );
            }

            const { route, label, icon: Icon } = tab;
            const isActive =
              route === "/dashboard" || route === "/agent/dashboard"
                ? normalizedPath === route
                : normalizedPath === route || normalizedPath.startsWith(`${route}/`);

            return (
              <Link
                key={route}
                href={route}
                className={`flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-0.5 px-2 py-1 text-xs ${
                  isActive
                    ? "font-medium text-primary"
                    : "text-muted-foreground"
                }`}
              >
                {route.endsWith("/profile") ? (
                  <div className="relative">
                    <Icon className="h-5 w-5" aria-hidden />
                    {pendingSync > 0 && (
                      <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                        {pendingSync}
                      </span>
                    )}
                  </div>
                ) : route.includes("/notifications") ? (
                  <div className="relative">
                    <Icon className="h-5 w-5" aria-hidden />
                    <NotificationBadge />
                  </div>
                ) : (
                  <Icon className="h-5 w-5" aria-hidden />
                )}
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      {withSpacer ? <div className="h-16 md:hidden" /> : null}
    </>
  );
}
