# Users page plan

Status: **ready to build**. Build `branch-plan.md` first. This plan reuses its `Trim`,
`checkActive` and `ConfirmDialog`.

Choices I made, so nothing is left open. Change any of them before you start:

- People create their own account on the signup page, as today. An admin then gives them access.
- Branch admins use this page too, but see only the people in the branches they manage.
- To add someone, you enter their exact email. Branch admins never see a list of everyone.
- A Head Office admin can still make someone else a Head Office admin, as the server allows today.
- Users are deactivated, never deleted, because their names are on financial records.

## The short answer

The page answers two questions: **who has access, and to what?** The API and query hooks partly
exist. The main work is making the server safe and useful for branch admins, then the screens.
**No database change is needed.**

## Two kinds of access

Everyone has one account role, and can also have one role in each branch.

| Account role | Label on screen | Can do |
|---|---|---|
| `super_admin` | Super admin | Everything |
| `admin` | Head Office admin | Everything, except change a super admin |
| `editor` | Head Office editor | See the note below |
| `viewer` | Branch user | Only what their branch roles allow |

| Branch role | Label | Can do in that branch |
|---|---|---|
| `branch_admin` | Admin | Record, approve, void, move money, manage people |
| `branch_editor` | Editor | Record. Expenses wait for an admin. |
| `branch_viewer` | Viewer | Look only |

**New signups** are a "Branch user" with no branch. The page shows them as **No access**.

**Don't offer "Head Office editor".** The server says this role can see all branches, but its lists
show nothing without a branch role. Offer it only if the person already has it, so it can be
changed. Making it work is a separate decision.

## Who can do what

| Action | Super admin | Head Office admin | Branch admin |
|---|---|---|---|
| See people | Everyone | Everyone | People in branches they manage, and only those roles |
| Give, change or remove Editor and Viewer | Yes | Yes | In branches they manage |
| Give, change or remove branch Admin | Yes | Yes | No |
| Edit a name | Yes | Not a super admin's | No |
| Change an account role | Yes | Not to or from Super admin | No |
| Deactivate or reactivate | Yes | Not a super admin | No |

**Nobody can change their own account role or deactivate themselves.** This also means there is
always at least one super admin left.

## The page

**List on phones** (`RecordRow`)

- Line 1: name
- Line 2: email. Wrap it in `<span className="break-all">`, or a long one is cut off.
- Right side, the first that applies:

| Person | Shows |
|---|---|
| Deactivated | "Inactive" badge |
| Super admin, Head Office admin or editor | The label, as muted text |
| No branch | "No access" badge, amber (`status="pending"`) |
| One branch | "Lahore · Editor" |
| More | "3 branches" |

**List on larger screens:** Name with email under it, Access, Status, Joined. Clicking the name
opens the details. Newest accounts come first, so new signups are at the top.

**Filters**

- Search by name or email
- Branch: `BranchFilter`, limited to the branches the user manages
- Access: Everyone, No access, Inactive. Head Office admins only.

"No access" and a branch can't both apply, so choosing one clears the other. Every filter change
goes back to page 1.

**Main button: "Add to branch"**

| Field | Rule |
|---|---|
| Email | Exact email of an existing account |
| Branch | Active branches the user manages. Preselected if there is only one. |
| Role | Editor, Viewer, and Admin for Head Office. One line under it explains the chosen role. |

| Problem | Message |
|---|---|
| No such account | "No account uses this email. Ask them to sign up first." |
| Already in that branch | "They are already in this branch. Change their role from the list." |
| Deactivated | "This account is deactivated" |

**Details**

- Title: name. Under it: email.
- Rows: Account role, Status, Joined. Branch admins don't see Account role.
- "Branches" section: a `RecordRow` for each branch with its role. Tapping one the user may
  change opens the role form.
- For Super admins and Head Office admins, the section says "Can work in every branch".
- Buttons: "Add to branch", "Edit", and "Deactivate" or "Reactivate", each only if allowed

**Role form:** the same form as "Add to branch", with the person and branch fixed. It has Save and
"Remove from branch", which asks first.

**Edit form:** Name, and Account role with a hint. Your own account shows only Name.

**Deactivate** asks first: "Ali will be signed out and can't sign in until you reactivate them.
Their records stay." The server checks this on every request, so it works immediately.

## What is wrong on the server today

| Problem | Fix |
|---|---|
| **A Head Office admin can demote or deactivate a super admin.** Only granting that role is blocked. | Only a super admin can change a super admin |
| An admin can deactivate or demote themselves and be locked out | Refuse it |
| Branch admins see "Users" in the menu, but the list returns 403 | Let them list their own branches' people |
| After giving a role, a branch admin gets back that person's roles in every branch | Return only the branches they manage |
| A branch admin needs a user's id to add them, and has no way to get it | Accept an email |
| No search or filters | Add them |
| Anyone can send `global_role: null` for themselves, and it is saved | Refuse `null` |
| The audit log doesn't record the old role, or the branch when a role is removed | Record both |

## Step 1: Server

### `common/permissions/permission.service.ts`

`canUpdateUser` needs the target user, not only their id:

```ts
canUpdateUser(currentUser: User, target: { id: string; global_role: string }, dto: UpdateUserDto): boolean {
  const changesAccess = dto.global_role !== undefined || dto.is_active !== undefined;

  // Nobody changes their own access, so nobody can lock themselves out
  if (currentUser.id === target.id) return !changesAccess;
  if (!this.isGlobalAdmin(currentUser)) return false;

  const involvesSuperAdmin = [target.global_role, dto.global_role].includes(GlobalRole.SUPER_ADMIN);
  return !involvesSuperAdmin || currentUser.global_role === GlobalRole.SUPER_ADMIN;
}
```

In `UsersService.update`, load `oldData` first and pass it in.

### `common/audit/audit.service.ts`

```ts
branch_id: newData?.branch_id ?? oldData?.branch_id ?? null,
```

This also fills in the branch for changes in other modules.

### `modules/users/dto`

- `update-user.dto.ts`: `full_name` gets `@Trim()`, `@IsNotEmpty()` and `@MaxLength(100)`. On all
  three fields, replace `@IsOptional()` with
  `@ValidateIf((_, value) => value !== undefined)`, which refuses `null`.
- `assign-role.dto.ts`: accept `user_id` or `email`:

```ts
@ApiPropertyOptional({ description: 'Leave out when sending an email' })
@ValidateIf((dto: AssignUserRoleDto) => dto.email === undefined)
@IsUUID()
user_id?: string;

@ApiPropertyOptional({ description: 'Adds someone who is not in the branch yet' })
@ValidateIf((dto: AssignUserRoleDto) => dto.email !== undefined)
@Trim()
@IsEmail()
email?: string;
```

- `user-filter.dto.ts` (new):

```ts
export enum UserAccess { NONE = 'none', INACTIVE = 'inactive' }

export class UserFilterDto extends BranchFilterDto {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsEnum(UserAccess) access?: UserAccess;
}
```

### `modules/users/users.controller.ts`

`GET /users`: use `UserFilterDto`, pass `currentUser`, and allow branch admins with
`branch: [BranchRole.ADMIN]` in `@Roles`. The guard already refuses a `branch_id` they don't manage.
Leave `GET /users/:id` for Head Office only. The page doesn't need it.

### `modules/users/users.service.ts`

**1. What the user may see**

```ts
/** undefined means every branch */
private getManagedBranches(user: User): string[] | undefined {
  return this.permissionService.isGlobalAdmin(user)
    ? undefined
    : this.permissionService.getAuthorizedBranches(user, BranchRole.ADMIN);
}
```

Give `mapUser` and `findOne` an optional `visibleBranches?: string[]` that filters the returned
`branches`. Pass it from `findAll` and `assignOrUpdateBranchRole`. In `findAll`, don't write
`.map(this.mapUser)`, because the row index would become the second argument.

**2. The list**

`membership` is a second join used only for filtering, so a person's other roles still show to
Head Office:

```ts
const ROLES = 'user_branch_roles!user_branch_roles_user_id_fkey';

async findAll(filter: UserFilterDto, currentUser: User) {
  const managed = this.getManagedBranches(currentUser);
  const branchIds = filter.branch_id ? [filter.branch_id] : managed;

  let query: any = this.supabase.service.from('users').select(
    `*, ${ROLES} (*, branches (name))` +
      (branchIds ? `, membership:${ROLES}!inner (branch_id)` : ''),
    { count: 'exact' },
  );
  if (branchIds) query = query.in('membership.branch_id', branchIds);

  if (filter.access === UserAccess.INACTIVE) query = query.eq('is_active', false);
  if (filter.access === UserAccess.NONE) {
    query = query
      .eq('is_active', true)
      .not('global_role', 'in', '(super_admin,admin)')
      .is('user_branch_roles', null);
  }

  // Quoted below, so only these characters could break out of the filter
  const search = filter.search?.replace(/["\\%*]/g, '').trim();
  if (search) {
    query = query.or(`full_name.ilike."%${search}%",email.ilike."%${search}%"`);
  }
  // order and paginate as today, then mapUser(u, managed)
}
```

I have not run this query. Test the three filters first, especially `.is('user_branch_roles', null)`,
which finds people with no branch role.

**3. Giving a role** (`assignOrUpdateBranchRole`), in this order:

1. `canAssignRole`, as today
2. `branchesService.checkActive(branch_id)`, replacing the current branch lookup. Import
   `BranchesModule` in `UsersModule`.
3. Find the person by `user_id`, or by `email.toLowerCase()`, because accounts store emails in
   lower case. Return the messages from the table above.
4. Load the current role. If it exists and an **email** was sent, refuse. Adding someone must not
   silently change their role.
5. The existing "may manage the current role" check, then the upsert
6. Pass the previous role to the audit log as the old data

**4. Removing a role** needs only the audit change above.

## Step 2: App data

| File | Change |
|---|---|
| `types/api/users.types.ts` | `UserListParams` (`branch_id`, `search`, `access`). `AssignRoleInput` takes `user_id` or `email`. |
| `services/users.service.ts`, `users.queries.ts` | Use `UserListParams`. Toasts: "Access saved" and "Removed from branch". |
| `hooks/use-permissions.ts` | Return `userId` and `isSuperAdmin`, so components don't compare roles |
| `hooks/use-debounced-value.ts` (new) | Waits 300 ms, so typing doesn't send a request per letter |
| `features/users/users.utils.ts` (new) | Labels, role explanations, access summary, allowed actions |
| `features/users/users.schemas.ts` (new) | Rules for both forms |

```ts
export type AssignRoleInput = { branch_id: string; branch_role: BranchRole } & (
  | { user_id: string; email?: never }
  | { email: string; user_id?: never }
);
```

Allowed actions live in one place, like `getExpenseActions`:

```ts
type Permissions = ReturnType<typeof usePermissions>;

export function getUserActions(user: User, permissions: Permissions) {
  const { isHeadOffice, isSuperAdmin, userId } = permissions;
  const isSelf = user.id === userId;
  const canEdit =
    isHeadOffice && (isSelf || isSuperAdmin || user.global_role !== "super_admin");
  const worksEverywhere = ["super_admin", "admin"].includes(user.global_role);

  return {
    canEdit,
    canChangeAccess: canEdit && !isSelf,
    // Branch roles add nothing for someone who can already work everywhere
    canAddToBranch: !worksEverywhere && user.is_active,
  };
}

export const canChangeRole = (role: UserBranchRole, permissions: Permissions) =>
  permissions.isHeadOffice ||
  (permissions.canManageBranch(role.branch_id) && role.branch_role !== "branch_admin");
```

`canChangeAccess` covers the account role field and the Deactivate button. Offer "Super admin" in
that field only to super admins.

## Step 3: App screens

| File | What it does |
|---|---|
| `components/shared/search-input.tsx` (new, shared) | `Input` with `type="search"`, a search icon and an `aria-label` |
| `features/branches/components/branch-filter.tsx` | New prop `managedOnly`, which uses `canManageBranch` instead of `canViewBranch` |
| `features/users/components/users-view.tsx` | List, filters and open dialogs |
| `features/users/components/user-access-filter.tsx` | Copy `expense-status-filter.tsx` |
| `features/users/components/user-details-dialog.tsx` | Details and actions |
| `features/users/components/user-form-dialog.tsx` | Name and account role |
| `features/users/components/user-role-dialog.tsx` | Add to branch, and change a role |
| `app/(dashboard)/users/page.tsx` | Render `<UsersView />` instead of `ComingSoon` |

```ts
type OpenDialog =
  | { type: "add" }
  | { type: "details" | "edit" | "deactivate" | "add-to-branch"; user: User }
  | { type: "role" | "remove-role"; user: User; role: UserBranchRole };
```

Details:

- `user-role-dialog` has three uses: no user (email field), a user (branch and role), a user and a
  role (role only). Leave out branches the person is already in.
- After a role or name change, return to the details, using the fresh row from the list. If the
  person is no longer in the list, close it. A branch admin removing someone's only visible role
  does this.
- In the edit form, send `global_role` only if `canChangeAccess`. The server refuses it on your own account.
- If the last row on a page disappears, go back one page, as Expenses does.
- On phones, search takes the full first row and the two filters share the second.
- Empty states: "No users found, nothing matches these filters" with a filter, otherwise
  "No people yet, add someone who has signed up".
- Add `SearchInput` to the "Existing Building Blocks" table in `client/AGENTS.md`.

## Step 4: Checks

Use a throwaway database with a super admin, two Head Office admins, an admin and an editor in
branch A, an admin in branch B, and a new signup.

**Server**

- [ ] A Head Office admin can't rename, demote or deactivate a super admin, or make one. A super admin can.
- [ ] Nobody can change their own account role or deactivate themselves. They can change their own name.
- [ ] `null` for a name, role or status gives 400
- [ ] Branch A's admin sees only branch A's people, and none of their roles in branch B
- [ ] Branch A's admin gets 403 for `branch_id` B, for giving Admin, and for changing another admin
- [ ] Editors and viewers get 403 for the list
- [ ] Adding by email works in any letter case. Test each of the three refusals.
- [ ] Adding by email never changes an existing role
- [ ] Search works by name and email, and with `,` `(` `"` `%` typed in it
- [ ] "No access" shows the new signup but no admins. Totals and page counts are right.
- [ ] A deactivated user's next request fails, and signing in is refused
- [ ] Audit entries have the old role, the new role and the branch

**App**

- [ ] Each of the four kinds of user (Head Office admin, branch admin, editor, viewer) sees the right buttons, or "access denied"
- [ ] Your own account has no Deactivate button or account role field
- [ ] A role change reaches that person without signing in again, within about 5 minutes or after a reload
- [ ] 320, 390, 768 and 1280 wide, with a long name, a long email and someone in 6 branches

**Both:** the same type, lint and build commands as in `branch-plan.md`.

## Before real people use it

**Check that email confirmation is on in the live Supabase project** (Authentication settings).
The local config has it off. Without it, someone can sign up with another person's email, and an
admin who adds that email gives access to the wrong person.

## Not in this plan

- Sending invitations by email, or admins creating accounts and resetting passwords
- The Profile page, where people would edit their own name
- A "waiting for access" message for new signups. It would be a good small next step.
- Making "Head Office editor" work, or removing it
- Deleting users
