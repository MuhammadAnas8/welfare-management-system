"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormDialog } from "@/components/forms/form-dialog";
import { FormInput } from "@/components/forms/form-input";
import { FormSelect } from "@/components/forms/form-select";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { HEAD_OFFICE } from "@/lib/constants/organization";
import { createId } from "@/lib/create-id";
import type { Branch } from "@/types/api/branches.types";
import type { Donor } from "@/types/api/donors.types";

import { useCreateDonor, useUpdateDonor } from "../donors.queries";
import { donorSchema, type DonorFormValues } from "../donors.schemas";

interface DonorFormDialogProps {
  /** Leave out to add a donor */
  donor?: Donor;
  /** Branches the user can add donors to */
  branches: Branch[];
  /** Preselected branch, or HEAD_OFFICE, for a new donor */
  defaultBranchId?: string;
  onClose: () => void;
}

export function DonorFormDialog({
  donor,
  branches,
  defaultBranchId,
  onClose,
}: DonorFormDialogProps) {
  const createDonor = useCreateDonor();
  const updateDonor = useUpdateDonor();
  const { isHeadOffice } = usePermissions();
  const [id] = useState(createId);

  const holders = [
    ...(isHeadOffice ? [{ value: HEAD_OFFICE, label: "Head Office" }] : []),
    ...branches.map(({ id, name }) => ({ value: id, label: name })),
  ];
  const currentBranch = donor && (donor.branch_id ?? HEAD_OFFICE);
  // An inactive branch is not offered, but someone can still be in it
  if (currentBranch && !holders.some(({ value }) => value === currentBranch)) {
    holders.push({ value: currentBranch, label: donor.branch_name });
  }

  const { control, handleSubmit } = useForm<DonorFormValues>({
    resolver: zodResolver(donorSchema),
    defaultValues: {
      branch_id:
        currentBranch ??
        defaultBranchId ??
        (holders.length === 1 ? holders[0].value : ""),
      name: donor?.name ?? "",
      phone: donor?.phone ?? "",
    },
  });

  function onSubmit({ branch_id, name, phone }: DonorFormValues) {
    const branch = branch_id === HEAD_OFFICE ? null : branch_id;

    if (donor) {
      updateDonor.mutate(
        {
          id: donor.id,
          input: {
            name,
            phone: phone || null,
            ...(branch !== donor.branch_id && { branch_id: branch }),
          },
        },
        { onSuccess: onClose }
      );
    } else {
      createDonor.mutate(
        { id, name, phone: phone || undefined, branch_id: branch ?? undefined },
        { onSuccess: onClose }
      );
    }
  }

  return (
    <FormDialog
      title={donor ? "Edit donor" : "Add donor"}
      description={
        donor
          ? "A new name or phone also changes on their donations."
          : "Recording a donation also adds the donor."
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
        <FormInput
          control={control}
          name="name"
          label="Name"
          autoComplete="off"
          required
        />
        <FormInput
          control={control}
          name="phone"
          label="Phone"
          type="tel"
          description="For reminders on WhatsApp"
          autoComplete="off"
          placeholder="+92 300 1234567"
        />
        {holders.length > 1 && (
          <FormSelect
            control={control}
            name="branch_id"
            label="Donates to"
            placeholder="Select a branch"
            description={
              donor
                ? "What they already gave stays with the branch that got it."
                : undefined
            }
            options={holders}
            required
          />
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton
            isSubmitting={createDonor.isPending || updateDonor.isPending}
          >
            {donor ? "Save changes" : "Add donor"}
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
