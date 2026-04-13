import { getUntypedClient, type TRPCClient } from "@trpc/client";
import type { AppRouter } from "@/server/trpc/router";

/**
 * Runs a queued mutation via the typed tRPC client (path form: "capture.submitTaskStarted").
 */
export async function executeQueuedCaptureMutation(
  client: TRPCClient<AppRouter>,
  procedurePath: string,
  input: unknown,
): Promise<unknown> {
  return getUntypedClient(client).mutation(procedurePath, input);
}
