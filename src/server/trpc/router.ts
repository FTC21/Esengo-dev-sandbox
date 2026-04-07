import { createTRPCRouter } from "./init";
import { captureRouter } from "@/modules/capture/router";

// Import module routers as they are created
// import { authRouter } from "@/modules/auth/router";
// import { captureRouter } from "@/modules/capture/router";

export const appRouter = createTRPCRouter({
  capture: captureRouter,
  // auth: authRouter,
  // Routers will be added as modules are built
});

export type AppRouter = typeof appRouter;
