# Reports page plan

Status: **built**. Still to do: apply the migration, and try Share on a real iPhone and Android phone.

Different from the plan:

- The Urdu font is Noto Naskh Arabic **2.012**. react-pdf misplaces the dots of newer versions.
- The PDF styles never use `lineHeight`. react-pdf applies it again on every page, and long reports failed.
- 500 records took 6 to 9 seconds in tests, not 3.

Choices I made:

- One report, for a month, a quarter or a year. It covers one branch or everything the user manages.
- The PDF is made on the user's own device. Sharing opens the phone's normal share sheet
  (WhatsApp, email, Drive). There is no public link, because this is private financial data.
- Head Office admins can report on everything. Branch admins can report on branches they manage.
- Currencies are never added together, except in a clearly marked PKR estimate for Head Office.

## The short answer

A report answers one question: **what did we have, what came in, what went out, what is left?**

> Opening balance + donations + money received − expenses − money sent = closing balance

The closing balance of one period is always the opening balance of the next.

The page shows the report on screen, with **Share** and **Download PDF**.
**One small database change is needed**: a date for when a transfer was sent, and the functions
that calculate the report.

## What the report contains

| Section | Content | Who gets it |
|---|---|---|
| Header | Organisation, branch or "All branches", period, date it was made, who made it | Everyone |
| Head Office money | Opening, received, spent, sent, closing, on the way. In PKR. | Head Office, all branches |
| Summary by currency | Opening, donated, received, spent, sent, closing | Everyone |
| Compared with the period before | Donated and spent, and the change in % | Everyone, finished periods only |
| Month by month | Donated and spent per month | Quarter and year only |
| Spending by category | Amount and number of expenses, branch and Head Office money apart | Everyone |
| Branches | One row per branch, same columns as the summary | When it covers more than one branch |
| Estimated total in PKR | Marked "about". Uses the last real rate before the period ended. | Head Office, all branches |
| Records | Every donation and expense | Only if the user turns it on |

Expenses that Head Office paid **for** a branch are listed in that branch's report under "Paid by
Head Office". They don't change the branch's balance.

## The page

**On phones**

1. Month, Quarter, Year (three equal buttons)
2. The period, with arrows: `‹  December 2026  ›`. The next arrow stops at the current period.
3. Branch filter, only for users with more than one branch
4. The report: a card with the closing balance and how it was reached, then the other sections
5. A bar above the bottom tabs: **Share** (main button) and **Download**

**On larger screens** the choices are in one row, Share and Download are in the page header, and
Branches is a full table.

| Situation | What happens |
|---|---|
| The period isn't finished | A note says "So far, up to 29 Dec 2026". The PDF says it too. |
| Nothing happened | "No activity in this period", but the balances still show |
| The device can't share files | Only Download shows. Common in desktop browsers. |
| The user closes the share sheet | Nothing. It is not an error. |

**Options** (small button next to Share)

- "Include every donation and expense", off by default
- "Show donor names", off by default, and only when the first is on. Phone numbers are never included.

## Rules that decide the numbers

| Record | Counts on | Counts when |
|---|---|---|
| Donation | Day it was recorded | Not voided |
| Expense | Expense date | Approved and not voided |
| Transfer out | Day the money was sent | On the way or received |
| Transfer in | Day it was received | Received |

- Days follow Pakistan time, like the dashboard.
- **Old reports can change.** Voiding a record, rejecting a transfer or approving an expense with an
  older date corrects the earlier period too. That is why every PDF says when it was made.
  Closing a month so it can't change would be a separate feature.

## What stands in the way today

| Problem | Fix |
|---|---|
| When Head Office answers a request, the day the money was sent isn't saved on the transfer. Only the request's date is, so money could leave in the wrong month. | Add `sent_at` |
| "Head Office editor" is allowed to open Reports, but the server shows that role no data | Only admins may open Reports |
| Nothing calculates a balance for a past date | New database function |

---

## Step 1: Database

New file `server/supabase/migrations/<timestamp>_reports.sql`.

**`sent_at`**

```sql
ALTER TABLE public.donation_transfers ADD COLUMN sent_at timestamp with time zone;

-- Answered requests were sent when Head Office picked a sender, which the audit log has
UPDATE public.donation_transfers t
SET sent_at = COALESCE(
  (SELECT min(a.created_at) FROM public.audit_logs a
   WHERE a.entity_type = 'donation_transfers' AND a.entity_id = t.id
     AND a.action = 'TRANSFER_ASSIGN'),
  t.submitted_at)
WHERE t.amount_original IS NOT NULL;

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
```

Before adding the column, check that updating old rows doesn't set off `trg_transfer_funds`. It
runs for `pending` rows and refuses the update if that sender is now short of money.

**`get_report(p_branch_ids uuid[], p_from date, p_to date, p_previous_from date) RETURNS jsonb`**

`p_to` is the first day **after** the period. `p_branch_ids` is NULL for the whole organisation,
like `get_dashboard_stats`. The core is one list of every movement of money. All totals come from
it, so they can't disagree:

```sql
WITH ledger AS (
  -- holder NULL is Head Office
  SELECT branch_id AS holder, 'donated' AS kind, amount,
    (created_at AT TIME ZONE 'Asia/Karachi')::date AS day
  FROM public.donations WHERE NOT is_voided
  UNION ALL
  SELECT to_branch_id, 'received', received_amount,
    (received_at AT TIME ZONE 'Asia/Karachi')::date
  FROM public.donation_transfers WHERE status = 'received'
  UNION ALL
  SELECT from_branch_id, 'sent', -amount_original,
    (sent_at AT TIME ZONE 'Asia/Karachi')::date
  FROM public.donation_transfers WHERE status IN ('pending', 'received')
  UNION ALL
  SELECT CASE WHEN fund_source = 'local' THEN branch_id END, 'spent', -amount, expense_date
  FROM public.expenses WHERE status = 'approved' AND NOT is_voided
),
holder_totals AS (
  SELECT holder,
    COALESCE(SUM(amount) FILTER (WHERE day < p_from), 0) AS opening,
    COALESCE(SUM(amount) FILTER (WHERE day < p_to), 0) AS closing,
    COALESCE(SUM(amount) FILTER (WHERE kind = 'donated' AND day >= p_from AND day < p_to), 0) AS donated,
    COALESCE(-SUM(amount) FILTER (WHERE kind = 'spent' AND day >= p_from AND day < p_to), 0) AS spent
    -- the same for received and sent, and for donated and spent from p_previous_from to p_from
  FROM ledger
  WHERE day < p_to
  GROUP BY holder
)
```

Start from `branches` and `LEFT JOIN` the totals, so a branch without records shows zeros.

Returned:

| Key | Content |
|---|---|
| `head_office` | Totals and `on_the_way`, or null when branch ids are given |
| `currencies` | Branch totals grouped by currency, and `rate` for the whole organisation only |
| `branches` | `id`, `name`, `currency`, `is_active` and totals. Leave out inactive branches with only zeros. |
| `categories` | `category`, `fund_source`, `currency`, `amount`, `count` |
| `months` | `month`, `currency`, `donated`, `spent`, with a row for every month, even if zero |

`on_the_way` at the end of a period: sent before `p_to`, and either still pending or received on or
after `p_to`. For `rate`, reuse the query in `get_dashboard_stats`, limited to `received_at` before
`p_to`.

**`get_report_records(p_branch_ids, p_from, p_to, p_limit)`** returns `donations` and `expenses` with
the same rules, oldest first, and `total`. If `total` is above `p_limit`, return no rows.

Like the other functions: `STABLE`, `SET search_path = ''`, `REVOKE` from everyone and `GRANT` only to
`service_role`. Apply this to a throwaway database first.

## Step 2: Server

New module `server/src/modules/reports/`. `dashboard` is the closest example.

| Route | Returns |
|---|---|
| `GET /reports?type=quarter&year=2026&period=4&branch_id=` | The report |
| `GET /reports/records?...&include_donors=true` | The records |

- **`dto/report-query.dto.ts`:** `type` is month, quarter or year. `year` is 2000 to 2100. `period` is
  1 to 12, 1 to 4, or left out for a year. Query values are text, so read `include_donors` with
  `value === 'true'`. `@Type(() => Boolean)` would turn `"false"` into true.
- **`report-period.ts`:** one function that turns type, year and period into `from`, `to` and
  `previous_from`. Work with year and month numbers and return `YYYY-MM-DD` text. Don't use local
  `Date` objects, or the day can shift with the server's time zone. Put
  `const YEAR_STARTS_IN_MONTH = 1` here (see question 1).
- Refuse a period that hasn't started: "This period hasn't started yet".
- **Access:** with a `branch_id`, `checkBranchAccess(user, branch_id, [BranchRole.ADMIN])`. Without
  one, NULL for Head Office admins, otherwise `getAuthorizedBranches(user, BranchRole.ADMIN)`. A user
  with neither gets 403. Don't copy the dashboard here: it also accepts editors and viewers.
- The response also has `period: { from, to, is_complete }`, so the app doesn't repeat the date rules.
- **Donor names:** without `include_donors`, don't send them at all. Hiding them in the app isn't enough.
- **Limit:** 500 records. Above that, `is_too_long: true` and no rows.
- In `permission.service.ts`: `can_generate_reports: isGlobalAdmin || hasBranchAdmin`.

## Step 3: App data

| File | Content |
|---|---|
| `types/api/reports.types.ts`, `endpoints.ts`, `query-keys.ts`, `services/reports.service.ts` | As described in `client/AGENTS.md` |
| `features/reports/reports.queries.ts` | `useReport(params)`, and `useReportRecords(params, enabled)` |
| `features/reports/reports.utils.ts` | Period labels, previous and next period, file name, % change |

- When a donation, expense or transfer changes, the report must reload. Put its key under
  `QUERY_KEYS.stats` (`["stats", "report", params]`), and the existing refreshes already cover it.
- % change with zero in the period before shows "New", not infinity.
- Category labels come from `getCategoryLabel` in the expenses feature.

## Step 4: The page

| File | Content |
|---|---|
| `features/reports/components/reports-view.tsx` | Choices, states and sections |
| `.../period-picker.tsx` | Month, Quarter, Year and the arrows |
| `.../report-balance.tsx` | Opening to closing, one card per currency |
| `.../report-categories.tsx`, `report-months.tsx`, `report-branches.tsx` | The other sections |
| `.../report-actions.tsx` | Share, Download and options |
| `app/(dashboard)/reports/page.tsx` | Render `<ReportsView />` |

- Reuse `SectionCard`, `RecordRow`, `DataTable`, `BranchFilter` with `managedOnly`, and `Tabs`.
- Month by month is a small table, not a chart. It is easier to check, and the PDF can show the same.
- Opens on last month, the latest finished period.
- Put the choices in the address (`/reports?type=month&year=2026&period=11`), so back and refresh work.
- `page-header.tsx` shows only one floating button on phones, so `report-actions` has its own bar.

## Step 5: PDF

Use **`@react-pdf/renderer` 4.9.2** (`pnpm add @react-pdf/renderer`). It is MIT licensed and supports
React 19. The file has real text, so it can be searched and stays small.

| I tested | Result |
|---|---|
| Urdu names, alone and mixed with English | Letters join and read correctly, with Arial |
| 40 rows | 0.5 seconds, 29 KB |
| 500 rows | 3 seconds, 70 KB. A phone will be slower. |
| 2,000 rows | 38 seconds, far too slow. This is why the limit is 500. |
| Library size | About 480 KB compressed, so load it only when needed |

| File | Content |
|---|---|
| `features/reports/pdf/report-document.tsx` | The A4 page. Uses only react-pdf components, not the app's. |
| `features/reports/pdf/create-report-pdf.ts` | Loads the fonts and returns a `File` |
| `client/public/fonts/` | Manrope Regular and Bold, and Noto Naskh Arabic, as `.ttf` |

- **Fonts:** Arial can't be shipped with the app. Both fonts above are free. Use
  `fontFamily: ["Manrope", "Noto Naskh Arabic"]`, and check Urdu again, because my test used Arial.
  The files must be fixed-weight, not "variable".
- **Loading:** `const { createReportPdf } = await import("../pdf/create-report-pdf")`, so other pages
  don't get slower.
- **Layout:** `wrap={false}` on rows, so none is split between pages. `fixed` on the header and on the
  footer, which has "Page 1 of 3" and the date it was made.
- **Colors:** react-pdf can't read the app's CSS colors. Put the few hex values in one constant.
- **Amounts:** use `formatCurrency`, right aligned.
- **File name:** `Seri-Welfare_Lahore_2026-Q4.pdf`. Replace anything but letters, numbers and dashes.

## Step 6: Share and download

**The trap:** browsers allow sharing only right after a tap. If the PDF is made after the tap, Safari
can refuse. So make the file **before** the tap: when the report has loaded, and again when an option
changes. Until it is ready, both buttons show a spinner.

```ts
const canShare = !!navigator.canShare?.({ files: [file] });

async function share() {
  try {
    await navigator.share({ files: [file], title });
  } catch (error) {
    // Closing the share sheet is not an error
    if ((error as Error).name !== "AbortError") toast.error("Couldn't share. Try Download.");
  }
}
```

- Download: a temporary link with `URL.createObjectURL(file)` and `download`. Free the URL afterwards.
- Ignore a finished PDF if the user has already chosen another period, or they could share the wrong one.
- If making the PDF fails, show "Couldn't make the PDF" with "Try again". The report stays on screen.
- **Sharing needs HTTPS.** It won't appear on a phone opening `http://192.168...`. Test it on a deployed
  HTTPS address.

## Step 7: Checks

Use a throwaway database with branches in PKR, AED and KWD, and records in several months.

**Numbers**

- [ ] For any period: opening + donated + received − spent − sent = closing, for each branch and Head Office
- [ ] November's closing equals December's opening. The months add up to the quarter, and the quarters to the year.
- [ ] A period that includes today: closing equals `get_branch_balance` and the dashboard, if no expense is dated later
- [ ] Voided, rejected, draft and pending records don't count
- [ ] A transfer sent on 30 November and received on 2 December leaves in November, arrives in December, and is on the way at the end of November
- [ ] A request made in November and answered in December leaves in December
- [ ] A donation at 00:30 Pakistan time on 1 January counts in January
- [ ] February in a leap year, and quarter 4 into the next year

**Access**

- [ ] A branch admin gets only branches they manage, and 403 for others, also where they are an editor
- [ ] Editors and viewers get 403, and don't see Reports in the menu
- [ ] Head Office money, rates and estimates are never sent to a branch admin
- [ ] Without the donor option, the server's response has no names

**Page and PDF**

- [ ] Screens at 320, 390, 768 and 1280 wide, with a long branch name and a large KWD amount
- [ ] Every number in the PDF matches the screen
- [ ] Long tables continue on the next page with no split rows. Urdu names are correct.
- [ ] 501 records: the option explains that the period is too long
- [ ] Share to WhatsApp and download, on a real iPhone and a real Android phone
- [ ] Changing the period quickly never shares the previous report

Then the usual types, lint and build for both projects.

## Order of work

1. Database and server, with the number checks. Everything depends on these being right.
2. The page on screen
3. PDF with download
4. Share
5. The records option

Each step can be used without the next.

## Not in this plan

- Excel or CSV export
- Reports sent by email every month
- Public links to a report
- Custom dates, such as Ramadan. The database function already accepts any dates, so this is a small later step.
- Closing a period so it can't change
- Reports in Urdu. Names in Urdu work.

## Questions for you

**1. When does your year start?** Many Pakistani organisations use July to June. The code is the same,
but quarters and labels change ("2026-27").
Default: January.

> Answer:January

**2. May donor names appear in a PDF that can be forwarded to anyone?**
Default: only when the user turns it on. Phone numbers never.

> Answer:only when the user turns it on. Phone numbers never.

**3. What goes at the top of the PDF?** A logo, address or registration number, if you want them.
Default: "Seri Welfare" as text only.

> Answer:write a very nice looking Seri welfare if possible create 1 logo if not just leave a place for it also leave space for address btw address is village ghamian seri, Darband, Mansehra
