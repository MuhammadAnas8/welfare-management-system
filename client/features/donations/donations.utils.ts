import type { Donation } from "@/types/api/donations.types";

const EDIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Mirrors the server's rule: a donation can be edited for 7 days. */
export function isDonationLocked(donation: Pick<Donation, "created_at">) {
  return Date.now() > new Date(donation.created_at).getTime() + EDIT_WINDOW_MS;
}
