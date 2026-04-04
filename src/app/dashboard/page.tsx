import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "@/components/sign-out-button";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch user details from our database (not just auth metadata)
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      organization: true,
      department: true,
      team: true,
      role: true,
    },
  });

  if (!dbUser) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Bonjour, {dbUser.name}
            </h1>
            <p className="text-lg text-gray-600 mt-2">
              {dbUser.organization.name}
            </p>
          </div>
          <div className="shrink-0 self-start sm:self-start">
            <SignOutButton />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
          <div className="bg-white rounded-lg border p-6">
            <p className="text-sm text-gray-500">Rôle</p>
            <p className="text-lg font-semibold">{dbUser.role.name}</p>
          </div>
          <div className="bg-white rounded-lg border p-6">
            <p className="text-sm text-gray-500">Département</p>
            <p className="text-lg font-semibold">
              {dbUser.department?.name ?? "Direction"}
            </p>
          </div>
          <div className="bg-white rounded-lg border p-6">
            <p className="text-sm text-gray-500">Équipe</p>
            <p className="text-lg font-semibold">
              {dbUser.team?.name ?? "—"}
            </p>
          </div>
        </div>

        <div className="mt-8 bg-white rounded-lg border p-6">
          <h2 className="text-xl font-semibold mb-4">Tableau de bord</h2>
          <p className="text-gray-500">
            Les modules seront ajoutés dans les prochaines phases.
          </p>
        </div>
      </div>
    </div>
  );
}
