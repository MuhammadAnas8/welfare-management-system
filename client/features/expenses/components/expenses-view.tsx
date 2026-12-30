"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Receipt } from "lucide-react";

import { VoidDialog } from "@/components/forms/void-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import {
  ExportButton,
  type ExportColumn,
} from "@/components/shared/export-button";
import { FilterBar } from "@/components/shared/filter-bar";
import { SearchInput } from "@/components/shared/search-input";
import { SelectFilter } from "@/components/shared/select-filter";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable } from "@/components/tables/data-table";
import { useAllBranches } from "@/features/branches/branches.queries";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePermissions } from "@/hooks/use-permissions";
import { getPeriodDays, PERIOD_LABELS, type Period } from "@/lib/dates";
import { formatCurrency, formatDate } from "@/lib/format";
import { expensesService } from "@/services/expenses.service";
import type {
  Expense,
  ExpenseCategory,
  ExpenseFilterStatus,
} from "@/types/api/expenses.types";

import {
  useExpenses,
  useRejectExpense,
  useVoidExpense,
} from "../expenses.queries";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_FILTER_LABELS,
  EXPENSE_STATUS_LABELS,
  FUND_SOURCE_LABELS,
  getCategoryLabel,
} from "../expenses.utils";
import { ExpenseDetailsDialog } from "./expense-details-dialog";
import { ExpenseFormDialog } from "./expense-form-dialog";

const EXPORT_COLUMNS: ExportColumn<Expense>[] = [
  { header: "Date", value: ({ expense_date }) => expense_date },
  { header: "Number", value: (row) => row.expense_number, width: 20 },
  { header: "Title", value: ({ title }) => title, width: 28 },
  { header: "Category", value: (row) => getCategoryLabel(row.category) },
  { header: "Amount", value: ({ amount }) => amount },
  { header: "Currency", value: ({ currency }) => currency, width: 10 },
  {
    header: "Paid from",
    value: (row) => FUND_SOURCE_LABELS[row.fund_source],
    width: 20,
  },
  { header: "Branch", value: ({ branch_name }) => branch_name, width: 24 },
  {
    header: "Status",
    value: ({ status, is_voided }) =>
      EXPENSE_FILTER_LABELS[is_voided ? "voided" : status],
  },
  { header: "Description", value: ({ description }) => description, width: 40 },
  { header: "Recorded by", value: (row) => row.created_by_name, width: 24 },
];

type OpenDialog =
  | { type: "create" }
  | { type: "details" | "edit" | "reject" | "void"; expense: Expense };

function ExpenseStatusBadge({ expense }: { expense: Expense }) {
  const { status, is_voided } = expense;
  if (is_voided) return <StatusBadge status="voided" />;

  return <StatusBadge status={status} label={EXPENSE_STATUS_LABELS[status]} />;
}

export function ExpensesView() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState<string>();
  const [category, setCategory] = useState<ExpenseCategory>();
  const [period, setPeriod] = useState<Period>();
  // The dashboard links to the expenses that wait for the user
  const linkedStatus = useSearchParams().get("status") ?? "";
  const [status, setStatus] = useState(
    Object.hasOwn(EXPENSE_FILTER_LABELS, linkedStatus)
      ? (linkedStatus as ExpenseFilterStatus)
      : undefined
  );
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const filters = {
    branch_id: branchId,
    status,
    category,
    ...getPeriodDays(period),
    search: useDebouncedValue(search.trim()) || undefined,
  };
  const expenses = useExpenses({ ...filters, page });
  const { data: branches = [] } = useAllBranches();
  const rejectExpense = useRejectExpense();
  const voidExpense = useVoidExpense();
  const { canRecordInBranch } = usePermissions();

  const recordableBranches = branches.filter(
    (branch) => branch.is_active && canRecordInBranch(branch.id)
  );
  const rows = expenses.data?.data;
  const closeDialog = () => setDialog(null);

  /** Voided expenses leave the list, and others can leave the chosen status */
  function handleChanged(leavesList: boolean) {
    closeDialog();
    // This page may now be empty
    if (leavesList && rows?.length === 1 && page > 1) setPage(page - 1);
  }

  const columns: ColumnDef<Expense>[] = [
    {
      accessorKey: "title",
      header: "Expense",
      cell: ({ row: { original } }) => (
        <div className="max-w-60 whitespace-normal">
          <button
            type="button"
            className="rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => setDialog({ type: "details", expense: original })}
          >
            {original.title}
          </button>
          <p className="text-xs text-muted-foreground">
            {getCategoryLabel(original.category)}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      // Amounts are in different currencies, so sorting them would mislead
      enableSorting: false,
      meta: { align: "right" },
      cell: ({ row: { original } }) => (
        <span className="font-semibold">
          {formatCurrency(original.amount, original.currency)}
        </span>
      ),
    },
    {
      accessorKey: "fund_source",
      header: "Paid from",
      cell: ({ row }) => FUND_SOURCE_LABELS[row.original.fund_source],
    },
    {
      accessorKey: "branch_name",
      header: "Branch",
      cell: ({ row }) => (
        <div className="max-w-44 whitespace-normal">
          {row.original.branch_name}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <ExpenseStatusBadge expense={row.original} />,
    },
    {
      accessorKey: "expense_date",
      header: "Date",
      cell: ({ row }) => formatDate(row.original.expense_date),
    },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Expenses"
        description="Record and approve expenses."
        primaryAction={
          recordableBranches.length > 0
            ? {
                label: "Add expense",
                icon: Plus,
                onClick: () => setDialog({ type: "create" }),
              }
            : undefined
        }
      />

      <div className="flex flex-col gap-2 2xl:flex-row">
        <SearchInput
          label="Search by title or number"
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
        <FilterBar>
          <BranchFilter
            value={branchId}
            onChange={(next) => {
              setBranchId(next);
              setPage(1);
            }}
          />
          <SelectFilter
            label="Filter by status"
            allLabel="All statuses"
            options={EXPENSE_FILTER_LABELS}
            value={status}
            onChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
          />
          <SelectFilter
            label="Filter by category"
            allLabel="All categories"
            options={EXPENSE_CATEGORY_LABELS}
            value={category}
            onChange={(next) => {
              setCategory(next);
              setPage(1);
            }}
          />
          <SelectFilter
            label="Filter by date"
            allLabel="Any date"
            options={PERIOD_LABELS}
            value={period}
            onChange={(next) => {
              setPeriod(next);
              setPage(1);
            }}
          />
          <ExportButton
            name="Expenses"
            columns={EXPORT_COLUMNS}
            fetchPage={(paging) =>
              expensesService.list({ ...filters, ...paging })
            }
          />
        </FilterBar>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        getRowId={(expense) => expense.id}
        renderMobileRow={(expense) => (
          <RecordRow
            title={expense.title}
            subtitle={
              <>
                {/* First, so a long branch name can't cut it off */}
                <span className="whitespace-nowrap">
                  {formatDate(expense.expense_date)}
                </span>{" "}
                · {expense.branch_name}
              </>
            }
            value={formatCurrency(expense.amount, expense.currency)}
            badge={<ExpenseStatusBadge expense={expense} />}
            onClick={() => setDialog({ type: "details", expense })}
          />
        )}
        isLoading={expenses.isLoading}
        isRefreshing={expenses.isPlaceholderData}
        error={expenses.error}
        onRetry={expenses.refetch}
        empty={
          search || branchId || status || category || period
            ? {
                icon: Receipt,
                title: "No expenses found",
                description: "Nothing matches these filters.",
              }
            : {
                icon: Receipt,
                title: "No expenses yet",
                description: "Recorded expenses will show here.",
              }
        }
        pagination={expenses.data?.meta}
        onPageChange={setPage}
      />

      {dialog?.type === "create" && (
        <ExpenseFormDialog
          branches={recordableBranches}
          defaultBranchId={branchId}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "edit" && (
        <ExpenseFormDialog
          expense={dialog.expense}
          branches={recordableBranches}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "details" && (
        <ExpenseDetailsDialog
          // Refreshed if the list reloads while it is open
          expense={
            rows?.find(({ id }) => id === dialog.expense.id) ?? dialog.expense
          }
          onEdit={() => setDialog({ ...dialog, type: "edit" })}
          onReject={() => setDialog({ ...dialog, type: "reject" })}
          onVoid={() => setDialog({ ...dialog, type: "void" })}
          onStatusChanged={() => handleChanged(!!status)}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "reject" && (
        <VoidDialog
          title="Reject expense"
          description={`Head Office won't pay ${formatCurrency(dialog.expense.amount, dialog.expense.currency)} for ${dialog.expense.title}.`}
          confirmLabel="Reject"
          placeholder="Not enough detail"
          isSubmitting={rejectExpense.isPending}
          onConfirm={(reason) =>
            rejectExpense.mutate(
              { id: dialog.expense.id, reason },
              { onSuccess: () => handleChanged(!!status) }
            )
          }
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "void" && (
        <VoidDialog
          title="Void expense"
          description={`${formatCurrency(dialog.expense.amount, dialog.expense.currency)} for ${dialog.expense.title} will leave the list and the totals. This can't be undone.`}
          isSubmitting={voidExpense.isPending}
          onConfirm={(reason) =>
            voidExpense.mutate(
              { id: dialog.expense.id, reason },
              { onSuccess: () => handleChanged(true) }
            )
          }
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
