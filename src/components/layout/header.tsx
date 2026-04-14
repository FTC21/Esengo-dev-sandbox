import { ConnectionPulse } from "@/components/layout/connection-pulse";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { MobileMenu } from "@/components/layout/mobile-menu";
import Link from "next/link";
import { Bell } from "lucide-react";
import { NotificationBadge } from "@/components/layout/notification-badge";

interface HeaderProps {
  user: {
    permissions: string[];
    firstName?: string;
    lastName?: string;
  };
}

export function Header({ user }: HeaderProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4 md:px-6">
      <div className="flex items-center gap-3">
        <MobileMenu user={user} />
        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-4">
        <ConnectionPulse />
        <Link
          href="/notifications"
          className="relative rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          <NotificationBadge />
        </Link>
        <span className="hidden text-sm text-gray-700 sm:inline">
          {user.firstName} {user.lastName}
        </span>
      </div>
    </header>
  );
}
