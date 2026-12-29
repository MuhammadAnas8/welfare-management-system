import type { usePermissions } from "@/hooks/use-permissions";
import type {
  Expense,
  ExpenseCategory,
  ExpenseStatus,
  FundSource,
} from "@/types/api/expenses.types";

export const EXPENSE_STATUS_LABELS: Record<ExpenseStatus, string> = {
  draft: "Needs approval",
  pending: "With Head Office",
  approved: "Approved",
  rejected: "Rejected",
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
  const { branch_id, status, fund_source } = expense;
  const isDraft = status === "draft";
  const isManager = canManageBranch(branch_id);

  return {
    canEdit: isDraft && canRecordInBranch(branch_id),
    canApproveLocal: isDraft && isManager && fund_source === "local",
    canRequestHo: isDraft && isManager && fund_source === "ho",
    canDecideHo: status === "pending" && isHeadOffice,
    canVoid: status !== "rejected" && isManager,
  };
}
