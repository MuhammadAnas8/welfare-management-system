"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Receipt } from "lucide-react";

import { VoidDialog } from "@/components/forms/void-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable } from "@/components/tables/data-table";
import { useAllBranches } from "@/features/branches/branches.queries";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { usePermissions } from "@/hooks/use-permissions";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Expense, ExpenseStatus } from "@/types/api/expenses.types";

import {
  useExpenses,
  useRejectExpense,
  useVoidExpense,
} from "../expenses.queries";
import {
  EXPENSE_STATUS_LABELS,
  FUND_SOURCE_LABELS,
  getCategoryLabel,
} from "../expenses.utils";
import { ExpenseDetailsDialog } from "./expense-details-dialog";
import { ExpenseFormDialog } from "./expense-form-dialog";
import { ExpenseStatusFilter } from "./expense-status-filter";

type OpenDialog =
  | { type: "create" }
  | { type: "details" | "edit" | "reject" | "void"; expense: Expense };

function ExpenseStatusBadge({ status }: { status: ExpenseStatus }) {
  return <StatusBadge status={status} label={EXPENSE_STATUS_LABELS[status]} />;
}

export function ExpensesView() {
  const [page, setPage] = useState(1);
  const [branchId, setBranchId] = useState<string>();
  const [status, setStatus] = useState<ExpenseStatus>();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const expenses = useExpenses({ page, branch_id: branchId, status });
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
      cell: ({ row }) => <ExpenseStatusBadge status={row.original.status} />,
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

      <div className="flex gap-2 *:min-w-0">
        <BranchFilter
          value={branchId}
          onChange={(next) => {
            setBranchId(next);
            setPage(1);
          }}
        />
        <ExpenseStatusFilter
          value={status}
          onChange={(next) => {
            setStatus(next);
            setPage(1);
          }}
        />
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
            badge={<ExpenseStatusBadge status={expense.status} />}
            onClick={() => setDialog({ type: "details", expense })}
          />
        )}
        isLoading={expenses.isLoading}
        isRefreshing={expenses.isPlaceholderData}
        error={expenses.error}
        onRetry={expenses.refetch}
        empty={
          branchId || status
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
