-- ========================================================
-- CORE TABLES
-- ========================================================
-- These objects were created directly in the Supabase dashboard and were
-- missing from the migrations. Everything here is safe to re-run, so it is a
-- no-op on a database that already has them.

CREATE TABLE IF NOT EXISTS public.currencies (
  code text NOT NULL,
  name text NOT NULL,
  symbol text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  CONSTRAINT currencies_pkey PRIMARY KEY (code)
);
ALTER TABLE public.currencies ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.branches (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  name text NOT NULL,
  country text NOT NULL DEFAULT 'Pakistan',
  currency_code text NOT NULL DEFAULT 'PKR',
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT branches_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT branches_pkey PRIMARY KEY (id),
  CONSTRAINT branches_name_key UNIQUE (name)
);
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.donations (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  branch_id uuid NOT NULL,
  donor_name text NOT NULL,
  donor_phone text,
  amount numeric NOT NULL,
  currency text NOT NULL DEFAULT 'PKR',
  status text NOT NULL DEFAULT 'active',
  void_reason text,
  voided_by uuid,
  voided_at timestamp with time zone,
  created_by uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  edit_locked_at timestamp with time zone NOT NULL DEFAULT (now() + '7 days'::interval),
  is_voided boolean NOT NULL DEFAULT false,
  CONSTRAINT check_donation_status CHECK ((status = ANY (ARRAY['active'::text, 'voided'::text]))),
  CONSTRAINT check_void_reason_required CHECK (((status <> 'voided'::text) OR (void_reason IS NOT NULL))),
  CONSTRAINT donations_amount_check CHECK ((amount > (0)::numeric)),
  CONSTRAINT donations_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE RESTRICT,
  CONSTRAINT donations_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id),
  CONSTRAINT donations_currency_fkey FOREIGN KEY (currency) REFERENCES public.currencies(code),
  CONSTRAINT donations_voided_by_fkey FOREIGN KEY (voided_by) REFERENCES public.users(id),
  CONSTRAINT donations_pkey PRIMARY KEY (id)
);
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.donation_transfers (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  from_branch_id uuid NOT NULL,
  to_branch_id uuid NOT NULL,
  amount_original numeric NOT NULL,
  currency_original text NOT NULL,
  estimated_pkr numeric NOT NULL,
  received_pkr numeric,
  status text NOT NULL DEFAULT 'pending',
  submitted_by uuid NOT NULL,
  received_by uuid,
  submitted_at timestamp with time zone NOT NULL DEFAULT now(),
  received_at timestamp with time zone,
  notes text,
  CONSTRAINT check_different_branches CHECK ((from_branch_id <> to_branch_id)),
  CONSTRAINT check_received_requires_user CHECK (((status <> 'received'::text) OR (received_by IS NOT NULL))),
  CONSTRAINT check_transfer_status CHECK ((status = ANY (ARRAY['pending'::text, 'received'::text, 'rejected'::text]))),
  CONSTRAINT donation_transfers_amount_original_check CHECK ((amount_original > (0)::numeric)),
  CONSTRAINT donation_transfers_estimated_pkr_check CHECK ((estimated_pkr >= (0)::numeric)),
  CONSTRAINT donation_transfers_received_pkr_check CHECK ((received_pkr >= (0)::numeric)),
  CONSTRAINT donation_transfers_currency_fkey FOREIGN KEY (currency_original) REFERENCES public.currencies(code),
  CONSTRAINT donation_transfers_from_branch_fkey FOREIGN KEY (from_branch_id) REFERENCES public.branches(id) ON DELETE RESTRICT,
  CONSTRAINT donation_transfers_received_by_fkey FOREIGN KEY (received_by) REFERENCES public.users(id),
  CONSTRAINT donation_transfers_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES public.users(id),
  CONSTRAINT donation_transfers_to_branch_fkey FOREIGN KEY (to_branch_id) REFERENCES public.branches(id) ON DELETE RESTRICT,
  CONSTRAINT donation_transfers_pkey PRIMARY KEY (id)
);
ALTER TABLE public.donation_transfers ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  expense_number text NOT NULL,
  branch_id uuid NOT NULL,
  created_by uuid NOT NULL,
  approved_by uuid,
  rejected_by uuid,
  voided_by uuid,
  title text NOT NULL,
  description text,
  category text NOT NULL,
  amount numeric NOT NULL,
  currency text NOT NULL,
  fund_source text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  approved_at timestamp with time zone,
  rejected_at timestamp with time zone,
  rejection_reason text,
  is_voided boolean NOT NULL DEFAULT false,
  void_reason text,
  voided_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT check_expense_status CHECK ((status = ANY (ARRAY['draft'::text, 'pending'::text, 'approved'::text, 'rejected'::text]))),
  CONSTRAINT check_fund_source CHECK ((fund_source = ANY (ARRAY['local'::text, 'ho'::text]))),
  CONSTRAINT check_rejection_reason CHECK (((status <> 'rejected'::text) OR (rejection_reason IS NOT NULL))),
  CONSTRAINT check_void_reason CHECK (((is_voided = false) OR (void_reason IS NOT NULL))),
  CONSTRAINT expenses_amount_check CHECK ((amount > (0)::numeric)),
  CONSTRAINT expenses_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id),
  CONSTRAINT expenses_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE RESTRICT,
  CONSTRAINT expenses_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id),
  CONSTRAINT expenses_currency_fkey FOREIGN KEY (currency) REFERENCES public.currencies(code),
  CONSTRAINT expenses_rejected_by_fkey FOREIGN KEY (rejected_by) REFERENCES public.users(id),
  CONSTRAINT expenses_voided_by_fkey FOREIGN KEY (voided_by) REFERENCES public.users(id),
  CONSTRAINT expenses_pkey PRIMARY KEY (id),
  CONSTRAINT expenses_expense_number_key UNIQUE (expense_number)
);
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  branch_id uuid,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  old_data jsonb,
  new_data jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT audit_logs_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id),
  CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id)
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Currencies the API accepts (see currency.enum.ts)
INSERT INTO public.currencies (code, name, symbol) VALUES
  ('AED', 'UAE Dirham', 'AED'),
  ('BHD', 'Bahraini Dinar', 'BHD'),
  ('KWD', 'Kuwaiti Dinar', 'KWD'),
  ('OMR', 'Omani Rial', 'OMR'),
  ('PKR', 'Pakistani Rupee', '₨'),
  ('QAR', 'Qatari Riyal', 'QAR'),
  ('SAR', 'Saudi Riyal', 'SAR'),
  ('USD', 'US Dollar', '$')
ON CONFLICT (code) DO NOTHING;

-- ========================================================
-- USER BRANCH ROLES (table exists, but was changed later)
-- ========================================================
ALTER TABLE public.user_branch_roles
  ADD COLUMN IF NOT EXISTS assigned_by uuid,
  ALTER COLUMN user_id SET NOT NULL,
  ALTER COLUMN branch_id SET NOT NULL,
  ALTER COLUMN branch_role SET NOT NULL,
  ALTER COLUMN assigned_at TYPE timestamp with time zone;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'check_branch_role' AND conrelid = 'public.user_branch_roles'::regclass) THEN
    ALTER TABLE public.user_branch_roles ADD CONSTRAINT check_branch_role CHECK ((branch_role = ANY (ARRAY['branch_admin'::text, 'branch_editor'::text, 'branch_viewer'::text])));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_branch_roles_assigned_by_fkey' AND conrelid = 'public.user_branch_roles'::regclass) THEN
    ALTER TABLE public.user_branch_roles ADD CONSTRAINT user_branch_roles_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.users(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_branch_roles_branch_id_fkey' AND conrelid = 'public.user_branch_roles'::regclass) THEN
    ALTER TABLE public.user_branch_roles ADD CONSTRAINT user_branch_roles_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unique_user_branch' AND conrelid = 'public.user_branch_roles'::regclass) THEN
    ALTER TABLE public.user_branch_roles ADD CONSTRAINT unique_user_branch UNIQUE (user_id, branch_id);
  END IF;
END;
$$;

-- ========================================================
-- INDEXES
-- ========================================================
CREATE INDEX IF NOT EXISTS idx_donation_transfers_from_branch ON public.donation_transfers USING btree (from_branch_id);
CREATE INDEX IF NOT EXISTS idx_donation_transfers_status ON public.donation_transfers USING btree (status);
CREATE INDEX IF NOT EXISTS idx_donations_branch_id ON public.donations USING btree (branch_id);
CREATE INDEX IF NOT EXISTS idx_donations_currency ON public.donations USING btree (currency);
CREATE INDEX IF NOT EXISTS idx_donations_status ON public.donations USING btree (status);
CREATE INDEX IF NOT EXISTS idx_expenses_branch_id ON public.expenses USING btree (branch_id);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON public.expenses USING btree (category);
CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON public.expenses USING btree (expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_fund_source ON public.expenses USING btree (fund_source);
CREATE INDEX IF NOT EXISTS idx_expenses_is_voided ON public.expenses USING btree (is_voided);
CREATE INDEX IF NOT EXISTS idx_expenses_status ON public.expenses USING btree (status);

-- ========================================================
-- FUNCTIONS
-- ========================================================
CREATE OR REPLACE FUNCTION public.get_user_global_role(uid uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
AS $function$
  SELECT global_role FROM public.users WHERE id = uid;
$function$;

CREATE OR REPLACE FUNCTION public.user_has_branch_access(uid uuid, bid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
AS $function$
  SELECT EXISTS(
    SELECT 1 FROM public.user_branch_roles
    WHERE user_id = uid AND branch_id = bid
  );
$function$;

CREATE OR REPLACE FUNCTION public.update_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_expenses_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_edit_after_lock()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF OLD.edit_locked_at IS NOT NULL AND now() > OLD.edit_locked_at THEN
    RAISE EXCEPTION 'Edit window expired (7 days). Void and recreate.';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_editing_approved_expense()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN

  IF OLD.status = 'approved'
     AND OLD.is_voided = false
     AND (
       NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.description IS DISTINCT FROM OLD.description
       OR NEW.category IS DISTINCT FROM OLD.category
       OR NEW.currency IS DISTINCT FROM OLD.currency
       OR NEW.fund_source IS DISTINCT FROM OLD.fund_source
       OR NEW.expense_date IS DISTINCT FROM OLD.expense_date
     )
  THEN
    RAISE EXCEPTION
      'Approved expenses cannot be edited. Void and recreate instead.';
  END IF;

  RETURN NEW;
END;
$function$;

-- ========================================================
-- TRIGGERS
-- ========================================================
CREATE OR REPLACE TRIGGER trg_donations_updated BEFORE UPDATE ON public.donations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE OR REPLACE TRIGGER trg_donation_edit_lock BEFORE UPDATE ON public.donations FOR EACH ROW EXECUTE FUNCTION public.prevent_edit_after_lock();
CREATE OR REPLACE TRIGGER trg_expenses_updated_at BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.update_expenses_updated_at();
CREATE OR REPLACE TRIGGER trg_prevent_editing_approved_expense BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.prevent_editing_approved_expense();

-- ========================================================
-- POLICIES
-- ========================================================
DROP POLICY IF EXISTS user_branch_roles_insert ON public.user_branch_roles;
CREATE POLICY user_branch_roles_insert ON public.user_branch_roles
  FOR INSERT
  WITH CHECK (((public.get_user_global_role(auth.uid()) = ANY (ARRAY['super_admin'::text, 'admin'::text])) OR (EXISTS ( SELECT 1
   FROM public.user_branch_roles ubr
  WHERE ((ubr.user_id = auth.uid()) AND (ubr.branch_id = user_branch_roles.branch_id) AND (ubr.branch_role = 'branch_admin'::text))))));

DROP POLICY IF EXISTS user_branch_roles_select ON public.user_branch_roles;
CREATE POLICY user_branch_roles_select ON public.user_branch_roles
  FOR SELECT
  USING (((public.get_user_global_role(auth.uid()) = ANY (ARRAY['super_admin'::text, 'admin'::text])) OR (user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.user_branch_roles ubr
  WHERE ((ubr.user_id = auth.uid()) AND (ubr.branch_id = user_branch_roles.branch_id) AND (ubr.branch_role = 'branch_admin'::text))))));

DROP POLICY IF EXISTS user_branch_roles_update ON public.user_branch_roles;
CREATE POLICY user_branch_roles_update ON public.user_branch_roles
  FOR UPDATE
  USING (((public.get_user_global_role(auth.uid()) = ANY (ARRAY['super_admin'::text, 'admin'::text])) OR (EXISTS ( SELECT 1
   FROM public.user_branch_roles ubr
  WHERE ((ubr.user_id = auth.uid()) AND (ubr.branch_id = user_branch_roles.branch_id) AND (ubr.branch_role = 'branch_admin'::text))))));

DROP POLICY IF EXISTS audit_logs_select ON public.audit_logs;
CREATE POLICY audit_logs_select ON public.audit_logs
  FOR SELECT
  USING ((public.get_user_global_role(auth.uid()) = ANY (ARRAY['super_admin'::text, 'admin'::text])));
