"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CaptureActionSheet({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Que voulez-vous enregistrer ?</DialogTitle>
        </DialogHeader>
        <div className="flex max-h-[min(70vh,28rem)] flex-col gap-2 overflow-y-auto pr-1">
          <Link href="/dashboard/tasks" onClick={() => onOpenChange(false)}>
            <Button
              variant="outline"
              className="h-14 w-full justify-start gap-3 text-base"
            >
              📋 Nouvelle tâche
            </Button>
          </Link>
          <Link href="/dashboard/incidents" onClick={() => onOpenChange(false)}>
            <Button
              variant="outline"
              className="h-14 w-full justify-start gap-3 text-base"
            >
              🔔 Signaler un incident
            </Button>
          </Link>
          <Link
            href="/dashboard/client-interactions"
            onClick={() => onOpenChange(false)}
          >
            <Button
              variant="outline"
              className="h-14 w-full justify-start gap-3 text-base"
            >
              📞 Interaction client
            </Button>
          </Link>
          <Link href="/dashboard/attendance" onClick={() => onOpenChange(false)}>
            <Button
              variant="outline"
              className="h-14 w-full justify-start gap-3 text-base"
            >
              ⏱ Pointage
            </Button>
          </Link>
          <Link href="/dashboard/asset-usage" onClick={() => onOpenChange(false)}>
            <Button
              variant="outline"
              className="h-14 w-full justify-start gap-3 text-base"
            >
              📊 Utilisation d&apos;actif
            </Button>
          </Link>
          <Link href="/dashboard/leads" onClick={() => onOpenChange(false)}>
            <Button
              variant="outline"
              className="h-14 w-full justify-start gap-3 text-base"
            >
              💼 Nouveau prospect
            </Button>
          </Link>
          <Link href="/dashboard/clients" onClick={() => onOpenChange(false)}>
            <Button
              variant="outline"
              className="h-14 w-full justify-start gap-3 text-base"
            >
              👤 Nouveau client
            </Button>
          </Link>
          <Link href="/dashboard/sites" onClick={() => onOpenChange(false)}>
            <Button
              variant="outline"
              className="h-14 w-full justify-start gap-3 text-base"
            >
              🏠 Nouveau bien
            </Button>
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
