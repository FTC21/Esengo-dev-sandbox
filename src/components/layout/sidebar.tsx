"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_SECTIONS, getHomeUrl } from "@/shared/constants/navigation";
import { NotificationBadge } from "@/components/layout/notification-badge";
import { SignOutButton } from "@/components/sign-out-button";
import { cn } from "@/lib/utils";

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

  return (
    <aside className="hidden border-r border-gray-200 bg-white md:flex md:w-64 md:flex-col">
      <div className="border-b border-gray-200 p-4">
        <Link href={getHomeUrl(user.permissions)} className="text-lg font-semibold text-gray-900">
          BIS Platform
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        {NAV_SECTIONS.map((section) => {
          const visibleItems = section.items.filter((item) => user.permissions.includes(item.permission));
          if (visibleItems.length === 0) {
            return null;
          }

          return (
            <div key={section.label} className="mb-6">
              <h3 className="mb-2 px-4 text-xs font-medium uppercase tracking-wider text-gray-500">{section.label}</h3>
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
        })}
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
