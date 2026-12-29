import type { CurrencyCode } from "./donations.types";

/** What a branch had before its first record in the app */
export interface OpeningBalance {
  /** null is Head Office */
  branch_id: string | null;
  name: string;
  currency: CurrencyCode;
  amount: number;
}

/** PKR for one unit. Used in estimates until a real transfer sets the rate. */
export interface ReferenceRate {
  currency: CurrencyCode;
  name: string;
  rate: number;
  updated_at: string;
}

export interface FundsSetup {
  opening_balances: OpeningBalance[];
  reference_rates: ReferenceRate[];
}
