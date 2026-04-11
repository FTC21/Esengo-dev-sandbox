"use client";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function SkeletonPulse({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded bg-muted", className)} />;
}

/**
 * Entity list skeleton — stacked card placeholders (4 rows)
 * Used on: tasks, incidents, leads, opportunities, clients, sites
 */
export function EntityListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Card key={i}>
          <CardContent className="space-y-3 p-4">
            <SkeletonPulse className="h-5 w-3/4 max-w-[280px]" />
            <div className="flex flex-wrap gap-2">
              <SkeletonPulse className="h-6 w-16 shrink-0 rounded-full" />
              <SkeletonPulse className="h-6 w-20 shrink-0 rounded-full" />
            </div>
            <SkeletonPulse className="h-4 w-1/2 max-w-[200px]" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/**
 * Entity detail skeleton — header block + section blocks
 * Used on: task detail, incident detail, lead detail, opportunity detail
 */
export function EntityDetailSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonPulse className="h-12 w-full max-w-[160px]" />

      <Card>
        <CardContent className="space-y-4 p-4">
          <SkeletonPulse className="h-6 w-2/3 max-w-[240px]" />
          <div className="flex flex-wrap gap-2">
            <SkeletonPulse className="h-6 w-16 shrink-0 rounded-full" />
            <SkeletonPulse className="h-6 w-20 shrink-0 rounded-full" />
          </div>
          <SkeletonPulse className="h-4 w-full" />
          <SkeletonPulse className="h-4 w-3/4 max-w-[320px]" />
          <SkeletonPulse className="h-4 w-1/2 max-w-[200px]" />
          <SkeletonPulse className="h-4 w-2/3 max-w-[260px]" />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-4">
          <SkeletonPulse className="h-6 w-1/3 max-w-[140px]" />
          <SkeletonPulse className="h-12 w-full" />
          <SkeletonPulse className="h-12 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Form skeleton — label + input field placeholders
 * Used on: form loading states
 */
export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <Card>
      <CardContent className="space-y-6 p-4">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-2">
            <SkeletonPulse className="h-4 w-24 max-w-[96px]" />
            <SkeletonPulse className="h-12 w-full" />
          </div>
        ))}
        <SkeletonPulse className="h-12 w-full" />
      </CardContent>
    </Card>
  );
}

/**
 * Page skeleton — header + list skeleton combined
 * Used on: panel pages (tasks, clients, etc.)
 */
export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-1 sm:px-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SkeletonPulse className="h-8 w-32 max-w-[128px]" />
        <SkeletonPulse className="h-12 w-full sm:w-40" />
      </div>
      <EntityListSkeleton rows={4} />
    </div>
  );
}
