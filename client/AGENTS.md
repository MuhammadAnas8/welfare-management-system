<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
# VWMS Frontend Development Rules

## Core Philosophy

This project is a professional welfare/financial management system.
This project is mainly created for mobile users so make design,fetching of data, responsiveness accordingly. design should follow mobile first approach design for mobile should be clear and clean

The UI must feel:

- trustworthy
- structured
- calm
- low-noise
- enterprise-grade
- NGO/community-focused

Avoid startup-style flashy UI.

Never use:
- random color usage

Prefer:
- whitespace
- muted surfaces
- borders over shadows
- clean hierarchy
- consistent spacing

---

# Theme & Design System

## Theme Identity

The design system uses:

- emerald/teal primary colors
- slate neutral surfaces
- soft mint accents
- professional dark sidebar

The application theme is token-based using shadcn/ui CSS variables.

Always use semantic tokens.

Never hardcode colors directly inside components unless absolutely necessary.

---

# Radius & Styling Rules

Use:
- rounded-xl for cards
- rounded-lg for inputs/buttons

Global radius is already configured.

Do not create inconsistent radius values.

---

# Typography Rules

Use consistent hierarchy:

- Page Title
- Section Title
- Card Title
- Muted Label
- Body Text
- Table Text

Never freestyle font sizes repeatedly.

Prefer reusable typography patterns.

---

# Layout Rules

The app layout must remain consistent across all dashboard pages.

Always use:

- AppShell
- Sidebar
- Header
- Content Container

Pages should NOT create custom layouts independently.

---

# Component Architecture

## Component Priority Order

1. ui/
Primitive reusable shadcn components

2. shared/
Cross-feature reusable business components

3. feature components
Feature-specific UI

Never skip reusable abstraction if a pattern repeats.

---

# Feature-Based Structure

Use feature-first architecture.

Correct:
features/donations/
features/expenses/

Avoid scattering logic across unrelated folders.

---

# Page Rules

Pages must remain thin.

Pages should mainly:
- fetch route params
- compose components
- connect feature containers

Do NOT place:
- business logic
- validation logic
- API logic
- huge JSX trees

inside pages.

---

# API Rules

Never call fetch directly inside components/pages.

Always use:
services/
lib/api/

Pattern:
services/donations.service.ts
services/expenses.service.ts

Pages/components should not know API URLs.

---

# React Query Rules

All server state must use React Query.

Use:
- query keys
- invalidation
- optimistic updates where safe

Never manually duplicate server state unnecessarily.

---

# Forms

All forms must use:
- React Hook Form
- Zod
- shadcn form components

Create reusable form wrappers.

Examples:
- FormInput
- FormSelect
- FormTextarea
- FormCurrencyInput

Avoid duplicated form field markup.

---

# Tables

This app is table-heavy.

All tables must follow one reusable table architecture.

Use TanStack Table.

Features expected:
- pagination
- sorting
- filtering
- loading state
- empty state
- row actions

Financial amounts must always:
- align right
- use consistent formatting

---

# Financial UI Rules

Financial data is critical.

Always:
- align numbers right
- use tabular spacing
- highlight totals clearly
- differentiate statuses visually

Never use flashy styling for financial records.

---

# Status System

Status colors must remain globally consistent.

Approved:
- green/emerald

Pending:
- amber/warning

Rejected:
- red/destructive

Voided:
- muted/slate

Draft:
- neutral

Never invent random status colors.

---

# Permission System

Never hardcode role checks repeatedly.

Do NOT do:
if (role === "admin")

Instead use centralized permission utilities.

Example:
can(user, "expense.approve")

Permission logic must stay centralized.

---

# Accessibility Rules

Always ensure:
- keyboard accessibility
- visible focus states
- semantic HTML
- sufficient color contrast

Never remove focus outlines without replacement.

---

# Mobile Responsiveness

Phones are the main device. Design the phone screen first, then add to it for
tablet and desktop.

Navigation:
- the bottom tab bar holds the four main pages (`isTab` in `navigation.ts`); "More" opens the full menu
- the page's main action goes in `PageHeader`'s `primaryAction`, which floats within thumb reach on phones
- the header bar shows the page title on phones, so do not repeat it

Touch:
- every control is at least 44px high and wide on touch screens; the `ui/` components already are, so do not shrink them
- nothing may depend on hover
- input text is at least 16px on touch screens, or iOS zooms in
- use the right keyboard: `type="tel"`, `type="email"`, `inputMode="decimal"`

Lists and forms:
- give every `DataTable` a `renderMobileRow` using `RecordRow`: title, one line of context, and the amount
- tapping a row opens its details, and the row's actions live there
- use `FormDialog` for forms and details: a bottom sheet on phones, a dialog on larger screens
- put buttons in `DialogFooter`, which stays visible while the form scrolls
- forms are one column on phones

Before calling a screen done, look at it at 320px, 390px, 768px and 1280px, with
a long name and a large amount. No sideways scrolling, and nothing important cut off.

---

# Loading & Empty States

Every async UI must support:
- loading state
- empty state
- error state

Never leave blank sections during loading.

---

# Data Integrity UI Rules

This system is audit-focused.

Approved records are immutable.

UI must clearly communicate:
- approved state
- voided state
- locked state
- pending approval state

Never allow misleading editing experiences.

---


# Code Quality Rules

Prefer:
- reusable abstractions
- composable components
- small focused files

Avoid:
- giant components
- duplicated logic
- inline business logic

---

# Styling Rules

Prefer utility classes with semantic tokens.

Avoid long unreadable class strings.

Extract reusable variants where possible.

---

# Animation Rules

Animations should be subtle and purposeful.

Allowed:
- fade
- slide
- hover transitions
- loading skeletons

Avoid:
- bouncing
- exaggerated motion
- distracting effects

---

# Dashboard Design Direction

Dashboard should feel:
- operational
- administrative
- informative

NOT marketing-oriented.

Use:
- stat cards
- charts
- activity lists
- approval queues
- summaries

Avoid giant hero sections.

---

# File Upload Rules

Receipts/documents must:
- show upload state
- show file preview if possible
- validate type/size
- handle upload errors gracefully

---

# Naming Conventions

Components:
PascalCase

Hooks:
useSomething

Services:
something.service.ts

Types:
something.types.ts

Constants:
UPPER_CASE

---

# Reusability Rule

If a UI pattern appears 2-3 times,
extract it into a reusable component.

---

# Final Principle

Consistency is more important than creativity.

The entire application should feel like:
one unified professional system.

---

# Existing Building Blocks

Use these before writing anything new.

| Need | Use |
|---|---|
| Page title and actions | `components/shared/page-header` |
| Card or section | `components/shared/section-card` |
| Table (sorting, pagination, all states) | `components/tables/data-table` |
| A table's row on phones | `components/shared/record-row` |
| A record's details | `components/shared/detail-list` inside `FormDialog` |
| Form or details popup | `components/forms/form-dialog` |
| Void with a reason | `components/forms/void-dialog` |
| A yes/no question | `components/forms/confirm-dialog` |
| Search box | `components/shared/search-input` with `useDebouncedValue()` |
| Branch filter | `features/branches/components/branch-filter` |
| Form fields | `components/forms/*`; build new ones on `form-field` |
| Loading / empty / error | `components/shared/{loading,empty,error}-state` |
| Status | `components/shared/status-badge` |
| Money, dates, numbers | `lib/format` |
| Show or hide by permission | `<Can>` or `usePermissions()` |
| Log out | `useLogout()` |

Colors: use `success`, `warning`, `destructive` and `muted` tokens
(for example `bg-success-muted text-success`). The app is light mode only.

## API Layer

component -> `features/<name>/<name>.queries.ts` -> `services/<name>.service.ts` -> `lib/api/http.ts`

Components only use the query hooks:

```tsx
const [page, setPage] = useState(1);
const { data, isLoading, error, refetch } = useBranches({ page });

<DataTable
  columns={columns}
  data={data?.data}
  getRowId={(row) => row.id}
  renderMobileRow={(row) => <RecordRow title={row.name} subtitle={row.currency_code} />}
  isLoading={isLoading}
  error={error}
  onRetry={refetch}
  pagination={data?.meta}
  onPageChange={setPage}
/>;

const createBranch = useCreateBranch();
createBranch.mutate(values, { onSuccess: closeDialog });
```

Mutations show their own success and error toasts (see `providers/query-provider.tsx`)
and refresh the affected lists. Do not add `try/catch` or toasts for them.

## Adding an API

1. Types in `types/api/<name>.types.ts`: the response, plus `Create...Input` and `Update...Input`.
2. URLs in `lib/api/endpoints.ts` and keys in `lib/react-query/query-keys.ts`.
3. `services/<name>.service.ts` using `http`. No React in here.
4. Hooks in `features/<name>/<name>.queries.ts`: `meta.successMessage` for the toast, and invalidate every list the change affects.

`services/branches.service.ts` and `features/branches/branches.queries.ts` are the simplest pair to copy.

## Adding a Page

1. Add the link and its permission to `lib/constants/navigation.ts`. This also blocks the page for other users.
2. Build the components in `features/<name>/components/`, using the query hooks.
3. Keep `app/(dashboard)/<name>/page.tsx` thin: metadata plus feature components.

Use pnpm, not npm.
<!-- END:nextjs-agent-rules -->
