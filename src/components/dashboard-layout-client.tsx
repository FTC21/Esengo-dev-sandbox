"use client";

import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import { AppSidebar } from "@/components/app-sidebar";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import type { DashboardLayoutUser } from "@/types/dashboard-layout-user";

export type { DashboardLayoutUser };

export function DashboardLayoutClient({
  user,
  children,
}: {
  user: DashboardLayoutUser;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-muted/40">
      <aside className="hidden w-[280px] shrink-0 flex-col border-r border-border bg-background md:flex">
        <AppSidebar user={user} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton
          className="h-full w-full max-w-full gap-0 border-r border-border bg-background p-0 data-[side=left]:w-full sm:max-w-[280px] md:hidden"
        >
          <AppSidebar
            user={user}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-auto p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
