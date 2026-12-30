import { z } from "zod";

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+?[\d\s-]{7,20})?$/, "Enter a valid phone number");

export const donorSchema = z.object({
  /** A branch, or HEAD_OFFICE */
  branch_id: z.string().min(1, "Select a branch"),
  name: z
    .string()
    .trim()
    .min(1, "Enter the donor's name")
    .max(100, "Use 100 characters or fewer"),
  phone: phoneSchema,
});

export type DonorFormValues = z.infer<typeof donorSchema>;
