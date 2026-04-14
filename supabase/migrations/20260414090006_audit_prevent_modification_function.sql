CREATE OR REPLACE FUNCTION audit.prevent_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit entries are immutable. UPDATE and DELETE are prohibited on audit.audit_entry.';
END;
$$ LANGUAGE plpgsql;
