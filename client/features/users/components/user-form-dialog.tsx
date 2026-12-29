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
import type { User } from "@/types/api/users.types";

import { useUpdateUser } from "../users.queries";
import { userSchema, type UserFormValues } from "../users.schemas";
import {
  getGlobalRoleOptions,
  getUserActions,
  GLOBAL_ROLE_HINTS,
} from "../users.utils";

interface UserFormDialogProps {
  user: User;
  onSaved: () => void;
  onClose: () => void;
}

export function UserFormDialog({ user, onSaved, onClose }: UserFormDialogProps) {
  const updateUser = useUpdateUser();
  const permissions = usePermissions();
  const { canChangeAccess } = getUserActions(user, permissions);

  const { control, handleSubmit } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      full_name: user.full_name ?? "",
      global_role: user.global_role,
    },
  });
  const role = useWatch({ control, name: "global_role" });

  function onSubmit({ full_name, global_role }: UserFormValues) {
    updateUser.mutate(
      {
        id: user.id,
        // The server refuses a role for your own account
        input: canChangeAccess ? { full_name, global_role } : { full_name },
      },
      { onSuccess: onSaved }
    );
  }

  return (
    <FormDialog title="Edit user" description={user.email} onClose={onClose}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-4"
        noValidate
      >
        <FormInput
          control={control}
          name="full_name"
          label="Name"
          autoComplete="off"
          required
        />
        {canChangeAccess && (
          <FormSelect
            control={control}
            name="global_role"
            label="Account role"
            description={GLOBAL_ROLE_HINTS[role]}
            options={getGlobalRoleOptions(user, permissions)}
            required
          />
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton isSubmitting={updateUser.isPending}>
            Save changes
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
