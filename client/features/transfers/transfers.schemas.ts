import { z } from "zod";

/** Select value for Head Office, which the API knows as "no branch" */
export const HEAD_OFFICE = "head-office";

const amount = z
  .number("Enter an amount")
  .positive("The amount must be more than zero");

export const sendTransferSchema = z
  .object({
    from: z.string().min(1, "Choose who sends the money"),
    to: z.string().min(1, "Choose who gets the money"),
    amount,
    notes: z.string().trim(),
  })
  .refine(({ from, to }) => from !== to, {
    path: ["from"],
    message: "Choose someone else to send the money",
  });

export const requestTransferSchema = z.object({
  branch_id: z.string().min(1, "Select a branch"),
  amount,
  reason: z.string().trim().min(1, "Say what the money is for"),
});

export const receiveTransferSchema = z.object({ amount });
