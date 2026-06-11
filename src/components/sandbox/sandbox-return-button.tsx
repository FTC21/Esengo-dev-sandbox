"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const SANDBOX_BOTTOM_BAR_ROUTES = ["/sandbox/mobile-home"];

export function SandboxReturnButton() {
  const pathname = usePathname() ?? "";
  const hasBottomBar = SANDBOX_BOTTOM_BAR_ROUTES.some((route) =>
    pathname.startsWith(route),
  );

  return (
    <Link
      href="/sandbox"
      className={cn(
        "fixed left-4 z-60 flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#004ac6] shadow-[0_4px_16px_rgba(0,74,198,0.12)]",
        "transition-colors duration-200 hover:border-[#004ac6] hover:bg-[#f2f3ff]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-2",
        hasBottomBar
          ? "bottom-[calc(4.25rem+env(safe-area-inset-bottom))]"
          : "bottom-4",
      )}
      aria-label="Retour au tableau de bord agent"
    >
      <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
      Retour
    </Link>
  );
}
