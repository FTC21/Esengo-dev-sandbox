"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Contact,
  Home,
  Monitor,
  User,
  Gauge,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  DESKTOP_SANDBOX_AGENT_NAV,
  NAV_SECTIONS,
  getHomeUrl,
  isDesktopSandboxPath,
} from "@/shared/constants/navigation";
import { NotificationBadge } from "@/components/layout/notification-badge";
import { SignOutButton } from "@/components/sign-out-button";
import { cn } from "@/lib/utils";

type SandboxNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type SandboxNavGroup = {
  id: string;
  label: string;
  items: SandboxNavItem[];
};

const SANDBOX_GROUPS: SandboxNavGroup[] = [
  {
    id: "mobile",
    label: "Mobile",
    items: [
      { label: "Accueil", href: "/sandbox/mobile-home", icon: Home },
      { label: "Clients", href: "/sandbox/mobile-clients", icon: Users },
      { label: "Fiche client", href: "/sandbox/mobile-client", icon: Contact },
      { label: "Liste des tâches", href: "/sandbox/task-list-stitch", icon: CheckSquare },
      { label: "Profil", href: "/sandbox/mobile-profile", icon: User },
      { label: "Ma performance", href: "/sandbox/agent-performance", icon: Gauge },
      { label: "Calendrier", href: "/sandbox/mobile-calendar", icon: Calendar },
    ],
  },
  {
    id: "desktop",
    label: "Desktop",
    items: [
      { label: "Accueil", href: "/sandbox/home-desktop", icon: Monitor },
      { label: "Profil", href: "/sandbox/desktop-profile", icon: User },
      {
        label: "Ma performance",
        href: "/sandbox/desktop-performance",
        icon: Gauge,
      },
      { label: "Calendrier", href: "/sandbox/calendar", icon: Calendar },
    ],
  },
];

function getExpandedSandboxGroups(pathname: string): Record<string, boolean> {
  return Object.fromEntries(
    SANDBOX_GROUPS.map((group) => [
      group.id,
      group.items.some((item) => pathname.startsWith(item.href)),
    ]),
  );
}

interface SidebarProps {
  user: {
    permissions: string[];
    firstName?: string;
    lastName?: string;
    roleName?: string;
  };
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const onDesktopSandbox = isDesktopSandboxPath(pathname);
  const pathnameExpanded = useMemo(
    () => getExpandedSandboxGroups(pathname),
    [pathname],
  );
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [toggledGroups, setToggledGroups] = useState<Record<string, boolean>>({});

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setToggledGroups({});
  }

  const expandedGroups = useMemo(
    () =>
      Object.fromEntries(
        SANDBOX_GROUPS.map((group) => [
          group.id,
          toggledGroups[group.id] ?? pathnameExpanded[group.id],
        ]),
      ),
    [toggledGroups, pathnameExpanded],
  );

  const toggleGroup = (groupId: string) => {
    setToggledGroups((current) => ({
      ...current,
      [groupId]: !(current[groupId] ?? pathnameExpanded[groupId]),
    }));
  };

  return (
    <aside className="hidden border-r border-gray-200 bg-white md:flex md:w-64 md:flex-col">
      <div className="border-b border-gray-200 p-4">
        <Link
          href={onDesktopSandbox ? "/sandbox/home-desktop" : getHomeUrl(user.permissions)}
          className="text-lg font-semibold text-gray-900"
        >
          BIS Platform
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        {onDesktopSandbox ? (
          <div className="mb-6">
            <h3 className="mb-2 px-4 text-xs font-medium uppercase tracking-wider text-gray-500">
              Mon espace
            </h3>
            {DESKTOP_SANDBOX_AGENT_NAV.filter((item) =>
              user.permissions.includes(item.permission),
            ).map((item) => {
              const isActive = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-3 px-4 py-2 text-sm",
                    isActive
                      ? "border-r-2 border-blue-700 bg-blue-50 font-medium text-blue-700"
                      : "text-gray-700 hover:bg-gray-50",
                  )}
                >
                  {item.href.includes("notifications") ? (
                    <div className="relative shrink-0">
                      <Icon className="h-4 w-4" />
                      <NotificationBadge />
                    </div>
                  ) : (
                    <Icon className="h-4 w-4 shrink-0" />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </div>
        ) : (
          NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) =>
              user.permissions.includes(item.permission),
            );
            if (visibleItems.length === 0) {
              return null;
            }

            return (
              <div key={section.label} className="mb-6">
                <h3 className="mb-2 px-4 text-xs font-medium uppercase tracking-wider text-gray-500">
                  {section.label}
                </h3>
                {visibleItems.map((item) => {
                  const isActive = pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "relative flex items-center gap-3 px-4 py-2 text-sm",
                        isActive
                          ? "border-r-2 border-blue-700 bg-blue-50 font-medium text-blue-700"
                          : "text-gray-700 hover:bg-gray-50",
                      )}
                    >
                      {item.href.includes("notifications") ? (
                        <div className="relative shrink-0">
                          <Icon className="h-4 w-4" />
                          <NotificationBadge />
                        </div>
                      ) : (
                        <Icon className="h-4 w-4 shrink-0" />
                      )}
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            );
          })
        )}

        <div className="mb-6">
          <h3 className="mb-2 px-4 text-xs font-medium uppercase tracking-wider text-gray-500">
            Sandbox
          </h3>
          {SANDBOX_GROUPS.filter((group) => !(onDesktopSandbox && group.id === "desktop")).map((group) => {
            const isExpanded = expandedGroups[group.id] ?? false;

            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  aria-expanded={isExpanded}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-gray-500" />
                  )}
                  {group.label}
                </button>

                {isExpanded &&
                  group.items.map((item) => {
                    const isActive = pathname.startsWith(item.href);
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "relative flex items-center gap-3 py-2 pl-10 pr-4 text-sm",
                          isActive
                            ? "border-r-2 border-blue-700 bg-blue-50 font-medium text-blue-700"
                            : "text-gray-700 hover:bg-gray-50",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-gray-200 p-4">
        <p className="text-sm font-medium text-gray-900">
          {user.firstName} {user.lastName}
        </p>
        <p className="mb-3 text-xs text-gray-500">{user.roleName}</p>
        <SignOutButton className="w-full" />
      </div>
    </aside>
  );
}
