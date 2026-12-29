# Expenses page plan

Status: **approved and built**.

Decided from your answers:

- An admin's expense is approved when they save it. An editor's expense waits for an admin.
- An expense can be paid from branch money or directly from Head Office money.
- Categories are a fixed list, with "Other".
- Receipts come later, as their own step.

## The short answer

The page works like Donations: same list, same branch filter, same bottom sheets on
phones. The difference is that an expense has a status and may need approval.

Most of the server is already there. It needs a few changes, listed below.
**No database change is needed.**

## How an expense moves

Saving takes the expense as far as that person is allowed to take it.

| Who saves it | Paid from branch money | Paid from Head Office money |
|---|---|---|
| Branch editor | Waits for a branch admin | Waits for a branch admin to send it to Head Office |
| Branch admin | **Approved** | Sent to Head Office |
| Head Office admin | **Approved** | **Approved** |

After that:

- Head Office approves or rejects what was sent to it. Rejecting needs a reason.
- Money leaves the balance only when the expense is approved.
- If there is not enough money, it is not approved and the message says how much is short.
  When an admin is adding a new expense, the form stays open with everything they typed.

**Head Office money or a transfer?** Use a Head Office expense when Head Office pays the
bill itself. Use "Ask for funds" on the Transfers page when the branch needs money to hold
and spend. The form will say this in one line, so the same cost is not recorded twice.

## What each status shows

| Saved as | Label on screen | Color |
|---|---|---|
| draft | Needs approval | neutral |
| pending | With Head Office | amber |
| approved | Approved | green |
| rejected | Rejected | red |

Voided expenses leave the list and the totals, the same as donations.

## The page

**List on phones**

- Line 1: title, and the amount on the right
- Line 2: branch and date, and the status on the right
- Tapping a row opens the details. The actions are there.
- "Add expense" floats within thumb reach.

**List on larger screens**

Title with category, amount, paid from, branch, status, date. Clicking the title opens the
same details, like Transfers.

**Filters**

- Branch, the same one Donations uses
- Status: All, Needs approval, With Head Office, Approved, Rejected

**Details**

Amount, status, expense number, category, paid from, branch, description, expense date, who
recorded it, who approved it and when, and the reason if it was rejected.

| Action | Who sees it | When |
|---|---|---|
| Edit | Branch editor and admin, Head Office admin | Needs approval |
| Approve | Branch admin, Head Office admin | Needs approval, branch money |
| Send to Head Office | Branch admin, Head Office admin | Needs approval, Head Office money |
| Approve / Reject | Head Office admin | With Head Office |
| Void, with a reason | Branch admin, Head Office admin | Any status except Rejected |

**Form**

1. Branch (preselected when the user has only one)
2. Paid from: Branch money or Head Office money
3. Title
4. Category
5. Amount. The currency is filled in: the branch's own, or PKR for Head Office money.
   Under it, the money available, when the user is allowed to see that balance.
6. Date, today by default, never in the future
7. Description, required only for "Other"

The save button says what will happen: "Save and approve", "Send to Head Office" or
"Submit for approval".

**Categories:** Medical, Food and ration, Education, Funeral
Emergency aid, Other.

## What is wrong on the server today

I found these while reading the code. The page would expose them, so I would fix them first.

| Problem | Fix |
|---|---|
| Every expense starts as a draft, even an admin's | Set the first status from the table above |
| Voided expenses still show in the list | Leave them out, like donations |
| A voided expense can still be edited, approved or voided again | Block it |
| Two people acting at the same moment can overwrite each other, such as approve and reject | Change the status only if it is still the expected one |
| The number (EXP-...) comes from counting rows, so two saves at once can clash and one fails | Try again with the next number |
| Any text is accepted as a category | Accept only the list. Old records keep showing what they have. |
| There is no status filter | Add one |

## What I would build

1. **Server** (`server/src/modules/expenses`)
   - the fixes above
   - a category list next to the status list in `enums/expense.enum.ts`
   - audit log entries that record an approval on save as well as the creation
2. **App data** (`client/types/api/expenses.types.ts`, `client/features/expenses`)
   - category type, status filter, and allowing the description to be cleared
   - `expenses.schemas.ts` for the form rules, `expenses.utils.ts` for labels and allowed actions
   - a success message that matches the result. Today it always says "saved as draft".
3. **App screens** (`client/features/expenses/components`)
   - `expenses-view.tsx`, `expense-form-dialog.tsx`, `expense-details-dialog.tsx`, `expense-status-filter.tsx`
   - `app/(dashboard)/expenses/page.tsx` shows the view instead of "Coming soon"
   - everything else is reused: table, rows, bottom sheets, reject and void dialog, branch filter
4. **Checks**
   - every row of the "who saves it" table, plus: not enough money, reject, void, and two people acting at once
   - a viewer sees no actions, and a branch user cannot approve Head Office money
   - screens at 320, 390, 768 and 1280 wide, with a long title and a large amount
   - lint and build for both projects

I would test with a throwaway database, not the live one.

## Not in this plan

- Receipts
- Editing a rejected expense. Record a new one instead.
- Search, date range and export. These fit better with Reports.
- Dashboard changes. "Expenses to approve" keeps counting only what waits for Head Office.
  Branch admins find theirs with the "Needs approval" filter.

## Before I start

Tell me if you want to change:

1. the category list
2. the status labels
3. anything under "Not in this plan"

> Answer: ok do it
