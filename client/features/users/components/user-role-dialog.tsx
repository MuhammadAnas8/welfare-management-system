"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { FormDialog } from "@/components/forms/form-dialog";
import { FormInput } from "@/components/forms/form-input";
import { FormSelect } from "@/components/forms/form-select";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import type { Branch } from "@/types/api/branches.types";
import type { User, UserBranchRole } from "@/types/api/users.types";

import { useAssignRole } from "../users.queries";
import {
  addUserSchema,
  userRoleSchema,
  type UserRoleFormValues,
} from "../users.schemas";
import { BRANCH_ROLE_HINTS, getBranchRoleOptions } from "../users.utils";

interface UserRoleDialogProps {
  /** Leave out to find someone by their email */
  user?: User;
  /** Set to change this role instead of adding the user to a branch */
  role?: UserBranchRole;
  /** Branches to choose from. Not needed when changing a role. */
  branches?: Branch[];
  /** Preselected branch */
  defaultBranchId?: string;
  onSaved: () => void;
  onRemove?: () => void;
  onClose: () => void;
}

export function UserRoleDialog({
  user,
  role,
  branches = [],
  defaultBranchId,
  onSaved,
  onRemove,
  onClose,
}: UserRoleDialogProps) {
  const assignRole = useAssignRole();
  const permissions = usePermissions();

  const defaultBranch =
    branches.find((branch) => branch.id === defaultBranchId) ??
    (branches.length === 1 ? branches[0] : undefined);

  const { control, handleSubmit } = useForm<UserRoleFormValues>({
    resolver: zodResolver(user ? userRoleSchema : addUserSchema),
    defaultValues: {
      email: "",
      branch_id: role?.branch_id ?? defaultBranch?.id ?? "",
      branch_role: role?.branch_role ?? "branch_editor",
    },
  });
  const branchRole = useWatch({ control, name: "branch_role" });

  function onSubmit({ email, ...values }: UserRoleFormValues) {
    assignRole.mutate(
      user ? { ...values, user_id: user.id } : { ...values, email },
      { onSuccess: onSaved }
    );
  }

  const name = user?.full_name || user?.email;

  return (
    <FormDialog
      title={role ? "Change role" : "Add to branch"}
      description={
        role
          ? `${name} in ${role.branch_name}`
          : (name ?? "They need to sign up first. Then add them by their email.")
      }
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-4"
        noValidate
      >
        {!user && (
          <FormInput
            control={control}
            name="email"
            label="Email"
            type="email"
            autoComplete="off"
            placeholder="ali@example.com"
            required
          />
        )}
        {!role && (
          <FormSelect
            control={control}
            name="branch_id"
            label="Branch"
            placeholder="Select a branch"
            options={branches.map(({ id, name }) => ({ value: id, label: name }))}
            required
          />
        )}
        <FormSelect
          control={control}
          name="branch_role"
          label="Role"
          description={BRANCH_ROLE_HINTS[branchRole]}
          options={getBranchRoleOptions(permissions)}
          required
        />
        <DialogFooter>
          {onRemove ? (
            <Button type="button" variant="destructive" onClick={onRemove}>
              Remove
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          )}
          <SubmitButton isSubmitting={assignRole.isPending}>
            {role ? "Save role" : "Add to branch"}
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
