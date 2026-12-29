-- ========================================================
-- REPORTS
-- ========================================================
-- See superpower/report-plan.md. A report shows what each holder of money
-- (a branch or Head Office) had, got, spent, sent and has left in a period.

-- ========================================================
-- WHEN MONEY WAS SENT
-- ========================================================
-- submitted_at is when a request was made, which can be an earlier month
ALTER TABLE public.donation_transfers ADD COLUMN sent_at timestamp with time zone;

-- Only a date is filled in. The triggers would check balances again, and refuse
-- the update if a sender is now short of money.
ALTER TABLE public.donation_transfers DISABLE TRIGGER USER;

-- Answered requests were sent when Head Office picked a sender, which the audit log has
UPDATE public.donation_transfers t
SET sent_at = COALESCE(
  (SELECT min(a.created_at) FROM public.audit_logs a
    WHERE a.entity_type = 'donation_transfers' AND a.entity_id = t.id
      AND a.action = 'TRANSFER_ASSIGN'),
  t.submitted_at)
WHERE t.amount_original IS NOT NULL;

ALTER TABLE public.donation_transfers ENABLE TRIGGER USER;

CREATE FUNCTION public.set_transfer_sent_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'pending' AND NEW.sent_at IS NULL THEN
    NEW.sent_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_transfer_sent_at BEFORE INSERT OR UPDATE ON public.donation_transfers
  FOR EACH ROW EXECUTE FUNCTION public.set_transfer_sent_at();

ALTER TABLE public.donation_transfers ADD CONSTRAINT check_transfer_sent_at
  CHECK (status NOT IN ('pending', 'received') OR sent_at IS NOT NULL);

-- ========================================================
-- REPORT
-- ========================================================
-- p_branch_ids: NULL covers the whole organisation, an empty list nothing.
-- p_to is the first day after the period. p_previous_from is the first day of
-- the period before. Days are in Pakistan time.
--
-- opening + donated + received - spent - sent = closing
--
-- Every total comes from `ledger`, so they can't disagree. `head_office` and
-- `rate` are NULL unless the whole organisation is covered.
CREATE FUNCTION public.get_report(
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
    SELECT branch_id::text AS key, 'donated' AS kind, amount,
      (created_at AT TIME ZONE 'Asia/Karachi')::date AS day,
      NULL::date AS arrived
    FROM public.donations
    WHERE NOT is_voided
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
        ELSE (SELECT round(r.rate, 4) FROM rate r WHERE r.currency = branch.currency)
      END AS rate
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

-- Every donation and expense in the period, oldest first. Follows the same rules
-- as get_report. Returns no rows if there are more than p_limit.
CREATE FUNCTION public.get_report_records(
  p_branch_ids uuid[],
  p_from date,
  p_to date,
  p_limit integer
)
RETURNS jsonb
LANGUAGE sql STABLE SET search_path = ''
AS $$
  WITH donation AS (
    SELECT d.id, (d.created_at AT TIME ZONE 'Asia/Karachi')::date AS date, d.created_at,
      d.donor_name, b.name AS branch_name, d.amount, d.currency
    FROM public.donations d JOIN public.branches b ON b.id = d.branch_id
    WHERE NOT d.is_voided
      AND (p_branch_ids IS NULL OR b.id = ANY (p_branch_ids))
      AND (d.created_at AT TIME ZONE 'Asia/Karachi')::date >= p_from
      AND (d.created_at AT TIME ZONE 'Asia/Karachi')::date < p_to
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

-- Only the API may call these: they trust the branch list they are given
REVOKE EXECUTE ON FUNCTION
  public.get_report(uuid[], date, date, date),
  public.get_report_records(uuid[], date, date, integer)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.get_report(uuid[], date, date, date),
  public.get_report_records(uuid[], date, date, integer)
TO service_role;
