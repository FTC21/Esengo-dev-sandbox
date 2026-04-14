-- ============================================================================
-- BIS Platform — Data Quality Monitoring Tables (P18)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.dq_monitor_result (
  id SERIAL PRIMARY KEY,
  organization_id TEXT NOT NULL,
  monitor_handle TEXT NOT NULL,
  score DECIMAL(5, 2) NOT NULL,
  raw_value DECIMAL(12, 4),
  unit TEXT NOT NULL,
  details JSONB,
  evaluated_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_dq_org FOREIGN KEY (organization_id) REFERENCES public.organization(organization_id)
);

CREATE TABLE IF NOT EXISTS public.dq_trust_index (
  id SERIAL PRIMARY KEY,
  organization_id TEXT NOT NULL,
  overall_score DECIMAL(5, 2) NOT NULL,
  validation_score DECIMAL(5, 2) NOT NULL,
  freshness_score DECIMAL(5, 2) NOT NULL,
  completeness_score DECIMAL(5, 2) NOT NULL,
  consistency_score DECIMAL(5, 2) NOT NULL,
  trend TEXT NOT NULL,
  evaluated_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT fk_dti_org FOREIGN KEY (organization_id) REFERENCES public.organization(organization_id)
);

CREATE INDEX IF NOT EXISTS idx_dq_result_org_monitor
  ON public.dq_monitor_result (organization_id, monitor_handle, evaluated_at DESC);

CREATE INDEX IF NOT EXISTS idx_dti_org_date
  ON public.dq_trust_index (organization_id, evaluated_at DESC);

ALTER TABLE public.dq_monitor_result ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dq_trust_index ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS dq_result_tenant_read ON public.dq_monitor_result;
CREATE POLICY dq_result_tenant_read ON public.dq_monitor_result
  FOR SELECT
  USING (organization_id = current_setting('app.current_organization_id', true));

DROP POLICY IF EXISTS dti_tenant_read ON public.dq_trust_index;
CREATE POLICY dti_tenant_read ON public.dq_trust_index
  FOR SELECT
  USING (organization_id = current_setting('app.current_organization_id', true));

DROP POLICY IF EXISTS dq_result_tenant_insert ON public.dq_monitor_result;
CREATE POLICY dq_result_tenant_insert ON public.dq_monitor_result
  FOR INSERT
  WITH CHECK (organization_id = current_setting('app.current_organization_id', true));

DROP POLICY IF EXISTS dti_tenant_insert ON public.dq_trust_index;
CREATE POLICY dti_tenant_insert ON public.dq_trust_index
  FOR INSERT
  WITH CHECK (organization_id = current_setting('app.current_organization_id', true));
