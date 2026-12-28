export interface Branch {
  id: string;
  name: string;
  country: string;
  currency_code: string;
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
  /** Defaults to PKR */
  currency_code?: string;
  description?: string;
}

export interface UpdateBranchInput extends Partial<CreateBranchInput> {
  is_active?: boolean;
}
