import { getDashboardUser } from "@/server/dashboard-user";
import { DashboardLayoutClient } from "@/components/dashboard-layout-client";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dbUser = await getDashboardUser();

  return (
    <DashboardLayoutClient
      user={{
        name: dbUser.name,
        organizationName: dbUser.organization.name,
        roleName: dbUser.role.name,
      }}
    >
      {children}
    </DashboardLayoutClient>
  );
}
