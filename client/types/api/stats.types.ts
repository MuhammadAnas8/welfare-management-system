import type { ExpenseStatus } from "./expenses.types";

/** All amounts are in PKR, except where noted */
export interface DashboardStats {
  /** donations_total - sent_to_ho - spent_total */
  available: number;
  donations_total: number;
  spent_total: number;
  /** Always 0 organisation-wide, where the money is still available */
  sent_to_ho: number;
  donations_this_month: number;
  donations_last_month: number;
  spent_this_month: number;
  spent_last_month: number;
  pending_expenses_count: number;
  pending_expenses_amount: number;
  pending_transfers_count: number;
  pending_transfers_amount: number;
  /** null unless the stats cover the whole organisation */
  head_office_available: number | null;
  by_currency: CurrencyTotal[];
  branches: BranchFunds[];
}

export interface CurrencyTotal {
  currency: string;
  count: number;
  /** In the currency itself */
  amount: number;
  /** PKR for one unit */
  rate: number;
  pkr: number;
}

export interface BranchFunds {
  id: string;
  name: string;
  available: number;
}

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
