"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDashboardRouteTitle } from "@/lib/dashboard-route-title";

export function AppHeader({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const title = getDashboardRouteTitle(pathname ?? "/dashboard");

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background px-4 md:px-6">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onMenuClick}
        aria-label="Ouvrir le menu"
      >
        <Menu className="size-5" />
      </Button>
      <h1 className="text-base font-semibold tracking-tight text-foreground md:text-lg">
        {title}
      </h1>
    </header>
  );
}
