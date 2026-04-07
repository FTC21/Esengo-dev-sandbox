import { createTRPCRouter } from "./init";
import { captureRouter } from "@/modules/capture/router";
import { taskRouter } from "@/modules/capture/task-router";

// Import module routers as they are created
// import { authRouter } from "@/modules/auth/router";
// import { captureRouter } from "@/modules/capture/router";

export const appRouter = createTRPCRouter({
  capture: captureRouter,
  task: taskRouter,
  // auth: authRouter,
  // Routers will be added as modules are built
});

export type AppRouter = typeof appRouter;
