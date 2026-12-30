import { z } from "zod";

export const userSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, "Enter a name")
    .max(100, "Use 100 characters or fewer"),
  global_role: z.enum(["super_admin", "admin", "editor", "viewer"]),
});

const roleFields = {
  /** A branch, or HEAD_OFFICE for an invite */
  branch_id: z.string().min(1, "Select a branch"),
  branch_role: z.enum(["branch_admin", "branch_editor", "branch_viewer"]),
};

export const userRoleSchema = z.object(roleFields);

export const inviteSchema = z.object({
  ...roleFields,
  full_name: userSchema.shape.full_name,
  email: z.string().trim().pipe(z.email("Enter a valid email address")),
});

export type UserFormValues = z.infer<typeof userSchema>;
export type UserRoleFormValues = z.infer<typeof userRoleSchema>;
export type InviteFormValues = z.infer<typeof inviteSchema>;
