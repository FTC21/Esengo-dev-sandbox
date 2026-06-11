"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { focusRing, rowInteractive } from "../_components/styles";
import { MobileSubPage } from "../_components/mobile-sub-page";

const LANGUAGES = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
  { code: "pt", label: "Português" },
  { code: "es", label: "Español" },
  { code: "ar", label: "العربية" },
] as const;

export default function LanguePage() {
  const [selected, setSelected] = useState("fr");

  return (
    <MobileSubPage title="Langue et région">
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <ul>
          {LANGUAGES.map((lang, index) => {
            const isSelected = selected === lang.code;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  onClick={() => setSelected(lang.code)}
                  className={cn(
                    "flex min-h-[52px] w-full items-center justify-between gap-3 px-4 text-left",
                    rowInteractive,
                    focusRing,
                    index < LANGUAGES.length - 1 &&
                      "border-b border-[#E2E8F0]",
                  )}
                >
                  <span className="text-sm font-medium text-[#131b2e]">
                    {lang.label}
                  </span>
                  {isSelected ? (
                    <Check
                      className="h-5 w-5 text-[#004ac6]"
                      strokeWidth={1.5}
                      aria-hidden
                    />
                  ) : (
                    <span className="h-5 w-5" aria-hidden />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </MobileSubPage>
  );
}
