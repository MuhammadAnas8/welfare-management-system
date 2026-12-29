-- The audit page lists the newest entries first, and this table only grows
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC, id);
