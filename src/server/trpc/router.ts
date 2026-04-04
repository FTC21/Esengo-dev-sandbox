import { createTRPCRouter } from "./init";

// Import module routers as they are created
// import { authRouter } from "@/modules/auth/router";
// import { captureRouter } from "@/modules/capture/router";

export const appRouter = createTRPCRouter({
  // auth: authRouter,
  // capture: captureRouter,
  // Routers will be added as modules are built
});

export type AppRouter = typeof appRouter;
