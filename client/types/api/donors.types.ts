import type { PaginationParams } from "@/lib/api/response";

import type { CurrencyCode } from "./donations.types";

export interface Donor {
  id: string;
  /** null is Head Office */
  branch_id: string | null;
  /** "Head Office" when there is no branch */
  branch_name: string;
  /** Of the branch */
  currency: CurrencyCode;
  name: string;
  phone: string | null;
  /** false for people who no longer donate */
  is_active: boolean;
  created_at: string;
  /** Last paid month, as its first day. null if they never paid for a month. */
  paid_until: string | null;
  last_donation_date: string | null;
  /** Voided ones are not counted */
  donation_count: number;
}

export interface DonorDonation {
  id: string;
  amount: number;
  currency: CurrencyCode;
  donation_date: string;
  /** null for a one-time donation */
  covers_from: string | null;
  covers_to: string | null;
  branch_name: string;
}

export interface DonorDetails extends Donor {
  /** Newest first */
  donations: DonorDonation[];
}

/**
 * due: gave monthly, and this month is not paid. one_time: never paid for a
 * month. all: also people who no longer donate.
 */
export type DonorStatus = "due" | "paid" | "one_time" | "inactive" | "all";

export interface DonorListParams extends PaginationParams {
  branch_id?: string;
  /** Only Head Office's own donors */
  head_office?: true;
  /** Part of a name or phone */
  search?: string;
  status?: DonorStatus;
}

export interface CreateDonorInput {
  /** Made by the form, so a repeated save is not saved twice */
  id: string;
  /** Leave out for Head Office */
  branch_id?: string;
  name: string;
  phone?: string;
}

export interface UpdateDonorInput {
  /** Moves them. null is Head Office. */
  branch_id?: string | null;
  name?: string;
  phone?: string | null;
  is_active?: boolean;
}
