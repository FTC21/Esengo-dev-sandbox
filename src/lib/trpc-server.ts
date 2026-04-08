import "server-only";
import { createCallerFactory } from "@/server/trpc/init";
import { appRouter } from "@/server/trpc/router";
import { createTRPCContext } from "@/server/trpc/init";

const createCaller = createCallerFactory(appRouter);

export async function getServerApi() {
  const ctx = await createTRPCContext();
  return createCaller(ctx);
}
