import { createTRPCRouter } from "./init";
import { captureRouter } from "@/modules/capture/router";
import { taskRouter } from "@/modules/capture/task-router";
import { incidentRouter } from "@/modules/capture/incident-router";
import { leadRouter } from "@/modules/capture/lead-router";
import { opportunityRouter } from "@/modules/capture/opportunity-router";
import { clientRouter } from "@/modules/capture/client-router";
import { siteRouter } from "@/modules/capture/site-router";
import { projectRouter } from "@/modules/capture/project-router";
import { assetRouter } from "@/modules/capture/asset-router";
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
  task: taskRouter,
  incident: incidentRouter,
  lead: leadRouter,
  opportunity: opportunityRouter,
  /** Not named `client` — collides with tRPC React's built-in `.client` property. */
  clients: clientRouter,
  site: siteRouter,
  project: projectRouter,
  asset: assetRouter,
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
