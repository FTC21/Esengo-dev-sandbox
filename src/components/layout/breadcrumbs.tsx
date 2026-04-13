"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_SECTIONS } from "@/shared/constants/navigation";

const LABEL_MAP = new Map<string, string>();
NAV_SECTIONS.forEach((section) => {
  section.items.forEach((item) => {
    LABEL_MAP.set(item.href, item.label);
  });
});

function resolveLabel(href: string, segment: string): string {
  const navLabel = LABEL_MAP.get(href);
  if (navLabel) {
    return navLabel;
  }

  const segmentLabels: Record<string, string> = {
    agent: "Mon espace",
    manager: "Management",
    executive: "Direction",
    admin: "Administration",
    settings: "Parametres",
    notifications: "Notifications",
  };

  return segmentLabels[segment] ?? segment;
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length <= 1) {
    return null;
  }

  const crumbs = segments
    .map((segment, index) => {
      const href = `/${segments.slice(0, index + 1).join("/")}`;
      const label = resolveLabel(href, segment);
      return { href, label };
    })
    .filter((crumb) => Boolean(crumb.label));

  return (
    <nav className="flex items-center gap-1 text-sm text-gray-500">
      {crumbs.map((crumb, index) => (
        <span key={crumb.href} className="flex items-center gap-1">
          {index > 0 && <span className="text-gray-300">/</span>}
          {index < crumbs.length - 1 ? (
            <Link href={crumb.href} className="hover:text-gray-700">
              {crumb.label}
            </Link>
          ) : (
            <span className="font-medium text-gray-900">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
