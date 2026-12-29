import type { CurrencyCode } from "./donations.types";

export interface Branch {
  id: string;
  name: string;
  country: string;
  /** The branch's only currency */
  currency_code: CurrencyCode;
  description: string | null;
  is_active: boolean;
  created_by: string | null;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateBranchInput {
  name: string;
  /** Defaults to Pakistan */
  country?: string;
  /** Defaults to PKR. Locked once the branch has records. */
  currency_code?: CurrencyCode;
  /** null clears it */
  description?: string | null;
}

export interface UpdateBranchInput extends Partial<CreateBranchInput> {
  is_active?: boolean;
}
