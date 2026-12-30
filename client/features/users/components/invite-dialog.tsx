"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormDialog } from "@/components/forms/form-dialog";
import { FormInput } from "@/components/forms/form-input";
import { FormSelect } from "@/components/forms/form-select";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { HEAD_OFFICE } from "@/lib/constants/organization";
import type { Branch } from "@/types/api/branches.types";

import { useInviteUser } from "../users.queries";
import { inviteSchema, type InviteFormValues } from "../users.schemas";
import {
  BRANCH_ROLE_HINTS,
  getBranchRoleOptions,
  GLOBAL_ROLE_HINTS,
} from "../users.utils";

interface InviteDialogProps {
  branches: Branch[];
  /** Preselected branch */
  defaultBranchId?: string;
  /** `token` is for the link to send */
  onInvited: (name: string, token: string) => void;
  onClose: () => void;
}

/** Adds a person. Nobody can sign up on their own. */
export function InviteDialog({
  branches,
  defaultBranchId,
  onInvited,
  onClose,
}: InviteDialogProps) {
  const inviteUser = useInviteUser();
  const permissions = usePermissions();

  const { control, handleSubmit } = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      full_name: "",
      email: "",
      branch_id:
        defaultBranchId ?? (branches.length === 1 ? branches[0].id : ""),
      branch_role: "branch_editor",
    },
  });
  const [branchId, branchRole] = useWatch({
    control,
    name: ["branch_id", "branch_role"],
  });
  const isForHeadOffice = branchId === HEAD_OFFICE;

  function onSubmit({ full_name, email, ...access }: InviteFormValues) {
    inviteUser.mutate(
      {
        full_name,
        email,
        ...(access.branch_id !== HEAD_OFFICE && access),
      },
      {
        onSuccess: ({ token }) => {
          if (token) return onInvited(full_name, token);
          toast.success("They already have an account, and can see it now");
          onClose();
        },
      }
    );
  }

  return (
    <FormDialog
      title="Add person"
      description="You get a link to send them. They use it to choose their password."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
        <FormInput
          control={control}
          name="full_name"
          label="Name"
          autoComplete="off"
          required
        />
        <FormInput
          control={control}
          name="email"
          label="Email"
          type="email"
          description="They sign in with it. We don't send anything to it."
          autoComplete="off"
          placeholder="ali@example.com"
          required
        />
        <FormSelect
          control={control}
          name="branch_id"
          label="Works in"
          placeholder="Select a branch"
          description={isForHeadOffice ? GLOBAL_ROLE_HINTS.admin : undefined}
          options={[
            ...(permissions.isHeadOffice
              ? [{ value: HEAD_OFFICE, label: "Head Office" }]
              : []),
            ...branches.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          required
        />
        {!isForHeadOffice && (
          <FormSelect
            control={control}
            name="branch_role"
            label="Role"
            description={BRANCH_ROLE_HINTS[branchRole]}
            options={getBranchRoleOptions(permissions)}
            required
          />
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton isSubmitting={inviteUser.isPending}>
            Get link
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
