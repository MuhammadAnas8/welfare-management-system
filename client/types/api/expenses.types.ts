import type { PaginationParams } from "@/lib/api/response";

import type { CurrencyCode } from "./donations.types";

export type ExpenseStatus = "draft" | "pending" | "approved" | "rejected";
export type FundSource = "local" | "ho";
export type ExpenseCategory =
  | "medical"
  | "food"
  | "education"
  | "funeral"
  | "emergency"
  | "other";

export interface Expense {
  id: string;
  expense_number: string;
  branch_id: string;
  branch_name?: string;
  created_by: string;
  created_by_name?: string;
  approved_by?: string | null;
  approved_by_name?: string;
  title: string;
  description: string | null;
  /** Usually an ExpenseCategory. Older records can have any text. */
  category: string;
  amount: number;
  currency: CurrencyCode;
  fund_source: FundSource;
  status: ExpenseStatus;
  expense_date: string;
  approved_at: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  is_voided: boolean;
  void_reason: string | null;
  voided_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpenseListParams extends PaginationParams {
  branch_id?: string;
  status?: ExpenseStatus;
}

export interface CreateExpenseInput {
  branch_id: string;
  title: string;
  /** Required when the category is "other". null clears it. */
  description?: string | null;
  category: ExpenseCategory;
  /** In the branch's currency for local funds, or PKR for Head Office funds */
  amount: number;
  fund_source: FundSource;
  /** YYYY-MM-DD, defaults to today */
  expense_date?: string;
}

export type UpdateExpenseInput = Partial<CreateExpenseInput>;
