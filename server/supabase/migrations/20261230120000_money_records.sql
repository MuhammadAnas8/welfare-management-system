-- ========================================================
-- MONEY RECORDS
-- ========================================================
-- See superpower/core-plan.md. Donations straight to Head Office, donation
-- dates, opening balances, reference rates, and 7 days to correct mistakes.

-- ========================================================
-- DONATIONS
-- ========================================================
-- A NULL branch is Head Office, like in donation_transfers.
-- donation_date is when the money was given, created_at when it was recorded.
ALTER TABLE public.donations
  ALTER COLUMN branch_id DROP NOT NULL,
  ADD COLUMN donation_date date,
  -- NULL for donations recorded before this was asked
  ADD COLUMN payment_method text CHECK (payment_method IN ('cash', 'bank', 'wallet'));

-- The triggers would refuse to touch donations older than 7 days
ALTER TABLE public.donations DISABLE TRIGGER USER;
UPDATE public.donations SET donation_date = (created_at AT TIME ZONE 'Asia/Karachi')::date;
ALTER TABLE public.donations ENABLE TRIGGER USER;

ALTER TABLE public.donations
  ALTER COLUMN donation_date SET DEFAULT (now() AT TIME ZONE 'Asia/Karachi')::date,
  ALTER COLUMN donation_date SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_donations_donation_date ON public.donations (donation_date DESC, created_at DESC);

-- ========================================================
-- OPENING BALANCES
-- ========================================================
-- What a branch, or Head Office (NULL), had before its first record here
CREATE TABLE public.opening_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id),
  amount numeric NOT NULL CHECK (amount >= 0),
  updated_by uuid REFERENCES public.users(id),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);
-- One each. A plain unique index would allow Head Office many times.
CREATE UNIQUE INDEX opening_balances_holder_key ON public.opening_balances ((COALESCE(branch_id::text, 'head-office')));
ALTER TABLE public.opening_balances ENABLE ROW LEVEL SECURITY;

-- ========================================================
-- REFERENCE RATES
-- ========================================================
-- What one unit is worth in PKR. Only for estimates, and only until a real
-- transfer sets the rate. Admins can change them.
CREATE TABLE public.reference_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  currency text NOT NULL UNIQUE REFERENCES public.currencies(code) CHECK (currency <> 'PKR'),
  rate numeric NOT NULL CHECK (rate > 0),
  updated_by uuid REFERENCES public.users(id),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.reference_rates ENABLE ROW LEVEL SECURITY;

-- Rounded from open market rates at the end of December 2026
INSERT INTO public.reference_rates (currency, rate) VALUES
  ('AED', 76), ('BHD', 740), ('KWD', 892), ('OMR', 728), ('QAR', 77), ('SAR', 75), ('USD', 278);

-- Only the API may use these tables
REVOKE ALL ON public.opening_balances, public.reference_rates FROM anon, authenticated;
GRANT ALL ON public.opening_balances, public.reference_rates TO service_role;

-- ========================================================
-- BALANCES
-- ========================================================
CREATE OR REPLACE FUNCTION public.get_branch_balance(p_branch_id uuid)
RETURNS numeric
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT
    COALESCE((SELECT amount FROM public.opening_balances
      WHERE branch_id = p_branch_id), 0)
    + COALESCE((SELECT SUM(amount) FROM public.donations
      WHERE branch_id = p_branch_id AND NOT is_voided), 0)
    + COALESCE((SELECT SUM(received_amount) FROM public.donation_transfers
      WHERE to_branch_id = p_branch_id AND status = 'received'), 0)
    - COALESCE((SELECT SUM(amount_original) FROM public.donation_transfers
      WHERE from_branch_id = p_branch_id AND status IN ('pending', 'received')), 0)
    - COALESCE((SELECT SUM(amount) FROM public.expenses
      WHERE branch_id = p_branch_id AND fund_source = 'local'
        AND status = 'approved' AND NOT is_voided), 0);
$$;

CREATE OR REPLACE FUNCTION public.get_head_office_balance()
RETURNS numeric
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT
    COALESCE((SELECT amount FROM public.opening_balances
      WHERE branch_id IS NULL), 0)
    + COALESCE((SELECT SUM(amount) FROM public.donations
      WHERE branch_id IS NULL AND NOT is_voided), 0)
    + COALESCE((SELECT SUM(received_amount) FROM public.donation_transfers
      WHERE to_branch_id IS NULL AND status = 'received'), 0)
    - COALESCE((SELECT SUM(amount_original) FROM public.donation_transfers
      WHERE from_branch_id IS NULL AND status IN ('pending', 'received')), 0)
    - COALESCE((SELECT SUM(amount) FROM public.expenses
      WHERE fund_source = 'ho' AND status = 'approved' AND NOT is_voided), 0);
$$;

CREATE FUNCTION public.check_opening_balance_funds() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  PERFORM public.assert_enough_funds(NEW.branch_id, 'This money has already been spent or sent.');
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_opening_balance_funds AFTER UPDATE ON public.opening_balances
  FOR EACH ROW
  WHEN (NEW.amount < OLD.amount)
  EXECUTE FUNCTION public.check_opening_balance_funds();

-- <> is never true for a NULL branch
CREATE OR REPLACE TRIGGER trg_donation_funds AFTER UPDATE ON public.donations
  FOR EACH ROW
  WHEN (NEW.is_voided AND NOT OLD.is_voided OR NEW.amount < OLD.amount OR NEW.branch_id IS DISTINCT FROM OLD.branch_id)
  EXECUTE FUNCTION public.check_donation_funds();

CREATE OR REPLACE FUNCTION public.lock_branch_currency() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.donations WHERE branch_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.expenses WHERE branch_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.opening_balances WHERE branch_id = OLD.id AND amount > 0)
    OR EXISTS (SELECT 1 FROM public.donation_transfers WHERE OLD.id IN (from_branch_id, to_branch_id))
  THEN
    RAISE EXCEPTION 'This branch already has records, so its currency cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

-- ========================================================
-- 7 DAYS TO CORRECT MISTAKES
-- ========================================================
-- Like donations. The days start when the money really moved: when an expense is
-- approved and when a transfer is received. Before that nothing is final.

CREATE OR REPLACE FUNCTION public.prevent_editing_approved_expense() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF OLD.status <> 'approved' OR OLD.is_voided THEN
    RETURN NEW;
  END IF;

  IF NEW.branch_id IS DISTINCT FROM OLD.branch_id
    OR NEW.fund_source IS DISTINCT FROM OLD.fund_source
    OR NEW.currency IS DISTINCT FROM OLD.currency
  THEN
    RAISE EXCEPTION 'The branch and who pays can''t change after approval. Void it and record it again.';
  END IF;

  IF (NEW.amount IS DISTINCT FROM OLD.amount
      OR NEW.title IS DISTINCT FROM OLD.title
      OR NEW.description IS DISTINCT FROM OLD.description
      OR NEW.category IS DISTINCT FROM OLD.category
      OR NEW.expense_date IS DISTINCT FROM OLD.expense_date)
    AND now() > COALESCE(OLD.approved_at, OLD.created_at) + interval '7 days'
  THEN
    RAISE EXCEPTION 'This expense was approved more than 7 days ago. Void it and record it again.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE FUNCTION public.lock_finished_transfer() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF OLD.status = 'rejected' THEN
    RAISE EXCEPTION 'A rejected transfer can''t change.';
  END IF;
  IF OLD.status = 'received' AND now() > OLD.received_at + interval '7 days' THEN
    RAISE EXCEPTION 'This transfer was received more than 7 days ago, so it can''t change.';
  END IF;
  IF OLD.status = 'received' AND (
    NEW.status NOT IN ('received', 'pending')
    OR NEW.from_branch_id IS DISTINCT FROM OLD.from_branch_id
    OR NEW.to_branch_id IS DISTINCT FROM OLD.to_branch_id
    OR NEW.status = 'received' AND NEW.received_at IS DISTINCT FROM OLD.received_at)
  THEN
    RAISE EXCEPTION 'Only the amounts of a received transfer can change.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_transfer_lock BEFORE UPDATE ON public.donation_transfers
  FOR EACH ROW EXECUTE FUNCTION public.lock_finished_transfer();

-- Sending takes money from the sender. Correcting what arrived, or undoing it,
-- takes money from the receiver, who may have spent it already.
CREATE OR REPLACE FUNCTION public.check_transfer_funds() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  -- Always in the same order, so two corrections can't wait for each other forever
  PERFORM pg_advisory_xact_lock(holder.key) FROM (
    SELECT hashtextextended(COALESCE(branch_id::text, 'head-office'), 0) AS key
    FROM unnest(ARRAY[NEW.from_branch_id, NEW.to_branch_id]) AS branch_id
    ORDER BY key
  ) AS holder;

  IF TG_OP = 'INSERT' OR OLD.status = 'requested'
    OR NEW.amount_original IS DISTINCT FROM OLD.amount_original
  THEN
    PERFORM public.assert_enough_funds(NEW.from_branch_id,
      CASE WHEN NEW.from_branch_id IS NULL
        THEN 'Head Office does not have enough money for this transfer.'
        ELSE 'The sending branch does not have enough money for this transfer.'
      END);
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'received'
    AND (NEW.status <> 'received' OR NEW.received_amount < OLD.received_amount)
  THEN
    PERFORM public.assert_enough_funds(NEW.to_branch_id,
      'The money that arrived has already been spent or sent.');
  END IF;

  RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_transfer_funds AFTER INSERT OR UPDATE ON public.donation_transfers
  FOR EACH ROW
  WHEN (NEW.status IN ('pending', 'received'))
  EXECUTE FUNCTION public.check_transfer_funds();

-- ========================================================
-- DASHBOARD
-- ========================================================
-- Same as before, with opening balances, donations to Head Office and reference
-- rates. `rate` is from the latest received transfer, or the reference rate when
-- there is none (is_reference_rate).
CREATE OR REPLACE FUNCTION public.get_dashboard_stats(p_branch_ids uuid[] DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql STABLE SET search_path = ''
AS $$
  WITH period AS (
    SELECT
      date_trunc('month', now() AT TIME ZONE 'Asia/Karachi') AS this_month,
      date_trunc('month', now() AT TIME ZONE 'Asia/Karachi') - interval '1 month' AS last_month
  ),
  branch AS (
    SELECT id, name, currency_code AS currency, public.get_branch_balance(id) AS available
    FROM public.branches
    WHERE p_branch_ids IS NULL OR id = ANY (p_branch_ids)
  ),
  donation AS (
    SELECT b.currency, d.amount, date_trunc('month', d.donation_date::timestamp) AS month
    FROM public.donations d JOIN branch b ON b.id = d.branch_id
    WHERE NOT d.is_voided
  ),
  ho_donation AS (
    SELECT amount, date_trunc('month', donation_date::timestamp) AS month
    FROM public.donations
    WHERE branch_id IS NULL AND NOT is_voided
  ),
  expense AS (
    SELECT b.currency, e.amount, e.fund_source, e.status,
      date_trunc('month', e.expense_date::timestamp) AS month
    FROM public.expenses e JOIN branch b ON b.id = e.branch_id
    WHERE NOT e.is_voided AND e.status IN ('draft', 'approved', 'pending')
  ),
  spent AS (SELECT * FROM expense WHERE status = 'approved' AND fund_source = 'local'),
  ho_spent AS (SELECT * FROM expense WHERE status = 'approved' AND fund_source = 'ho'),
  sent AS (
    SELECT b.currency, t.amount_original AS amount, t.status
    FROM public.donation_transfers t JOIN branch b ON b.id = t.from_branch_id
    WHERE t.status IN ('pending', 'received')
  ),
  received AS (
    SELECT b.currency, t.received_amount AS amount
    FROM public.donation_transfers t JOIN branch b ON b.id = t.to_branch_id
    WHERE t.status = 'received'
  ),
  rate AS (
    SELECT DISTINCT ON (currency) currency, rate
    FROM (
      SELECT currency_original AS currency, received_amount / amount_original AS rate, received_at
      FROM public.donation_transfers
      WHERE status = 'received' AND currency_received = 'PKR' AND currency_original <> 'PKR'
      UNION ALL
      SELECT currency_received, amount_original / received_amount, received_at
      FROM public.donation_transfers
      WHERE status = 'received' AND currency_original = 'PKR' AND currency_received <> 'PKR'
    ) AS exchange
    ORDER BY currency, received_at DESC
  ),
  funds AS (
    SELECT
      c.currency,
      c.available,
      COALESCE((SELECT SUM(o.amount) FROM public.opening_balances o JOIN branch b ON b.id = o.branch_id
        WHERE b.currency = c.currency), 0) AS opening,
      COALESCE((SELECT SUM(amount) FROM donation d WHERE d.currency = c.currency), 0) AS donated,
      COALESCE((SELECT SUM(amount) FROM received r WHERE r.currency = c.currency), 0) AS received,
      COALESCE((SELECT SUM(amount) FROM spent s WHERE s.currency = c.currency), 0) AS spent,
      COALESCE((SELECT SUM(amount) FROM sent s WHERE s.currency = c.currency), 0) AS sent,
      COALESCE((SELECT SUM(amount) FROM sent s WHERE s.currency = c.currency AND s.status = 'pending'), 0) AS on_the_way,
      COALESCE((SELECT SUM(amount) FROM donation d, period WHERE d.currency = c.currency AND d.month = this_month), 0) AS donated_this_month,
      COALESCE((SELECT SUM(amount) FROM donation d, period WHERE d.currency = c.currency AND d.month = last_month), 0) AS donated_last_month,
      COALESCE((SELECT SUM(amount) FROM spent s, period WHERE s.currency = c.currency AND s.month = this_month), 0) AS spent_this_month,
      COALESCE((SELECT SUM(amount) FROM spent s, period WHERE s.currency = c.currency AND s.month = last_month), 0) AS spent_last_month,
      CASE
        WHEN p_branch_ids IS NOT NULL THEN NULL
        WHEN c.currency = 'PKR' THEN 1
        ELSE COALESCE(
          (SELECT round(r.rate, 4) FROM rate r WHERE r.currency = c.currency),
          (SELECT r.rate FROM public.reference_rates r WHERE r.currency = c.currency))
      END AS rate,
      p_branch_ids IS NULL AND c.currency <> 'PKR'
        AND NOT EXISTS (SELECT 1 FROM rate r WHERE r.currency = c.currency) AS is_reference_rate
    FROM (SELECT currency, SUM(available) AS available FROM branch GROUP BY currency) AS c
  )
  SELECT jsonb_build_object(
    'head_office', CASE WHEN p_branch_ids IS NULL THEN jsonb_build_object(
      'available', public.get_head_office_balance(),
      'on_the_way', COALESCE((SELECT SUM(amount_original) FROM public.donation_transfers
        WHERE from_branch_id IS NULL AND status = 'pending'), 0),
      'donated_this_month', COALESCE((SELECT SUM(amount) FROM ho_donation, period WHERE month = this_month), 0),
      'donated_last_month', COALESCE((SELECT SUM(amount) FROM ho_donation, period WHERE month = last_month), 0),
      'spent_this_month', COALESCE((SELECT SUM(amount) FROM ho_spent, period WHERE month = this_month), 0),
      'spent_last_month', COALESCE((SELECT SUM(amount) FROM ho_spent, period WHERE month = last_month), 0)
    ) END,
    'currencies', COALESCE((SELECT jsonb_agg(to_jsonb(funds) ORDER BY currency = 'PKR' DESC, currency) FROM funds), '[]'::jsonb),
    'branches', COALESCE((SELECT jsonb_agg(to_jsonb(branch) ORDER BY name) FROM branch), '[]'::jsonb),
    -- What the reader has to do: Head Office answers what branches sent it, and
    -- branches approve their own. Only the receiver of money can confirm it.
    'expenses_to_approve', (SELECT COUNT(*) FROM expense
      WHERE status = CASE WHEN p_branch_ids IS NULL THEN 'pending' ELSE 'draft' END),
    'transfers_to_confirm', (SELECT COUNT(*) FROM public.donation_transfers
      WHERE status = 'pending' AND CASE WHEN p_branch_ids IS NULL
        THEN to_branch_id IS NULL ELSE to_branch_id = ANY (p_branch_ids) END),
    'open_requests', (SELECT COUNT(*) FROM public.donation_transfers
      WHERE status = 'requested' AND (p_branch_ids IS NULL OR to_branch_id = ANY (p_branch_ids)))
  );
$$;

-- ========================================================
-- REPORT
-- ========================================================
-- Same as before, with the same additions. Donations count on donation_date.
CREATE OR REPLACE FUNCTION public.get_report(
  p_branch_ids uuid[],
  p_from date,
  p_to date,
  p_previous_from date
)
RETURNS jsonb
LANGUAGE sql STABLE SET search_path = ''
AS $$
  WITH holder AS (
    SELECT id::text AS key, id, name, currency_code AS currency, is_active
    FROM public.branches
    WHERE p_branch_ids IS NULL OR id = ANY (p_branch_ids)
    UNION ALL
    SELECT 'head-office', NULL, 'Head Office', 'PKR', true
    WHERE p_branch_ids IS NULL
  ),
  ledger AS (
    SELECT COALESCE(branch_id::text, 'head-office') AS key, 'donated' AS kind, amount,
      donation_date AS day, NULL::date AS arrived
    FROM public.donations
    WHERE NOT is_voided
    UNION ALL
    -- Before every period, so it is always part of the opening balance
    SELECT COALESCE(branch_id::text, 'head-office'), 'opening', amount, '-infinity', NULL
    FROM public.opening_balances
    UNION ALL
    SELECT COALESCE(to_branch_id::text, 'head-office'), 'received', received_amount,
      (received_at AT TIME ZONE 'Asia/Karachi')::date, NULL
    FROM public.donation_transfers
    WHERE status = 'received'
    UNION ALL
    SELECT COALESCE(from_branch_id::text, 'head-office'), 'sent', -amount_original,
      (sent_at AT TIME ZONE 'Asia/Karachi')::date,
      COALESCE((received_at AT TIME ZONE 'Asia/Karachi')::date, 'infinity')
    FROM public.donation_transfers
    WHERE status IN ('pending', 'received')
    UNION ALL
    SELECT CASE WHEN fund_source = 'local' THEN branch_id::text ELSE 'head-office' END,
      'spent', -amount, expense_date, NULL
    FROM public.expenses
    WHERE status = 'approved' AND NOT is_voided
  ),
  movement AS (
    SELECT holder.key, holder.id, holder.currency, ledger.kind, ledger.amount,
      ledger.day, ledger.arrived, ledger.day >= p_from AS in_period
    FROM ledger JOIN holder ON holder.key = ledger.key
    WHERE ledger.day < p_to
  ),
  -- Holders without records keep a row of zeros
  total AS (
    SELECT
      h.id, h.name, h.currency, h.is_active,
      COALESCE(SUM(m.amount) FILTER (WHERE NOT m.in_period), 0) AS opening,
      COALESCE(SUM(m.amount) FILTER (WHERE m.in_period AND m.kind = 'donated'), 0) AS donated,
      COALESCE(SUM(m.amount) FILTER (WHERE m.in_period AND m.kind = 'received'), 0) AS received,
      COALESCE(-SUM(m.amount) FILTER (WHERE m.in_period AND m.kind = 'spent'), 0) AS spent,
      COALESCE(-SUM(m.amount) FILTER (WHERE m.in_period AND m.kind = 'sent'), 0) AS sent,
      COALESCE(SUM(m.amount), 0) AS closing,
      -- Left before the period ended, and arrived later or not yet
      COALESCE(-SUM(m.amount) FILTER (WHERE m.arrived >= p_to), 0) AS on_the_way,
      COALESCE(SUM(m.amount) FILTER (
        WHERE NOT m.in_period AND m.day >= p_previous_from AND m.kind = 'donated'), 0) AS previous_donated,
      COALESCE(-SUM(m.amount) FILTER (
        WHERE NOT m.in_period AND m.day >= p_previous_from AND m.kind = 'spent'), 0) AS previous_spent
    FROM holder h LEFT JOIN movement m ON m.key = h.key
    GROUP BY h.key, h.id, h.name, h.currency, h.is_active
  ),
  -- Closed branches that never had money only add noise, unless they were asked for
  branch AS (
    SELECT * FROM total
    WHERE id IS NOT NULL
      AND (is_active OR p_branch_ids IS NOT NULL
        OR opening <> 0 OR donated <> 0 OR received <> 0 OR spent <> 0 OR sent <> 0)
  ),
  -- What one unit was worth in PKR in the last transfer before the period ended
  rate AS (
    SELECT DISTINCT ON (currency) currency, rate
    FROM (
      SELECT currency_original AS currency, received_amount / amount_original AS rate, received_at
      FROM public.donation_transfers
      WHERE status = 'received' AND currency_received = 'PKR' AND currency_original <> 'PKR'
      UNION ALL
      SELECT currency_received, amount_original / received_amount, received_at
      FROM public.donation_transfers
      WHERE status = 'received' AND currency_original = 'PKR' AND currency_received <> 'PKR'
    ) AS exchange
    WHERE (received_at AT TIME ZONE 'Asia/Karachi')::date < p_to
    ORDER BY currency, received_at DESC
  ),
  by_currency AS (
    SELECT
      currency,
      SUM(opening) AS opening,
      SUM(donated) AS donated,
      SUM(received) AS received,
      SUM(spent) AS spent,
      SUM(sent) AS sent,
      SUM(closing) AS closing,
      SUM(on_the_way) AS on_the_way,
      SUM(previous_donated) AS previous_donated,
      SUM(previous_spent) AS previous_spent,
      CASE
        WHEN p_branch_ids IS NOT NULL THEN NULL
        WHEN currency = 'PKR' THEN 1
        ELSE COALESCE(
          (SELECT round(r.rate, 4) FROM rate r WHERE r.currency = branch.currency),
          (SELECT r.rate FROM public.reference_rates r WHERE r.currency = branch.currency))
      END AS rate,
      p_branch_ids IS NULL AND branch.currency <> 'PKR'
        AND NOT EXISTS (SELECT 1 FROM rate r WHERE r.currency = branch.currency) AS is_reference_rate
    FROM branch
    GROUP BY currency
  ),
  by_category AS (
    SELECT e.category, e.fund_source, e.currency, SUM(e.amount) AS amount, COUNT(*) AS count
    FROM public.expenses e JOIN holder h ON h.id = e.branch_id
    WHERE e.status = 'approved' AND NOT e.is_voided
      AND e.expense_date >= p_from AND e.expense_date < p_to
    GROUP BY e.category, e.fund_source, e.currency
  ),
  -- Branch money only. Months that haven't started are left out.
  by_month AS (
    SELECT
      s.month::date AS month,
      c.currency,
      COALESCE(SUM(m.amount) FILTER (WHERE m.kind = 'donated'), 0) AS donated,
      COALESCE(-SUM(m.amount) FILTER (WHERE m.kind = 'spent'), 0) AS spent
    FROM generate_series(
        p_from::timestamp,
        LEAST(p_to - 1, (now() AT TIME ZONE 'Asia/Karachi')::date)::timestamp,
        interval '1 month'
      ) AS s(month)
    CROSS JOIN by_currency c
    LEFT JOIN movement m ON m.id IS NOT NULL
      AND m.currency = c.currency
      AND m.day >= s.month AND m.day < s.month + interval '1 month'
    GROUP BY s.month, c.currency
  )
  SELECT jsonb_build_object(
    'head_office', (
      SELECT to_jsonb(total) - ARRAY['id', 'name', 'is_active'] FROM total WHERE id IS NULL
    ),
    'currencies', COALESCE((
      SELECT jsonb_agg(to_jsonb(by_currency) ORDER BY currency = 'PKR' DESC, currency) FROM by_currency
    ), '[]'::jsonb),
    'branches', COALESCE((
      SELECT jsonb_agg(to_jsonb(branch) ORDER BY name) FROM branch
    ), '[]'::jsonb),
    'categories', COALESCE((
      SELECT jsonb_agg(to_jsonb(by_category) ORDER BY fund_source DESC, currency = 'PKR' DESC, currency, amount DESC)
      FROM by_category
    ), '[]'::jsonb),
    'months', COALESCE((
      SELECT jsonb_agg(to_jsonb(by_month) ORDER BY month, currency) FROM by_month
    ), '[]'::jsonb)
  );
$$;

CREATE OR REPLACE FUNCTION public.get_report_records(
  p_branch_ids uuid[],
  p_from date,
  p_to date,
  p_limit integer
)
RETURNS jsonb
LANGUAGE sql STABLE SET search_path = ''
AS $$
  WITH donation AS (
    SELECT d.id, d.donation_date AS date, d.created_at,
      d.donor_name, COALESCE(b.name, 'Head Office') AS branch_name, d.amount, d.currency
    FROM public.donations d LEFT JOIN public.branches b ON b.id = d.branch_id
    WHERE NOT d.is_voided
      AND (p_branch_ids IS NULL OR b.id = ANY (p_branch_ids))
      AND d.donation_date >= p_from AND d.donation_date < p_to
  ),
  expense AS (
    SELECT e.id, e.expense_date AS date, e.created_at, e.title, e.category, e.fund_source,
      b.name AS branch_name, e.amount, e.currency
    FROM public.expenses e JOIN public.branches b ON b.id = e.branch_id
    WHERE e.status = 'approved' AND NOT e.is_voided
      AND (p_branch_ids IS NULL OR b.id = ANY (p_branch_ids))
      AND e.expense_date >= p_from AND e.expense_date < p_to
  ),
  record_count AS (
    SELECT (SELECT COUNT(*) FROM donation) + (SELECT COUNT(*) FROM expense) AS total
  )
  SELECT jsonb_build_object(
    'total', total,
    'donations', COALESCE((
      SELECT jsonb_agg(to_jsonb(donation) - 'created_at' ORDER BY date, created_at)
      FROM donation WHERE total <= p_limit
    ), '[]'::jsonb),
    'expenses', COALESCE((
      SELECT jsonb_agg(to_jsonb(expense) - 'created_at' ORDER BY date, created_at)
      FROM expense WHERE total <= p_limit
    ), '[]'::jsonb)
  )
  FROM record_count;
$$;
