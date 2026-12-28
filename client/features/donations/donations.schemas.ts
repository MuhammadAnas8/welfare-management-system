import { z } from "zod";

import type { CurrencyCode } from "@/types/api/donations.types";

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
  // The options come from the server, so any selected value is a valid code
  currency: z.custom<CurrencyCode>(
    (value) => typeof value === "string" && value !== "",
    "Select a currency"
  ),
});

export type DonationFormInput = z.input<typeof donationSchema>;
export type DonationFormValues = z.output<typeof donationSchema>;
