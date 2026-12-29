import { isEditWindowOver } from "@/lib/dates";
import type { Donation, PaymentMethod } from "@/types/api/donations.types";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank: "Bank transfer",
  wallet: "JazzCash or Easypaisa",
};

export function isDonationLocked(donation: Pick<Donation, "created_at">) {
  return isEditWindowOver(donation.created_at);
}
