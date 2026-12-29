import type { CurrencyCode } from "./donations.types";
import type { FundSource } from "./expenses.types";

export type ReportType = "month" | "quarter" | "year";

export interface ReportParams {
  type: ReportType;
  year: number;
  /** The month (1 to 12) or quarter (1 to 4). Left out for a year. */
  period?: number;
  /** Leave out to cover every branch the user manages */
  branch_id?: string;
}

export interface ReportRecordsParams extends ReportParams {
  include_donors?: boolean;
}

/** Real amounts. opening + donated + received - spent - sent = closing */
export interface ReportTotals {
  currency: CurrencyCode;
  opening: number;
  donated: number;
  /** Transfers in */
  received: number;
  spent: number;
  /** Transfers out, including those on the way */
  sent: number;
  closing: number;
  /** Sent but not received when the period ended */
  on_the_way: number;
  previous_donated: number;
  previous_spent: number;
}

/** Totals of the branches that use this currency */
export interface ReportCurrency extends ReportTotals {
  /**
   * PKR for one unit in the last transfer before the period ended, for
   * estimates only. null when not covering the whole organisation.
   */
  rate: number | null;
  /** No transfer yet, so Head Office set the rate by hand */
  is_reference_rate: boolean;
}

export interface ReportBranch extends ReportTotals {
  id: string;
  name: string;
  is_active: boolean;
}

export interface ReportCategory {
  category: string;
  fund_source: FundSource;
  currency: CurrencyCode;
  amount: number;
  count: number;
}

/** Branch money only */
export interface ReportMonth {
  /** Its first day, as YYYY-MM-DD */
  month: string;
  currency: CurrencyCode;
  donated: number;
  spent: number;
}

export interface Report {
  period: {
    from: string;
    /** The first day after the period */
    to: string;
    is_complete: boolean;
  };
  /** In PKR. null unless the report covers the whole organisation. */
  head_office: ReportTotals | null;
  currencies: ReportCurrency[];
  branches: ReportBranch[];
  categories: ReportCategory[];
  months: ReportMonth[];
}

interface ReportRecord {
  id: string;
  date: string;
  branch_name: string;
  amount: number;
  currency: CurrencyCode;
}

export interface ReportDonation extends ReportRecord {
  /** Only when asked for */
  donor_name?: string;
}

export interface ReportExpense extends ReportRecord {
  title: string;
  category: string;
  fund_source: FundSource;
}

export interface ReportRecords {
  total: number;
  limit: number;
  /** More than the limit, so there are no rows */
  is_too_long: boolean;
  donations: ReportDonation[];
  expenses: ReportExpense[];
}
