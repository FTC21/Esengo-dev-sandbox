import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { getWorkspaceUser } from "@/server/workspace-user";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getWorkspaceUser();

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar user={user} />
      <main className="flex-1 overflow-y-auto">
        <Header user={user} />
        {children}
      </main>
    </div>
  );
}
