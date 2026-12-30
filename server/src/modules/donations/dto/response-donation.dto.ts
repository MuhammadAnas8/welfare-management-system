// dto/donation-response.dto.ts
export class DonationResponseDto {
  id!: string;
  donor_id!: string | null;
  donor_name!: string;
  donor_phone?: string | null;

  amount!: number;
  currency!: string;

  /** null is Head Office */
  branch_id!: string | null;
  branch_name!: string;

  created_by!: string;
  created_by_name!: string;

  /** When the money was given. created_at is when it was recorded. */
  donation_date!: string;
  payment_method!: string | null;
  /** The months it pays for. null for a one-time donation. */
  covers_from!: string | null;
  covers_to!: string | null;

  is_voided!: boolean;
  void_reason!: string | null;
  voided_at!: string | null;
  voided_by_name?: string | null;

  created_at!: string;
}
