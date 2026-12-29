"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { FormCurrencyInput } from "@/components/forms/form-currency-input";
import { FormDialog } from "@/components/forms/form-dialog";
import { FormInput } from "@/components/forms/form-input";
import { FormSelect } from "@/components/forms/form-select";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import type { Branch } from "@/types/api/branches.types";
import type { Donation } from "@/types/api/donations.types";

import { useCreateDonation, useUpdateDonation } from "../donations.queries";
import {
  donationSchema,
  type DonationFormInput,
  type DonationFormValues,
} from "../donations.schemas";

interface DonationFormDialogProps {
  /** Leave out to record a new donation */
  donation?: Donation;
  /** Branches the user can record donations in */
  branches: Branch[];
  /** Preselected branch for a new donation */
  defaultBranchId?: string;
  onClose: () => void;
}

export function DonationFormDialog({
  donation,
  branches,
  defaultBranchId,
  onClose,
}: DonationFormDialogProps) {
  const createDonation = useCreateDonation();
  const updateDonation = useUpdateDonation();

  const defaultBranch =
    branches.find((branch) => branch.id === defaultBranchId) ??
    (branches.length === 1 ? branches[0] : undefined);

  const { control, handleSubmit } = useForm<
    DonationFormInput,
    unknown,
    DonationFormValues
  >({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      branch_id: donation?.branch_id ?? defaultBranch?.id ?? "",
      donor_name: donation?.donor_name ?? "",
      donor_phone: donation?.donor_phone ?? "",
      amount: donation?.amount,
    },
  });

  // Each branch has one currency, so there is nothing to choose
  const branchId = useWatch({ control, name: "branch_id" });
  const currency =
    donation?.currency ??
    branches.find((branch) => branch.id === branchId)?.currency_code;

  function onSubmit({ branch_id, donor_phone, ...values }: DonationFormValues) {
    if (donation) {
      updateDonation.mutate(
        {
          id: donation.id,
          input: { ...values, donor_phone: donor_phone || null },
        },
        { onSuccess: onClose }
      );
    } else {
      createDonation.mutate(
        { ...values, branch_id, donor_phone: donor_phone || undefined },
        { onSuccess: onClose }
      );
    }
  }

  return (
    <FormDialog
      title={donation ? "Edit donation" : "Record donation"}
      description={
        donation
          ? `Recorded for ${donation.branch_name}. The branch can't be changed.`
          : "You can edit it for 7 days. After that it can only be voided."
      }
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-4"
        noValidate
      >
        {!donation && (
          <FormSelect
            control={control}
            name="branch_id"
            label="Branch"
            placeholder="Select a branch"
            options={branches.map(({ id, name, currency_code }) => ({
              value: id,
              label: `${name} (${currency_code})`,
            }))}
            required
          />
        )}
        <FormInput
          control={control}
          name="donor_name"
          label="Donor name"
          autoComplete="off"
          required
        />
        <FormInput
          control={control}
          name="donor_phone"
          label="Phone"
          type="tel"
          autoComplete="off"
          placeholder="+92 300 1234567"
        />
        <FormCurrencyInput
          control={control}
          name="amount"
          label="Amount"
          currency={currency}
          required
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton
            isSubmitting={createDonation.isPending || updateDonation.isPending}
          >
            {donation ? "Save changes" : "Record donation"}
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
