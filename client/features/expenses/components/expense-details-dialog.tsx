"use client";

import { FormDialog } from "@/components/forms/form-dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { DetailList } from "@/components/shared/detail-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Expense } from "@/types/api/expenses.types";

import {
  useApproveHoExpense,
  useApproveLocalExpense,
  useRequestHoFunds,
} from "../expenses.queries";
import {
  EXPENSE_STATUS_LABELS,
  FUND_SOURCE_LABELS,
  getCategoryLabel,
  getExpenseActions,
} from "../expenses.utils";

interface ExpenseDetailsDialogProps {
  expense: Expense;
  onEdit: () => void;
  onReject: () => void;
  onVoid: () => void;
  /** Runs after the expense is approved or sent to Head Office */
  onStatusChanged: () => void;
  onClose: () => void;
}

export function ExpenseDetailsDialog({
  expense,
  onEdit,
  onReject,
  onVoid,
  onStatusChanged,
  onClose,
}: ExpenseDetailsDialogProps) {
  const { isLocked, ...actions } = getExpenseActions(expense, usePermissions());
  const approveLocal = useApproveLocalExpense();
  const requestHo = useRequestHoFunds();
  const approveHo = useApproveHoExpense();

  const { status } = expense;
  const canApprove = actions.canApproveLocal || actions.canDecideHo;
  const isSubmitting =
    approveLocal.isPending || requestHo.isPending || approveHo.isPending;

  function handleApprove() {
    const approve = actions.canDecideHo ? approveHo : approveLocal;
    approve.mutate(expense.id, { onSuccess: onStatusChanged });
  }

  const items: { label: string; value: React.ReactNode }[] = [
    {
      label: "Status",
      value: expense.is_voided ? (
        <StatusBadge status="voided" />
      ) : (
        <StatusBadge status={status} label={EXPENSE_STATUS_LABELS[status]} />
      ),
    },
  ];
  if (expense.is_voided) {
    items.push(
      { label: "Void reason", value: expense.void_reason ?? "—" },
      { label: "Voided by", value: expense.voided_by_name ?? "—" },
      { label: "Voided on", value: formatDate(expense.voided_at) }
    );
  }
  if (expense.rejection_reason) {
    items.push({ label: "Reason", value: expense.rejection_reason });
  }
  items.push(
    { label: "Category", value: getCategoryLabel(expense.category) },
    { label: "Paid from", value: FUND_SOURCE_LABELS[expense.fund_source] },
    { label: "Branch", value: expense.branch_name ?? "—" },
    { label: "Date", value: formatDate(expense.expense_date) }
  );
  if (expense.description) {
    items.push({ label: "Description", value: expense.description });
  }
  items.push({ label: "Recorded by", value: expense.created_by_name ?? "—" });
  if (expense.approved_at) {
    items.push(
      { label: "Approved by", value: expense.approved_by_name ?? "—" },
      { label: "Approved on", value: formatDate(expense.approved_at) }
    );
  }
  if (expense.rejected_at) {
    items.push({
      label: "Rejected on",
      value: formatDate(expense.rejected_at),
    });
  }
  items.push({ label: "Number", value: expense.expense_number });

  const hasActions = Object.values(actions).some(Boolean);

  return (
    <FormDialog
      title={formatCurrency(expense.amount, expense.currency)}
      description={expense.title}
      onClose={onClose}
    >
      <DetailList items={items} />

      {isLocked && (
        <p className="text-xs text-muted-foreground">
          Editing is locked 7 days after approval. To correct it, void it and
          record it again.
        </p>
      )}

      {hasActions && (
        <DialogFooter
          // The long label needs its own row on phones
          className={cn(
            actions.canRequestHo && "max-sm:grid-flow-row max-sm:grid-cols-2"
          )}
        >
          {/* While Head Office decides, rejecting takes the place of voiding */}
          {actions.canDecideHo ? (
            <Button
              variant="destructive"
              disabled={isSubmitting}
              onClick={onReject}
            >
              Reject
            </Button>
          ) : (
            actions.canVoid && (
              <Button
                variant="destructive"
                disabled={isSubmitting}
                onClick={onVoid}
              >
                Void
              </Button>
            )
          )}
          {actions.canEdit && (
            <Button variant="outline" disabled={isSubmitting} onClick={onEdit}>
              Edit
            </Button>
          )}
          {canApprove && (
            <SubmitButton isSubmitting={isSubmitting} onClick={handleApprove}>
              Approve
            </SubmitButton>
          )}
          {actions.canRequestHo && (
            <SubmitButton
              className="max-sm:order-first max-sm:col-span-2"
              isSubmitting={isSubmitting}
              onClick={() =>
                requestHo.mutate(expense.id, { onSuccess: onStatusChanged })
              }
            >
              Send to Head Office
            </SubmitButton>
          )}
        </DialogFooter>
      )}
    </FormDialog>
  );
}
