"use client";

import { useMemo, useRef, useState } from "react";
import type { inferRouterOutputs } from "@trpc/server";
import { api } from "@/lib/trpc";
import type { AppRouter } from "@/server/trpc/router";
import { EntityListSkeleton } from "@/components/feedback/skeletons";
import { SiteCreationForm } from "@/components/forms/site-creation-form";
import { SiteEditForm } from "@/components/forms/site-edit-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const PAGE_SIZE = 20;

type SiteListItem = inferRouterOutputs<AppRouter>["site"]["listSites"]["items"][number];

export function SitesPanel() {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingSite, setEditingSite] = useState<SiteListItem | null>(null);
  const [appendix, setAppendix] = useState<SiteListItem[]>([]);
  const [tailHasNextPage, setTailHasNextPage] = useState(false);
  const [loadMorePending, setLoadMorePending] = useState(false);
  const nextPageRef = useRef(2);
  const utils = api.useUtils();

  const page1Query = api.site.listSites.useQuery({
    page: 1,
    pageSize: PAGE_SIZE,
    sortField: "name",
    sortOrder: "asc",
  });

  const items = useMemo(
    () => [...(page1Query.data?.items ?? []), ...appendix],
    [page1Query.data, appendix],
  );

  const hasNextPage =
    appendix.length === 0 ? (page1Query.data?.hasNextPage ?? false) : tailHasNextPage;

  const handleLoadMore = async () => {
    setLoadMorePending(true);
    try {
      const res = await utils.site.listSites.fetch({
        page: nextPageRef.current,
        pageSize: PAGE_SIZE,
        sortField: "name",
        sortOrder: "asc",
      });
      nextPageRef.current += 1;
      setAppendix((prev) => [...prev, ...res.items]);
      setTailHasNextPage(res.hasNextPage);
    } finally {
      setLoadMorePending(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="hidden text-2xl font-semibold tracking-tight text-foreground md:block">
          Biens immobiliers
        </h2>
        <Button
          type="button"
          className="h-12 w-full sm:w-auto"
          onClick={() => setIsFormVisible((prev) => !prev)}
        >
          {isFormVisible ? "Masquer le formulaire" : "Nouveau bien"}
        </Button>
      </div>

      {isFormVisible ? (
        <SiteCreationForm
          onSuccess={() => {
            setAppendix([]);
            nextPageRef.current = 2;
            setTailHasNextPage(false);
            void utils.site.listSites.invalidate();
          }}
        />
      ) : null}

      {page1Query.isLoading ? <EntityListSkeleton /> : null}
      {page1Query.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {page1Query.error.message}
        </p>
      ) : null}

      {!page1Query.isLoading && !page1Query.error && items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun bien immobilier trouvé.</p>
      ) : null}

      <div className="space-y-3">
        {items.map((site) => (
          <Card key={site.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <p className="truncate text-base font-medium text-foreground">{site.name}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{site.siteType.labelFr}</Badge>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setEditingSite(site);
                      }}
                    >
                      Éditer
                    </Button>
                  </div>
                </div>
              </div>
              {site.address ? (
                <p className="text-sm text-muted-foreground">{site.address}</p>
              ) : null}
              {site.neighborhood ? (
                <p className="text-sm text-muted-foreground">{site.neighborhood}</p>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>

      {hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="h-12 w-full"
          disabled={loadMorePending}
          onClick={() => void handleLoadMore()}
        >
          {loadMorePending ? "Chargement..." : "Charger plus"}
        </Button>
      ) : null}

      {editingSite ? (
        <SiteEditForm
          site={{
            id: editingSite.id,
            name: editingSite.name,
            siteTypeId: editingSite.siteTypeId,
            address: editingSite.address,
            neighborhood: editingSite.neighborhood,
            details: editingSite.details,
          }}
          open={!!editingSite}
          onOpenChange={(open) => {
            if (!open) setEditingSite(null);
          }}
          onSuccess={() => {
            setEditingSite(null);
            void utils.site.listSites.invalidate();
          }}
        />
      ) : null}
    </section>
  );
}
