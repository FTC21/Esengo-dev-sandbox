"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface QuickAddField {
  name: string;
  label: string;
  type: "text" | "email" | "tel";
  placeholder?: string;
  required?: boolean;
}

export interface QuickAddConfig {
  entityType: string;
  title: string;
  fields: QuickAddField[];
}

export interface QuickAddModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: QuickAddConfig;
  initialQuery?: string;
  onSubmit: (values: Record<string, string>) => Promise<void>;
}

export function QuickAddModal({ open, onOpenChange, config, initialQuery, onSubmit }: QuickAddModalProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const buildInitialValues = useCallback((fields: QuickAddField[], query?: string) => {
    const initialValues: Record<string, string> = {};
    const firstTextField = fields.find((field) => field.type === "text");

    fields.forEach((field) => {
      initialValues[field.name] = "";
    });

    if (firstTextField && query?.trim()) {
      initialValues[firstTextField.name] = query.trim();
    }

    return initialValues;
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    setValues(buildInitialValues(config.fields, initialQuery));
    setError(null);
    setIsSubmitting(false);
  }, [buildInitialValues, config, initialQuery, open]);

  const firstFieldName = useMemo(() => config.fields[0]?.name, [config.fields]);

  const submit = async () => {
    setError(null);

    for (const field of config.fields) {
      if (field.required && !values[field.name]?.trim()) {
        setError(`${field.label} est obligatoire`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la création");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{config.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {config.fields.map((field) => (
            <div key={field.name} className="space-y-1">
              <label htmlFor={field.name} className="text-sm font-medium text-gray-800">
                {field.label}
                {field.required ? " *" : ""}
              </label>
              <input
                id={field.name}
                type={field.type}
                value={values[field.name] ?? ""}
                placeholder={field.placeholder}
                autoFocus={field.name === firstFieldName}
                disabled={isSubmitting}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setValues((prev) => ({ ...prev, [field.name]: nextValue }));
                }}
                className="min-h-[48px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50"
              />
            </div>
          ))}

          {error ? <p className="text-sm text-red-600">Erreur: {error}</p> : null}
        </div>

        <DialogFooter className="gap-2">
          <button
            type="button"
            className="min-h-[48px] rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </button>
          <button
            type="button"
            className="min-h-[48px] rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isSubmitting}
            onClick={submit}
          >
            {isSubmitting ? "Création..." : "Créer"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
