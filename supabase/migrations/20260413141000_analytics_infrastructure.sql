-- =============================================================================
-- BIS Platform — Analytics Infrastructure Migration
-- Authority: WB3 §5.1 (Analytics Schema), §5.3.2 (state_durations),
--   §5.3.3 (kpi_benchmarks)
-- Prompt: P05 of 24
-- Date: April 12, 2026
-- =============================================================================

-- ─── 1. CREATE ANALYTICS SCHEMA ──────────────────────────────────────

CREATE SCHEMA IF NOT EXISTS analytics;

COMMENT ON SCHEMA analytics IS
  'BIS Analytics Schema — pre-computed KPI aggregations, materialized views, '
  'and rollup infrastructure. Read-only for application code. '
  'Written ONLY by pg_cron refresh jobs. Authority: §5.1, Convention B9.';

-- ─── 2. REFRESH LOG TABLE ────────────────────────────────────────────
-- Tracks the health of every MV refresh cycle.
-- Authority: §5.1.8

CREATE TABLE IF NOT EXISTS analytics.refresh_log (
    id                  SERIAL PRIMARY KEY,
    view_name           TEXT NOT NULL,
    started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at         TIMESTAMPTZ,
    duration_ms         INTEGER,
    status              TEXT NOT NULL DEFAULT 'running'
                        CHECK (status IN ('running', 'success', 'failed', 'performance_bottleneck')),
    error_message       TEXT,
    rows_affected       INTEGER,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_log_view_status
    ON analytics.refresh_log (view_name, status, started_at DESC);

CREATE INDEX idx_refresh_log_started
    ON analytics.refresh_log (started_at DESC);

COMMENT ON TABLE analytics.refresh_log IS
  'Tracks materialized view refresh health. Feeds §5.4 infrastructure signals '
  '(signal_refresh_failure, signal_stale_data). Authority: §5.1.8.';

-- ─── 3. STATE DURATIONS TABLE ────────────────────────────────────────
-- Pre-computed (entity_id, state_type, duration_minutes) tuples.
-- Consumed by KPIs 6 (net_execution_ratio) and 7 (blocked_time_ratio).
-- Authority: §5.3.2

CREATE TABLE IF NOT EXISTS analytics.state_durations (
    id                  SERIAL PRIMARY KEY,
    organization_id     TEXT NOT NULL,
    entity_type         TEXT NOT NULL,
    entity_id           TEXT NOT NULL,
    state_type          TEXT NOT NULL,
    entered_at          TIMESTAMPTZ NOT NULL,
    exited_at           TIMESTAMPTZ,
    duration_minutes    DECIMAL(12,2),
    team_id             TEXT,
    department_id       TEXT,
    user_id             TEXT,
    event_date          DATE NOT NULL,
    last_computed_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_state_durations_entity
    ON analytics.state_durations (organization_id, entity_type, entity_id, entered_at);

CREATE INDEX idx_state_durations_scope
    ON analytics.state_durations (organization_id, entity_type, state_type, event_date);

COMMENT ON TABLE analytics.state_durations IS
  'Pre-computed time-in-state tuples for KPIs 6/7. Avoids expensive self-joins '
  'in MV definitions. Recomputed by sp_compute_state_durations() on 2-min cycle. '
  'Authority: §5.3.2, §5.2 Rule 7.';

-- ─── 4. STATE DURATION COMPUTATION FUNCTION ──────────────────────────
-- Authority: §5.3.2

CREATE OR REPLACE FUNCTION analytics.sp_compute_state_durations()
RETURNS void AS $$
DECLARE
    v_start TIMESTAMPTZ := clock_timestamp();
    v_window INTERVAL := '2 days';
    v_now TIMESTAMPTZ := clock_timestamp();
    v_rows INTEGER;
BEGIN
    DELETE FROM analytics.state_durations
    WHERE entered_at >= v_now - v_window;

    WITH state_mapping AS (
        SELECT unnest(ARRAY[
            'task_created', 'task_started', 'task_resumed', 'task_paused',
            'task_blocked', 'task_completed', 'task_reopened',
            'incident_reported', 'incident_investigation_started',
            'incident_blocked', 'incident_resolved', 'incident_closed',
            'incident_reopened'
        ]) AS event_handle,
        unnest(ARRAY[
            'initial', 'active', 'active', 'paused',
            'blocked', 'resolved', 'reopened',
            'initial', 'active',
            'blocked', 'resolved', 'final',
            'reopened'
        ]) AS state_type
    )
    INSERT INTO analytics.state_durations (
        organization_id, entity_type, entity_id,
        state_type, entered_at, exited_at, duration_minutes,
        team_id, department_id, user_id, event_date
    )
    SELECT
        oe.organization_id,
        CASE
            WHEN oe.event_handle LIKE 'task_%' THEN 'task'
            WHEN oe.event_handle LIKE 'incident_%' THEN 'incident'
        END AS entity_type,
        oe.entity_id,
        sm.state_type,
        oe.event_timestamp AS entered_at,
        LEAD(oe.event_timestamp) OVER w AS exited_at,
        EXTRACT(EPOCH FROM (
            COALESCE(
                LEAD(oe.event_timestamp) OVER w,
                v_now
            ) - oe.event_timestamp
        )) / 60 AS duration_minutes,
        u.team_id,
        u.department_id,
        oe.created_by_user_id AS user_id,
        DATE(oe.event_timestamp AT TIME ZONE 'UTC') AS event_date
    FROM public.operational_event oe
    JOIN state_mapping sm ON oe.event_handle = sm.event_handle
    LEFT JOIN public."user" u ON oe.created_by_user_id = u.user_id
    WHERE oe.record_status = 'active'
      AND oe.event_timestamp >= v_now - v_window
      AND oe.entity_id IS NOT NULL
    WINDOW w AS (
        PARTITION BY oe.organization_id,
            CASE
                WHEN oe.event_handle LIKE 'task_%' THEN 'task'
                WHEN oe.event_handle LIKE 'incident_%' THEN 'incident'
            END,
            oe.entity_id
        ORDER BY oe.event_timestamp ASC
    );

    GET DIAGNOSTICS v_rows = ROW_COUNT;

    INSERT INTO analytics.refresh_log (view_name, started_at, finished_at, duration_ms, status, rows_affected)
    VALUES (
        'sp_compute_state_durations',
        v_start,
        clock_timestamp(),
        EXTRACT(EPOCH FROM (clock_timestamp() - v_start)) * 1000,
        'success',
        v_rows
    );

EXCEPTION WHEN OTHERS THEN
    RAISE;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION analytics.sp_compute_state_durations() IS
  'Recomputes time-in-state durations for task/incident entities. '
  'Uses sliding 2-day window with DELETE+INSERT (not TRUNCATE). '
  'Runs on 2-min pg_cron cycle (fires before Tier B). '
  'Phase 2 baseline: full window refresh. Phase 4+ may upgrade to '
  'incremental logic with watermark offsets for large-scale deployments. '
  'Authority: §5.3.2.';

-- ─── 5. KPI BENCHMARKS TABLE ─────────────────────────────────────────
-- Normalization metadata for composite KPIs.
-- Consumed by strategic composite views (Tier C).
-- Authority: §5.3.3

CREATE TABLE IF NOT EXISTS analytics.kpi_benchmarks (
    id                  SERIAL PRIMARY KEY,
    organization_id     TEXT NOT NULL,
    kpi_handle          TEXT NOT NULL,
    target_value        DECIMAL(12,4),
    target_value_int    BIGINT,
    min_value           DECIMAL(12,4) DEFAULT 0,
    max_value           DECIMAL(12,4) DEFAULT 100,
    benchmark_source    TEXT NOT NULL DEFAULT 'system_default',
    is_inverse          BOOLEAN NOT NULL DEFAULT false,
    last_updated_at     TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (organization_id, kpi_handle)
);

CREATE INDEX idx_kpi_benchmarks_org
    ON analytics.kpi_benchmarks (organization_id);

COMMENT ON TABLE analytics.kpi_benchmarks IS
  'KPI normalization metadata for composite score computation. '
  'Seeded with system defaults, updated when admin configures targets (§5.5). '
  'Authority: §5.3.3, §5.2 Rules 8/10.';

-- ─── 6. SEED DEFAULT BENCHMARKS ──────────────────────────────────────

INSERT INTO analytics.kpi_benchmarks (organization_id, kpi_handle, target_value, min_value, max_value, benchmark_source, is_inverse)
VALUES
    ('00000000-0000-0000-0000-000000000000', 'kpi_task_completion_rate', 95.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_task_volume', NULL, 0, 1000, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_attendance_rate', 98.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_avg_cycle_time', 480.0000, 0, 2880, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_utilization_rate', 80.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_net_execution_ratio', 75.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_blocked_time_ratio', 10.0000, 0, 100, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_first_pass_yield', 90.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_rework_rate', 5.0000, 0, 100, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_sla_compliance_rate', 95.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_incident_rate', 5.0000, 0, 100, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_mttr', 180.0000, 0, 1440, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_incident_reopen_rate', 5.0000, 0, 100, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_qualification_rate', 30.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_win_rate', 25.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_avg_deal_value', NULL, 0, NULL, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_pipeline_velocity', 60.0000, 0, 365, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_data_quality_score', 98.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_correction_rate', 2.0000, 0, 100, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_ingestion_latency', 1.0000, 0, 60, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_execution_health_index', 70.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_total_cost_of_risk', NULL, 0, NULL, 'system_default', true),
    ('00000000-0000-0000-0000-000000000000', 'kpi_data_trust_index', 80.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_team_productivity_score', 60.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_operational_health_score', 70.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_data_integrity_score', 85.0000, 0, 100, 'system_default', false),
    ('00000000-0000-0000-0000-000000000000', 'kpi_risk_exposure_index', 65.0000, 0, 100, 'system_default', true)
ON CONFLICT (organization_id, kpi_handle) DO NOTHING;

-- ─── 7. PROCEDURAL REFRESH WRAPPER ───────────────────────────────────

CREATE OR REPLACE FUNCTION analytics.refresh_view_with_logging(
    p_view_name TEXT
)
RETURNS void AS $$
DECLARE
    v_start TIMESTAMPTZ := clock_timestamp();
    v_rows INTEGER;
BEGIN
    EXECUTE format('REFRESH MATERIALIZED VIEW CONCURRENTLY analytics.%I', p_view_name);

    EXECUTE format('SELECT COUNT(*) FROM analytics.%I', p_view_name) INTO v_rows;

    INSERT INTO analytics.refresh_log (view_name, started_at, finished_at, duration_ms, status, rows_affected)
    VALUES (
        p_view_name,
        v_start,
        clock_timestamp(),
        EXTRACT(EPOCH FROM (clock_timestamp() - v_start)) * 1000,
        CASE
            WHEN EXTRACT(EPOCH FROM (clock_timestamp() - v_start)) > 30 THEN 'performance_bottleneck'
            ELSE 'success'
        END,
        v_rows
    );

EXCEPTION WHEN OTHERS THEN
    INSERT INTO analytics.refresh_log (view_name, started_at, finished_at, duration_ms, status, error_message)
    VALUES (
        p_view_name,
        v_start,
        clock_timestamp(),
        EXTRACT(EPOCH FROM (clock_timestamp() - v_start)) * 1000,
        'failed',
        SQLERRM
    );
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION analytics.refresh_view_with_logging(TEXT) IS
  'Wraps REFRESH MATERIALIZED VIEW CONCURRENTLY with timing, error handling, '
  'and refresh_log entry. Individual view failures do not block other views. '
  'Performance bottleneck flagged at >30s. Authority: §5.1.8.';

-- ─── 8. PG_CRON SCHEDULING ───────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
    PERFORM cron.schedule(
        'bis-state-durations',
        '*/2 * * * *',
        'SELECT analytics.sp_compute_state_durations()'
    );
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron scheduling skipped (may not be available locally): %', SQLERRM;
    RAISE NOTICE 'Apply via Supabase Studio SQL Editor: SELECT cron.schedule(...)';
END $$;

-- ─── 9. GRANTS ───────────────────────────────────────────────────────

GRANT USAGE ON SCHEMA analytics TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA analytics TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA analytics
    GRANT SELECT ON TABLES TO authenticated;

GRANT EXECUTE ON FUNCTION analytics.refresh_view_with_logging(TEXT) TO postgres;
GRANT EXECUTE ON FUNCTION analytics.sp_compute_state_durations() TO postgres;
