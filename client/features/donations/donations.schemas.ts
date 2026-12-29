import { z } from "zod";

import { getToday } from "@/lib/dates";

export const donationSchema = z.object({
  branch_id: z.string().min(1, "Select a branch"),
  donor_name: z.string().trim().min(1, "Enter the donor's name"),
  donor_phone: z
    .string()
    .trim()
    .regex(/^(\+?[\d\s-]{7,20})?$/, "Enter a valid phone number"),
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
