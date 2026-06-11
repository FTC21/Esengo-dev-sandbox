"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Portal = "dashboard" | "agent" | "sandbox";

type CaptureOption =
  | { label: string; href: string; icon: string }
  | { label: string; icon: string; sandboxNoop: true };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  portal?: Portal;
};

function getCaptureOptions(portal: Portal): CaptureOption[] {
  if (portal === "sandbox") {
    // sandbox: capture flow not built yet — visual-only options
    return [
      { label: "Nouvelle tâche", icon: "📋", sandboxNoop: true },
      { label: "Signaler un incident", icon: "🔔", sandboxNoop: true },
      { label: "Interaction client", icon: "📞", sandboxNoop: true },
      { label: "Pointage", icon: "⏱", sandboxNoop: true },
      { label: "Nouveau prospect", icon: "💼", sandboxNoop: true },
    ];
  }

  if (portal === "agent") {
    return [
      { label: "Nouvelle tâche", href: "/agent/tasks?action=create", icon: "📋" },
      { label: "Signaler un incident", href: "/agent/incidents?action=create", icon: "🔔" },
      { label: "Interaction client", href: "/agent/leads?action=interaction", icon: "📞" },
      { label: "Pointage", href: "/agent/attendance?action=log", icon: "⏱" },
      { label: "Nouveau prospect", href: "/agent/leads?action=create", icon: "💼" },
    ];
  }

  return [
    { label: "Nouvelle tâche", href: "/dashboard/tasks", icon: "📋" },
    { label: "Signaler un incident", href: "/dashboard/incidents", icon: "🔔" },
    { label: "Interaction client", href: "/dashboard/client-interactions", icon: "📞" },
    { label: "Pointage", href: "/dashboard/attendance", icon: "⏱" },
    { label: "Utilisation d'actif", href: "/dashboard/asset-usage", icon: "📊" },
    { label: "Nouveau prospect", href: "/dashboard/leads", icon: "💼" },
    { label: "Nouveau client", href: "/dashboard/clients", icon: "👤" },
    { label: "Nouveau bien", href: "/dashboard/sites", icon: "🏠" },
  ];
}

export function CaptureActionSheet({
  open,
  onOpenChange,
  portal = "dashboard",
}: Props) {
  const options = getCaptureOptions(portal);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Que voulez-vous enregistrer ?</DialogTitle>
        </DialogHeader>
        <div className="flex max-h-[min(70vh,28rem)] flex-col gap-2 overflow-y-auto pr-1">
          {options.map((option) => {
            if ("sandboxNoop" in option) {
              return (
                <Button
                  key={option.label}
                  type="button"
                  variant="outline"
                  className="h-14 w-full justify-start gap-3 text-base"
                  onClick={() => onOpenChange(false)}
                >
                  {option.icon} {option.label}
                </Button>
              );
            }

            return (
              <Link
                key={option.href}
                href={option.href}
                onClick={() => onOpenChange(false)}
              >
                <Button
                  variant="outline"
                  className="h-14 w-full justify-start gap-3 text-base"
                >
                  {option.icon} {option.label}
                </Button>
              </Link>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
