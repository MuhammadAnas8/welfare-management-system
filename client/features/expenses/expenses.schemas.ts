import { format } from "date-fns";
import { z } from "zod";

import { isExpenseCategory } from "./expenses.utils";

/** Today in the user's time zone, as YYYY-MM-DD */
export const getToday = () => format(new Date(), "yyyy-MM-dd");

export const expenseSchema = z
  .object({
    branch_id: z.string().min(1, "Select a branch"),
    fund_source: z.enum(["local", "ho"]),
    title: z.string().trim().min(1, "Say what the money was spent on"),
    category: z.string().refine(isExpenseCategory, "Select a category"),
    amount: z
      .number("Enter an amount")
      .positive("The amount must be more than zero"),
    expense_date: z
      .string()
      .min(1, "Enter the date")
      .refine((date) => date <= getToday(), "The date can't be in the future"),
    description: z.string().trim(),
  })
  .refine(({ category, description }) => category !== "other" || description, {
    path: ["description"],
    message: "Describe the expense",
    // Show it together with the other errors
    when: () => true,
  });

export type ExpenseFormInput = z.input<typeof expenseSchema>;
export type ExpenseFormValues = z.output<typeof expenseSchema>;
