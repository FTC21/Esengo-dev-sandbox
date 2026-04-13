-- =============================================================================
-- BIS Platform — KPI Materialized Views: KPIs 1-10
-- Authority: WB3 §5.2 (KPI Registry), §5.1 (Analytics Schema)
-- Prompt: P06 of 24 | Views: 37 (KPI 5 deferred in this env)
-- =============================================================================

-- ═══ KPI 1: kpi_task_completion_rate (Execution) ═══
CREATE MATERIALIZED VIEW analytics.mv_task_completion_rate_worker AS
SELECT oe.organization_id, oe.created_by_user_id AS user_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_created') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_created') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'task_created')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle IN ('task_created', 'task_completed')
  AND oe.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_task_completion_rate_worker_unique
ON analytics.mv_task_completion_rate_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_task_completion_rate_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_created') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_created') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'task_created')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle IN ('task_created', 'task_completed')
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_task_completion_rate_team_unique
ON analytics.mv_task_completion_rate_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_task_completion_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_created') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_created') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'task_created')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle IN ('task_created', 'task_completed')
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_task_completion_rate_dept_unique
ON analytics.mv_task_completion_rate_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_task_completion_rate_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_created') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_created') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4)
              / COUNT(*) FILTER (WHERE oe.event_handle = 'task_created')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle IN ('task_created', 'task_completed')
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_task_completion_rate_org_unique
ON analytics.mv_task_completion_rate_org (organization_id, event_date);

-- ═══ KPI 2: kpi_task_volume (Execution) ═══
CREATE MATERIALIZED VIEW analytics.mv_task_volume_worker AS
SELECT oe.organization_id, oe.created_by_user_id AS user_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) AS numerator, NULL::BIGINT AS denominator,
    COUNT(*) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle = 'task_created'
  AND oe.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_task_volume_worker_unique
ON analytics.mv_task_volume_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_task_volume_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) AS numerator, NULL::BIGINT AS denominator,
    COUNT(*) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle = 'task_created'
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_task_volume_team_unique
ON analytics.mv_task_volume_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_task_volume_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) AS numerator, NULL::BIGINT AS denominator,
    COUNT(*) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle = 'task_created'
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_task_volume_dept_unique
ON analytics.mv_task_volume_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_task_volume_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) AS numerator, NULL::BIGINT AS denominator,
    COUNT(*) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active' AND oe.event_handle = 'task_created'
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_task_volume_org_unique
ON analytics.mv_task_volume_org (organization_id, event_date);

-- ═══ KPI 3: kpi_attendance_rate (Execution — MVP PROXY) ═══
CREATE MATERIALIZED VIEW analytics.mv_attendance_rate_worker AS
SELECT oe.organization_id, oe.created_by_user_id AS user_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'attendance_checked_in') AS numerator,
    COUNT(DISTINCT oe.created_by_user_id) AS denominator,
    CASE WHEN COUNT(DISTINCT oe.created_by_user_id) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'attendance_checked_in')::DECIMAL(12,4)
              / COUNT(DISTINCT oe.created_by_user_id)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_attendance_rate_worker_unique
ON analytics.mv_attendance_rate_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_attendance_rate_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'attendance_checked_in') AS numerator,
    COUNT(DISTINCT oe.created_by_user_id) AS denominator,
    CASE WHEN COUNT(DISTINCT oe.created_by_user_id) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'attendance_checked_in')::DECIMAL(12,4)
              / COUNT(DISTINCT oe.created_by_user_id)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_attendance_rate_team_unique
ON analytics.mv_attendance_rate_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_attendance_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'attendance_checked_in') AS numerator,
    COUNT(DISTINCT oe.created_by_user_id) AS denominator,
    CASE WHEN COUNT(DISTINCT oe.created_by_user_id) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'attendance_checked_in')::DECIMAL(12,4)
              / COUNT(DISTINCT oe.created_by_user_id)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_attendance_rate_dept_unique
ON analytics.mv_attendance_rate_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_attendance_rate_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'attendance_checked_in') AS numerator,
    COUNT(DISTINCT oe.created_by_user_id) AS denominator,
    CASE WHEN COUNT(DISTINCT oe.created_by_user_id) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'attendance_checked_in')::DECIMAL(12,4)
              / COUNT(DISTINCT oe.created_by_user_id)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_attendance_rate_org_unique
ON analytics.mv_attendance_rate_org (organization_id, event_date);

-- ═══ KPI 4: kpi_avg_cycle_time (Efficiency) ═══
CREATE MATERIALIZED VIEW analytics.mv_avg_cycle_time_worker AS
SELECT oe_c.organization_id, oe_c.created_by_user_id AS user_id,
    DATE(oe_c.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_s.event_timestamp)) / 60) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_s.event_timestamp)) / 60)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_c
JOIN LATERAL (
    SELECT oe_s.event_timestamp
    FROM public.operational_event oe_s
    WHERE oe_s.entity_id = oe_c.entity_id
      AND oe_s.event_handle = 'task_started'
      AND oe_s.record_status = 'active'
      AND oe_s.event_timestamp <= oe_c.event_timestamp
    ORDER BY oe_s.event_timestamp DESC LIMIT 1
) oe_s ON true
WHERE oe_c.record_status = 'active' AND oe_c.event_handle = 'task_completed'
  AND oe_c.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_avg_cycle_time_worker_unique
ON analytics.mv_avg_cycle_time_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_avg_cycle_time_team AS
SELECT oe_c.organization_id, oe_c.team_id,
    DATE(oe_c.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_s.event_timestamp)) / 60) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_s.event_timestamp)) / 60)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_c
JOIN LATERAL (
    SELECT oe_s.event_timestamp
    FROM public.operational_event oe_s
    WHERE oe_s.entity_id = oe_c.entity_id
      AND oe_s.event_handle = 'task_started'
      AND oe_s.record_status = 'active'
      AND oe_s.event_timestamp <= oe_c.event_timestamp
    ORDER BY oe_s.event_timestamp DESC LIMIT 1
) oe_s ON true
WHERE oe_c.record_status = 'active' AND oe_c.event_handle = 'task_completed'
  AND oe_c.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_avg_cycle_time_team_unique
ON analytics.mv_avg_cycle_time_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_avg_cycle_time_dept AS
SELECT oe_c.organization_id, oe_c.department_id,
    DATE(oe_c.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_s.event_timestamp)) / 60) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_s.event_timestamp)) / 60)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_c
JOIN LATERAL (
    SELECT oe_s.event_timestamp
    FROM public.operational_event oe_s
    WHERE oe_s.entity_id = oe_c.entity_id
      AND oe_s.event_handle = 'task_started'
      AND oe_s.record_status = 'active'
      AND oe_s.event_timestamp <= oe_c.event_timestamp
    ORDER BY oe_s.event_timestamp DESC LIMIT 1
) oe_s ON true
WHERE oe_c.record_status = 'active' AND oe_c.event_handle = 'task_completed'
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_avg_cycle_time_dept_unique
ON analytics.mv_avg_cycle_time_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_avg_cycle_time_org AS
SELECT oe_c.organization_id,
    DATE(oe_c.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_s.event_timestamp)) / 60) AS numerator,
    COUNT(*) AS denominator,
    ROUND(SUM(EXTRACT(EPOCH FROM (oe_c.event_timestamp - oe_s.event_timestamp)) / 60)
        / NULLIF(COUNT(*), 0)::DECIMAL(12,4), 4) AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe_c
JOIN LATERAL (
    SELECT oe_s.event_timestamp
    FROM public.operational_event oe_s
    WHERE oe_s.entity_id = oe_c.entity_id
      AND oe_s.event_handle = 'task_started'
      AND oe_s.record_status = 'active'
      AND oe_s.event_timestamp <= oe_c.event_timestamp
    ORDER BY oe_s.event_timestamp DESC LIMIT 1
) oe_s ON true
WHERE oe_c.record_status = 'active' AND oe_c.event_handle = 'task_completed'
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_avg_cycle_time_org_unique
ON analytics.mv_avg_cycle_time_org (organization_id, event_date);

-- ═══ KPI 5: kpi_utilization_rate (Efficiency — MVP PROXY) ═══
-- DEFERRED: value_numeric not populated. Re-enable when capture maps actualTimeMinutes to value_numeric.
-- CREATE MATERIALIZED VIEW analytics.mv_utilization_rate_worker AS ... WITH NO DATA;
-- CREATE UNIQUE INDEX idx_mv_utilization_rate_worker_unique ON analytics.mv_utilization_rate_worker (organization_id, user_id, event_date);
-- CREATE MATERIALIZED VIEW analytics.mv_utilization_rate_team AS ... WITH NO DATA;
-- CREATE UNIQUE INDEX idx_mv_utilization_rate_team_unique ON analytics.mv_utilization_rate_team (organization_id, team_id, event_date);
-- CREATE MATERIALIZED VIEW analytics.mv_utilization_rate_dept AS ... WITH NO DATA;
-- CREATE UNIQUE INDEX idx_mv_utilization_rate_dept_unique ON analytics.mv_utilization_rate_dept (organization_id, department_id, event_date);
-- CREATE MATERIALIZED VIEW analytics.mv_utilization_rate_org AS ... WITH NO DATA;
-- CREATE UNIQUE INDEX idx_mv_utilization_rate_org_unique ON analytics.mv_utilization_rate_org (organization_id, event_date);

-- ═══ KPI 6: kpi_net_execution_ratio (Efficiency) ═══
CREATE MATERIALIZED VIEW analytics.mv_net_execution_ratio_worker AS
SELECT sd.organization_id, sd.user_id,
    sd.event_date,
    SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'active') AS numerator,
    SUM(sd.duration_minutes) AS denominator,
    CASE WHEN SUM(sd.duration_minutes) = 0 OR SUM(sd.duration_minutes) IS NULL THEN NULL
         ELSE ROUND(SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'active')::DECIMAL(12,4)
              / SUM(sd.duration_minutes)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.state_durations sd
WHERE sd.entity_type = 'task'
  AND sd.user_id IS NOT NULL
GROUP BY sd.organization_id, sd.user_id, sd.event_date WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_net_execution_ratio_worker_unique
ON analytics.mv_net_execution_ratio_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_net_execution_ratio_team AS
SELECT sd.organization_id, sd.team_id,
    sd.event_date,
    SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'active') AS numerator,
    SUM(sd.duration_minutes) AS denominator,
    CASE WHEN SUM(sd.duration_minutes) = 0 OR SUM(sd.duration_minutes) IS NULL THEN NULL
         ELSE ROUND(SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'active')::DECIMAL(12,4)
              / SUM(sd.duration_minutes)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.state_durations sd
WHERE sd.entity_type = 'task'
  AND sd.team_id IS NOT NULL
GROUP BY sd.organization_id, sd.team_id, sd.event_date WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_net_execution_ratio_team_unique
ON analytics.mv_net_execution_ratio_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_net_execution_ratio_dept AS
SELECT sd.organization_id, sd.department_id,
    sd.event_date,
    SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'active') AS numerator,
    SUM(sd.duration_minutes) AS denominator,
    CASE WHEN SUM(sd.duration_minutes) = 0 OR SUM(sd.duration_minutes) IS NULL THEN NULL
         ELSE ROUND(SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'active')::DECIMAL(12,4)
              / SUM(sd.duration_minutes)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.state_durations sd
WHERE sd.entity_type = 'task'
GROUP BY sd.organization_id, sd.department_id, sd.event_date WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_net_execution_ratio_dept_unique
ON analytics.mv_net_execution_ratio_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_net_execution_ratio_org AS
SELECT sd.organization_id,
    sd.event_date,
    SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'active') AS numerator,
    SUM(sd.duration_minutes) AS denominator,
    CASE WHEN SUM(sd.duration_minutes) = 0 OR SUM(sd.duration_minutes) IS NULL THEN NULL
         ELSE ROUND(SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'active')::DECIMAL(12,4)
              / SUM(sd.duration_minutes)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.state_durations sd
WHERE sd.entity_type = 'task'
GROUP BY sd.organization_id, sd.event_date WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_net_execution_ratio_org_unique
ON analytics.mv_net_execution_ratio_org (organization_id, event_date);

-- ═══ KPI 7: kpi_blocked_time_ratio (Efficiency) ═══
CREATE MATERIALIZED VIEW analytics.mv_blocked_time_ratio_worker AS
SELECT sd.organization_id, sd.user_id,
    sd.event_date,
    SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'blocked') AS numerator,
    SUM(sd.duration_minutes) AS denominator,
    CASE WHEN SUM(sd.duration_minutes) = 0 OR SUM(sd.duration_minutes) IS NULL THEN NULL
         ELSE ROUND(SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'blocked')::DECIMAL(12,4)
              / SUM(sd.duration_minutes)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.state_durations sd
WHERE sd.entity_type IN ('task', 'incident')
  AND sd.user_id IS NOT NULL
GROUP BY sd.organization_id, sd.user_id, sd.event_date WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_blocked_time_ratio_worker_unique
ON analytics.mv_blocked_time_ratio_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_blocked_time_ratio_team AS
SELECT sd.organization_id, sd.team_id,
    sd.event_date,
    SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'blocked') AS numerator,
    SUM(sd.duration_minutes) AS denominator,
    CASE WHEN SUM(sd.duration_minutes) = 0 OR SUM(sd.duration_minutes) IS NULL THEN NULL
         ELSE ROUND(SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'blocked')::DECIMAL(12,4)
              / SUM(sd.duration_minutes)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.state_durations sd
WHERE sd.entity_type IN ('task', 'incident')
  AND sd.team_id IS NOT NULL
GROUP BY sd.organization_id, sd.team_id, sd.event_date WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_blocked_time_ratio_team_unique
ON analytics.mv_blocked_time_ratio_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_blocked_time_ratio_dept AS
SELECT sd.organization_id, sd.department_id,
    sd.event_date,
    SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'blocked') AS numerator,
    SUM(sd.duration_minutes) AS denominator,
    CASE WHEN SUM(sd.duration_minutes) = 0 OR SUM(sd.duration_minutes) IS NULL THEN NULL
         ELSE ROUND(SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'blocked')::DECIMAL(12,4)
              / SUM(sd.duration_minutes)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.state_durations sd
WHERE sd.entity_type IN ('task', 'incident')
GROUP BY sd.organization_id, sd.department_id, sd.event_date WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_blocked_time_ratio_dept_unique
ON analytics.mv_blocked_time_ratio_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_blocked_time_ratio_org AS
SELECT sd.organization_id,
    sd.event_date,
    SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'blocked') AS numerator,
    SUM(sd.duration_minutes) AS denominator,
    CASE WHEN SUM(sd.duration_minutes) = 0 OR SUM(sd.duration_minutes) IS NULL THEN NULL
         ELSE ROUND(SUM(sd.duration_minutes) FILTER (WHERE sd.state_type = 'blocked')::DECIMAL(12,4)
              / SUM(sd.duration_minutes)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM analytics.state_durations sd
WHERE sd.entity_type IN ('task', 'incident')
GROUP BY sd.organization_id, sd.event_date WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_blocked_time_ratio_org_unique
ON analytics.mv_blocked_time_ratio_org (organization_id, event_date);

-- ═══ KPI 8: kpi_first_pass_yield (Quality) ═══
CREATE MATERIALIZED VIEW analytics.mv_first_pass_yield_worker AS
SELECT oe.organization_id, oe.created_by_user_id AS user_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')
        - COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(
             (COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')
              - COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened'))::DECIMAL(12,4)
             / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('task_completed', 'task_reopened')
  AND oe.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_first_pass_yield_worker_unique
ON analytics.mv_first_pass_yield_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_first_pass_yield_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')
        - COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(
             (COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')
              - COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened'))::DECIMAL(12,4)
             / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('task_completed', 'task_reopened')
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_first_pass_yield_team_unique
ON analytics.mv_first_pass_yield_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_first_pass_yield_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')
        - COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(
             (COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')
              - COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened'))::DECIMAL(12,4)
             / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('task_completed', 'task_reopened')
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_first_pass_yield_dept_unique
ON analytics.mv_first_pass_yield_dept (organization_id, department_id, event_date);

-- ═══ KPI 9: kpi_rework_rate (Quality) ═══
CREATE MATERIALIZED VIEW analytics.mv_rework_rate_worker AS
SELECT oe.organization_id, oe.created_by_user_id AS user_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened')::DECIMAL(12,4)
             / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('task_completed', 'task_reopened')
  AND oe.created_by_user_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_rework_rate_worker_unique
ON analytics.mv_rework_rate_worker (organization_id, user_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_rework_rate_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened')::DECIMAL(12,4)
             / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('task_completed', 'task_reopened')
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_rework_rate_team_unique
ON analytics.mv_rework_rate_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_rework_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened') AS numerator,
    COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') AS denominator,
    CASE WHEN COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed') = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_handle = 'task_reopened')::DECIMAL(12,4)
             / COUNT(*) FILTER (WHERE oe.event_handle = 'task_completed')::DECIMAL(12,4) * 100, 4)
    END AS kpi_value,
    NOW() AS last_computed_at
FROM public.operational_event oe
WHERE oe.record_status = 'active'
  AND oe.event_handle IN ('task_completed', 'task_reopened')
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_rework_rate_dept_unique
ON analytics.mv_rework_rate_dept (organization_id, department_id, event_date);

-- ═══ KPI 10: kpi_sla_compliance_rate (Compliance) ═══
CREATE MATERIALIZED VIEW analytics.mv_sla_compliance_rate_team AS
SELECT oe.organization_id, oe.team_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_timestamp <= t.due_date) AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_timestamp <= t.due_date)::DECIMAL(12,4)
              / COUNT(*)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value, NOW() AS last_computed_at
FROM public.operational_event oe
JOIN public.task t ON oe.entity_id = t.task_id
WHERE oe.record_status = 'active' AND oe.event_handle = 'task_completed'
  AND oe.team_id IS NOT NULL
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_sla_compliance_rate_team_unique
ON analytics.mv_sla_compliance_rate_team (organization_id, team_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_sla_compliance_rate_dept AS
SELECT oe.organization_id, oe.department_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_timestamp <= t.due_date) AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_timestamp <= t.due_date)::DECIMAL(12,4)
              / COUNT(*)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value, NOW() AS last_computed_at
FROM public.operational_event oe
JOIN public.task t ON oe.entity_id = t.task_id
WHERE oe.record_status = 'active' AND oe.event_handle = 'task_completed'
GROUP BY 1, 2, 3 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_sla_compliance_rate_dept_unique
ON analytics.mv_sla_compliance_rate_dept (organization_id, department_id, event_date);

CREATE MATERIALIZED VIEW analytics.mv_sla_compliance_rate_org AS
SELECT oe.organization_id,
    DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date,
    COUNT(*) FILTER (WHERE oe.event_timestamp <= t.due_date) AS numerator,
    COUNT(*) AS denominator,
    CASE WHEN COUNT(*) = 0 THEN NULL
         ELSE ROUND(COUNT(*) FILTER (WHERE oe.event_timestamp <= t.due_date)::DECIMAL(12,4)
              / COUNT(*)::DECIMAL(12,4) * 100, 4)
    END AS kpi_value, NOW() AS last_computed_at
FROM public.operational_event oe
JOIN public.task t ON oe.entity_id = t.task_id
WHERE oe.record_status = 'active' AND oe.event_handle = 'task_completed'
GROUP BY 1, 2 WITH NO DATA;
CREATE UNIQUE INDEX idx_mv_sla_compliance_rate_org_unique
ON analytics.mv_sla_compliance_rate_org (organization_id, event_date);

-- ═══════════════════════════════════════════════════════════════════════════
-- MASTER REFRESH FUNCTION
-- ═══════════════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION analytics.refresh_kpi_views_1_to_10()
RETURNS void AS $$
BEGIN
    PERFORM analytics.refresh_view_with_logging('mv_task_completion_rate_worker');
    PERFORM analytics.refresh_view_with_logging('mv_task_completion_rate_team');
    PERFORM analytics.refresh_view_with_logging('mv_task_completion_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_task_completion_rate_org');
    PERFORM analytics.refresh_view_with_logging('mv_task_volume_worker');
    PERFORM analytics.refresh_view_with_logging('mv_task_volume_team');
    PERFORM analytics.refresh_view_with_logging('mv_task_volume_dept');
    PERFORM analytics.refresh_view_with_logging('mv_task_volume_org');
    PERFORM analytics.refresh_view_with_logging('mv_attendance_rate_worker');
    PERFORM analytics.refresh_view_with_logging('mv_attendance_rate_team');
    PERFORM analytics.refresh_view_with_logging('mv_attendance_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_attendance_rate_org');
    PERFORM analytics.refresh_view_with_logging('mv_avg_cycle_time_worker');
    PERFORM analytics.refresh_view_with_logging('mv_avg_cycle_time_team');
    PERFORM analytics.refresh_view_with_logging('mv_avg_cycle_time_dept');
    PERFORM analytics.refresh_view_with_logging('mv_avg_cycle_time_org');
    -- DEFERRED: KPI 5 utilization views
    PERFORM analytics.refresh_view_with_logging('mv_net_execution_ratio_worker');
    PERFORM analytics.refresh_view_with_logging('mv_net_execution_ratio_team');
    PERFORM analytics.refresh_view_with_logging('mv_net_execution_ratio_dept');
    PERFORM analytics.refresh_view_with_logging('mv_net_execution_ratio_org');
    PERFORM analytics.refresh_view_with_logging('mv_blocked_time_ratio_worker');
    PERFORM analytics.refresh_view_with_logging('mv_blocked_time_ratio_team');
    PERFORM analytics.refresh_view_with_logging('mv_blocked_time_ratio_dept');
    PERFORM analytics.refresh_view_with_logging('mv_blocked_time_ratio_org');
    PERFORM analytics.refresh_view_with_logging('mv_first_pass_yield_worker');
    PERFORM analytics.refresh_view_with_logging('mv_first_pass_yield_team');
    PERFORM analytics.refresh_view_with_logging('mv_first_pass_yield_dept');
    PERFORM analytics.refresh_view_with_logging('mv_rework_rate_worker');
    PERFORM analytics.refresh_view_with_logging('mv_rework_rate_team');
    PERFORM analytics.refresh_view_with_logging('mv_rework_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_sla_compliance_rate_team');
    PERFORM analytics.refresh_view_with_logging('mv_sla_compliance_rate_dept');
    PERFORM analytics.refresh_view_with_logging('mv_sla_compliance_rate_org');
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
    PERFORM cron.schedule(
        'bis-kpi-views-1-to-10',
        '1-59/2 * * * *',
        'SELECT analytics.refresh_kpi_views_1_to_10()'
    );
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron scheduling skipped: %', SQLERRM;
END $$;
