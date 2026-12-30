import type { PaginationParams } from "@/lib/api/response";

export type CurrencyCode =
  "AED" | "BHD" | "KWD" | "OMR" | "PKR" | "QAR" | "SAR" | "USD";

export interface Currency {
  code: CurrencyCode;
  name: string;
  symbol: string;
  is_active: boolean;
}

/** wallet: JazzCash, Easypaisa and similar */
export type PaymentMethod = "cash" | "bank" | "wallet";

/** Item in the donations list */
export interface Donation {
  id: string;
  /** null only for old voided donations */
  donor_id: string | null;
  donor_name: string;
  donor_phone: string | null;
  amount: number;
  currency: CurrencyCode;
  /** null is Head Office */
  branch_id: string | null;
  /** "Head Office" when there is no branch */
  branch_name: string;
  /** When the money was given, as YYYY-MM-DD */
  donation_date: string;
  /** null for older donations */
  payment_method: PaymentMethod | null;
  /** First and last month it pays for. null for a one-time donation. */
  covers_from: string | null;
  covers_to: string | null;
  is_voided: boolean;
  void_reason: string | null;
  voided_at: string | null;
  voided_by_name?: string | null;
  created_by: string;
  created_by_name: string;
  /** When it was recorded */
  created_at: string;
}

/** Returned by every other donation endpoint: void details, but no names */
export interface DonationRecord {
  id: string;
  /** null is Head Office */
  branch_id: string | null;
  donor_name: string;
  donor_phone: string | null;
  amount: number;
  currency: CurrencyCode;
  is_voided: boolean;
  void_reason: string | null;
  voided_by: string | null;
  voided_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  /** Editing is blocked after this time; voiding is still allowed */
  edit_locked_at: string;
}

export interface DonationListParams extends PaginationParams {
  branch_id?: string;
  /** Only donations given directly to Head Office */
  head_office?: true;
  /** Only active ones when left out */
  status?: "voided";
  /** Part of the donor's name or phone */
  search?: string;
  /** First and last donation date, as YYYY-MM-DD */
  from?: string;
  to?: string;
}

export interface CreateDonationInput {
  /** Made by the form, so a repeated save is not saved twice */
  id: string;
  /** Leave out for Head Office */
  branch_id?: string;
  donation_date: string;
  payment_method: PaymentMethod;
  /** Leave out for someone new, and send their name */
  donor_id?: string;
  donor_name?: string;
  donor_phone?: string;
  /** Leave out for a one-time donation */
  covers_from?: string;
  covers_to?: string;
  /** In the branch's currency, or PKR for Head Office */
  amount: number;
}

export interface UpdateDonationInput {
  /** null for someone new, with their name */
  donor_id?: string | null;
  /** Both null for a one-time donation */
  covers_from?: string | null;
  covers_to?: string | null;
  donor_name?: string;
  /** null clears it */
  donor_phone?: string | null;
  donation_date?: string;
  payment_method?: PaymentMethod;
  amount?: number;
}
