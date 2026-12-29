-- The 7-day edit lock also blocked voiding, so old donations could never be
-- corrected. After the lock, the only change allowed is voiding the donation:
-- every other field must stay the same.
CREATE OR REPLACE FUNCTION public.prevent_edit_after_lock()
RETURNS trigger AS $$
DECLARE
  v_void_fields text[] := ARRAY[
    'is_voided', 'void_reason', 'voided_by', 'voided_at', 'updated_at'
  ];
BEGIN
  IF OLD.edit_locked_at IS NOT NULL AND now() > OLD.edit_locked_at THEN
    IF NOT OLD.is_voided
       AND NEW.is_voided
       AND (to_jsonb(NEW) - v_void_fields) = (to_jsonb(OLD) - v_void_fields)
    THEN
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Edit window expired (7 days). Void and recreate.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
