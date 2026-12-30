import { z } from "zod";

import { phoneSchema } from "@/features/donors/donors.schemas";
import { getToday } from "@/lib/dates";

/** Value of `months` for a donation that is not for a month */
export const ONE_TIME = "one-time";

export const donationSchema = z.object({
  branch_id: z.string().min(1, "Select a branch"),
  /** Empty for someone new */
  donor_id: z.string(),
  donor_name: z
    .string()
    .trim()
    .min(1, "Enter the donor's name")
    .max(100, "Use 100 characters or fewer"),
  donor_phone: phoneSchema,
  /** How many months it pays for, or ONE_TIME */
  months: z.string().min(1, "Choose what it pays for"),
  covers_from: z.string(),
  amount: z
    .number("Enter an amount")
    .positive("The amount must be more than zero"),
  payment_method: z.enum(["cash", "bank", "wallet"], "Choose how it was paid"),
  donation_date: z
    .string()
    .min(1, "Enter the date")
    .refine((date) => date <= getToday(), "The date can't be in the future")
    .refine((date) => date >= "2000", "Check the year"),
});

export type DonationFormInput = z.input<typeof donationSchema>;
export type DonationFormValues = z.output<typeof donationSchema>;
