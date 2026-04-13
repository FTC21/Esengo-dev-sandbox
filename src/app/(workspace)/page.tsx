import { redirect } from "next/navigation";
import { PermissionHandle } from "@/shared/constants/permissions";
import { getWorkspaceUser } from "@/server/workspace-user";

export default async function WorkspaceRoot() {
  const user = await getWorkspaceUser();
  console.log("[workspace] resolved permissions", user.permissions);

  if (user.permissions.includes(PermissionHandle.VIEW_ENTERPRISE_RECORDS)) {
    redirect("/executive/dashboard");
  }

  if (
    user.permissions.includes(PermissionHandle.VIEW_DEPARTMENT_RECORDS) ||
    user.permissions.includes(PermissionHandle.VIEW_TEAM_RECORDS)
  ) {
    redirect("/manager/dashboard");
  }

  redirect("/agent/dashboard");
}
