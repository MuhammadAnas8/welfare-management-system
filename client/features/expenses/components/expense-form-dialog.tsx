"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { FormCurrencyInput } from "@/components/forms/form-currency-input";
import { FormDialog } from "@/components/forms/form-dialog";
import { FormInput } from "@/components/forms/form-input";
import { FormSelect } from "@/components/forms/form-select";
import { FormTextarea } from "@/components/forms/form-textarea";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useDashboardStats } from "@/features/dashboard/dashboard.queries";
import { usePermissions } from "@/hooks/use-permissions";
import { createId } from "@/lib/create-id";
import { getToday } from "@/lib/dates";
import { formatCurrency } from "@/lib/format";
import type { Branch } from "@/types/api/branches.types";
import type { Expense } from "@/types/api/expenses.types";

import { useCreateExpense, useUpdateExpense } from "../expenses.queries";
import {
  expenseSchema,
  type ExpenseFormInput,
  type ExpenseFormValues,
} from "../expenses.schemas";
import {
  EXPENSE_CATEGORY_LABELS,
  FUND_SOURCE_LABELS,
  isExpenseCategory,
} from "../expenses.utils";

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

interface ExpenseFormDialogProps {
  /** Leave out to add a new expense */
  expense?: Expense;
  /** Branches the user can record expenses in */
  branches: Branch[];
  /** Preselected branch for a new expense */
  defaultBranchId?: string;
  onClose: () => void;
}

export function ExpenseFormDialog({
  expense,
  branches,
  defaultBranchId,
  onClose,
}: ExpenseFormDialogProps) {
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const { data: stats } = useDashboardStats();
  const [id] = useState(createId);
  const { isHeadOffice, canManageBranch } = usePermissions();

  const defaultBranch =
    branches.find((branch) => branch.id === defaultBranchId) ??
    (branches.length === 1 ? branches[0] : undefined);

  const { control, handleSubmit } = useForm<
    ExpenseFormInput,
    unknown,
    ExpenseFormValues
  >({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      branch_id: expense?.branch_id ?? defaultBranch?.id ?? "",
      fund_source: expense?.fund_source ?? "local",
      title: expense?.title ?? "",
      // Older records can have a category that is no longer offered
      category:
        expense && isExpenseCategory(expense.category) ? expense.category : "",
      amount: expense?.amount,
      expense_date: expense?.expense_date ?? getToday(),
      description: expense?.description ?? "",
    },
  });

  const [branchId, fundSource, category] = useWatch({
    control,
    name: ["branch_id", "fund_source", "category"],
  });
  const isHoMoney = fundSource === "ho";
  const isApproved = expense?.status === "approved";

  // The money's owner decides the currency, so there is nothing to choose
  const funds = stats?.branches.find(({ id }) => id === branchId);
  const currency = isHoMoney
    ? "PKR"
    : (branches.find(({ id }) => id === branchId)?.currency_code ??
      funds?.currency);
  const available = isHoMoney
    ? stats?.head_office?.available
    : funds?.available;

  function getSubmitLabel() {
    if (expense) return "Save changes";
    if (isHeadOffice) return "Save and approve";
    if (!branchId || !canManageBranch(branchId)) return "Submit for approval";
    return isHoMoney ? "Send to Head Office" : "Save and approve";
  }

  function onSubmit({ branch_id, description, ...values }: ExpenseFormValues) {
    const input = { ...values, description: description || null };

    if (expense) {
      updateExpense.mutate({ id: expense.id, input }, { onSuccess: onClose });
    } else {
      createExpense.mutate({ ...input, id, branch_id }, { onSuccess: onClose });
    }
  }

  return (
    <FormDialog
      title={expense ? "Edit expense" : "Add expense"}
      description={
        expense
          ? `Recorded for ${expense.branch_name}. The branch can't be changed.`
          : "It can be edited until 7 days after approval."
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
        {!expense && (
          <FormSelect
            control={control}
            name="branch_id"
            label="Branch"
            placeholder="Select a branch"
            options={branches.map(({ id, name, currency_code }) => ({
              value: id,
              label: `${name} (${currency_code})`,
            }))}
            required
          />
        )}
        <FormSelect
          control={control}
          name="fund_source"
          label="Paid from"
          description={
            isApproved
              ? "Can't be changed after approval."
              : isHoMoney
                ? "Head Office pays this bill itself. If the branch needs money to spend, ask for funds in Transfers instead."
                : undefined
          }
          options={toOptions(FUND_SOURCE_LABELS)}
          disabled={isApproved}
          required
        />
        <FormInput
          control={control}
          name="title"
          label="Title"
          placeholder="Medicine for a patient"
          autoComplete="off"
          required
        />
        <FormSelect
          control={control}
          name="category"
          label="Category"
          placeholder="Select a category"
          options={toOptions(EXPENSE_CATEGORY_LABELS)}
          required
        />
        <FormCurrencyInput
          control={control}
          name="amount"
          label="Amount"
          currency={currency}
          description={
            available !== undefined && currency
              ? `Available: ${formatCurrency(available, currency)}`
              : undefined
          }
          required
        />
        <FormInput
          control={control}
          name="expense_date"
          label="Date"
          type="date"
          max={getToday()}
          required
        />
        <FormTextarea
          control={control}
          name="description"
          label="Description"
          required={category === "other"}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton
            isSubmitting={createExpense.isPending || updateExpense.isPending}
          >
            {getSubmitLabel()}
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
