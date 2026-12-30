export interface Currency {
  code: string;
  name: string;
  symbol: string;
  is_active: boolean;
}

export interface Donation {
  id: string;
  /** null is Head Office */
  branch_id: string | null;
  /** null only for donations voided before there were donors */
  donor_id: string | null;
  donor_name: string;
  donor_phone: string | null;
  amount: number;
  currency: string;
  donation_date: string;
  payment_method: string | null;
  covers_from: string | null;
  covers_to: string | null;
  is_voided: boolean;
  void_reason: string | null;
  voided_by: string | null;
  voided_at: Date | null;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  edit_locked_at: Date;
}
export interface DonationRaw {
  id: string;
  /** null only for donations voided before there were donors */
  donor_id: string | null;
  donor_name: string;
  donor_phone: string;
  amount: number;
  currency: string;
  donation_date: string;
  payment_method: string | null;
  covers_from: string | null;
  covers_to: string | null;
  is_voided: boolean;
  void_reason: string | null;
  voided_at: string | null;
  created_at: string;

  branch: { id: string; name: string } | null;
  voided_by: { full_name: string | null } | null;
  created_by: { id: string; full_name: string };
}
