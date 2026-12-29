import { isEditWindowOver } from "@/lib/dates";
import type { usePermissions } from "@/hooks/use-permissions";
import type {
  Expense,
  ExpenseCategory,
  ExpenseFilterStatus,
  ExpenseStatus,
  FundSource,
} from "@/types/api/expenses.types";

export const EXPENSE_STATUS_LABELS: Record<ExpenseStatus, string> = {
  draft: "Needs approval",
  pending: "With Head Office",
  approved: "Approved",
  rejected: "Rejected",
};

export const EXPENSE_FILTER_LABELS: Record<ExpenseFilterStatus, string> = {
  ...EXPENSE_STATUS_LABELS,
  voided: "Voided",
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  medical: "Medical",
  food: "Food and ration",
  education: "Education",
  funeral: "Funeral",
  emergency: "Emergency aid",
  other: "Other",
};

export const FUND_SOURCE_LABELS: Record<FundSource, string> = {
  local: "Branch money",
  ho: "Head Office money",
};

export function isExpenseCategory(value: string): value is ExpenseCategory {
  return Object.hasOwn(EXPENSE_CATEGORY_LABELS, value);
}

/** Older records can have a category that is not in the list */
export function getCategoryLabel(category: string) {
  return isExpenseCategory(category)
    ? EXPENSE_CATEGORY_LABELS[category]
    : category;
}

type Permissions = Pick<
  ReturnType<typeof usePermissions>,
  "isHeadOffice" | "canManageBranch" | "canRecordInBranch"
>;

/** What the user can do with an expense now. Mirrors the server's rules. */
export function getExpenseActions(
  expense: Expense,
  { isHeadOffice, canManageBranch, canRecordInBranch }: Permissions
) {
  const { branch_id, status, fund_source, is_voided } = expense;
  const isDraft = status === "draft";
  const isManager = canManageBranch(branch_id);
  // Whoever can approve it can correct it
  const isApprover = fund_source === "ho" ? isHeadOffice : isManager;
  const isApproved = status === "approved" && !is_voided;
  const isLocked = isEditWindowOver(expense.approved_at ?? expense.created_at);

  return {
    /** Could have been edited until 7 days after approval */
    isLocked: isApproved && isApprover && isLocked,
    canEdit:
      (isDraft && !is_voided && canRecordInBranch(branch_id)) ||
      (isApproved && isApprover && !isLocked),
    canApproveLocal:
      isDraft && !is_voided && isManager && fund_source === "local",
    canRequestHo: isDraft && !is_voided && isManager && fund_source === "ho",
    canDecideHo: status === "pending" && !is_voided && isHeadOffice,
    canVoid: status !== "rejected" && !is_voided && isManager,
  };
}
