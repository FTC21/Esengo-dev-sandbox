"use client";

import { useMemo, useRef, useState } from "react";
import type { inferRouterOutputs } from "@trpc/server";
import { api } from "@/lib/trpc";
import type { AppRouter } from "@/server/trpc/router";
import { ClientCreationForm } from "@/components/forms/client-creation-form";
import { ClientEditForm } from "@/components/forms/client-edit-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const PAGE_SIZE = 20;

type ClientListItem = inferRouterOutputs<AppRouter>["clients"]["listClients"]["items"][number];

export function ClientsPanel() {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientListItem | null>(null);
  const [appendix, setAppendix] = useState<ClientListItem[]>([]);
  const [tailHasNextPage, setTailHasNextPage] = useState(false);
  const [loadMorePending, setLoadMorePending] = useState(false);
  const nextPageRef = useRef(2);
  const utils = api.useUtils();

  const page1Query = api.clients.listClients.useQuery({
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
    appendix.length === 0
      ? (page1Query.data?.hasNextPage ?? false)
      : tailHasNextPage;

  const handleLoadMore = async () => {
    setLoadMorePending(true);
    try {
      const res = await utils.clients.listClients.fetch({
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
          Clients
        </h2>
        <Button
          type="button"
          className="h-12 w-full sm:w-auto"
          onClick={() => setIsFormVisible((prev) => !prev)}
        >
          {isFormVisible ? "Masquer le formulaire" : "Nouveau client"}
        </Button>
      </div>

      {isFormVisible ? (
        <ClientCreationForm
          onSuccess={() => {
            setAppendix([]);
            nextPageRef.current = 2;
            setTailHasNextPage(false);
            void utils.clients.listClients.invalidate();
          }}
        />
      ) : null}

      {page1Query.isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des clients...</p>
      ) : null}
      {page1Query.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {page1Query.error.message}
        </p>
      ) : null}

      {!page1Query.isLoading && !page1Query.error && items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun client trouvé.</p>
      ) : null}

      <div className="space-y-3">
        {items.map((client) => (
          <Card key={client.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <p className="truncate text-base font-medium text-foreground">{client.name}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{client.clientType.labelFr}</Badge>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 w-full sm:w-auto"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setEditingClient(client);
                      }}
                    >
                      Éditer
                    </Button>
                  </div>
                </div>
              </div>
              {client.phone ? (
                <p className="wrap-break-word text-sm text-muted-foreground">{client.phone}</p>
              ) : null}
              {client.email ? (
                <p className="wrap-break-word text-sm text-muted-foreground">{client.email}</p>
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

      {editingClient ? (
        <ClientEditForm
          client={{
            id: editingClient.id,
            name: editingClient.name,
            clientTypeId: editingClient.clientTypeId,
            phone: editingClient.phone,
            email: editingClient.email,
            notes: editingClient.notes,
          }}
          open={!!editingClient}
          onOpenChange={(open) => {
            if (!open) setEditingClient(null);
          }}
          onSuccess={() => {
            setEditingClient(null);
            void utils.clients.listClients.invalidate();
          }}
        />
      ) : null}
    </section>
  );
}
