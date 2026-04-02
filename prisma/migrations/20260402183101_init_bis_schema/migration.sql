-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "audit";

-- CreateTable
CREATE TABLE "organization" (
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "rccm_number" TEXT,
    "country_id" TEXT NOT NULL,
    "currency_id" TEXT NOT NULL,
    "bis_tier" TEXT NOT NULL DEFAULT 'starter',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_pkey" PRIMARY KEY ("organization_id")
);

-- CreateTable
CREATE TABLE "department" (
    "department_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "department_type_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "department_pkey" PRIMARY KEY ("department_id")
);

-- CreateTable
CREATE TABLE "team" (
    "team_id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "team_pkey" PRIMARY KEY ("team_id")
);

-- CreateTable
CREATE TABLE "user" (
    "user_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "department_id" TEXT,
    "team_id" TEXT,
    "role_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "role" (
    "role_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "bis_tier" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_pkey" PRIMARY KEY ("role_id")
);

-- CreateTable
CREATE TABLE "permission" (
    "permission_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sensitivity" TEXT NOT NULL,
    "requires_audit" BOOLEAN NOT NULL DEFAULT true,
    "is_override_capable" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permission_pkey" PRIMARY KEY ("permission_id")
);

-- CreateTable
CREATE TABLE "role_permission" (
    "role_permission_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "permission_id" TEXT NOT NULL,

    CONSTRAINT "role_permission_pkey" PRIMARY KEY ("role_permission_id")
);

-- CreateTable
CREATE TABLE "ref_status" (
    "status_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_status_pkey" PRIMARY KEY ("status_id")
);

-- CreateTable
CREATE TABLE "ref_workflow_status" (
    "workflow_status_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_workflow_status_pkey" PRIMARY KEY ("workflow_status_id")
);

-- CreateTable
CREATE TABLE "ref_priority" (
    "priority_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_priority_pkey" PRIMARY KEY ("priority_id")
);

-- CreateTable
CREATE TABLE "ref_activity_type" (
    "activity_type_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_activity_type_pkey" PRIMARY KEY ("activity_type_id")
);

-- CreateTable
CREATE TABLE "ref_country" (
    "country_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_country_pkey" PRIMARY KEY ("country_id")
);

-- CreateTable
CREATE TABLE "ref_currency" (
    "currency_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "symbol" TEXT,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_currency_pkey" PRIMARY KEY ("currency_id")
);

-- CreateTable
CREATE TABLE "ref_unit" (
    "unit_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_unit_pkey" PRIMARY KEY ("unit_id")
);

-- CreateTable
CREATE TABLE "ref_department_type" (
    "department_type_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_department_type_pkey" PRIMARY KEY ("department_type_id")
);

-- CreateTable
CREATE TABLE "ref_client_type" (
    "client_type_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_client_type_pkey" PRIMARY KEY ("client_type_id")
);

-- CreateTable
CREATE TABLE "ref_site_type" (
    "site_type_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_site_type_pkey" PRIMARY KEY ("site_type_id")
);

-- CreateTable
CREATE TABLE "ref_asset_type" (
    "asset_type_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_asset_type_pkey" PRIMARY KEY ("asset_type_id")
);

-- CreateTable
CREATE TABLE "activity_category" (
    "activity_category_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_category_pkey" PRIMARY KEY ("activity_category_id")
);

-- CreateTable
CREATE TABLE "workflow_template" (
    "workflow_template_id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "label_fr" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "states_json" JSONB NOT NULL,
    "transitions_json" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workflow_template_pkey" PRIMARY KEY ("workflow_template_id")
);

-- CreateTable
CREATE TABLE "task" (
    "task_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "team_id" TEXT,
    "assigned_user_id" TEXT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "priority_id" TEXT NOT NULL,
    "workflow_template_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'created',
    "due_date" TIMESTAMP(3) NOT NULL,
    "estimated_minutes" INTEGER,
    "is_billable" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "task_pkey" PRIMARY KEY ("task_id")
);

-- CreateTable
CREATE TABLE "incident" (
    "incident_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "team_id" TEXT,
    "reported_by_user_id" TEXT NOT NULL,
    "severity_level" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'reported',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "incident_pkey" PRIMARY KEY ("incident_id")
);

-- CreateTable
CREATE TABLE "lead" (
    "lead_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "client_id" TEXT,
    "source_channel" TEXT NOT NULL,
    "estimated_deal_value" DECIMAL(65,30),
    "probability_percentage" DECIMAL(65,30),
    "status" TEXT NOT NULL DEFAULT 'created',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lead_pkey" PRIMARY KEY ("lead_id")
);

-- CreateTable
CREATE TABLE "opportunity" (
    "opportunity_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "account_manager_id" TEXT NOT NULL,
    "client_id" TEXT,
    "currency_id" TEXT NOT NULL,
    "estimated_value" DECIMAL(65,30),
    "proposal_value" DECIMAL(65,30),
    "final_deal_value" DECIMAL(65,30),
    "status" TEXT NOT NULL DEFAULT 'evaluation',
    "loss_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "opportunity_pkey" PRIMARY KEY ("opportunity_id")
);

-- CreateTable
CREATE TABLE "project" (
    "project_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "department_id" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_pkey" PRIMARY KEY ("project_id")
);

-- CreateTable
CREATE TABLE "client" (
    "client_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "client_type_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "notes" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_pkey" PRIMARY KEY ("client_id")
);

-- CreateTable
CREATE TABLE "site" (
    "site_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "site_type_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "neighborhood" TEXT,
    "details" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_pkey" PRIMARY KEY ("site_id")
);

-- CreateTable
CREATE TABLE "asset" (
    "asset_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "asset_type_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "asset_pkey" PRIMARY KEY ("asset_id")
);

-- CreateTable
CREATE TABLE "operational_event" (
    "event_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "event_handle" TEXT NOT NULL,
    "activity_type_id" TEXT NOT NULL,
    "source_module_handle" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_by_user_id" TEXT,
    "department_id" TEXT NOT NULL,
    "team_id" TEXT,
    "status_id" TEXT NOT NULL,
    "workflow_status_id" TEXT,
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "event_date" DATE NOT NULL,
    "record_status" TEXT NOT NULL DEFAULT 'active',
    "value_numeric" DECIMAL(65,30),
    "unit_id" TEXT,
    "value_text" TEXT,
    "source_app" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "payload" JSONB,

    CONSTRAINT "operational_event_pkey" PRIMARY KEY ("event_id")
);

-- CreateTable
CREATE TABLE "project_event" (
    "event_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "event_handle" TEXT NOT NULL,
    "activity_type_id" TEXT NOT NULL,
    "source_module_handle" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_by_user_id" TEXT,
    "department_id" TEXT NOT NULL,
    "team_id" TEXT,
    "status_id" TEXT NOT NULL,
    "workflow_status_id" TEXT,
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "event_date" DATE NOT NULL,
    "record_status" TEXT NOT NULL DEFAULT 'active',
    "value_numeric" DECIMAL(65,30),
    "unit_id" TEXT,
    "value_text" TEXT,
    "source_app" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "project_id" TEXT NOT NULL,
    "milestone_id" TEXT,
    "completion_percentage" DECIMAL(65,30),
    "progress_status_rag" TEXT,
    "progress_notes" TEXT,

    CONSTRAINT "project_event_pkey" PRIMARY KEY ("event_id")
);

-- CreateTable
CREATE TABLE "client_event" (
    "event_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "event_handle" TEXT NOT NULL,
    "activity_type_id" TEXT NOT NULL,
    "source_module_handle" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_by_user_id" TEXT,
    "department_id" TEXT NOT NULL,
    "team_id" TEXT,
    "status_id" TEXT NOT NULL,
    "workflow_status_id" TEXT,
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "event_date" DATE NOT NULL,
    "record_status" TEXT NOT NULL DEFAULT 'active',
    "value_numeric" DECIMAL(65,30),
    "unit_id" TEXT,
    "value_text" TEXT,
    "source_app" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "client_id" TEXT NOT NULL,
    "interaction_type" TEXT,
    "interaction_subject" TEXT,
    "interaction_notes" TEXT,
    "sentiment_score" INTEGER,
    "follow_up_required" BOOLEAN,
    "follow_up_date" DATE,

    CONSTRAINT "client_event_pkey" PRIMARY KEY ("event_id")
);

-- CreateTable
CREATE TABLE "site_event" (
    "event_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "event_handle" TEXT NOT NULL,
    "activity_type_id" TEXT NOT NULL,
    "source_module_handle" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_by_user_id" TEXT,
    "department_id" TEXT NOT NULL,
    "team_id" TEXT,
    "status_id" TEXT NOT NULL,
    "workflow_status_id" TEXT,
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "event_date" DATE NOT NULL,
    "record_status" TEXT NOT NULL DEFAULT 'active',
    "value_numeric" DECIMAL(65,30),
    "unit_id" TEXT,
    "value_text" TEXT,
    "source_app" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "site_id" TEXT NOT NULL,

    CONSTRAINT "site_event_pkey" PRIMARY KEY ("event_id")
);

-- CreateTable
CREATE TABLE "asset_event" (
    "event_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "event_handle" TEXT NOT NULL,
    "activity_type_id" TEXT NOT NULL,
    "source_module_handle" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_by_user_id" TEXT,
    "department_id" TEXT NOT NULL,
    "team_id" TEXT,
    "status_id" TEXT NOT NULL,
    "workflow_status_id" TEXT,
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "event_date" DATE NOT NULL,
    "record_status" TEXT NOT NULL DEFAULT 'active',
    "value_numeric" DECIMAL(65,30),
    "unit_id" TEXT,
    "value_text" TEXT,
    "source_app" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "asset_id" TEXT NOT NULL,
    "quantity_used" DECIMAL(65,30),
    "usage_unit_id" TEXT,
    "related_task_id" TEXT,
    "waste_percentage" DECIMAL(65,30),

    CONSTRAINT "asset_event_pkey" PRIMARY KEY ("event_id")
);

-- CreateTable
CREATE TABLE "audit"."audit_entry" (
    "audit_id" TEXT NOT NULL,
    "table_name" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "changed_fields" JSONB,
    "performed_by_user_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_entry_pkey" PRIMARY KEY ("audit_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organization_slug_key" ON "organization"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "role_handle_key" ON "role"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "permission_handle_key" ON "permission"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "role_permission_role_id_permission_id_key" ON "role_permission"("role_id", "permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "ref_status_handle_key" ON "ref_status"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_workflow_status_handle_key" ON "ref_workflow_status"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_priority_handle_key" ON "ref_priority"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_activity_type_handle_key" ON "ref_activity_type"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_country_handle_key" ON "ref_country"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_currency_handle_key" ON "ref_currency"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_unit_handle_key" ON "ref_unit"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_department_type_handle_key" ON "ref_department_type"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_client_type_handle_key" ON "ref_client_type"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_site_type_handle_key" ON "ref_site_type"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "ref_asset_type_handle_key" ON "ref_asset_type"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "activity_category_handle_key" ON "activity_category"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_template_handle_key" ON "workflow_template"("handle");

-- CreateIndex
CREATE INDEX "operational_event_organization_id_idx" ON "operational_event"("organization_id");

-- CreateIndex
CREATE INDEX "operational_event_event_handle_idx" ON "operational_event"("event_handle");

-- CreateIndex
CREATE INDEX "operational_event_event_timestamp_idx" ON "operational_event"("event_timestamp");

-- CreateIndex
CREATE INDEX "operational_event_event_date_idx" ON "operational_event"("event_date");

-- CreateIndex
CREATE INDEX "operational_event_department_id_idx" ON "operational_event"("department_id");

-- CreateIndex
CREATE INDEX "operational_event_user_id_idx" ON "operational_event"("user_id");

-- CreateIndex
CREATE INDEX "operational_event_organization_id_record_status_event_date_idx" ON "operational_event"("organization_id", "record_status", "event_date");

-- CreateIndex
CREATE INDEX "operational_event_organization_id_department_id_event_date_idx" ON "operational_event"("organization_id", "department_id", "event_date");

-- CreateIndex
CREATE INDEX "operational_event_organization_id_user_id_event_date_idx" ON "operational_event"("organization_id", "user_id", "event_date");

-- CreateIndex
CREATE INDEX "operational_event_organization_id_entity_type_entity_id_idx" ON "operational_event"("organization_id", "entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "project_event_organization_id_idx" ON "project_event"("organization_id");

-- CreateIndex
CREATE INDEX "project_event_project_id_idx" ON "project_event"("project_id");

-- CreateIndex
CREATE INDEX "project_event_event_date_idx" ON "project_event"("event_date");

-- CreateIndex
CREATE INDEX "client_event_organization_id_idx" ON "client_event"("organization_id");

-- CreateIndex
CREATE INDEX "client_event_client_id_idx" ON "client_event"("client_id");

-- CreateIndex
CREATE INDEX "client_event_event_date_idx" ON "client_event"("event_date");

-- CreateIndex
CREATE INDEX "site_event_organization_id_idx" ON "site_event"("organization_id");

-- CreateIndex
CREATE INDEX "site_event_site_id_idx" ON "site_event"("site_id");

-- CreateIndex
CREATE INDEX "site_event_event_date_idx" ON "site_event"("event_date");

-- CreateIndex
CREATE INDEX "asset_event_organization_id_idx" ON "asset_event"("organization_id");

-- CreateIndex
CREATE INDEX "asset_event_asset_id_idx" ON "asset_event"("asset_id");

-- CreateIndex
CREATE INDEX "asset_event_event_date_idx" ON "asset_event"("event_date");

-- CreateIndex
CREATE INDEX "audit_entry_organization_id_idx" ON "audit"."audit_entry"("organization_id");

-- CreateIndex
CREATE INDEX "audit_entry_table_name_record_id_idx" ON "audit"."audit_entry"("table_name", "record_id");

-- CreateIndex
CREATE INDEX "audit_entry_timestamp_idx" ON "audit"."audit_entry"("timestamp");

-- AddForeignKey
ALTER TABLE "organization" ADD CONSTRAINT "organization_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "ref_country"("country_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization" ADD CONSTRAINT "organization_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "ref_currency"("currency_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department" ADD CONSTRAINT "department_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department" ADD CONSTRAINT "department_department_type_id_fkey" FOREIGN KEY ("department_type_id") REFERENCES "ref_department_type"("department_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team" ADD CONSTRAINT "team_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team" ADD CONSTRAINT "team_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role"("role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role"("role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permission"("permission_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_priority_id_fkey" FOREIGN KEY ("priority_id") REFERENCES "ref_priority"("priority_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_workflow_template_id_fkey" FOREIGN KEY ("workflow_template_id") REFERENCES "workflow_template"("workflow_template_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident" ADD CONSTRAINT "incident_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident" ADD CONSTRAINT "incident_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident" ADD CONSTRAINT "incident_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident" ADD CONSTRAINT "incident_reported_by_user_id_fkey" FOREIGN KEY ("reported_by_user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead" ADD CONSTRAINT "lead_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead" ADD CONSTRAINT "lead_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead" ADD CONSTRAINT "lead_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead" ADD CONSTRAINT "lead_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "client"("client_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity" ADD CONSTRAINT "opportunity_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity" ADD CONSTRAINT "opportunity_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity" ADD CONSTRAINT "opportunity_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead"("lead_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity" ADD CONSTRAINT "opportunity_account_manager_id_fkey" FOREIGN KEY ("account_manager_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity" ADD CONSTRAINT "opportunity_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "client"("client_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity" ADD CONSTRAINT "opportunity_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "ref_currency"("currency_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client" ADD CONSTRAINT "client_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client" ADD CONSTRAINT "client_client_type_id_fkey" FOREIGN KEY ("client_type_id") REFERENCES "ref_client_type"("client_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site" ADD CONSTRAINT "site_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site" ADD CONSTRAINT "site_site_type_id_fkey" FOREIGN KEY ("site_type_id") REFERENCES "ref_site_type"("site_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset" ADD CONSTRAINT "asset_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset" ADD CONSTRAINT "asset_asset_type_id_fkey" FOREIGN KEY ("asset_type_id") REFERENCES "ref_asset_type"("asset_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_activity_type_id_fkey" FOREIGN KEY ("activity_type_id") REFERENCES "ref_activity_type"("activity_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "ref_status"("status_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_workflow_status_id_fkey" FOREIGN KEY ("workflow_status_id") REFERENCES "ref_workflow_status"("workflow_status_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_event" ADD CONSTRAINT "operational_event_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "ref_unit"("unit_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_activity_type_id_fkey" FOREIGN KEY ("activity_type_id") REFERENCES "ref_activity_type"("activity_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "ref_status"("status_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_workflow_status_id_fkey" FOREIGN KEY ("workflow_status_id") REFERENCES "ref_workflow_status"("workflow_status_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "ref_unit"("unit_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_event" ADD CONSTRAINT "project_event_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_activity_type_id_fkey" FOREIGN KEY ("activity_type_id") REFERENCES "ref_activity_type"("activity_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "ref_status"("status_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_workflow_status_id_fkey" FOREIGN KEY ("workflow_status_id") REFERENCES "ref_workflow_status"("workflow_status_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "ref_unit"("unit_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_event" ADD CONSTRAINT "client_event_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "client"("client_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_activity_type_id_fkey" FOREIGN KEY ("activity_type_id") REFERENCES "ref_activity_type"("activity_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "ref_status"("status_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_workflow_status_id_fkey" FOREIGN KEY ("workflow_status_id") REFERENCES "ref_workflow_status"("workflow_status_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "ref_unit"("unit_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_event" ADD CONSTRAINT "site_event_site_id_fkey" FOREIGN KEY ("site_id") REFERENCES "site"("site_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("team_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_activity_type_id_fkey" FOREIGN KEY ("activity_type_id") REFERENCES "ref_activity_type"("activity_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "ref_status"("status_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_workflow_status_id_fkey" FOREIGN KEY ("workflow_status_id") REFERENCES "ref_workflow_status"("workflow_status_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "ref_unit"("unit_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_event" ADD CONSTRAINT "asset_event_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "asset"("asset_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit"."audit_entry" ADD CONSTRAINT "audit_entry_performed_by_user_id_fkey" FOREIGN KEY ("performed_by_user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit"."audit_entry" ADD CONSTRAINT "audit_entry_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE CASCADE;
