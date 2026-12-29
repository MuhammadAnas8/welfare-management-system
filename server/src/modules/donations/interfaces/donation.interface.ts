
export interface Currency {
  code: string;
  name: string;
  symbol: string;
  is_active: boolean;
}

export interface Donation {
  id: string;
  branch_id: string;
  donor_name: string;
  donor_phone: string | null;
  amount: number;
  currency: string;
  is_voided: boolean;
  void_reason: string | null;
  voided_by: string | null;
  voided_at: Date | null;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  edit_locked_at: Date;
}
export interface DonationRaw  {
  id: string;
  donor_name: string;
  donor_phone: string;
  amount: number;
  currency: string;
  created_at: string;

  branch: { id: string; name: string };
  created_by: { id: string; full_name: string };
};
