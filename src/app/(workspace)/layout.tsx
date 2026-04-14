import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { OfflineBanner } from "@/components/feedback/offline-banner";
import { QueueFlushProvider } from "@/components/feedback/queue-flush-provider";
import { ToastProvider } from "@/components/feedback/toast";
import { getWorkspaceUser } from "@/server/workspace-user";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getWorkspaceUser();

  return (
    <ToastProvider>
      <QueueFlushProvider>
        <div className="flex h-screen bg-gray-50">
          <Sidebar user={user} />
          <main className="flex-1 overflow-y-auto">
            <Header user={user} />
            <OfflineBanner />
            {children}
          </main>
        </div>
      </QueueFlushProvider>
    </ToastProvider>
  );
}
