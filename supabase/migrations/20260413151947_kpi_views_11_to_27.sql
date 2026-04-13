-- =============================================================================
-- BIS Platform — KPI Materialized Views: KPIs 11-27
-- Authority: WB3 §5.2 (KPI Registry), §5.1 (Analytics Schema)
-- Prompt: P07 of 24 | Views: 38 | Indexes: 38
-- ALL 38 views explicitly defined. No expansion instructions.
-- =============================================================================

-- ═══ KPI 11: kpi_incident_rate (Risk) ═══
-- Formula: COUNT(incident_reported) × 100 / COUNT(task_completed)
-- Scopes: team, dept, org

CREATE MATERIALIZED VIEW analytics.mv_incident_rate_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reported') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reported')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('incident_reported', 'task_completed')
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_incident_rate_team_unique
ON analytics.mv_incident_rate_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_incident_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reported') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reported')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('incident_reported', 'task_completed')
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_incident_rate_dept_unique
ON analytics.mv_incident_rate_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_incident_rate_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reported') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reported')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('incident_reported', 'task_completed')
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_incident_rate_org_unique
ON analytics.mv_incident_rate_org (organization_id, event_date);

-- ═══ KPI 13: kpi_incident_reopen_rate (Risk) ═══
-- Formula: COUNT(incident_reopened) / COUNT(incident_resolved) × 100
-- Scopes: team, dept, org

CREATE MATERIALIZED VIEW analytics.mv_incident_reopen_rate_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reopened')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('incident_resolved', 'incident_reopened')
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_incident_reopen_rate_team_unique
ON analytics.mv_incident_reopen_rate_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_incident_reopen_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reopened')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('incident_resolved', 'incident_reopened')
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_incident_reopen_rate_dept_unique
ON analytics.mv_incident_reopen_rate_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_incident_reopen_rate_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'incident_reopened')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'incident_resolved')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('incident_resolved', 'incident_reopened')
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_incident_reopen_rate_org_unique
ON analytics.mv_incident_reopen_rate_org (organization_id, event_date);

-- ═══ KPI 14: kpi_qualification_rate (Commercial) ═══
-- Formula: COUNT(lead_qualified) / COUNT(lead_created) × 100
-- Scopes: worker, team, dept, org

CREATE MATERIALIZED VIEW analytics.mv_qualification_rate_worker AS
SELECT oe.organization_id, oe.created_by_user_id AS user_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'lead_qualified') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'lead_qualified')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('lead_created', 'lead_qualified')
  AND oe.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_qualification_rate_worker_unique
ON analytics.mv_qualification_rate_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_qualification_rate_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'lead_qualified') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'lead_qualified')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('lead_created', 'lead_qualified')
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_qualification_rate_team_unique
ON analytics.mv_qualification_rate_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_qualification_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'lead_qualified') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'lead_qualified')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('lead_created', 'lead_qualified')
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_qualification_rate_dept_unique
ON analytics.mv_qualification_rate_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_qualification_rate_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'lead_qualified') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'lead_qualified')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'lead_created')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('lead_created', 'lead_qualified')
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_qualification_rate_org_unique
ON analytics.mv_qualification_rate_org (organization_id, event_date);

-- ═══ KPI 15: kpi_win_rate (Commercial) ═══
-- Formula: COUNT(closed_won) / COUNT(closed_won + closed_lost) × 100
-- Scopes: worker, team, dept, org

CREATE MATERIALIZED VIEW analytics.mv_win_rate_worker AS
SELECT oe.organization_id, oe.created_by_user_id AS user_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'opportunity_closed_won') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')) AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'opportunity_closed_won')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost'))::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')
  AND oe.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_win_rate_worker_unique
ON analytics.mv_win_rate_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_win_rate_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'opportunity_closed_won') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')) AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'opportunity_closed_won')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost'))::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_win_rate_team_unique
ON analytics.mv_win_rate_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_win_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'opportunity_closed_won') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')) AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'opportunity_closed_won')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost'))::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_win_rate_dept_unique
ON analytics.mv_win_rate_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_win_rate_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'opportunity_closed_won') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')) AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'opportunity_closed_won')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost'))::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('opportunity_closed_won', 'opportunity_closed_lost')
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_win_rate_org_unique
ON analytics.mv_win_rate_org (organization_id, event_date);

-- ═══ KPI 16: kpi_avg_deal_value (Commercial) ═══
-- Formula: SUM(value_numeric) / COUNT(opportunity_closed_won) — XOF integer
-- Scopes: worker, team, dept, org
-- NOTE: value_numeric stores finalDealValue from opportunity_closed_won payload.

CREATE MATERIALIZED VIEW analytics.mv_avg_deal_value_worker AS
SELECT oe.organization_id, oe.created_by_user_id AS user_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(oe.value_numeric)::BIGINT AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(SUM(oe.value_numeric) / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle = 'opportunity_closed_won'
  AND oe.value_numeric IS NOT NULL AND oe.value_numeric > 0
  AND oe.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_avg_deal_value_worker_unique
ON analytics.mv_avg_deal_value_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_avg_deal_value_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(oe.value_numeric)::BIGINT AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(SUM(oe.value_numeric) / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle = 'opportunity_closed_won'
  AND oe.value_numeric IS NOT NULL AND oe.value_numeric > 0
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_avg_deal_value_team_unique
ON analytics.mv_avg_deal_value_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_avg_deal_value_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(oe.value_numeric)::BIGINT AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(SUM(oe.value_numeric) / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle = 'opportunity_closed_won'
  AND oe.value_numeric IS NOT NULL AND oe.value_numeric > 0
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_avg_deal_value_dept_unique
ON analytics.mv_avg_deal_value_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_avg_deal_value_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(oe.value_numeric)::BIGINT AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(SUM(oe.value_numeric) / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle = 'opportunity_closed_won'
  AND oe.value_numeric IS NOT NULL AND oe.value_numeric > 0
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_avg_deal_value_org_unique
ON analytics.mv_avg_deal_value_org (organization_id, event_date);

-- ═══ KPI 18: kpi_data_quality_score (Governance) ═══
-- Formula: COUNT(validation_passed) / (passed + failed) × 100
-- Scopes: dept, org
-- MVP NOTE: validation_passed/validation_failed events do not exist yet.
-- Views will be EMPTY until §7.2 Data Validation Engine is implemented (P17).

CREATE MATERIALIZED VIEW analytics.mv_data_quality_score_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'validation_passed') AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'validation_passed')::DECIMAL(12,4)
              / COUNT(*)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('validation_passed', 'validation_failed')
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_data_quality_score_dept_unique
ON analytics.mv_data_quality_score_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_data_quality_score_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'validation_passed') AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'validation_passed')::DECIMAL(12,4)
              / COUNT(*)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('validation_passed', 'validation_failed')
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_data_quality_score_org_unique
ON analytics.mv_data_quality_score_org (organization_id, event_date);

-- ═══ KPI 19: kpi_correction_rate (Governance) ═══
-- Formula: COUNT(data_corrected) / COUNT(all active events) × 100
-- Scopes: dept, org
-- MVP NOTE: data_corrected events do not exist yet. Empty until P19.

CREATE MATERIALIZED VIEW analytics.mv_correction_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'data_corrected') AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'data_corrected')::DECIMAL(12,4)
              / COUNT(*)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_correction_rate_dept_unique
ON analytics.mv_correction_rate_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_correction_rate_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'data_corrected') AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'data_corrected')::DECIMAL(12,4)
              / COUNT(*)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_correction_rate_org_unique
ON analytics.mv_correction_rate_org (organization_id, event_date);

-- ═══ KPI 20: kpi_ingestion_latency (Governance) ═══
-- Formula: AVG(created_at - event_timestamp) in seconds
-- Scopes: dept, org
-- NOTE: Only KPI using created_at (system receipt time vs event time).

CREATE MATERIALIZED VIEW analytics.mv_ingestion_latency_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) AS numerator,
    NULL::BIGINT AS denominator,
    ROUND(AVG(EXTRACT(EPOCH FROM (oe.created_at - oe.event_timestamp)))::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_ingestion_latency_dept_unique
ON analytics.mv_ingestion_latency_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_ingestion_latency_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) AS numerator,
    NULL::BIGINT AS denominator,
    ROUND(AVG(EXTRACT(EPOCH FROM (oe.created_at - oe.event_timestamp)))::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_ingestion_latency_org_unique
ON analytics.mv_ingestion_latency_org (organization_id, event_date);

-- ═══ KPI 12: kpi_mttr (Risk) ═══
-- Formula: AVG(resolved_ts - reported_ts) in minutes
-- Uses LATERAL JOIN: pairs each resolution with its most recent report.
-- Scopes: team, dept, org (NO worker per §5.1.6)

CREATE MATERIALIZED VIEW analytics.mv_mttr_team AS
SELECT oe_r.organization_id, oe_r.team_id,
    DATE(oe_r.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_r.event_timestamp - oe_rpt.event_timestamp)) / 60) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_r.event_timestamp - oe_rpt.event_timestamp)) / 60)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_r
JOIN LATERAL (
    SELECT oe_rpt.event_timestamp
    FROM public.operational_event oe_rpt
    WHERE oe_rpt.entity_id = oe_r.entity_id
      AND oe_rpt.event_handle = 'incident_reported'
      AND oe_rpt.record_status = 'active'
      AND oe_rpt.event_timestamp <= oe_r.event_timestamp
    ORDER BY oe_rpt.event_timestamp DESC LIMIT 1
) oe_rpt ON true
WHERE oe_r.record_status = 'active' AND oe_r.event_handle = 'incident_resolved'
  AND oe_r.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_mttr_team_unique
ON analytics.mv_mttr_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_mttr_dept AS
SELECT oe_r.organization_id, oe_r.department_id,
    DATE(oe_r.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_r.event_timestamp - oe_rpt.event_timestamp)) / 60) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_r.event_timestamp - oe_rpt.event_timestamp)) / 60)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_r
JOIN LATERAL (
    SELECT oe_rpt.event_timestamp
    FROM public.operational_event oe_rpt
    WHERE oe_rpt.entity_id = oe_r.entity_id
      AND oe_rpt.event_handle = 'incident_reported'
      AND oe_rpt.record_status = 'active'
      AND oe_rpt.event_timestamp <= oe_r.event_timestamp
    ORDER BY oe_rpt.event_timestamp DESC LIMIT 1
) oe_rpt ON true
WHERE oe_r.record_status = 'active' AND oe_r.event_handle = 'incident_resolved'
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_mttr_dept_unique
ON analytics.mv_mttr_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_mttr_org AS
SELECT oe_r.organization_id,
    DATE(oe_r.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_r.event_timestamp - oe_rpt.event_timestamp)) / 60) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_r.event_timestamp - oe_rpt.event_timestamp)) / 60)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_r
JOIN LATERAL (
    SELECT oe_rpt.event_timestamp
    FROM public.operational_event oe_rpt
    WHERE oe_rpt.entity_id = oe_r.entity_id
      AND oe_rpt.event_handle = 'incident_reported'
      AND oe_rpt.record_status = 'active'
      AND oe_rpt.event_timestamp <= oe_r.event_timestamp
    ORDER BY oe_rpt.event_timestamp DESC LIMIT 1
) oe_rpt ON true
WHERE oe_r.record_status = 'active' AND oe_r.event_handle = 'incident_resolved'
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_mttr_org_unique
ON analytics.mv_mttr_org (organization_id, event_date);

-- ═══ KPI 17: kpi_pipeline_velocity (Commercial) ═══
-- Formula: AVG(close_ts - eval_start_ts) in DAYS
-- Uses LATERAL JOIN: pairs each close_won with its evaluation_started.
-- Scopes: worker, team, dept, org

CREATE MATERIALIZED VIEW analytics.mv_pipeline_velocity_worker AS
SELECT oe_c.organization_id, oe_c.created_by_user_id AS user_id,
    DATE(oe_c.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_e.event_timestamp)) / 86400) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_e.event_timestamp)) / 86400)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_c
JOIN LATERAL (
    SELECT oe_e.event_timestamp FROM public.operational_event oe_e
    WHERE oe_e.entity_id = oe_c.entity_id AND oe_e.event_handle = 'opportunity_evaluation_started'
      AND oe_e.record_status = 'active' AND oe_e.event_timestamp <= oe_c.event_timestamp
    ORDER BY oe_e.event_timestamp DESC LIMIT 1
) oe_e ON true
WHERE oe_c.record_status = 'active' AND oe_c.event_handle = 'opportunity_closed_won'
  AND oe_c.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_pipeline_velocity_worker_unique
ON analytics.mv_pipeline_velocity_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_pipeline_velocity_team AS
SELECT oe_c.organization_id, oe_c.team_id,
    DATE(oe_c.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_e.event_timestamp)) / 86400) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_e.event_timestamp)) / 86400)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_c
JOIN LATERAL (
    SELECT oe_e.event_timestamp FROM public.operational_event oe_e
    WHERE oe_e.entity_id = oe_c.entity_id AND oe_e.event_handle = 'opportunity_evaluation_started'
      AND oe_e.record_status = 'active' AND oe_e.event_timestamp <= oe_c.event_timestamp
    ORDER BY oe_e.event_timestamp DESC LIMIT 1
) oe_e ON true
WHERE oe_c.record_status = 'active' AND oe_c.event_handle = 'opportunity_closed_won'
  AND oe_c.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_pipeline_velocity_team_unique
ON analytics.mv_pipeline_velocity_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_pipeline_velocity_dept AS
SELECT oe_c.organization_id, oe_c.department_id,
    DATE(oe_c.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_e.event_timestamp)) / 86400) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_e.event_timestamp)) / 86400)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_c
JOIN LATERAL (
    SELECT oe_e.event_timestamp FROM public.operational_event oe_e
    WHERE oe_e.entity_id = oe_c.entity_id AND oe_e.event_handle = 'opportunity_evaluation_started'
      AND oe_e.record_status = 'active' AND oe_e.event_timestamp <= oe_c.event_timestamp
    ORDER BY oe_e.event_timestamp DESC LIMIT 1
) oe_e ON true
WHERE oe_c.record_status = 'active' AND oe_c.event_handle = 'opportunity_closed_won'
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_pipeline_velocity_dept_unique
ON analytics.mv_pipeline_velocity_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_pipeline_velocity_org AS
SELECT oe_c.organization_id,
    DATE(oe_c.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_e.event_timestamp)) / 86400) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_e.event_timestamp)) / 86400)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_c
JOIN LATERAL (
    SELECT oe_e.event_timestamp FROM public.operational_event oe_e
    WHERE oe_e.entity_id = oe_c.entity_id AND oe_e.event_handle = 'opportunity_evaluation_started'
      AND oe_e.record_status = 'active' AND oe_e.event_timestamp <= oe_c.event_timestamp
    ORDER BY oe_e.event_timestamp DESC LIMIT 1
) oe_e ON true
WHERE oe_c.record_status = 'active' AND oe_c.event_handle = 'opportunity_closed_won'
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_pipeline_velocity_org_unique
ON analytics.mv_pipeline_velocity_org (organization_id, event_date);

-- ═══════════════════════════════════════════════════════════════════════
-- STRATEGIC COMPOSITE KPIs 21-27 (Tier C — org scope only)
-- Read from Tier B org-scope MVs + kpi_benchmarks for normalization.
-- Normalization: standard = LEAST((val/target)*100, 100)
--                inverse  = GREATEST(100 - (val/target)*100, 0)
-- For KPIs without org scope (first_pass_yield, rework_rate),
-- re-aggregate numerator/denominator from dept scope per §5.2 Rule 3.
-- ═══════════════════════════════════════════════════════════════════════

-- ═══ KPI 21: kpi_execution_health_index ═══
-- Formula: 0.40×completion + 0.30×attendance + 0.30×sla
CREATE MATERIALIZED VIEW analytics.mv_execution_health_index_org AS
SELECT cr.organization_id, cr.event_date,
    NULL::DECIMAL(12,4) AS numerator, NULL::DECIMAL(12,4) AS denominator,
    ROUND(
        0.40 * LEAST(COALESCE(cr.kpi_value, 0) / NULLIF(b1.target_value, 0) * 100, 100)
      + 0.30 * LEAST(COALESCE(ar.kpi_value, 0) / NULLIF(b2.target_value, 0) * 100, 100)
      + 0.30 * LEAST(COALESCE(sla.kpi_value, 0) / NULLIF(b3.target_value, 0) * 100, 100)
    , 4) AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.mv_task_completion_rate_org cr
LEFT JOIN analytics.mv_attendance_rate_org ar
    ON cr.organization_id = ar.organization_id AND cr.event_date = ar.event_date
LEFT JOIN analytics.mv_sla_compliance_rate_org sla
    ON cr.organization_id = sla.organization_id AND cr.event_date = sla.event_date
LEFT JOIN analytics.kpi_benchmarks b1
    ON b1.organization_id = '00000000-0000-0000-0000-000000000000' AND b1.kpi_handle = 'kpi_task_completion_rate'
LEFT JOIN analytics.kpi_benchmarks b2
    ON b2.organization_id = '00000000-0000-0000-0000-000000000000' AND b2.kpi_handle = 'kpi_attendance_rate'
LEFT JOIN analytics.kpi_benchmarks b3
    ON b3.organization_id = '00000000-0000-0000-0000-000000000000' AND b3.kpi_handle = 'kpi_sla_compliance_rate'
WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_execution_health_index_org_unique
ON analytics.mv_execution_health_index_org (organization_id, event_date);

-- ═══ KPI 22: kpi_total_cost_of_risk ═══
-- EXCEPTION: Event-derived strategic KPI (not composite).
-- Reads incident_resolved events with severity-weighted loss values.
-- Formula: SUM(value_numeric × severity_weight) — XOF BIGINT
-- MVP NOTE: estimated_loss_value stored in value_numeric.
-- Incidents WITHOUT loss data are EXCLUDED (not zero-filled).
-- View is empty for tenants with no financial impact data.
-- SEVERITY NOTE: severity_level expected in value_text (critical/high/medium/low).
-- If value_text is NULL or unrecognized, defaults to medium weight (50%).
CREATE MATERIALIZED VIEW analytics.mv_total_cost_of_risk_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(
        oe.value_numeric::BIGINT *
        CASE oe.value_text
            WHEN 'critical' THEN 100
            WHEN 'high' THEN 75
            WHEN 'medium' THEN 50
            WHEN 'low' THEN 25
            ELSE 50
        END / 100
    )::BIGINT AS numerator,
    COUNT(*) AS denominator,
    SUM(
        oe.value_numeric::BIGINT *
        CASE oe.value_text
            WHEN 'critical' THEN 100
            WHEN 'high' THEN 75
            WHEN 'medium' THEN 50
            WHEN 'low' THEN 25
            ELSE 50
        END / 100
    )::BIGINT AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle = 'incident_resolved'
  AND oe.value_numeric IS NOT NULL AND oe.value_numeric > 0
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_total_cost_of_risk_org_unique
ON analytics.mv_total_cost_of_risk_org (organization_id, event_date);

-- ═══ KPI 23: kpi_data_trust_index ═══
-- Formula: 0.50×data_quality + 0.30×(100−correction_rate) + 0.20×ingestion_freshness
-- ingestion_freshness = inverse normalized ingestion_latency
-- MVP NOTE: data_quality + correction views may be empty until P17/P19.
CREATE MATERIALIZED VIEW analytics.mv_data_trust_index_org AS
SELECT il.organization_id, il.event_date,
    NULL::DECIMAL(12,4) AS numerator, NULL::DECIMAL(12,4) AS denominator,
    ROUND(
        0.50 * LEAST(COALESCE(dq.kpi_value, 0) / NULLIF(b1.target_value, 0) * 100, 100)
      + 0.30 * GREATEST(100 - COALESCE(corr.kpi_value, 0) / NULLIF(b2.target_value, 0) * 100, 0)
      + 0.20 * GREATEST(100 - COALESCE(il.kpi_value, 0) / NULLIF(b3.target_value, 0) * 100, 0)
    , 4) AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.mv_ingestion_latency_org il
LEFT JOIN analytics.mv_data_quality_score_org dq
    ON il.organization_id = dq.organization_id AND il.event_date = dq.event_date
LEFT JOIN analytics.mv_correction_rate_org corr
    ON il.organization_id = corr.organization_id AND il.event_date = corr.event_date
LEFT JOIN analytics.kpi_benchmarks b1
    ON b1.organization_id = '00000000-0000-0000-0000-000000000000' AND b1.kpi_handle = 'kpi_data_quality_score'
LEFT JOIN analytics.kpi_benchmarks b2
    ON b2.organization_id = '00000000-0000-0000-0000-000000000000' AND b2.kpi_handle = 'kpi_correction_rate'
LEFT JOIN analytics.kpi_benchmarks b3
    ON b3.organization_id = '00000000-0000-0000-0000-000000000000' AND b3.kpi_handle = 'kpi_ingestion_latency'
WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_data_trust_index_org_unique
ON analytics.mv_data_trust_index_org (organization_id, event_date);

-- ═══ KPI 24: kpi_team_productivity_score ═══
-- DEFERRED: depends on mv_utilization_rate_org (P06 KPI 5)
-- Formula: 0.40×utilization + 0.35×net_execution + 0.25×(100/cycle_time_norm)
-- cycle_time is inverse (lower = better)

-- ═══ KPI 25: kpi_operational_health_score ═══
-- Formula: 0.35×completion + 0.30×attendance + 0.35×sla_compliance
CREATE MATERIALIZED VIEW analytics.mv_operational_health_score_org AS
SELECT cr.organization_id, cr.event_date,
    NULL::DECIMAL(12,4) AS numerator, NULL::DECIMAL(12,4) AS denominator,
    ROUND(
        0.35 * LEAST(COALESCE(cr.kpi_value, 0) / NULLIF(b1.target_value, 0) * 100, 100)
      + 0.30 * LEAST(COALESCE(ar.kpi_value, 0) / NULLIF(b2.target_value, 0) * 100, 100)
      + 0.35 * LEAST(COALESCE(sla.kpi_value, 0) / NULLIF(b3.target_value, 0) * 100, 100)
    , 4) AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.mv_task_completion_rate_org cr
LEFT JOIN analytics.mv_attendance_rate_org ar
    ON cr.organization_id = ar.organization_id AND cr.event_date = ar.event_date
LEFT JOIN analytics.mv_sla_compliance_rate_org sla
    ON cr.organization_id = sla.organization_id AND cr.event_date = sla.event_date
LEFT JOIN analytics.kpi_benchmarks b1
    ON b1.organization_id = '00000000-0000-0000-0000-000000000000' AND b1.kpi_handle = 'kpi_task_completion_rate'
LEFT JOIN analytics.kpi_benchmarks b2
    ON b2.organization_id = '00000000-0000-0000-0000-000000000000' AND b2.kpi_handle = 'kpi_attendance_rate'
LEFT JOIN analytics.kpi_benchmarks b3
    ON b3.organization_id = '00000000-0000-0000-0000-000000000000' AND b3.kpi_handle = 'kpi_sla_compliance_rate'
WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_operational_health_score_org_unique
ON analytics.mv_operational_health_score_org (organization_id, event_date);

-- ═══ KPI 26: kpi_data_integrity_score ═══
-- Formula: 0.40×data_quality + 0.30×(100−correction_rate) + 0.30×(100−rework_rate)
-- rework_rate has no org scope → re-aggregate from dept
CREATE MATERIALIZED VIEW analytics.mv_data_integrity_score_org AS
WITH rr_org AS (
    SELECT organization_id, event_date,
        CASE WHEN SUM(denominator) = 0 THEN NULL
             ELSE ROUND(SUM(numerator)::DECIMAL(12,4) / SUM(denominator)::DECIMAL(12,4) * 100, 4)
        END AS kpi_value
    FROM analytics.mv_rework_rate_dept
    GROUP BY organization_id, event_date
)
SELECT dq.organization_id, dq.event_date,
    NULL::DECIMAL(12,4) AS numerator, NULL::DECIMAL(12,4) AS denominator,
    ROUND(
        0.40 * LEAST(COALESCE(dq.kpi_value, 0) / NULLIF(b1.target_value, 0) * 100, 100)
      + 0.30 * GREATEST(100 - COALESCE(corr.kpi_value, 0) / NULLIF(b2.target_value, 0) * 100, 0)
      + 0.30 * GREATEST(100 - COALESCE(rr.kpi_value, 0) / NULLIF(b3.target_value, 0) * 100, 0)
    , 4) AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.mv_data_quality_score_org dq
LEFT JOIN analytics.mv_correction_rate_org corr
    ON dq.organization_id = corr.organization_id AND dq.event_date = corr.event_date
LEFT JOIN rr_org rr
    ON dq.organization_id = rr.organization_id AND dq.event_date = rr.event_date
LEFT JOIN analytics.kpi_benchmarks b1
    ON b1.organization_id = '00000000-0000-0000-0000-000000000000' AND b1.kpi_handle = 'kpi_data_quality_score'
LEFT JOIN analytics.kpi_benchmarks b2
    ON b2.organization_id = '00000000-0000-0000-0000-000000000000' AND b2.kpi_handle = 'kpi_correction_rate'
LEFT JOIN analytics.kpi_benchmarks b3
    ON b3.organization_id = '00000000-0000-0000-0000-000000000000' AND b3.kpi_handle = 'kpi_rework_rate'
WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_data_integrity_score_org_unique
ON analytics.mv_data_integrity_score_org (organization_id, event_date);

-- ═══ KPI 27: kpi_risk_exposure_index ═══
-- Formula: 0.40×(100−incident_rate) + 0.30×(100/mttr_norm) + 0.30×(100−reopen_rate)
-- All inverse normalization (lower = better for all 3 inputs)
CREATE MATERIALIZED VIEW analytics.mv_risk_exposure_index_org AS
SELECT ir.organization_id, ir.event_date,
    NULL::DECIMAL(12,4) AS numerator, NULL::DECIMAL(12,4) AS denominator,
    ROUND(
        0.40 * GREATEST(100 - COALESCE(ir.kpi_value, 0) / NULLIF(b1.target_value, 0) * 100, 0)
      + 0.30 * GREATEST(100 - COALESCE(mttr.kpi_value, 0) / NULLIF(b2.target_value, 0) * 100, 0)
      + 0.30 * GREATEST(100 - COALESCE(rir.kpi_value, 0) / NULLIF(b3.target_value, 0) * 100, 0)
    , 4) AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.mv_incident_rate_org ir
LEFT JOIN analytics.mv_mttr_org mttr
    ON ir.organization_id = mttr.organization_id AND ir.event_date = mttr.event_date
LEFT JOIN analytics.mv_incident_reopen_rate_org rir
    ON ir.organization_id = rir.organization_id AND ir.event_date = rir.event_date
LEFT JOIN analytics.kpi_benchmarks b1
    ON b1.organization_id = '00000000-0000-0000-0000-000000000000' AND b1.kpi_handle = 'kpi_incident_rate'
LEFT JOIN analytics.kpi_benchmarks b2
    ON b2.organization_id = '00000000-0000-0000-0000-000000000000' AND b2.kpi_handle = 'kpi_mttr'
LEFT JOIN analytics.kpi_benchmarks b3
    ON b3.organization_id = '00000000-0000-0000-0000-000000000000' AND b3.kpi_handle = 'kpi_incident_reopen_rate'
WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_risk_exposure_index_org_unique
ON analytics.mv_risk_exposure_index_org (organization_id, event_date);

-- ═══════════════════════════════════════════════════════════════════════
-- MASTER REFRESH FUNCTIONS
-- ═══════════════════════════════════════════════════════════════════════

-- Tier B refresh: KPIs 11-20 atomic views (31 views)
CREATE OR REPLACE FUNCTION analytics.refresh_kpi_views_11_to_20()
RETURNS void AS $$
BEGIN
    -- KPI 11 (3)
    PERFORM analytics.refresh_view_with_logging('mv_incident_rate_team');
    PERFORM analytics.refresh_view_with_logging('mv_incident_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_incident_rate_org');
    -- KPI 12 (3)
    PERFORM analytics.refresh_view_with_logging('mv_mttr_team');
    PERFORM analytics.refresh_view_with_logging('mv_mttr_dept');
    PERFORM analytics.refresh_view_with_logging('mv_mttr_org');
    -- KPI 13 (3)
    PERFORM analytics.refresh_view_with_logging('mv_incident_reopen_rate_team');
    PERFORM analytics.refresh_view_with_logging('mv_incident_reopen_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_incident_reopen_rate_org');
    -- KPI 14 (4)
    PERFORM analytics.refresh_view_with_logging('mv_qualification_rate_worker');
    PERFORM analytics.refresh_view_with_logging('mv_qualification_rate_team');
    PERFORM analytics.refresh_view_with_logging('mv_qualification_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_qualification_rate_org');
    -- KPI 15 (4)
    PERFORM analytics.refresh_view_with_logging('mv_win_rate_worker');
    PERFORM analytics.refresh_view_with_logging('mv_win_rate_team');
    PERFORM analytics.refresh_view_with_logging('mv_win_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_win_rate_org');
    -- KPI 16 (4)
    PERFORM analytics.refresh_view_with_logging('mv_avg_deal_value_worker');
    PERFORM analytics.refresh_view_with_logging('mv_avg_deal_value_team');
    PERFORM analytics.refresh_view_with_logging('mv_avg_deal_value_dept');
    PERFORM analytics.refresh_view_with_logging('mv_avg_deal_value_org');
    -- KPI 17 (4)
    PERFORM analytics.refresh_view_with_logging('mv_pipeline_velocity_worker');
    PERFORM analytics.refresh_view_with_logging('mv_pipeline_velocity_team');
    PERFORM analytics.refresh_view_with_logging('mv_pipeline_velocity_dept');
    PERFORM analytics.refresh_view_with_logging('mv_pipeline_velocity_org');
    -- KPI 18 (2)
    PERFORM analytics.refresh_view_with_logging('mv_data_quality_score_dept');
    PERFORM analytics.refresh_view_with_logging('mv_data_quality_score_org');
    -- KPI 19 (2)
    PERFORM analytics.refresh_view_with_logging('mv_correction_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_correction_rate_org');
    -- KPI 20 (2)
    PERFORM analytics.refresh_view_with_logging('mv_ingestion_latency_dept');
    PERFORM analytics.refresh_view_with_logging('mv_ingestion_latency_org');
END;
$$ LANGUAGE plpgsql;

-- Tier C refresh: KPIs 21-27 strategic composites (6 views, KPI 24 deferred)
-- Runs AFTER Tier B to ensure input data is fresh
CREATE OR REPLACE FUNCTION analytics.refresh_kpi_composites()
RETURNS void AS $$
BEGIN
    PERFORM analytics.refresh_view_with_logging('mv_execution_health_index_org');
    PERFORM analytics.refresh_view_with_logging('mv_total_cost_of_risk_org');
    PERFORM analytics.refresh_view_with_logging('mv_data_trust_index_org');
    PERFORM analytics.refresh_view_with_logging('mv_operational_health_score_org');
    PERFORM analytics.refresh_view_with_logging('mv_data_integrity_score_org');
    PERFORM analytics.refresh_view_with_logging('mv_risk_exposure_index_org');
END;
$$ LANGUAGE plpgsql;

-- Schedule Tier B: odd minutes (same cycle as P06 KPIs 1-10)
DO $$
BEGIN
    PERFORM cron.schedule('bis-kpi-views-11-to-20', '1-59/2 * * * *',
        'SELECT analytics.refresh_kpi_views_11_to_20()');
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron Tier B schedule skipped: %', SQLERRM;
END $$;

-- Schedule Tier C: every 5 minutes (§5.1.8 — fires AFTER Tier B)
DO $$
BEGIN
    PERFORM cron.schedule('bis-kpi-composites', '*/5 * * * *',
        'SELECT analytics.refresh_kpi_composites()');
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron Tier C schedule skipped: %', SQLERRM;
END $$;
