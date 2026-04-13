/*
  Warnings:

  - The `record_status` column on the `asset_event` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `record_status` column on the `client_event` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `record_status` column on the `operational_event` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `record_status` column on the `project_event` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `record_status` column on the `site_event` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Changed the type of `entity_type` on the `operational_event` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('task', 'incident', 'lead', 'opportunity', 'workforce', 'governance');

-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('active', 'archived', 'cancelled', 'logically_deleted', 'quarantined');

-- AlterTable
ALTER TABLE "asset_event" DROP COLUMN "record_status",
ADD COLUMN     "record_status" "RecordStatus" NOT NULL DEFAULT 'active';

-- AlterTable
ALTER TABLE "client_event" DROP COLUMN "record_status",
ADD COLUMN     "record_status" "RecordStatus" NOT NULL DEFAULT 'active';

-- AlterTable
ALTER TABLE "incident" ADD COLUMN     "workflow_template_id" TEXT;

-- AlterTable
ALTER TABLE "lead" ADD COLUMN     "workflow_template_id" TEXT;

-- AlterTable
ALTER TABLE "operational_event" DROP COLUMN "record_status",
ADD COLUMN     "record_status" "RecordStatus" NOT NULL DEFAULT 'active',
DROP COLUMN "entity_type",
ADD COLUMN     "entity_type" "EntityType" NOT NULL;

-- AlterTable
ALTER TABLE "opportunity" ADD COLUMN     "workflow_template_id" TEXT;

-- AlterTable
ALTER TABLE "project_event" DROP COLUMN "record_status",
ADD COLUMN     "record_status" "RecordStatus" NOT NULL DEFAULT 'active';

-- AlterTable
ALTER TABLE "site_event" DROP COLUMN "record_status",
ADD COLUMN     "record_status" "RecordStatus" NOT NULL DEFAULT 'active';

-- CreateIndex
CREATE INDEX "asset_organization_id_idx" ON "asset"("organization_id");

-- CreateIndex
CREATE INDEX "asset_event_organization_id_event_date_idx" ON "asset_event"("organization_id", "event_date");

-- CreateIndex
CREATE INDEX "client_organization_id_idx" ON "client"("organization_id");

-- CreateIndex
CREATE INDEX "client_event_organization_id_event_date_idx" ON "client_event"("organization_id", "event_date");

-- CreateIndex
CREATE INDEX "incident_organization_id_idx" ON "incident"("organization_id");

-- CreateIndex
CREATE INDEX "incident_department_id_idx" ON "incident"("department_id");

-- CreateIndex
CREATE INDEX "lead_organization_id_idx" ON "lead"("organization_id");

-- CreateIndex
CREATE INDEX "lead_department_id_idx" ON "lead"("department_id");

-- CreateIndex
CREATE INDEX "operational_event_organization_id_record_status_event_date_idx" ON "operational_event"("organization_id", "record_status", "event_date");

-- CreateIndex
CREATE INDEX "operational_event_organization_id_entity_type_entity_id_idx" ON "operational_event"("organization_id", "entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "opportunity_organization_id_idx" ON "opportunity"("organization_id");

-- CreateIndex
CREATE INDEX "opportunity_department_id_idx" ON "opportunity"("department_id");

-- CreateIndex
CREATE INDEX "opportunity_lead_id_idx" ON "opportunity"("lead_id");

-- CreateIndex
CREATE INDEX "project_organization_id_idx" ON "project"("organization_id");

-- CreateIndex
CREATE INDEX "project_event_organization_id_event_date_idx" ON "project_event"("organization_id", "event_date");

-- CreateIndex
CREATE INDEX "site_organization_id_idx" ON "site"("organization_id");

-- CreateIndex
CREATE INDEX "site_event_organization_id_event_date_idx" ON "site_event"("organization_id", "event_date");

-- CreateIndex
CREATE INDEX "task_organization_id_idx" ON "task"("organization_id");

-- CreateIndex
CREATE INDEX "task_assigned_user_id_idx" ON "task"("assigned_user_id");

-- CreateIndex
CREATE INDEX "task_department_id_idx" ON "task"("department_id");

-- AddForeignKey
ALTER TABLE "incident" ADD CONSTRAINT "incident_workflow_template_id_fkey" FOREIGN KEY ("workflow_template_id") REFERENCES "workflow_template"("workflow_template_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead" ADD CONSTRAINT "lead_workflow_template_id_fkey" FOREIGN KEY ("workflow_template_id") REFERENCES "workflow_template"("workflow_template_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity" ADD CONSTRAINT "opportunity_workflow_template_id_fkey" FOREIGN KEY ("workflow_template_id") REFERENCES "workflow_template"("workflow_template_id") ON DELETE SET NULL ON UPDATE CASCADE;
