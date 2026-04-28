import { createTRPCRouter } from "./init";
import { captureRouter } from "@/modules/capture/router";
import { lookupRouter } from "@/modules/capture/lookup-router";
import { workflowRouter } from "@/modules/workflow/router";
import { kpiTargetRouter } from "@/server/routers/kpiTarget";
import { analyticsRouter } from "@/server/routers/analytics";
import { notificationRouter } from "@/server/routers/notification";
import { auditRouter } from "@/server/routers/audit";
import { correctionRouter } from "@/server/routers/corrections";
import { processingRouter } from "@/server/routers/processing";
import { rbacRouter } from "@/server/routers/rbac";
import { adminRouter } from "@/server/routers/admin";
import { refDataRouter } from "@/server/routers/ref-data";
import { entitySearchRouter } from "@/server/routers/entity-search";
import { quickCreateRouter } from "@/server/routers/quick-create";
import { duplicateCheckRouter } from "@/server/routers/duplicate-check";

// Import module routers as they are created
// import { authRouter } from "@/modules/auth/router";
// import { captureRouter } from "@/modules/capture/router";

export const appRouter = createTRPCRouter({
  capture: captureRouter,
  lookup: lookupRouter,
  workflow: workflowRouter,
  kpiTarget: kpiTargetRouter,
  analytics: analyticsRouter,
  notification: notificationRouter,
  audit: auditRouter,
  corrections: correctionRouter,
  processing: processingRouter,
  rbac: rbacRouter,
  admin: adminRouter,
  refData: refDataRouter,
  entitySearch: entitySearchRouter,
  quickCreate: quickCreateRouter,
  duplicateCheck: duplicateCheckRouter,
  // auth: authRouter,
  // Routers will be added as modules are built
});

export type AppRouter = typeof appRouter;
