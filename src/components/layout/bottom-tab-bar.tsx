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
import { cn } from "@/lib/utils";

type TabItem =
  | { isCapture: true; label: string }
  | {
      isCapture?: false;
      route: string;
      label: string;
      icon: LucideIcon;
    };

type Portal = "dashboard" | "agent" | "sandbox";

function getTabs(portal: Portal): TabItem[] {
  const homeRoute =
    portal === "sandbox"
      ? "/sandbox/mobile-home"
      : portal === "agent"
        ? "/agent/dashboard"
        : "/dashboard";
  const tasksRoute =
    portal === "sandbox"
      ? "/sandbox/task-list-stitch"
      : portal === "agent"
        ? "/agent/tasks"
        : "/dashboard/tasks";
  const notificationsRoute =
    portal === "sandbox"
      ? "/sandbox/mobile-home" // sandbox: placeholder route
      : portal === "agent"
        ? "/agent/notifications"
        : "/dashboard/alerts";
  const profileRoute =
    portal === "sandbox"
      ? "/sandbox/mobile-profile"
      : portal === "agent"
        ? "/agent/profile"
        : "/dashboard/profile";

  return [
    { route: homeRoute, label: "Accueil", icon: Home },
    { route: tasksRoute, label: "Tâches", icon: CheckSquare },
    { isCapture: true, label: "Capturer" },
    { route: notificationsRoute, label: "Alertes", icon: Bell },
    { route: profileRoute, label: "Profil", icon: User },
  ];
}

function normalizePath(pathname: string, portal: Portal): string {
  const basePath =
    portal === "sandbox"
      ? "/sandbox/mobile-home"
      : portal === "agent"
        ? "/agent/dashboard"
        : "/dashboard";
  return pathname.replace(/\/$/, "") || basePath;
}

const navLinkBase = cn(
  "flex min-h-11 min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5",
  "text-[10px] font-semibold leading-tight transition-all duration-200 ease-out",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-1",
  "motion-reduce:transition-none",
);

interface BottomTabBarProps {
  portal?: Portal;
  withSpacer?: boolean;
}

export function BottomTabBar({
  portal = "dashboard",
  withSpacer = false,
}: BottomTabBarProps) {
  const pathname =
    usePathname() ??
    (portal === "sandbox"
      ? "/sandbox/mobile-home"
      : portal === "agent"
        ? "/agent/dashboard"
        : "/dashboard");
  const tabs = getTabs(portal);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const normalizedPath = normalizePath(pathname, portal);
  const [isCaptureOpen, setIsCaptureOpen] = useState(false);
  const [pendingSync, setPendingSync] = useState(0);

  const homeRoute =
    portal === "sandbox"
      ? "/sandbox/mobile-home"
      : portal === "agent"
        ? "/agent/dashboard"
        : "/dashboard";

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

  // Sandbox mobile previews run inside a desktop shell — keep the bar visible.
  const hideOnDesktop = portal !== "sandbox";

  return (
    <>
      <CaptureActionSheet
        open={isCaptureOpen}
        onOpenChange={setIsCaptureOpen}
        portal={portal}
      />

      <nav
        className={cn(
          "fixed right-0 bottom-0 left-0 z-50 border-t border-[#E2E8F0] bg-white shadow-[0px_10px_30px_rgba(0,0,0,0.05)]",
          hideOnDesktop && "md:hidden",
        )}
        aria-label="Navigation principale"
        style={{ fontFamily: "Inter, system-ui, sans-serif" }}
      >
        <ul className="mx-auto flex max-w-[420px] items-end justify-around px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5">
          {tabs.map((tab) => {
            if ("isCapture" in tab && tab.isCapture) {
              return (
                <li key="capture" className="flex flex-1 justify-center">
                  <button
                    type="button"
                    onClick={() => setIsCaptureOpen(true)}
                    className={cn(
                      navLinkBase,
                      "-mt-1 text-[#434655] hover:bg-[#f2f3ff] hover:text-[#004ac6] active:bg-[#eaedff]",
                    )}
                    aria-label="Enregistrer une activité"
                  >
                    <span className="mb-0.5 h-0.5 w-5" aria-hidden />
                    <span className="flex size-9 items-center justify-center rounded-full bg-[#004ac6] text-white shadow-[0px_4px_12px_rgba(0,0,0,0.12)]">
                      <Plus className="size-5" strokeWidth={2.25} aria-hidden />
                    </span>
                    <span>{tab.label}</span>
                  </button>
                </li>
              );
            }

            const { route, label, icon: Icon } = tab;
            const isActive =
              route === homeRoute
                ? normalizedPath === route
                : normalizedPath === route ||
                  normalizedPath.startsWith(`${route}/`);

            return (
              <li key={route} className="flex min-w-0 flex-1">
                <Link
                  href={route}
                  className={cn(
                    navLinkBase,
                    isActive
                      ? "text-[#004ac6] hover:bg-[#eaedff]/60"
                      : "text-[#434655] hover:bg-[#f2f3ff] hover:text-[#004ac6] active:bg-[#eaedff]",
                  )}
                >
                  {isActive ? (
                    <span
                      className="mb-0.5 h-0.5 w-5 rounded-full bg-[#004ac6]"
                      aria-hidden
                    />
                  ) : (
                    <span className="mb-0.5 h-0.5 w-5" aria-hidden />
                  )}

                  {route.endsWith("/profile") ? (
                    <div className="relative">
                      <Icon className="size-5" strokeWidth={2} aria-hidden />
                      {pendingSync > 0 && (
                        <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#feae2c] px-1 text-[10px] font-bold text-[#131b2e]">
                          {pendingSync}
                        </span>
                      )}
                    </div>
                  ) : route.includes("/notifications") ||
                    route.includes("/alerts") ? (
                    <div className="relative">
                      <Icon className="size-5" strokeWidth={2} aria-hidden />
                      <NotificationBadge />
                    </div>
                  ) : (
                    <Icon className="size-5" strokeWidth={2} aria-hidden />
                  )}

                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {withSpacer ? (
        <div
          className={cn(
            "h-[calc(3.75rem+env(safe-area-inset-bottom))] shrink-0",
            hideOnDesktop && "md:hidden",
          )}
          aria-hidden
        />
      ) : null}
    </>
  );
}
