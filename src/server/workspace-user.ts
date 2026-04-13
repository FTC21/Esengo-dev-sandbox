import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { prisma } from "@/lib/prisma";

export interface WorkspaceUser {
  firstName: string;
  lastName: string;
  roleName: string;
  permissions: string[];
}

export const getWorkspaceUser = cache(async (): Promise<WorkspaceUser> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const dbUser =
    (await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    })) ??
    (await prisma.user.findUnique({
      where: { email: user.email ?? "" },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    }));

  if (!dbUser) {
    redirect("/login");
  }

  const permissions = Array.from(
    new Set(dbUser.role.rolePermissions.map((item) => item.permission.handle)),
  );

  const [firstName = "", ...lastParts] = dbUser.name.split(" ");
  return {
    firstName,
    lastName: lastParts.join(" "),
    roleName: dbUser.role.name,
    permissions,
  };
});
