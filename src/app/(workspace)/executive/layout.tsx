import { redirect } from "next/navigation";
import { PermissionHandle } from "@/shared/constants/permissions";
import { TrustBannerWrapper } from "@/components/dq/trust-banner-wrapper";
import { getWorkspaceUser } from "@/server/workspace-user";

export default async function ExecutiveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getWorkspaceUser();

  if (!user.permissions.includes(PermissionHandle.VIEW_ENTERPRISE_RECORDS)) {
    if (
      user.permissions.includes(PermissionHandle.VIEW_DEPARTMENT_RECORDS) ||
      user.permissions.includes(PermissionHandle.VIEW_TEAM_RECORDS)
    ) {
      redirect("/manager/dashboard");
    }
    redirect("/agent/dashboard");
  }

  return (
    <div>
      <TrustBannerWrapper />
      <div className="mx-auto max-w-[1440px] px-8 py-6">{children}</div>
    </div>
  );
}
