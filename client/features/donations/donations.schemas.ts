import { z } from "zod";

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
});

export type DonationFormInput = z.input<typeof donationSchema>;
export type DonationFormValues = z.output<typeof donationSchema>;
