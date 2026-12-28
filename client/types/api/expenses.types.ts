export type ExpenseStatus = "draft" | "pending" | "approved" | "rejected";
export type FundSource = "local" | "ho";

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
  category: string;
  amount: number;
  currency: string;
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
