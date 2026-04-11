/**
 * Dashboard section titles (French) for header and mobile chrome.
 * Longer prefixes are listed first so nested routes resolve correctly.
 */
const ROUTE_PREFIXES: { prefix: string; title: string }[] = [
  { prefix: "/dashboard/client-interactions", title: "Interactions client" },
  { prefix: "/dashboard/project-updates", title: "Mises à jour projet" },
  { prefix: "/dashboard/asset-usage", title: "Utilisation des actifs" },
  { prefix: "/dashboard/opportunities", title: "Opportunités" },
  { prefix: "/dashboard/attendance", title: "Pointage" },
  { prefix: "/dashboard/incidents", title: "Incidents" },
  { prefix: "/dashboard/profile", title: "Mon profil" },
  { prefix: "/dashboard/alerts", title: "Alertes" },
  { prefix: "/dashboard/clients", title: "Clients" },
  { prefix: "/dashboard/sites", title: "Biens immobiliers" },
  { prefix: "/dashboard/leads", title: "Prospects" },
  { prefix: "/dashboard/tasks", title: "Tâches" },
];

export function getDashboardRouteTitle(pathname: string): string {
  const normalized = pathname.replace(/\/$/, "") || "/dashboard";
  if (normalized === "/dashboard") {
    return "Tableau de bord";
  }
  for (const { prefix, title } of ROUTE_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return title;
    }
  }
  return "Tableau de bord";
}
