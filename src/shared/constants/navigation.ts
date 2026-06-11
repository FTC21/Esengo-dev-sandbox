import {
  Home,
  CheckSquare,
  AlertTriangle,
  UserPlus,
  Clock,
  User,
  LayoutDashboard,
  Users,
  BarChart3,
  Bell,
  FileText,
  Compass,
  Target,
  Shield,
  Funnel,
  LineChart,
  UserCog,
  Crosshair,
  Database,
  ScrollText,
  Briefcase,
  ShieldCheck,
  GitBranch,
  Gauge,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PermissionHandle } from "@/shared/constants/permissions";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: string;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

/** Desktop sandbox prototypes — used as primary agent nav while on those routes. */
export const DESKTOP_SANDBOX_AGENT_NAV: NavItem[] = [
  { label: "Accueil", href: "/sandbox/home-desktop", icon: Home, permission: PermissionHandle.VIEW_OWN_RECORDS },
  { label: "Tâches", href: "/agent/tasks", icon: CheckSquare, permission: PermissionHandle.VIEW_OWN_RECORDS },
  { label: "Pipeline", href: "/agent/opportunities", icon: GitBranch, permission: PermissionHandle.VIEW_OWN_RECORDS },
  { label: "Alertes", href: "/agent/notifications", icon: Bell, permission: PermissionHandle.VIEW_OWN_RECORDS },
  { label: "Profil", href: "/sandbox/desktop-profile", icon: User, permission: PermissionHandle.VIEW_OWN_RECORDS },
  {
    label: "Ma performance",
    href: "/sandbox/desktop-performance",
    icon: Gauge,
    permission: PermissionHandle.VIEW_OWN_RECORDS,
  },
];

export const DESKTOP_SANDBOX_PATHS = [
  "/sandbox/home-desktop",
  "/sandbox/desktop-profile",
  "/sandbox/desktop-performance",
] as const;

export function isDesktopSandboxPath(pathname: string): boolean {
  return DESKTOP_SANDBOX_PATHS.some((path) => pathname.startsWith(path));
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Mon espace",
    items: [
      { label: "Tableau de bord", href: "/agent/dashboard", icon: Home, permission: PermissionHandle.VIEW_OWN_RECORDS },
      { label: "Taches", href: "/agent/tasks", icon: CheckSquare, permission: PermissionHandle.VIEW_OWN_RECORDS },
      { label: "Incidents", href: "/agent/incidents", icon: AlertTriangle, permission: PermissionHandle.VIEW_OWN_RECORDS },
      { label: "Prospects", href: "/agent/leads", icon: UserPlus, permission: PermissionHandle.VIEW_OWN_RECORDS },
      { label: "Opportunites", href: "/agent/opportunities", icon: Briefcase, permission: PermissionHandle.VIEW_OWN_RECORDS },
      { label: "Presence", href: "/agent/attendance", icon: Clock, permission: PermissionHandle.CREATE_OPERATIONAL_EVENTS },
      { label: "Profil", href: "/agent/profile", icon: User, permission: PermissionHandle.VIEW_OWN_RECORDS },
    ],
  },
  {
    label: "Management",
    items: [
      { label: "Intelligence", href: "/manager/dashboard", icon: LayoutDashboard, permission: PermissionHandle.VIEW_TEAM_RECORDS },
      { label: "Equipe", href: "/manager/team", icon: Users, permission: PermissionHandle.VIEW_TEAM_RECORDS },
      { label: "KPIs", href: "/manager/kpi", icon: BarChart3, permission: PermissionHandle.VIEW_DEPARTMENT_RECORDS },
      { label: "Alertes opérationnelles", href: "/manager/signals", icon: Bell, permission: PermissionHandle.VIEW_DEPARTMENT_RECORDS },
      { label: "Rapports", href: "/manager/reports", icon: FileText, permission: PermissionHandle.VIEW_DEPARTMENT_RECORDS },
    ],
  },
  {
    label: "Direction",
    items: [
      { label: "Tableau executif", href: "/executive/dashboard", icon: Compass, permission: PermissionHandle.VIEW_ENTERPRISE_RECORDS },
      { label: "Strategie CEO", href: "/executive/strategic", icon: Target, permission: PermissionHandle.VIEW_ENTERPRISE_RECORDS },
      { label: "Risques", href: "/executive/risk", icon: Shield, permission: PermissionHandle.VIEW_ENTERPRISE_RECORDS },
      { label: "Pipeline", href: "/executive/pipeline", icon: Funnel, permission: PermissionHandle.VIEW_ENTERPRISE_RECORDS },
      { label: "Signaux escalades", href: "/executive/signals", icon: AlertTriangle, permission: PermissionHandle.VIEW_ENTERPRISE_RECORDS },
      { label: "Analytique", href: "/executive/analytics", icon: LineChart, permission: PermissionHandle.VIEW_ENTERPRISE_RECORDS },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Utilisateurs", href: "/admin/users", icon: UserCog, permission: PermissionHandle.MANAGE_USERS },
      { label: "Roles", href: "/admin/roles", icon: ShieldCheck, permission: PermissionHandle.MANAGE_ROLES },
      { label: "Cibles KPI", href: "/admin/targets", icon: Crosshair, permission: PermissionHandle.MANAGE_MONITORING_THRESHOLDS },
      { label: "Donnees de reference", href: "/admin/reference-data", icon: Database, permission: PermissionHandle.MANAGE_REFERENCE_DATA },
      { label: "Journal d'audit", href: "/admin/audit", icon: ScrollText, permission: PermissionHandle.VIEW_AUDIT_RECORDS },
      { label: "Corrections", href: "/admin/corrections", icon: AlertTriangle, permission: PermissionHandle.CORRECT_ERRONEOUS_RECORDS },
    ],
  },
];

export function getHomeUrl(permissions: string[]): string {
  if (permissions.includes(PermissionHandle.VIEW_ENTERPRISE_RECORDS)) return "/executive/dashboard";
  if (
    permissions.includes(PermissionHandle.VIEW_DEPARTMENT_RECORDS) ||
    permissions.includes(PermissionHandle.VIEW_TEAM_RECORDS)
  ) {
    return "/manager/dashboard";
  }
  return "/agent/dashboard";
}
