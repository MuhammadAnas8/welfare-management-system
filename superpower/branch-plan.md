# Branches page plan

Status: **ready to build**. Build this before `user-plan.md`, which reuses parts of it.

Choices I made, so nothing is left open. Change any of them before you start:

- Only Head Office admins open this page. That is already how the menu and server work.
- Branches are never deleted, only deactivated, because their records must stay.
- A branch can be deactivated only when it has no money and nothing unfinished.
- Picking a country fills in its currency.

## The short answer

The page follows Donations and Expenses: list, bottom sheets on phones, floating "Add branch".
The branch API and query hooks already exist. What is missing is the screen, plus five server fixes.
**No database change is needed.**

## The page

**List on phones** (`RecordRow`)

- Line 1: branch name, and its available money on the right
- Line 2: country and currency, and an "Inactive" badge on the right if it is inactive
- Tapping a row opens the details

**List on larger screens**

| Column | Notes |
|---|---|
| Branch | Name, with the description under it. Clicking the name opens the details. `max-w-60 whitespace-normal`, like the expense title. |
| Country | |
| Currency | Code, such as AED |
| Available | Right aligned, not sortable, because currencies differ |
| Status | Active or Inactive |

The available money comes from `useDashboardStats()`, which already returns every branch's
balance to Head Office admins. Match on branch id. Show "—" while it loads or if it fails.

**Details**

Title: branch name. Rows: Status, Available, Country, Currency, Description (if any),
Created by, Created on. Buttons: "Edit", and "Deactivate" or "Reactivate".

**Form**

| Field | Rule |
|---|---|
| Name | Required, trimmed, unique |
| Country | Required. Pakistan by default. |
| Currency | Required. Filled in from the country, but can be changed. |
| Description | Optional. Can be cleared. |

- Changing the country changes the currency only when **adding**. When editing it must not,
  because the currency may be locked.
- When editing, the hint under Currency says "Can't be changed once the branch has records."
  The database already enforces this and returns that message. The form stays open.
- When adding, the hint says "The branch's only currency."

**Deactivate**

Asks first: "New records can't be added to Lahore until you reactivate it. Its existing records
stay." If it is refused, the server's message says what to finish first.
Reactivating needs no confirmation.

## What is wrong on the server today

| Problem | Fix |
|---|---|
| A name that is already used gives "Database operation failed" (500) | Return 409: "A branch with this name already exists" |
| A name of only spaces is accepted | Trim it, then require it |
| Sending `name: null` in an update gives a 500 | Return 400 |
| A branch can be deactivated while it holds money. It then can't be picked for sending it to Head Office. | Refuse until it is empty and nothing is open |
| Donations and expenses can still be added to an inactive branch through the API. Only the app hides it. | Refuse them on the server |

## Step 1: Server

### `src/modules/branches/dto/create-branch.dto.ts`

- `name`, `country`: trim before validating, `@IsNotEmpty()`, and `@MaxLength(100)`
- `description`: `@MaxLength(500)`, type `string | null`

```ts
const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
```

Put `Trim` in `src/common/decorators/trim.decorator.ts`. The users plan needs it too.

### `src/modules/branches/dto/update-branch.dto.ts`

`@IsOptional()` also skips `null`, which these columns don't allow. Refuse it for `name`,
`country`, `currency_code` and `is_active`. `PartialType` keeps adding `@IsOptional()`, so the
simplest place is the start of `BranchesService.update`:

```ts
const required = ['name', 'country', 'currency_code', 'is_active'] as const;
if (required.some((field) => dto[field] === null)) {
  throw new BadRequestException('Only the description can be empty');
}
```

### `src/modules/branches/branches.service.ts`

**1. Duplicate names.** Use this in `create` and `update` in place of `supabase.single`:

```ts
private async save(query: PromiseLike<any>): Promise<Branch> {
  const result = await query;
  // 23505: unique violation
  if (result.error?.code === '23505') {
    throw new ConflictException('A branch with this name already exists');
  }
  return this.supabase.single<Branch>(result);
}
```

**2. Active check**, moved here from `TransfersService` so there is one copy:

```ts
/** Inactive branches keep their records but can't get new ones */
async checkActive(id: string): Promise<void> {
  const branch = await this.supabase.single<{ is_active: boolean }>(
    this.supabase.service.from('branches').select('is_active').eq('id', id).single(),
    'Branch not found',
  );
  if (!branch.is_active) throw new BadRequestException('This branch is not active');
}
```

**3. Deactivation check.** Call it in `update` when `dto.is_active === false && oldData.is_active`:

```ts
/** Money left in an inactive branch could not be sent anywhere */
private async checkCanDeactivate(id: string) {
  const db = this.supabase.service;
  const [balance, transfers, expenses] = await Promise.all([
    this.supabase.query<number>(db.rpc('get_branch_balance', { p_branch_id: id })),
    this.supabase.query<unknown[]>(
      db.from('donation_transfers').select('id')
        .in('status', ['requested', 'pending'])
        .or(`from_branch_id.eq.${id},to_branch_id.eq.${id}`)
        .limit(1),
    ),
    this.supabase.query<unknown[]>(
      db.from('expenses').select('id')
        .eq('branch_id', id).eq('is_voided', false)
        .in('status', ['draft', 'pending'])
        .limit(1),
    ),
  ]);
  // throw a BadRequestException for the first that applies
}
```

| Found | Message |
|---|---|
| Open transfer or request | "Finish or reject this branch's open transfers first" |
| Expense waiting | "Approve, reject or void this branch's waiting expenses first" |
| Balance above zero | "This branch still has money. Send it to Head Office first." |

`oldData` is loaded before this runs, so an invalid id has already returned 404.

### Other modules

`BranchesModule` already exports its service. Import the module and inject `BranchesService` in:

| Module | Change |
|---|---|
| `transfers` | Replace the private `checkActiveBranch` with `branchesService.checkActive` |
| `donations` | In `createDonation`, replace `validateBranch` with it. Delete `validateBranch` if nothing else uses it. |
| `expenses` | Call it in `create`, and in `update` when the expense moves to another branch |

Keep the permission check first in each, so an outsider learns nothing about the branch.
Approving, editing and voiding existing records stay as they are.

## Step 2: App data

| File | Change |
|---|---|
| `types/api/branches.types.ts` | `description?: string \| null` in `CreateBranchInput` |
| `features/branches/branches.queries.ts` | Create and update also invalidate `QUERY_KEYS.stats.all`. Update also invalidates donations, expenses, transfers and users, whose lists show the branch name. |
| `features/branches/branches.utils.ts` (new) | Countries and their currency |
| `features/branches/branches.schemas.ts` (new) | Form rules |

```ts
// branches.utils.ts
export const COUNTRY_CURRENCIES: Record<string, CurrencyCode> = {
  Pakistan: "PKR",
  "United Arab Emirates": "AED",
  "Saudi Arabia": "SAR",
  Kuwait: "KWD",
  Oman: "OMR",
  Qatar: "QAR",
  Bahrain: "BHD",
};
```

```ts
// branches.schemas.ts
export const branchSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(100, "Use 100 characters or fewer"),
  country: z.string().min(1, "Select a country"),
  currency_code: z.string().min(1, "Select a currency"),
  description: z.string().trim().max(500, "Use 500 characters or fewer"),
});
```

Cast `currency_code` to `CurrencyCode` when submitting. Its options come from `useCurrencies()`
in `features/donations/donations.queries.ts`, shown as "UAE Dirham (AED)".

An existing branch may have a country that is not in the list, such as "UAE". When editing, add
its current country to the options, or the field looks empty.

## Step 3: App screens

| File | What it does |
|---|---|
| `components/forms/confirm-dialog.tsx` (new, shared) | A yes/no question. Copy `VoidDialog` without the reason field. |
| `features/branches/components/branches-view.tsx` | List and open dialogs. Copy the structure of `expenses-view.tsx`. |
| `features/branches/components/branch-form-dialog.tsx` | Add and edit |
| `features/branches/components/branch-details-dialog.tsx` | Details and actions |
| `app/(dashboard)/branches/page.tsx` | Render `<BranchesView />` instead of `ComingSoon` |

```tsx
// confirm-dialog.tsx
interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  isSubmitting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}
```

It is a `FormDialog` with a `DialogFooter`: an outline "Cancel" and a destructive `SubmitButton`
with `type="button"` and `onClick={onConfirm}`.

The view keeps one dialog in state:

```ts
type OpenDialog =
  | { type: "create" }
  | { type: "details" | "edit" | "deactivate"; branch: Branch };
```

Details:

- Pass the details dialog the fresh row from the list, as Expenses does, so it updates after a change.
- In the form's submit, send `description: description || null`.
- After saving or deactivating, close the dialog. The toast is automatic.
- Empty state: icon `Building2`, "No branches yet", "Add your first branch to start recording."
- Add `ConfirmDialog` to the "Existing Building Blocks" table in `client/AGENTS.md`.

## Step 4: Checks

Use a throwaway database, not the live one.

**Server**

- [ ] Add a branch with every field, and one with only a name
- [ ] Same name twice gives 409. "  Lahore  " counts as "Lahore".
- [ ] A name of spaces and `name: null` give 400. `description: null` clears it.
- [ ] Currency change works on a new branch and is refused after its first donation
- [ ] Deactivation is refused with money, with a requested transfer, with a transfer on the way, and with a waiting expense
- [ ] Deactivation works on an empty branch, and reactivation works
- [ ] An inactive branch refuses new donations, expenses and transfers to it
- [ ] Donations, expenses and transfers still work normally in active branches
- [ ] A branch admin gets 403 when adding or editing a branch

**App**

- [ ] Picking Kuwait when adding sets KWD. Changing the country when editing leaves the currency alone.
- [ ] A duplicate name shows the message and keeps the form open
- [ ] An inactive branch is not offered in the donation, expense or transfer forms
- [ ] A branch admin who opens `/branches` sees "access denied"
- [ ] 320, 390, 768 and 1280 wide, with a long branch name and a large KWD amount

**Both:** in `client`, `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`.
In `server`, `npx tsc --noEmit -p tsconfig.build.json`. Note that the server's `lint` script
changes files, because it runs with `--fix`.

## Not in this plan

- Deleting a branch
- Search and filters. Add them if the list becomes long.
- The people in a branch. The Users page has a branch filter for that.
