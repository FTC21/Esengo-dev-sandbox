-- =============================================================================
-- BIS Platform - Signal Engine
-- Authority: WB3 §5.4 (Signal & Alert Engine)
-- Prompt: P08 of 24
-- =============================================================================

-- ═══════════════════════════════════════════════════════════════════════
-- 1. KPI THRESHOLDS TABLE (runtime read layer for signal evaluation)
-- ═══════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS analytics.kpi_thresholds (
    id                  SERIAL PRIMARY KEY,
    organization_id     TEXT NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000',
    kpi_handle          TEXT NOT NULL,
    threshold_type      TEXT NOT NULL,  -- lower_bound, upper_bound, trend_decline, composite
    threshold_value     DECIMAL(12,4) NOT NULL,
    signal_handle       TEXT NOT NULL,
    severity_level      TEXT NOT NULL,  -- low, medium, high, critical
    eval_frequency      TEXT NOT NULL,  -- daily, weekly, monthly, quarterly
    is_active           BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_kpi_thresholds_unique
ON analytics.kpi_thresholds (organization_id, kpi_handle, threshold_type);

-- 27 system default threshold rows (from §5.4.4 T21 Part C)
INSERT INTO analytics.kpi_thresholds (kpi_handle, threshold_type, threshold_value, signal_handle, severity_level, eval_frequency)
VALUES
    ('kpi_task_completion_rate', 'lower_bound', 85.0000, 'signal_breach', 'high', 'daily'),
    ('kpi_task_volume', 'trend_decline', 70.0000, 'signal_trend_decline', 'medium', 'weekly'),
    ('kpi_attendance_rate', 'lower_bound', 90.0000, 'signal_breach', 'high', 'daily'),
    ('kpi_avg_cycle_time', 'upper_bound', 150.0000, 'signal_warning', 'medium', 'weekly'),
    ('kpi_utilization_rate', 'lower_bound', 60.0000, 'signal_warning', 'medium', 'weekly'),
    ('kpi_net_execution_ratio', 'lower_bound', 50.0000, 'signal_breach', 'high', 'weekly'),
    ('kpi_blocked_time_ratio', 'upper_bound', 30.0000, 'signal_breach', 'high', 'weekly'),
    ('kpi_first_pass_yield', 'lower_bound', 90.0000, 'signal_warning', 'medium', 'weekly'),
    ('kpi_rework_rate', 'upper_bound', 10.0000, 'signal_warning', 'medium', 'weekly'),
    ('kpi_sla_compliance_rate', 'lower_bound', 95.0000, 'signal_breach', 'high', 'daily'),
    ('kpi_incident_rate', 'upper_bound', 20.0000, 'signal_warning', 'medium', 'weekly'),
    ('kpi_mttr', 'upper_bound', 180.0000, 'signal_breach', 'high', 'weekly'),
    ('kpi_incident_reopen_rate', 'upper_bound', 5.0000, 'signal_warning', 'medium', 'monthly'),
    ('kpi_qualification_rate', 'lower_bound', 30.0000, 'signal_warning', 'medium', 'monthly'),
    ('kpi_win_rate', 'lower_bound', 25.0000, 'signal_breach', 'high', 'monthly'),
    ('kpi_avg_deal_value', 'trend_decline', 80.0000, 'signal_trend_decline', 'medium', 'quarterly'),
    ('kpi_pipeline_velocity', 'upper_bound', 90.0000, 'signal_warning', 'medium', 'monthly'),
    ('kpi_data_quality_score', 'lower_bound', 98.0000, 'signal_critical', 'critical', 'daily'),
    ('kpi_correction_rate', 'upper_bound', 5.0000, 'signal_warning', 'medium', 'weekly'),
    ('kpi_ingestion_latency', 'upper_bound', 300.0000, 'signal_data_anomaly', 'high', 'daily'),
    ('kpi_execution_health_index', 'composite', 70.0000, 'signal_critical', 'critical', 'monthly'),
    ('kpi_total_cost_of_risk', 'upper_bound', 1000000.0000, 'signal_breach', 'high', 'monthly'),
    ('kpi_data_trust_index', 'composite', 80.0000, 'signal_critical', 'critical', 'monthly'),
    ('kpi_team_productivity_score', 'composite', 60.0000, 'signal_breach', 'high', 'weekly'),
    ('kpi_operational_health_score', 'composite', 70.0000, 'signal_breach', 'high', 'weekly'),
    ('kpi_data_integrity_score', 'composite', 85.0000, 'signal_critical', 'critical', 'weekly'),
    ('kpi_risk_exposure_index', 'composite', 65.0000, 'signal_breach', 'high', 'monthly');

-- ═══════════════════════════════════════════════════════════════════════
-- 2. SIGNAL EVALUATION FUNCTION (core engine)
-- Evaluates org-scope MVs against kpi_thresholds.
-- Delta-aware with re-entry: ON CONFLICT re-opens resolved signals.
-- MVP: org-scope only. Team/dept evaluation is Phase 4+.
-- ID CONVENTION: gen_random_uuid()::TEXT is used for SQL-generated signal IDs
-- because PL/pgSQL cannot generate CUIDs. Prisma client uses @default(cuid())
-- for application-layer signal creation. Both produce valid TEXT IDs.
-- WARNING BAND NOTE: MVP uses single-threshold evaluation (breach or normal).
-- No derived warning zone. Warning-band detection requires separate threshold
-- rows per KPI, which comes with §5.5 KpiTarget configuration (P09).
-- Signal flapping near boundary is mitigated by unique constraint + re-entry
-- (one signal per KPI/org/date). Full hysteresis is Phase 4+.
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION analytics.sp_evaluate_signals()
RETURNS void AS $$
DECLARE
    rec RECORD;
    v_mv_name TEXT;
    v_kpi_suffix TEXT;
    v_signal_state TEXT;
    v_kpi_value DECIMAL(12,4);
    v_org_id TEXT;
    v_event_date DATE;
    v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
    -- Iterate over all active thresholds
    FOR rec IN
        SELECT t.kpi_handle, t.threshold_type, t.threshold_value,
               t.signal_handle, t.severity_level
        FROM analytics.kpi_thresholds t
        WHERE t.is_active = true
          -- Skip trend_decline for MVP (requires REGR_SLOPE - Phase 4+)
          AND t.threshold_type != 'trend_decline'
    LOOP
        -- Derive MV name: kpi_task_completion_rate -> mv_task_completion_rate_org
        v_kpi_suffix := SUBSTRING(rec.kpi_handle FROM 5);  -- strip 'kpi_'
        v_mv_name := 'analytics.mv_' || v_kpi_suffix || '_org';

        -- Check if the MV exists (handles deferred KPIs like utilization_rate)
        IF NOT EXISTS (
            SELECT 1 FROM pg_matviews
            WHERE schemaname = 'analytics'
              AND matviewname = 'mv_' || v_kpi_suffix || '_org'
        ) THEN
            CONTINUE;  -- Skip KPIs whose org-scope MV doesn't exist
        END IF;

        -- Evaluate each org's latest data (DISTINCT ON = one row per org)
        -- DETERMINISM NOTE: Org-scope MVs have unique index on (organization_id, event_date)
        -- so DISTINCT ON (organization_id) ORDER BY event_date DESC is fully deterministic.
        FOR v_org_id, v_event_date, v_kpi_value IN
            EXECUTE format(
                'SELECT DISTINCT ON (organization_id) '
                'organization_id, event_date, kpi_value '
                'FROM %s '
                'WHERE kpi_value IS NOT NULL '
                'ORDER BY organization_id, event_date DESC',
                v_mv_name
            )
        LOOP
            -- Single-threshold evaluation (MVP - no derived warning band)
            -- Each KPI has ONE threshold -> breach or normal.
            v_signal_state := 'normal';

            IF rec.threshold_type IN ('lower_bound', 'composite') THEN
                IF v_kpi_value < rec.threshold_value THEN
                    v_signal_state := 'breach';
                END IF;
            ELSIF rec.threshold_type = 'upper_bound' THEN
                IF v_kpi_value > rec.threshold_value THEN
                    v_signal_state := 'breach';
                END IF;
            END IF;

            -- Generate signal using the seeded signal_handle + severity_level
            IF v_signal_state = 'breach' THEN
                INSERT INTO public.signal (
                    signal_id, organization_id, kpi_handle, signal_handle,
                    severity_level, kpi_value, threshold_value, threshold_type,
                    scope_level, scope_key, event_date, evaluated_at,
                    status, escalation_level, is_active, record_status
                ) VALUES (
                    gen_random_uuid()::TEXT,
                    v_org_id,
                    rec.kpi_handle,
                    rec.signal_handle,
                    rec.severity_level::public."SignalSeverity",
                    v_kpi_value,
                    rec.threshold_value,
                    rec.threshold_type,
                    'L4',
                    v_org_id,
                    v_event_date,
                    v_now,
                    'open'::public."SignalStatus",
                    0,
                    true,
                    'active'::public."RecordStatus"
                )
                ON CONFLICT (organization_id, kpi_handle, scope_level,
                             scope_key, signal_handle, event_date)
                DO UPDATE SET
                    status = 'open'::public."SignalStatus",
                    kpi_value = EXCLUDED.kpi_value,
                    evaluated_at = EXCLUDED.evaluated_at,
                    escalation_level = 0,
                    updated_at = NOW()
                WHERE public.signal.status = 'resolved';
            END IF;
        END LOOP;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ═══════════════════════════════════════════════════════════════════════
-- 3. ESCALATION EVALUATION FUNCTION
-- Checks open/acknowledged signals against time thresholds.
-- Escalates by incrementing escalation_level.
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION analytics.sp_evaluate_escalations()
RETURNS void AS $$
DECLARE
    rec RECORD;
    v_elapsed_hours DECIMAL;
    v_time_threshold_hours DECIMAL;
BEGIN
    FOR rec IN
        SELECT signal_id, severity_level, escalation_level,
               evaluated_at, status
        FROM public.signal
        WHERE status IN ('open', 'acknowledged')
          AND record_status = 'active'
          AND is_active = true
    LOOP
        v_elapsed_hours := EXTRACT(EPOCH FROM (NOW() - rec.evaluated_at)) / 3600;

        -- Determine time threshold based on current escalation level
        -- §5.4.7: L1->L2=4h, L2->L3=24h, L3->L4=48h, L4->L5=72h
        v_time_threshold_hours := CASE rec.escalation_level
            WHEN 0 THEN 4     -- L1 -> L2
            WHEN 1 THEN 24    -- L2 -> L3
            WHEN 2 THEN 48    -- L3 -> L4
            WHEN 3 THEN 72    -- L4 -> L5
            ELSE NULL         -- L5 = ceiling, no further escalation
        END;

        -- Critical signals escalate immediately (§5.4.7 Path 5)
        IF rec.severity_level::TEXT = 'critical' AND rec.escalation_level < 3 THEN
            v_time_threshold_hours := 0;
        END IF;

        -- Escalate if threshold exceeded and not at ceiling
        IF v_time_threshold_hours IS NOT NULL
           AND v_elapsed_hours > v_time_threshold_hours THEN
            UPDATE public.signal
            SET escalation_level = rec.escalation_level + 1,
                scope_level = CASE rec.escalation_level + 1
                    WHEN 1 THEN 'L2'
                    WHEN 2 THEN 'L3'
                    WHEN 3 THEN 'L4'
                    WHEN 4 THEN 'L5'
                    ELSE scope_level
                END,
                evaluated_at = NOW(),  -- Reset timer for next escalation window
                updated_at = NOW()
            WHERE signal_id = rec.signal_id;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ═══════════════════════════════════════════════════════════════════════
-- 4. INFRASTRUCTURE SIGNAL FUNCTION
-- Monitors refresh_log for failures and stale data.
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION analytics.sp_evaluate_infrastructure()
RETURNS void AS $$
DECLARE
    v_failed_count INT;
    v_stale_count INT;
BEGIN
    -- Check for refresh failures in the last 10 minutes
    SELECT COUNT(*) INTO v_failed_count
    FROM analytics.refresh_log
    WHERE status = 'failed'
      AND refreshed_at > NOW() - INTERVAL '10 minutes';

    IF v_failed_count > 0 THEN
        -- Infrastructure signals are platform-level, not tenant-specific.
        -- Use system default org for global visibility on health dashboard.
        INSERT INTO public.signal (
            signal_id, organization_id, kpi_handle, signal_handle,
            severity_level, kpi_value, threshold_value, threshold_type,
            scope_level, scope_key, event_date, evaluated_at,
            status, escalation_level, is_active, record_status
        ) VALUES (
            gen_random_uuid()::TEXT,
            '00000000-0000-0000-0000-000000000000',
            'system_refresh', 'signal_data_anomaly',
            'high'::public."SignalSeverity",
            v_failed_count, 0, 'infrastructure',
            'L4', '00000000-0000-0000-0000-000000000000',
            CURRENT_DATE, NOW(),
            'open'::public."SignalStatus", 0, true,
            'active'::public."RecordStatus"
        )
        ON CONFLICT (organization_id, kpi_handle, scope_level,
                     scope_key, signal_handle, event_date)
        DO UPDATE SET
            status = 'open'::public."SignalStatus",
            kpi_value = EXCLUDED.kpi_value,
            evaluated_at = EXCLUDED.evaluated_at,
            updated_at = NOW()
        WHERE public.signal.status = 'resolved';
    END IF;

    -- Check for stale Tier B views (no successful refresh in > 5 minutes)
    SELECT COUNT(*) INTO v_stale_count
    FROM (
        SELECT r.view_name, MAX(r.refreshed_at) AS last_refresh
        FROM analytics.refresh_log r
        WHERE r.status IN ('success', 'performance_bottleneck')
        GROUP BY r.view_name
        HAVING MAX(r.refreshed_at) < NOW() - INTERVAL '5 minutes'
    ) stale_views;

    IF v_stale_count > 0 THEN
        INSERT INTO public.signal (
            signal_id, organization_id, kpi_handle, signal_handle,
            severity_level, kpi_value, threshold_value, threshold_type,
            scope_level, scope_key, event_date, evaluated_at,
            status, escalation_level, is_active, record_status
        ) VALUES (
            gen_random_uuid()::TEXT,
            '00000000-0000-0000-0000-000000000000',
            'system_stale_data', 'signal_data_anomaly',
            'high'::public."SignalSeverity",
            v_stale_count, 0, 'infrastructure',
            'L4', '00000000-0000-0000-0000-000000000000',
            CURRENT_DATE, NOW(),
            'open'::public."SignalStatus", 0, true,
            'active'::public."RecordStatus"
        )
        ON CONFLICT (organization_id, kpi_handle, scope_level,
                     scope_key, signal_handle, event_date)
        DO UPDATE SET
            status = 'open'::public."SignalStatus",
            kpi_value = EXCLUDED.kpi_value,
            evaluated_at = EXCLUDED.evaluated_at,
            updated_at = NOW()
        WHERE public.signal.status = 'resolved';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- ═══════════════════════════════════════════════════════════════════════
-- 5. PG_CRON SCHEDULES
-- ═══════════════════════════════════════════════════════════════════════

-- Signal evaluation: every 5 minutes (after Tier C composites refresh)
DO $$
BEGIN
    PERFORM cron.schedule('bis-signal-evaluation', '2-59/5 * * * *',
        'SELECT analytics.sp_evaluate_signals()');
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron signal evaluation skipped: %', SQLERRM;
END $$;

-- Escalation check: every 15 minutes (§5.4.7)
DO $$
BEGIN
    PERFORM cron.schedule('bis-escalation-check', '*/15 * * * *',
        'SELECT analytics.sp_evaluate_escalations()');
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron escalation skipped: %', SQLERRM;
END $$;

-- Infrastructure monitoring: every 5 minutes
DO $$
BEGIN
    PERFORM cron.schedule('bis-infrastructure-check', '3-59/5 * * * *',
        'SELECT analytics.sp_evaluate_infrastructure()');
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron infrastructure skipped: %', SQLERRM;
END $$;
