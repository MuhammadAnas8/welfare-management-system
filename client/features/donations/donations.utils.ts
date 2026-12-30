import { isEditWindowOver } from "@/lib/dates";
import type { Donation, PaymentMethod } from "@/types/api/donations.types";

import { ONE_TIME } from "./donations.schemas";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank: "Bank transfer",
  wallet: "JazzCash or Easypaisa",
};

export function isDonationLocked(donation: Pick<Donation, "created_at">) {
  return isEditWindowOver(donation.created_at);
}

const COMMON_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 24];

const getMonthsLabel = (months: number) => {
  if (months === 1) return "1 month";
  if (months === 12) return "12 months (full year)";
  return `${months} months`;
};

/** `current` is always offered, also when it is unusual */
export function getMonthsOptions(current: string) {
  const months = new Set(COMMON_MONTHS);
  if (Number(current) > 0) months.add(Number(current));

  return [
    { value: ONE_TIME, label: "One-time, not for a month" },
    ...[...months]
      .sort((a, b) => a - b)
      .map((count) => ({ value: String(count), label: getMonthsLabel(count) })),
  ];
}
