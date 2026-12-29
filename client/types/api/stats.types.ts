import type { CurrencyCode } from "./donations.types";

/** Every amount is real and in its own currency */
export interface DashboardStats {
  /** In PKR. null unless the stats cover the whole organisation. */
  head_office: HeadOfficeFunds | null;
  currencies: CurrencyFunds[];
  branches: BranchFunds[];
  expenses_to_approve: number;
  transfers_to_confirm: number;
  open_requests: number;
}

export interface HeadOfficeFunds {
  available: number;
  on_the_way: number;
  spent_this_month: number;
  spent_last_month: number;
}

/** Totals of the branches that use this currency */
export interface CurrencyFunds {
  currency: CurrencyCode;
  /** donated + received - spent - sent */
  available: number;
  donated: number;
  /** Transfers in */
  received: number;
  spent: number;
  /** Transfers out, including those on the way */
  sent: number;
  on_the_way: number;
  donated_this_month: number;
  donated_last_month: number;
  spent_this_month: number;
  spent_last_month: number;
  /**
   * PKR for one unit in the latest received transfer, for estimates only.
   * null before the first one, or when not covering the whole organisation.
   */
  rate: number | null;
}

export interface BranchFunds {
  id: string;
  name: string;
  currency: CurrencyCode;
  available: number;
}
