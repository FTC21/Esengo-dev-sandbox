"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Building,
  CheckSquare,
  Clock3,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Package,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/components/sign-out-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import type { DashboardLayoutUser } from "@/types/dashboard-layout-user";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Tableau de bord",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/tasks",
    label: "Tâches",
    icon: CheckSquare,
  },
  {
    href: "/dashboard/attendance",
    label: "Pointage",
    icon: Clock3,
  },
  {
    href: "/dashboard/leads",
    label: "Prospects",
    icon: UserPlus,
  },
  {
    href: "/dashboard/opportunities",
    label: "Opportunités",
    icon: TrendingUp,
  },
  {
    href: "/dashboard/clients",
    label: "Clients",
    icon: Users,
  },
  {
    href: "/dashboard/client-interactions",
    label: "Interactions",
    icon: MessageSquare,
  },
  {
    href: "/dashboard/asset-usage",
    label: "Actifs",
    icon: Package,
  },
  {
    href: "/dashboard/project-updates",
    label: "Projets",
    icon: FolderKanban,
  },
  {
    href: "/dashboard/sites",
    label: "Biens immobiliers",
    icon: Building,
  },
  {
    href: "/dashboard/incidents",
    label: "Incidents",
    icon: AlertTriangle,
  },
] as const;

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return (
    parts[0]!.charAt(0) + parts[parts.length - 1]!.charAt(0)
  ).toUpperCase();
}

export function AppSidebar({
  user,
  onNavigate,
}: {
  user: DashboardLayoutUser;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const normalizedPath = (pathname ?? "").replace(/\/$/, "") || "/dashboard";

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="border-b border-border px-4 py-5">
        <p className="text-lg font-semibold tracking-tight text-foreground">
          Assinie Analytics
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {user.organizationName}
        </p>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
        <p className="px-2 pb-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground hidden">
          Navigation
        </p>
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/dashboard"
              ? normalizedPath === "/dashboard"
              : normalizedPath === href ||
                normalizedPath.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              onClick={() => onNavigate?.()}
              className={cn(
                "flex items-center gap-3 rounded-md px-2 py-2 text-[14px] font-medium transition-colors",
                isActive
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0 opacity-80" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-border p-4">
        <div className="flex items-start gap-3">
          <Avatar className="size-9">
            <AvatarFallback className="text-xs font-medium">
              {initialsFromName(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.roleName}
            </p>
          </div>
        </div>
        <Separator className="my-3" />
        <SignOutButton className="w-full" />
      </div>
    </div>
  );
}
