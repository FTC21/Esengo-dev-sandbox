"use client";

import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import { AppSidebar } from "@/components/app-sidebar";
import { ConnectivityBanner } from "@/components/feedback/connectivity-banner";
import { QueueFlushOnReconnect } from "@/components/feedback/queue-flush-on-reconnect";
import { BottomTabBar } from "@/components/layout/bottom-tab-bar";
import { MobileHeader } from "@/components/layout/mobile-header";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ConnectivityProvider } from "@/lib/connectivity";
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
    <ConnectivityProvider>
      <ConnectivityBanner />
      <QueueFlushOnReconnect />

      <div className="flex h-screen min-h-0 w-full flex-col bg-muted/40 md:flex-row">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-background md:flex">
          <AppSidebar user={user} />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            showCloseButton
            className="h-full w-full max-w-full gap-0 border-r border-border bg-background p-0 data-[side=left]:w-full sm:max-w-[280px] md:hidden"
          >
            <AppSidebar user={user} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="md:hidden">
            <MobileHeader onMenuClick={() => setMobileOpen(true)} />
          </div>

          <div className="hidden md:block">
            <AppHeader onMenuClick={() => setMobileOpen(true)} />
          </div>

          <main className="min-h-0 flex-1 overflow-y-auto pb-20 md:pb-0">
            <div className="p-4 md:p-8">{children}</div>
          </main>
        </div>

        <BottomTabBar />
      </div>
    </ConnectivityProvider>
  );
}
