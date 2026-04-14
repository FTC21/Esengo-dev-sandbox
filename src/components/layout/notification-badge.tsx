"use client";

import { usePathname } from "next/navigation";
import { api } from "@/lib/trpc";

export function NotificationBadge() {
  const pathname = usePathname() ?? "";
  const isOnNotificationsPage = pathname.includes("/notifications");

  const { data } = api.notification.getUnreadCount.useQuery(undefined, {
    enabled: !isOnNotificationsPage,
    refetchInterval: isOnNotificationsPage ? false : 2 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const count = data?.count ?? 0;
  if (count === 0) return null;

  return (
    <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
      {count > 9 ? "9+" : count}
    </span>
  );
}
