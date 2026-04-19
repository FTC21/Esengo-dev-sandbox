"use client";

import type { ReactNode } from "react";
import { Lock, Link2, CheckCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { type FieldTrustState, isTrustEditable } from "@/shared/types/trust";

const DEFAULT_SOURCE: Record<
  Exclude<FieldTrustState, "user_filled">,
  string
> = {
  system_auto: "Pré-rempli automatiquement",
  system_locked: "Valeur système — non modifiable",
  verified: "Vérifié",
  inherited: "Hérité de l'entité parente",
};

const TRUST_CONFIG: Record<
  FieldTrustState,
  {
    box: string;
    showAutoBadge: boolean;
    leadingIcon: "none" | "lock" | "link" | "verified";
  }
> = {
  user_filled: {
    box: "border border-[color:var(--field-state-default-border)] bg-[var(--field-state-default-bg)]",
    showAutoBadge: false,
    leadingIcon: "none",
  },
  system_auto: {
    box: "border border-[color:var(--field-state-auto-border)] bg-[var(--field-state-auto-bg)]",
    showAutoBadge: true,
    leadingIcon: "none",
  },
  system_locked: {
    box: "border border-[color:var(--field-state-locked-border)] bg-[var(--field-state-locked-bg)] text-[color:var(--field-state-locked-text)]",
    showAutoBadge: false,
    leadingIcon: "lock",
  },
  verified: {
    box: "border border-[color:var(--field-state-default-border)] border-l-4 border-l-[color:var(--field-state-verified-border)] bg-[var(--field-state-verified-bg)]",
    showAutoBadge: false,
    leadingIcon: "verified",
  },
  inherited: {
    box: "border border-[color:var(--field-state-inherited-border)] bg-[var(--field-state-inherited-bg)] text-[color:var(--field-state-inherited-text)]",
    showAutoBadge: false,
    leadingIcon: "link",
  },
};

export interface TrustFieldWrapperProps {
  trustState: FieldTrustState;
  label?: string;
  fieldId?: string;
  /** Overrides the French default for the active trust state */
  sourceLabel?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

export function TrustFieldWrapper({
  trustState,
  label,
  fieldId,
  sourceLabel,
  error,
  className,
  children,
}: TrustFieldWrapperProps) {
  const editable = isTrustEditable(trustState);
  const cfg = TRUST_CONFIG[trustState];
  const displaySource =
    trustState === "user_filled"
      ? undefined
      : (sourceLabel ?? DEFAULT_SOURCE[trustState]);

  const LeadingIcon =
    cfg.leadingIcon === "lock"
      ? Lock
      : cfg.leadingIcon === "link"
        ? Link2
        : cfg.leadingIcon === "verified"
          ? CheckCircle
          : null;

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <label
          className="text-sm font-medium text-foreground"
          htmlFor={fieldId}
        >
          {label}
        </label>
      ) : null}

      <div
        className={cn(
          "rounded-md p-3 transition-colors",
          cfg.box,
          !editable && "pointer-events-none select-none",
        )}
        aria-disabled={!editable}
        tabIndex={!editable ? -1 : undefined}
      >
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {LeadingIcon ? (
            <LeadingIcon
              className="size-4 shrink-0 opacity-80"
              aria-hidden
            />
          ) : null}
          {cfg.showAutoBadge ? (
            <span
              className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-(--field-state-auto-badge) ring-1 ring-(--field-state-auto-border)"
              title="Auto"
            >
              Auto
            </span>
          ) : null}
        </div>

        {children}

        {trustState !== "user_filled" && displaySource ? (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span>{displaySource}</span>
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
