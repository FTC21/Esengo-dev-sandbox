import { Shield } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AuditActionLabelProps {
  actionLabel?: string;
  className?: string;
}

export function AuditActionLabel({
  actionLabel = "Cette action est enregistrée dans l'historique",
  className,
}: AuditActionLabelProps) {
  return (
    <p
      className={cn(
        "mt-2 flex items-center gap-1.5 text-xs text-gray-400",
        className,
      )}
    >
      <Shield className="size-3.5 shrink-0" aria-hidden />
      <span>{actionLabel}</span>
    </p>
  );
}
