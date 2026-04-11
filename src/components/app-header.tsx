"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Tableau de bord",
  "/dashboard/tasks": "Tâches",
  "/dashboard/leads": "Prospects",
  "/dashboard/opportunities": "Opportunités",
  "/dashboard/clients": "Clients",
  "/dashboard/sites": "Biens immobiliers",
  "/dashboard/incidents": "Incidents",
  "/dashboard/alerts": "Alertes",
  "/dashboard/profile": "Mon profil",
};

function titleForPath(pathname: string): string {
  const normalized = pathname.replace(/\/$/, "") || "/dashboard";
  return ROUTE_TITLES[normalized] ?? "Tableau de bord";
}

export function AppHeader({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const title = titleForPath(pathname ?? "/dashboard");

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
