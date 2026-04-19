"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DuplicateFieldConfig } from "@/config/duplicate-configs";
import type { DuplicateMatch } from "@/hooks/use-duplicate-check";

interface DuplicateWarningModalProps {
  open: boolean;
  onClose: () => void;
  onCreateAnyway: () => void;
  duplicates: DuplicateMatch[];
  config: DuplicateFieldConfig;
  isSubmitting?: boolean;
}

export function DuplicateWarningModal({
  open,
  onClose,
  onCreateAnyway,
  duplicates,
  config,
  isSubmitting = false,
}: DuplicateWarningModalProps) {
  const handleViewExisting = (id: string) => {
    const route = `${config.detailRoute}/${id}`;
    window.open(route, "_blank", "noopener,noreferrer");
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
            {config.warningTitle}
          </DialogTitle>
          <DialogDescription>
            Un {config.entityLabel} similaire existe déjà. Vous pouvez consulter l&apos;existant ou
            créer quand même.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {duplicates.map((duplicate) => (
            <div
              key={duplicate.id}
              className="rounded-lg border border-amber-200 bg-amber-50 p-3"
            >
              <div className="space-y-1 text-sm">
                {config.displayFields.map((fieldConfig) => {
                  const value = getNestedValue(duplicate.data, fieldConfig.field);
                  if (!value) {
                    return null;
                  }

                  return (
                    <p key={fieldConfig.field}>
                      <span className="font-medium">{fieldConfig.label}:</span> {String(value)}
                    </p>
                  );
                })}
                <p className="text-xs text-muted-foreground">
                  Créé {formatRelativeTime(duplicate.createdAt)}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                className="mt-3 min-h-[48px] w-full"
                onClick={() => handleViewExisting(duplicate.id)}
              >
                Voir l&apos;existant
              </Button>
            </div>
          ))}
        </div>

        <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" className="min-h-[48px]" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="button"
            className="min-h-[48px] bg-amber-600 hover:bg-amber-700"
            onClick={onCreateAnyway}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Création..." : "Créer quand même"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function formatRelativeTime(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) {
    return "à l'instant";
  }

  if (diffMinutes < 60) {
    return `il y a ${diffMinutes} minute${diffMinutes > 1 ? "s" : ""}`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `il y a ${diffHours} heure${diffHours > 1 ? "s" : ""}`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `il y a ${diffDays} jour${diffDays > 1 ? "s" : ""}`;
}

function getNestedValue(data: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (typeof acc !== "object" || acc === null || !(key in acc)) {
      return undefined;
    }
    return (acc as Record<string, unknown>)[key];
  }, data);
}
