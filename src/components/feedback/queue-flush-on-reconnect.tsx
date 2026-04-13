"use client";

import { useEffect } from "react";
import { api } from "@/lib/trpc";
import { useConnectivityStatus } from "@/lib/connectivity";
import { flushQueue } from "@/lib/queue-flusher";
import { executeQueuedCaptureMutation } from "@/lib/execute-queued-capture-mutation";

/**
 * Drains the sessionStorage retry queue when connectivity is stable (online).
 */
export function QueueFlushOnReconnect() {
  const { state } = useConnectivityStatus();
  const utils = api.useUtils();
  const client = utils.client;

  useEffect(() => {
    if (state !== "online") return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    void flushQueue((procedurePath, input) =>
      executeQueuedCaptureMutation(client, procedurePath, input),
    );
  }, [state, client]);

  return null;
}
