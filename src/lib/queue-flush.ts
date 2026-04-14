"use client";

import { MAX_RETRIES, SUCCESS_PACING_MS } from "@/lib/constants";
import { connectivityMonitor } from "@/lib/connectivity";
import { retryQueue } from "@/lib/retry-queue";
import { getRetryDelay } from "@/lib/retry-queue";

type ProcedureResolver = (
  path: string,
  input: unknown,
  token: string,
) => Promise<unknown>;

let isFlushingActive = false;

/** Auto-flush engine — processes all pending queue entries (§3.5.4). */
export async function flushQueue(callProcedure: ProcedureResolver): Promise<void> {
  if (isFlushingActive) return;
  isFlushingActive = true;

  try {
    const entries = retryQueue.getAll().filter((entry) => entry.status !== "failed");

    for (const entry of entries) {
      if (connectivityMonitor.getState() === "offline") break;

      retryQueue.updateEntry(entry.id, {
        status: "retrying",
        lastAttemptAt: new Date().toISOString(),
        attemptCount: entry.attemptCount + 1,
      });

      try {
        await callProcedure(entry.procedurePath, entry.input, entry.submissionToken);
        retryQueue.remove(entry.id);
        connectivityMonitor.reportSuccess();
        await new Promise((resolve) => setTimeout(resolve, SUCCESS_PACING_MS));
      } catch (error: unknown) {
        const typedError = error as { data?: { httpStatus?: number }; status?: number; message?: string };
        const httpStatus = typedError?.data?.httpStatus ?? typedError?.status;

        if (httpStatus === 401 || httpStatus === 403) {
          retryQueue.updateEntry(entry.id, { status: "pending" });
          break;
        }

        if (entry.attemptCount + 1 >= MAX_RETRIES) {
          retryQueue.updateEntry(entry.id, {
            status: "failed",
            errorMessage: typedError?.message ?? "Échec après plusieurs tentatives",
          });
        } else {
          retryQueue.updateEntry(entry.id, { status: "pending" });
          await new Promise((resolve) =>
            setTimeout(resolve, getRetryDelay(entry.attemptCount)),
          );
        }
      }
    }
  } finally {
    isFlushingActive = false;
  }
}
