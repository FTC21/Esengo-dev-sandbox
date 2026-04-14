"use client";

import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "@/server/trpc/router";

function getBaseUrl() {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "http://localhost:3000";
}

const trpcClient = createTRPCProxyClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${getBaseUrl()}/api/trpc`,
      transformer: superjson,
    }),
  ],
});

/** Resolve a serialized procedure path to an actual tRPC call. */
export async function callQueuedProcedure(
  procedurePath: string,
  input: unknown,
  submissionToken: string,
): Promise<unknown> {
  const enrichedInput = {
    ...(input as Record<string, unknown>),
    submissionToken,
  };

  const procedureMap: Record<string, (value: Record<string, unknown>) => Promise<unknown>> = {
    "capture.submitTaskCreated": (value) =>
      trpcClient.capture.submitTaskCreated.mutate(value as never),
    "capture.submitTaskStarted": (value) =>
      trpcClient.capture.submitTaskStarted.mutate(value as never),
    "capture.submitTaskPaused": (value) =>
      trpcClient.capture.submitTaskPaused.mutate(value as never),
    "capture.submitTaskResumed": (value) =>
      trpcClient.capture.submitTaskResumed.mutate(value as never),
    "capture.submitTaskBlocked": (value) =>
      trpcClient.capture.submitTaskBlocked.mutate(value as never),
    "capture.submitTaskUpdated": (value) =>
      trpcClient.capture.submitTaskUpdated.mutate(value as never),
    "capture.submitTaskCompleted": (value) =>
      trpcClient.capture.submitTaskCompleted.mutate(value as never),
    "capture.submitTaskReopened": (value) =>
      trpcClient.capture.submitTaskReopened.mutate(value as never),
    "capture.submitIncidentReported": (value) =>
      trpcClient.capture.submitIncidentReported.mutate(value as never),
    "capture.submitLeadCreated": (value) =>
      trpcClient.capture.submitLeadCreated.mutate(value as never),
    "capture.submitClientInteraction": (value) =>
      trpcClient.capture.submitClientInteraction.mutate(value as never),
    "capture.submitAssetUsage": (value) =>
      trpcClient.capture.submitAssetUsage.mutate(value as never),
  };

  const procedure = procedureMap[procedurePath];
  if (!procedure) {
    throw new Error(`Unknown queued procedure: ${procedurePath}`);
  }

  return procedure(enrichedInput);
}
