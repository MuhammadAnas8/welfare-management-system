import { z } from "zod";

export const branchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name")
    .max(100, "Use 100 characters or fewer"),
  country: z.string().min(1, "Select a country"),
  currency_code: z.string().min(1, "Select a currency"),
  description: z.string().trim().max(500, "Use 500 characters or fewer"),
});

export type BranchFormValues = z.infer<typeof branchSchema>;
