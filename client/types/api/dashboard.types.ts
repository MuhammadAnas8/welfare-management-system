import type { ExpenseStatus } from "./expenses.types";

/** All amounts are in PKR */
export interface HeadOfficeStats {
  ho_available_funds: number;
  total_donations_all: number;
  total_expenses_all: number;
  total_transferred_all: number;
  total_local_funds_all: number;
  pending_requests_count: number;
  branch_comparisons: BranchComparison[];
}

export interface BranchComparison {
  branch_id: string;
  branch_name: string;
  total_donations: number;
  total_expenses: number;
  current_balance: number;
}

export interface BranchStats {
  total_donations: number;
  total_sent_to_ho: number;
  local_expenses: number;
  remaining_local_balance: number;
  pending_ho_requests_amount: number;
  pending_ho_requests_count: number;
  recent_transactions: RecentTransaction[];
}

/** `amount` is in the record's own currency, not PKR */
export type RecentTransaction =
  | {
      type: "donation";
      id: string;
      donor_name: string;
      amount: number;
      currency: string;
      created_at: string;
    }
  | {
      type: "expense";
      id: string;
      title: string;
      amount: number;
      status: ExpenseStatus;
      created_at: string;
    };
