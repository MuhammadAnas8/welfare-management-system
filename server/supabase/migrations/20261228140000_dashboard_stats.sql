-- Everything the dashboard shows, in one call. All totals are in PKR.
--
-- p_branch_ids: NULL covers the whole organisation. A list covers only those
-- branches, and an empty list returns zeros.
--
-- donations_total - sent_to_ho - spent_total = available. Organisation-wide,
-- money sent to Head Office is still available, so sent_to_ho is 0 and all
-- approved expenses count. For branches, only expenses paid from local funds do.
CREATE OR REPLACE FUNCTION public.get_dashboard_stats(
  p_branch_ids uuid[] DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  WITH period AS (
    SELECT date_trunc('month', now() AT TIME ZONE 'Asia/Karachi') AS this_month
  ),
  scope AS (
    SELECT id, name
    FROM public.branches
    WHERE p_branch_ids IS NULL OR id = ANY (p_branch_ids)
  ),
  donation AS (
    SELECT
      d.branch_id,
      d.currency,
      d.amount,
      public.calculate_pkr(d.amount, d.currency) AS pkr,
      date_trunc('month', d.created_at AT TIME ZONE 'Asia/Karachi') AS month
    FROM public.donations d
    JOIN scope ON scope.id = d.branch_id
    WHERE NOT d.is_voided
  ),
  expense AS (
    SELECT
      e.branch_id,
      e.status,
      e.fund_source,
      public.calculate_pkr(e.amount, e.currency) AS pkr,
      date_trunc('month', e.expense_date::timestamp) AS month
    FROM public.expenses e
    JOIN scope ON scope.id = e.branch_id
    WHERE NOT e.is_voided AND e.status IN ('approved', 'pending')
  ),
  spent AS (
    SELECT * FROM expense
    WHERE status = 'approved'
      AND (p_branch_ids IS NULL OR fund_source = 'local')
  ),
  received_transfer AS (
    SELECT t.from_branch_id AS branch_id, t.received_pkr AS pkr
    FROM public.donation_transfers t
    JOIN scope ON scope.id = t.from_branch_id
    WHERE t.status = 'received'
  ),
  branch AS (
    SELECT
      scope.id,
      scope.name,
      COALESCE((SELECT SUM(pkr) FROM donation WHERE branch_id = scope.id), 0)
        - COALESCE((SELECT SUM(pkr) FROM received_transfer WHERE branch_id = scope.id), 0)
        - COALESCE((SELECT SUM(pkr) FROM expense WHERE branch_id = scope.id
            AND status = 'approved' AND fund_source = 'local'), 0) AS available
    FROM scope
  ),
  by_currency AS (
    SELECT
      currency,
      COUNT(*) AS count,
      SUM(amount) AS amount,
      public.calculate_pkr(1, currency) AS rate,
      SUM(pkr) AS pkr
    FROM donation
    GROUP BY currency
  ),
  total AS (
    SELECT
      COALESCE((SELECT SUM(pkr) FROM donation), 0) AS donations,
      COALESCE((SELECT SUM(pkr) FROM spent), 0) AS spent,
      CASE WHEN p_branch_ids IS NULL THEN 0
        ELSE COALESCE((SELECT SUM(pkr) FROM received_transfer), 0)
      END AS sent
  )
  SELECT jsonb_build_object(
    'available', total.donations - total.sent - total.spent,
    'donations_total', total.donations,
    'spent_total', total.spent,
    'sent_to_ho', total.sent,
    'donations_this_month', COALESCE((SELECT SUM(pkr) FROM donation WHERE month = this_month), 0),
    'donations_last_month', COALESCE((SELECT SUM(pkr) FROM donation WHERE month = this_month - interval '1 month'), 0),
    'spent_this_month', COALESCE((SELECT SUM(pkr) FROM spent WHERE month = this_month), 0),
    'spent_last_month', COALESCE((SELECT SUM(pkr) FROM spent WHERE month = this_month - interval '1 month'), 0),
    'pending_expenses_count', (SELECT COUNT(*) FROM expense WHERE status = 'pending'),
    'pending_expenses_amount', COALESCE((SELECT SUM(pkr) FROM expense WHERE status = 'pending'), 0),
    'pending_transfers_count', pending_transfer.count,
    'pending_transfers_amount', pending_transfer.pkr,
    -- What Head Office itself holds. Only shown organisation-wide.
    'head_office_available', CASE WHEN p_branch_ids IS NULL THEN
      total.donations - total.spent - COALESCE((SELECT SUM(available) FROM branch), 0)
    END,
    'by_currency', COALESCE((
      SELECT jsonb_agg(to_jsonb(by_currency) ORDER BY pkr DESC) FROM by_currency
    ), '[]'::jsonb),
    'branches', COALESCE((
      SELECT jsonb_agg(to_jsonb(branch) ORDER BY available DESC, name) FROM branch
    ), '[]'::jsonb)
  )
  FROM total, period, (
    SELECT COUNT(*) AS count, COALESCE(SUM(t.estimated_pkr), 0) AS pkr
    FROM public.donation_transfers t
    WHERE t.status = 'pending'
      AND (t.from_branch_id IN (SELECT id FROM scope) OR t.to_branch_id IN (SELECT id FROM scope))
  ) AS pending_transfer;
$$;

-- Only the API may call it: it trusts the branch list it is given
REVOKE EXECUTE ON FUNCTION public.get_dashboard_stats(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats(uuid[]) TO service_role;
