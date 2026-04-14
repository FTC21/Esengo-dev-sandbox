CREATE TRIGGER trg_audit_immutable_update
BEFORE UPDATE ON audit.audit_entry
FOR EACH ROW
EXECUTE FUNCTION audit.prevent_modification();
