-- ========================================================
-- DONORS, INVITES, AND AUDIT ENTRIES THAT CAN'T GET LOST
-- ========================================================
-- See superpower/later-plan.md

-- ========================================================
-- AUDIT
-- ========================================================
-- The API says who changes what in a header, and this writes the entry in the
-- same transaction. If either fails, neither is saved.
-- Header: {"user": id, "table": name, "actions": [action, ...]}
CREATE FUNCTION public.write_audit_log() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
DECLARE
  v_audit jsonb := NULLIF(NULLIF(current_setting('request.headers', true), '')::jsonb ->> 'x-audit', '')::jsonb;
  v_old jsonb := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END;
  v_new jsonb := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END;
  v_record jsonb := COALESCE(v_new, v_old);
BEGIN
  -- One change can touch other tables too, and those are not separate entries
  IF v_audit IS NULL OR v_audit ->> 'table' <> TG_TABLE_NAME THEN
    RETURN NULL;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Only what changed. null means it was cleared.
    SELECT jsonb_object_agg(key, value) INTO v_new
    FROM jsonb_each(v_new) WHERE value IS DISTINCT FROM v_old -> key;

    IF COALESCE(v_new, '{}') - ARRAY['updated_at', 'updated_by'] = '{}' THEN
      RETURN NULL;
    END IF;
  ELSE
    v_new := jsonb_strip_nulls(v_new);
  END IF;

  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, branch_id, old_data, new_data, created_at)
  -- Several entries of one change stay in order
  SELECT (v_audit ->> 'user')::uuid, action, TG_TABLE_NAME, (v_record ->> 'id')::uuid,
    (v_record ->> 'branch_id')::uuid, v_old, v_new, now() + (position - 1) * interval '1 millisecond'
  FROM jsonb_array_elements_text(v_audit -> 'actions') WITH ORDINALITY AS a (action, position);
  RETURN NULL;
END;
$$;

-- ========================================================
-- DONORS
-- ========================================================
-- A donor belongs to one branch, or to Head Office (NULL), and can move.
-- Donations keep the branch that got the money, so moving changes no totals.
CREATE TABLE public.donors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id),
  name text NOT NULL CHECK (btrim(name) <> ''),
  phone text,
  -- false for people who no longer donate, so nobody reminds them
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);
CREATE INDEX idx_donors_branch ON public.donors (branch_id, name);
ALTER TABLE public.donors ENABLE ROW LEVEL SECURITY;

-- donor_name and donor_phone stay as a copy, for lists, reports and searching
ALTER TABLE public.donations
  ADD COLUMN donor_id uuid REFERENCES public.donors(id),
  -- The first and last month a monthly donation pays for, both as the first of
  -- the month. NULL for a one-time donation.
  ADD COLUMN covers_from date,
  ADD COLUMN covers_to date,
  ADD CONSTRAINT check_covers CHECK (
    (covers_from IS NULL) = (covers_to IS NULL)
    AND EXTRACT(day FROM covers_from) = 1
    AND EXTRACT(day FROM covers_to) = 1
    AND covers_to >= covers_from
    AND covers_to < covers_from + interval '36 months'
  );
CREATE INDEX idx_donations_donor ON public.donations (donor_id, covers_from);

CREATE FUNCTION public.get_donor_key(p_name text, p_phone text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT lower(regexp_replace(btrim(p_name), '\s+', ' ', 'g')) || '|'
    || regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g');
$$;

-- Everyone who has already given. The same name, phone and branch is one person.
WITH people AS (
  INSERT INTO public.donors (branch_id, name, phone, created_by, created_at)
  SELECT DISTINCT ON (branch_id, public.get_donor_key(donor_name, donor_phone))
    branch_id, btrim(donor_name), NULLIF(btrim(donor_phone), ''), created_by, created_at
  FROM public.donations
  WHERE NOT is_voided AND btrim(donor_name) <> ''
  ORDER BY branch_id, public.get_donor_key(donor_name, donor_phone), created_at
  RETURNING 1
)
SELECT count(*) FROM people;

-- The triggers would refuse to touch donations older than 7 days
ALTER TABLE public.donations DISABLE TRIGGER USER;
UPDATE public.donations d SET donor_id = p.id
FROM public.donors p
WHERE p.branch_id IS NOT DISTINCT FROM d.branch_id
  AND public.get_donor_key(p.name, p.phone) = public.get_donor_key(d.donor_name, d.donor_phone);
ALTER TABLE public.donations ENABLE TRIGGER USER;

-- Finds or adds the donor, and refuses to be paid twice for the same month
CREATE FUNCTION public.set_donation_donor() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
DECLARE
  v_is_new boolean := TG_OP = 'INSERT';
  v_donor public.donors;
  v_month date;
BEGIN
  -- A corrected name on its way from the donor
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;
  -- The same form sent twice: let the id refuse it, which the API understands
  IF v_is_new AND EXISTS (SELECT 1 FROM public.donations WHERE id = NEW.id) THEN
    RETURN NEW;
  END IF;

  IF NEW.donor_id IS NOT NULL THEN
    SELECT * INTO v_donor FROM public.donors WHERE id = NEW.donor_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'This donor was not found. Choose them again.';
    END IF;
    IF (v_is_new OR NEW.donor_id IS DISTINCT FROM OLD.donor_id)
       AND v_donor.branch_id IS DISTINCT FROM NEW.branch_id THEN
      RAISE EXCEPTION '% belongs to another branch. Move them to this branch first.', v_donor.name;
    END IF;
  ELSIF v_is_new OR NOT NEW.is_voided THEN
    IF regexp_replace(COALESCE(NEW.donor_phone, ''), '\D', '', 'g') <> '' THEN
      SELECT * INTO v_donor FROM public.donors
      WHERE branch_id IS NOT DISTINCT FROM NEW.branch_id
        AND public.get_donor_key(name, phone) = public.get_donor_key(NEW.donor_name, NEW.donor_phone)
      ORDER BY created_at LIMIT 1;
    END IF;
    IF v_donor.id IS NULL THEN
      INSERT INTO public.donors (branch_id, name, phone, created_by)
      VALUES (NEW.branch_id, btrim(NEW.donor_name), NULLIF(btrim(NEW.donor_phone), ''), NEW.created_by)
      RETURNING * INTO v_donor;
    END IF;
  END IF;

  IF v_donor.id IS NOT NULL THEN
    NEW.donor_id := v_donor.id;
    NEW.donor_name := v_donor.name;
    NEW.donor_phone := v_donor.phone;
  END IF;

  IF NEW.covers_from IS NOT NULL AND NOT NEW.is_voided THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('donor:' || NEW.donor_id, 0));

    SELECT min(GREATEST(covers_from, NEW.covers_from)) INTO v_month
    FROM public.donations
    WHERE donor_id = NEW.donor_id AND id <> NEW.id AND NOT is_voided
      AND covers_from <= NEW.covers_to AND covers_to >= NEW.covers_from;
    IF v_month IS NOT NULL THEN
      RAISE EXCEPTION '% has already paid for %. Choose other months, or record it as a one-time donation.',
        NEW.donor_name, to_char(v_month, 'FMMonth YYYY');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_donation_donor
  BEFORE INSERT OR UPDATE OF donor_id, donor_name, donor_phone, covers_from, covers_to ON public.donations
  FOR EACH ROW EXECUTE FUNCTION public.set_donation_donor();

-- A name is corrected once, on the donor
CREATE FUNCTION public.copy_donor_name() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  UPDATE public.donations SET donor_name = NEW.name, donor_phone = NEW.phone
  WHERE donor_id = NEW.id;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_copy_donor_name AFTER UPDATE ON public.donors
  FOR EACH ROW
  WHEN (NEW.name IS DISTINCT FROM OLD.name OR NEW.phone IS DISTINCT FROM OLD.phone)
  EXECUTE FUNCTION public.copy_donor_name();

-- After 7 days: voiding, as before, and a name corrected on the donor
CREATE OR REPLACE FUNCTION public.prevent_edit_after_lock() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
DECLARE
  v_void_fields text[] := ARRAY['is_voided', 'void_reason', 'voided_by', 'voided_at', 'updated_at'];
  v_donor_fields text[] := ARRAY['donor_name', 'donor_phone'];
BEGIN
  IF OLD.edit_locked_at IS NULL OR now() <= OLD.edit_locked_at THEN
    RETURN NEW;
  END IF;
  IF NOT OLD.is_voided AND NEW.is_voided
     AND (to_jsonb(NEW) - v_void_fields) = (to_jsonb(OLD) - v_void_fields) THEN
    RETURN NEW;
  END IF;
  IF pg_trigger_depth() > 1
     AND (to_jsonb(NEW) - v_donor_fields) = (to_jsonb(OLD) - v_donor_fields) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Edit window expired (7 days). Void and recreate.';
END;
$$;

CREATE VIEW public.donor_summaries WITH (security_invoker = true) AS
SELECT d.id, d.branch_id, d.name, d.phone, d.is_active, d.created_at,
  COALESCE(b.name, 'Head Office') AS branch_name,
  COALESCE(b.currency_code, 'PKR') AS currency,
  given.paid_until, given.last_donation_date, given.donation_count
FROM public.donors d
LEFT JOIN public.branches b ON b.id = d.branch_id
CROSS JOIN LATERAL (
  SELECT max(covers_to) AS paid_until, max(donation_date) AS last_donation_date, count(*) AS donation_count
  FROM public.donations WHERE donor_id = d.id AND NOT is_voided
) given;

-- ========================================================
-- INVITES
-- ========================================================
-- A link that lets a new user choose their password, once. Only a hash is kept,
-- so nobody can read the links from the database.
CREATE TABLE public.user_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamp with time zone NOT NULL,
  accepted_at timestamp with time zone,
  created_by uuid NOT NULL REFERENCES public.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.user_invites ENABLE ROW LEVEL SECURITY;

-- Whoever has a link gets the account's access. If that changes, someone who
-- could not give it themselves may still have the link, so it stops working.
CREATE FUNCTION public.expire_invite() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  UPDATE public.user_invites SET expires_at = now()
  WHERE accepted_at IS NULL AND expires_at > now()
    AND user_id = (to_jsonb(NEW) ->> TG_ARGV[0])::uuid
    -- Except when the person who made the link gives the access
    AND created_by IS DISTINCT FROM (to_jsonb(NEW) ->> 'assigned_by')::uuid;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_expire_invite AFTER UPDATE ON public.users
  FOR EACH ROW WHEN (NEW.global_role IS DISTINCT FROM OLD.global_role)
  EXECUTE FUNCTION public.expire_invite('id');
CREATE TRIGGER trg_expire_invite AFTER INSERT OR UPDATE ON public.user_branch_roles
  FOR EACH ROW EXECUTE FUNCTION public.expire_invite('user_id');

-- ========================================================
-- ACCESS
-- ========================================================
-- Only the API may use these
REVOKE ALL ON public.donors, public.donor_summaries, public.user_invites FROM anon, authenticated;
GRANT ALL ON public.donors, public.donor_summaries, public.user_invites TO service_role;
REVOKE EXECUTE ON FUNCTION public.get_donor_key(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_donor_key(text, text) TO service_role;

DO $$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY['donations', 'expenses', 'donation_transfers', 'branches', 'users',
    'user_branch_roles', 'opening_balances', 'reference_rates', 'donors'] LOOP
    EXECUTE format('CREATE TRIGGER trg_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I
      FOR EACH ROW EXECUTE FUNCTION public.write_audit_log()', v_table);
  END LOOP;
END;
$$;
