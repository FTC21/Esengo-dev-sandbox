import { getDashboardUser } from "@/server/dashboard-user";

export default async function DashboardPage() {
  const dbUser = await getDashboardUser();

  return (
    <div className="mx-auto w-full max-w-4xl">
      <h2 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
        Bonjour, {dbUser.name}
      </h2>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">Rôle</p>
          <p className="text-lg font-semibold text-card-foreground">
            {dbUser.role.name}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">Département</p>
          <p className="text-lg font-semibold text-card-foreground">
            {dbUser.department?.name ?? "Direction"}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">Équipe</p>
          <p className="text-lg font-semibold text-card-foreground">
            {dbUser.team?.name ?? "—"}
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-lg border border-border bg-card p-6">
        <h3 className="text-xl font-semibold text-card-foreground">
          Tableau de bord
        </h3>
        <p className="mt-4 text-muted-foreground">
          Les modules seront ajoutés dans les prochaines phases.
        </p>
      </div>
    </div>
  );
}
