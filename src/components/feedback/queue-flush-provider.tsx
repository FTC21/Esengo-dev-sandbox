"use client";

import { useEffect } from "react";
import { connectivityMonitor } from "@/lib/connectivity";
import { flushQueue } from "@/lib/queue-flush";
import { callQueuedProcedure } from "@/lib/queue-procedure-resolver";

/** Mounts at workspace level to auto-flush queue on reconnection. */
export function QueueFlushProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const unsubscribe = connectivityMonitor.subscribe(async (state) => {
      if (state === "online") {
        await flushQueue(callQueuedProcedure);
      }
    });

    return unsubscribe;
  }, []);

  return <>{children}</>;
}
