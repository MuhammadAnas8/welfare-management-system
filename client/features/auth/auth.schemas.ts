import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

/** For choosing a password with an invite link */
export const newPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(72, "Use 72 characters or fewer"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;
