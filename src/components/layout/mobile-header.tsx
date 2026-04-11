"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDashboardRouteTitle } from "@/lib/dashboard-route-title";

export function MobileHeader({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const title = getDashboardRouteTitle(pathname ?? "/dashboard");

  return (
    <header className="sticky top-0 z-40 flex h-14 min-w-0 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4">
      <h1 className="min-w-0 truncate text-base font-semibold tracking-tight text-foreground">
        {title}
      </h1>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0"
        onClick={onMenuClick}
        aria-label="Ouvrir le menu"
      >
        <Menu className="size-5" />
      </Button>
    </header>
  );
}
