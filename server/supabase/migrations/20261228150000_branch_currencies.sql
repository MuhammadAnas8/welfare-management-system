-- ========================================================
-- ONE CURRENCY PER BRANCH
-- ========================================================
-- See superpower/currency-plan.md. Branch money stays in the branch's currency
-- and Head Office money is in PKR. Money changes currency only when a transfer
-- is received, using the amount that really arrived. There are no fixed rates.
--
-- In donation_transfers, a NULL branch means Head Office.

-- Everything below replaces these
DROP FUNCTION IF EXISTS public.get_dashboard_stats(uuid[]);
DROP FUNCTION IF EXISTS public.get_branches_comparison();
DROP FUNCTION IF EXISTS public.get_ho_financial_stats();
DROP FUNCTION IF EXISTS public.get_branch_financial_stats(uuid);
DROP FUNCTION IF EXISTS public.calculate_pkr(numeric, text);

ALTER TABLE public.branches
  ADD CONSTRAINT branches_currency_fkey FOREIGN KEY (currency_code) REFERENCES public.currencies(code);

-- ========================================================
-- TRANSFERS
-- ========================================================
-- requested: a branch asked for funds, and Head Office has not picked who sends them
-- pending:   sent, on the way
ALTER TABLE public.donation_transfers RENAME COLUMN received_pkr TO received_amount;
ALTER TABLE public.donation_transfers
  DROP COLUMN estimated_pkr,
  ALTER COLUMN from_branch_id DROP NOT NULL,
  ALTER COLUMN to_branch_id DROP NOT NULL,
  ALTER COLUMN amount_original DROP NOT NULL,
  ALTER COLUMN currency_original DROP NOT NULL,
  ADD COLUMN requested_amount numeric CHECK (requested_amount > 0),
  ADD COLUMN currency_received text REFERENCES public.currencies(code),
  ADD COLUMN rejected_by uuid REFERENCES public.users(id),
  ADD COLUMN rejected_at timestamp with time zone,
  ADD COLUMN rejection_reason text,
  DROP CONSTRAINT check_transfer_status,
  ADD CONSTRAINT check_transfer_status CHECK (status IN ('requested', 'pending', 'received', 'rejected')),
  ADD CONSTRAINT check_transfer_has_branch CHECK (from_branch_id IS NOT NULL OR to_branch_id IS NOT NULL),
  ADD CONSTRAINT check_transfer_request CHECK (status <> 'requested' OR (to_branch_id IS NOT NULL AND requested_amount IS NOT NULL)),
  ADD CONSTRAINT check_transfer_sent CHECK (status NOT IN ('pending', 'received') OR amount_original IS NOT NULL),
  ADD CONSTRAINT check_transfer_received CHECK (status <> 'received' OR received_amount > 0),
  ADD CONSTRAINT check_transfer_rejected CHECK (status <> 'rejected' OR rejection_reason IS NOT NULL);

UPDATE public.donation_transfers t
SET currency_received = b.currency_code
FROM public.branches b
WHERE b.id = t.to_branch_id;

CREATE INDEX IF NOT EXISTS idx_donation_transfers_to_branch ON public.donation_transfers (to_branch_id);

-- ========================================================
-- BALANCES
-- ========================================================
-- In the branch's currency. Money leaves when it is sent, not when it arrives.
CREATE FUNCTION public.get_branch_balance(p_branch_id uuid)
RETURNS numeric
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT
    COALESCE((SELECT SUM(amount) FROM public.donations
      WHERE branch_id = p_branch_id AND NOT is_voided), 0)
    + COALESCE((SELECT SUM(received_amount) FROM public.donation_transfers
      WHERE to_branch_id = p_branch_id AND status = 'received'), 0)
    - COALESCE((SELECT SUM(amount_original) FROM public.donation_transfers
      WHERE from_branch_id = p_branch_id AND status IN ('pending', 'received')), 0)
    - COALESCE((SELECT SUM(amount) FROM public.expenses
      WHERE branch_id = p_branch_id AND fund_source = 'local'
        AND status = 'approved' AND NOT is_voided), 0);
$$;

-- In PKR
CREATE FUNCTION public.get_head_office_balance()
RETURNS numeric
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT
    COALESCE((SELECT SUM(received_amount) FROM public.donation_transfers
      WHERE to_branch_id IS NULL AND status = 'received'), 0)
    - COALESCE((SELECT SUM(amount_original) FROM public.donation_transfers
      WHERE from_branch_id IS NULL AND status IN ('pending', 'received')), 0)
    - COALESCE((SELECT SUM(amount) FROM public.expenses
      WHERE fund_source = 'ho' AND status = 'approved' AND NOT is_voided), 0);
$$;

-- Head Office when p_branch_id is NULL
CREATE FUNCTION public.get_holder_currency(p_branch_id uuid)
RETURNS text
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT CASE WHEN p_branch_id IS NULL THEN 'PKR'
    ELSE (SELECT currency_code FROM public.branches WHERE id = p_branch_id)
  END;
$$;

-- Fails if a change that was just made leaves less than nothing.
-- The lock makes simultaneous changes to the same money wait for each other.
CREATE FUNCTION public.assert_enough_funds(p_branch_id uuid, p_message text)
RETURNS void
LANGUAGE plpgsql SET search_path = ''
AS $$
DECLARE
  v_balance numeric;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(COALESCE(p_branch_id::text, 'head-office'), 0));

  v_balance := CASE WHEN p_branch_id IS NULL
    THEN public.get_head_office_balance()
    ELSE public.get_branch_balance(p_branch_id)
  END;

  IF v_balance < 0 THEN
    RAISE EXCEPTION '% It is short by % %.', p_message,
      public.get_holder_currency(p_branch_id), trim_scale(-v_balance);
  END IF;
END;
$$;

-- ========================================================
-- RULES
-- ========================================================
-- Currencies are always filled in here, so no screen or API call can get them wrong.

CREATE FUNCTION public.set_donation_currency() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  NEW.currency := public.get_holder_currency(NEW.branch_id);
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.check_donation_funds() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  PERFORM public.assert_enough_funds(OLD.branch_id,
    'This donation''s money has already been spent or sent.');
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_donation_currency_insert BEFORE INSERT ON public.donations
  FOR EACH ROW EXECUTE FUNCTION public.set_donation_currency();
CREATE TRIGGER trg_donation_currency_update BEFORE UPDATE ON public.donations
  FOR EACH ROW
  WHEN (NEW.branch_id IS DISTINCT FROM OLD.branch_id OR NEW.currency IS DISTINCT FROM OLD.currency)
  EXECUTE FUNCTION public.set_donation_currency();
CREATE TRIGGER trg_donation_funds AFTER UPDATE ON public.donations
  FOR EACH ROW
  WHEN (NEW.is_voided AND NOT OLD.is_voided OR NEW.amount < OLD.amount OR NEW.branch_id <> OLD.branch_id)
  EXECUTE FUNCTION public.check_donation_funds();

CREATE FUNCTION public.set_expense_currency() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  NEW.currency := public.get_holder_currency(
    CASE WHEN NEW.fund_source = 'local' THEN NEW.branch_id END);
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.check_expense_funds() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  PERFORM public.assert_enough_funds(
    CASE WHEN NEW.fund_source = 'local' THEN NEW.branch_id END,
    CASE WHEN NEW.fund_source = 'local'
      THEN 'The branch does not have enough money for this expense.'
      ELSE 'Head Office does not have enough money for this expense.'
    END);
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_expense_currency_insert BEFORE INSERT ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.set_expense_currency();
CREATE TRIGGER trg_expense_currency_update BEFORE UPDATE ON public.expenses
  FOR EACH ROW
  WHEN (NEW.branch_id IS DISTINCT FROM OLD.branch_id
    OR NEW.fund_source IS DISTINCT FROM OLD.fund_source
    OR NEW.currency IS DISTINCT FROM OLD.currency)
  EXECUTE FUNCTION public.set_expense_currency();
CREATE TRIGGER trg_expense_funds AFTER INSERT OR UPDATE ON public.expenses
  FOR EACH ROW
  WHEN (NEW.status = 'approved' AND NOT NEW.is_voided)
  EXECUTE FUNCTION public.check_expense_funds();

CREATE FUNCTION public.set_transfer_currencies() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  NEW.currency_received := public.get_holder_currency(NEW.to_branch_id);

  -- Nobody has been picked to send a request's money yet
  IF NEW.amount_original IS NOT NULL THEN
    NEW.currency_original := public.get_holder_currency(NEW.from_branch_id);
  END IF;

  IF NEW.status = 'received'
    AND NEW.currency_original = NEW.currency_received
    AND NEW.received_amount > NEW.amount_original
  THEN
    RAISE EXCEPTION 'You cannot receive more than was sent.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE FUNCTION public.check_transfer_funds() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  PERFORM public.assert_enough_funds(NEW.from_branch_id,
    CASE WHEN NEW.from_branch_id IS NULL
      THEN 'Head Office does not have enough money for this transfer.'
      ELSE 'The sending branch does not have enough money for this transfer.'
    END);
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_transfer_currencies BEFORE INSERT OR UPDATE ON public.donation_transfers
  FOR EACH ROW EXECUTE FUNCTION public.set_transfer_currencies();
CREATE TRIGGER trg_transfer_funds AFTER INSERT OR UPDATE ON public.donation_transfers
  FOR EACH ROW
  WHEN (NEW.status = 'pending')
  EXECUTE FUNCTION public.check_transfer_funds();

CREATE FUNCTION public.lock_branch_currency() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.donations WHERE branch_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.expenses WHERE branch_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.donation_transfers WHERE OLD.id IN (from_branch_id, to_branch_id))
  THEN
    RAISE EXCEPTION 'This branch already has records, so its currency cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_lock_branch_currency BEFORE UPDATE ON public.branches
  FOR EACH ROW
  WHEN (NEW.currency_code IS DISTINCT FROM OLD.currency_code)
  EXECUTE FUNCTION public.lock_branch_currency();

-- ========================================================
-- DASHBOARD
-- ========================================================
-- p_branch_ids: NULL covers the whole organisation, an empty list nothing.
-- Every amount is real and in its own currency. `rate` is what one unit was
-- worth in PKR in the latest received transfer, for estimates only. It and
-- `head_office` are NULL unless the whole organisation is covered.
CREATE FUNCTION public.get_dashboard_stats(p_branch_ids uuid[] DEFAULT NULL)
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
    SELECT b.currency, d.amount,
      date_trunc('month', d.created_at AT TIME ZONE 'Asia/Karachi') AS month
    FROM public.donations d JOIN branch b ON b.id = d.branch_id
    WHERE NOT d.is_voided
  ),
  expense AS (
    SELECT b.currency, e.amount, e.fund_source, e.status,
      date_trunc('month', e.expense_date::timestamp) AS month
    FROM public.expenses e JOIN branch b ON b.id = e.branch_id
    WHERE NOT e.is_voided AND e.status IN ('approved', 'pending')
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
        ELSE (SELECT round(r.rate, 4) FROM rate r WHERE r.currency = c.currency)
      END AS rate
    FROM (SELECT currency, SUM(available) AS available FROM branch GROUP BY currency) AS c
  )
  SELECT jsonb_build_object(
    'head_office', CASE WHEN p_branch_ids IS NULL THEN jsonb_build_object(
      'available', public.get_head_office_balance(),
      'on_the_way', COALESCE((SELECT SUM(amount_original) FROM public.donation_transfers
        WHERE from_branch_id IS NULL AND status = 'pending'), 0),
      'spent_this_month', COALESCE((SELECT SUM(amount) FROM ho_spent, period WHERE month = this_month), 0),
      'spent_last_month', COALESCE((SELECT SUM(amount) FROM ho_spent, period WHERE month = last_month), 0)
    ) END,
    'currencies', COALESCE((SELECT jsonb_agg(to_jsonb(funds) ORDER BY currency = 'PKR' DESC, currency) FROM funds), '[]'::jsonb),
    'branches', COALESCE((SELECT jsonb_agg(to_jsonb(branch) ORDER BY name) FROM branch), '[]'::jsonb),
    'expenses_to_approve', (SELECT COUNT(*) FROM expense WHERE status = 'pending'),
    'transfers_to_confirm', (SELECT COUNT(*) FROM public.donation_transfers
      WHERE status = 'pending' AND (p_branch_ids IS NULL OR to_branch_id = ANY (p_branch_ids))),
    'open_requests', (SELECT COUNT(*) FROM public.donation_transfers
      WHERE status = 'requested' AND (p_branch_ids IS NULL OR to_branch_id = ANY (p_branch_ids)))
  );
$$;

-- Only the API may call these
REVOKE EXECUTE ON FUNCTION
  public.get_branch_balance(uuid),
  public.get_head_office_balance(),
  public.get_holder_currency(uuid),
  public.assert_enough_funds(uuid, text),
  public.get_dashboard_stats(uuid[])
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.get_branch_balance(uuid),
  public.get_head_office_balance(),
  public.get_holder_currency(uuid),
  public.assert_enough_funds(uuid, text),
  public.get_dashboard_stats(uuid[])
TO service_role;
