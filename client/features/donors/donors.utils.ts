import type { Status } from "@/components/shared/status-badge";
import { formatMonth, getThisMonth, moveMonth } from "@/lib/dates";
import { formatCurrency } from "@/lib/format";
import { getWhatsAppUrl, toWhatsAppNumber } from "@/lib/whatsapp";
import type {
  Donor,
  DonorDonation,
  DonorStatus,
} from "@/types/api/donors.types";

export const DONOR_STATUS_LABELS: Partial<Record<DonorStatus, string>> = {
  due: "Payment due",
  paid: "Paid this month",
  one_time: "Not monthly",
  inactive: "Stopped donating",
};

type PaidState = Pick<Donor, "is_active" | "paid_until">;

export const isDue = ({ is_active, paid_until }: PaidState) =>
  is_active && !!paid_until && paid_until < getThisMonth();

/** How far a donor has paid, for a badge */
export function getPaidBadge(donor: PaidState): {
  status: Status;
  label: string;
} {
  const { is_active, paid_until } = donor;
  if (!is_active) return { status: "inactive", label: "Stopped" };
  if (!paid_until) return { status: "draft", label: "Not monthly" };
  if (isDue(donor)) {
    return {
      status: "pending",
      label: `Due from ${formatMonth(moveMonth(paid_until, 1))}`,
    };
  }
  return { status: "active", label: `Paid until ${formatMonth(paid_until)}` };
}

/** null without a phone number */
export function getReminderUrl({ name, phone, currency, paid_until }: Donor) {
  if (!phone || !paid_until) return null;

  return getWhatsAppUrl(
    `Assalam o Alaikum ${name}. Your monthly donation to Seri Welfare is paid until ${formatMonth(paid_until)}. Please send the next one when you can. JazakAllah.`,
    toWhatsAppNumber(phone, currency)
  );
}

/** Donors can move, so there can be more than one currency */
export function getTotalGiven(donations: DonorDonation[]) {
  const totals = new Map<string, number>();
  for (const { amount, currency } of donations) {
    totals.set(currency, (totals.get(currency) ?? 0) + amount);
  }
  return (
    [...totals]
      .map(([currency, total]) => formatCurrency(total, currency))
      .join(" + ") || "—"
  );
}
