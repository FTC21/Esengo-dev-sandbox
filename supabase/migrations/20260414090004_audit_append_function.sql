CREATE OR REPLACE FUNCTION audit.append_audit_entry(
  p_table_name TEXT,
  p_record_id TEXT,
  p_action TEXT,
  p_changed_fields JSONB
) RETURNS void AS $$
DECLARE
  v_org_id TEXT;
  v_user_id TEXT;
BEGIN
  v_org_id := current_setting('app.current_organization_id', true);
  v_user_id := COALESCE(
    current_setting('app.current_user_id', true),
    '00000000-0000-0000-0000-000000000000'
  );

  IF v_org_id IS NULL OR v_org_id = '' THEN
    RAISE EXCEPTION 'audit.append_audit_entry requires app.current_organization_id in session context.';
  END IF;

  IF p_action NOT IN ('CREATE', 'UPDATE', 'SOFT_DELETE') THEN
    RAISE EXCEPTION 'Invalid audit action: %. Must be CREATE, UPDATE, or SOFT_DELETE.', p_action;
  END IF;

  INSERT INTO audit.audit_entry (
    audit_id,
    table_name,
    record_id,
    action,
    changed_fields,
    performed_by_user_id,
    organization_id,
    "timestamp"
  ) VALUES (
    gen_random_uuid()::TEXT,
    p_table_name,
    p_record_id,
    p_action,
    p_changed_fields,
    v_user_id,
    v_org_id,
    NOW()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
