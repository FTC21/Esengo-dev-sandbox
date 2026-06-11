import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { focusRing, rowInteractive } from "./styles";

export type DrillDownRow = {
  label: string;
  href: string;
  value?: string;
};

type DrillDownListProps = {
  rows: DrillDownRow[];
};

export function DrillDownList({ rows }: DrillDownListProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
      <ul>
        {rows.map((row, index) => (
          <li key={row.href}>
            <Link
              href={row.href}
              className={cn(
                "flex min-h-[52px] items-center gap-3 px-4",
                rowInteractive,
                focusRing,
                index < rows.length - 1 && "border-b border-[#E2E8F0]",
              )}
            >
              <span className="min-w-0 flex-1 text-sm font-medium text-[#131b2e]">
                {row.label}
              </span>
              {row.value ? (
                <span className="shrink-0 text-sm text-[#434655]">
                  {row.value}
                </span>
              ) : null}
              <ChevronRight
                className="h-4 w-4 shrink-0 text-[#434655]"
                strokeWidth={1.5}
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
