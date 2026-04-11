"use client";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MobileHeader({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4">
      <p className="text-base font-semibold tracking-tight text-foreground">
        Assinie Analytics
      </p>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onMenuClick}
        aria-label="Ouvrir le menu"
      >
        <Menu className="size-5" />
      </Button>
    </header>
  );
}
