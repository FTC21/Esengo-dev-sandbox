import { Sidebar } from "@/components/layout/sidebar";
import { getWorkspaceUser } from "@/server/workspace-user";

export default async function DesktopSandboxLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getWorkspaceUser();

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar user={user} />
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
