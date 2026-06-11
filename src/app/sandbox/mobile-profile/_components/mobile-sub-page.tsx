import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { focusRing, HUB_PATH, pageFont, pressMotion } from "./styles";

type MobileSubPageProps = {
  title: string;
  backHref?: string;
  children: React.ReactNode;
};

export function MobileSubPage({
  title,
  backHref = HUB_PATH,
  children,
}: MobileSubPageProps) {
  return (
    <div
      className="min-h-screen bg-[#faf8ff] pb-8 text-sm text-[#434655]"
      style={pageFont}
    >
      <div className="mx-auto w-full max-w-[430px] px-4 pt-4">
        <header className="mb-6 flex items-center gap-2">
          <Link
            href={backHref}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-1 rounded-lg px-1 text-sm font-medium text-[#004ac6]",
              pressMotion,
              focusRing,
              "hover:bg-[#f2f3ff]",
            )}
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            Retour
          </Link>
        </header>

        <h1 className="text-xl font-bold tracking-tight text-[#131b2e]">
          {title}
        </h1>

        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
