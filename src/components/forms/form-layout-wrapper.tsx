"use client";

import { useEffect } from "react";

interface FormLayoutWrapperProps {
  title: string;
  children: React.ReactNode;
  submitLabel?: string;
  isSubmitting?: boolean;
  isDirty?: boolean;
  onSubmit: () => void;
}

/** Touch-optimized form layout with fixed bottom CTA. */
export function FormLayoutWrapper({
  title,
  children,
  submitLabel = "Enregistrer",
  isSubmitting = false,
  isDirty = false,
  onSubmit,
}: FormLayoutWrapperProps) {
  useEffect(() => {
    if (!isDirty) {
      return;
    }

    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-24">{children}</div>

      <div
        className="fixed right-0 left-0 border-t border-gray-200 bg-white p-4"
        style={{ bottom: "calc(4rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="min-h-[44px] w-full rounded-lg bg-blue-600 py-3 text-sm font-medium text-white active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Enregistrement..." : submitLabel}
        </button>
      </div>
    </div>
  );
}
