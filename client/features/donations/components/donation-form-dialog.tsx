"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { FormCurrencyInput } from "@/components/forms/form-currency-input";
import { FormDialog } from "@/components/forms/form-dialog";
import { FormInput } from "@/components/forms/form-input";
import { FormSelect } from "@/components/forms/form-select";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { HEAD_OFFICE } from "@/lib/constants/organization";
import { createId } from "@/lib/create-id";
import { getToday } from "@/lib/dates";
import type { Branch } from "@/types/api/branches.types";
import type { Donation } from "@/types/api/donations.types";

import { useCreateDonation, useUpdateDonation } from "../donations.queries";
import {
  donationSchema,
  type DonationFormInput,
  type DonationFormValues,
} from "../donations.schemas";
import { PAYMENT_METHOD_LABELS } from "../donations.utils";

interface DonationFormDialogProps {
  /** Leave out to record a new donation */
  donation?: Donation;
  /** Branches the user can record donations in */
  branches: Branch[];
  /** Preselected branch, or HEAD_OFFICE, for a new donation */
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
  const { isHeadOffice } = usePermissions();
  const [id] = useState(createId);

  const holders = [
    ...(isHeadOffice
      ? [{ value: HEAD_OFFICE, label: "Head Office", currency: "PKR" }]
      : []),
    ...branches.map(({ id, name, currency_code }) => ({
      value: id,
      label: name,
      currency: currency_code,
    })),
  ];
  const defaultHolder =
    holders.find(({ value }) => value === defaultBranchId) ??
    (holders.length === 1 ? holders[0] : undefined);

  const { control, handleSubmit } = useForm<
    DonationFormInput,
    unknown,
    DonationFormValues
  >({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      branch_id: donation
        ? (donation.branch_id ?? HEAD_OFFICE)
        : (defaultHolder?.value ?? ""),
      donor_name: donation?.donor_name ?? "",
      donor_phone: donation?.donor_phone ?? "",
      amount: donation?.amount,
      // Older donations don't have it, and shouldn't get a guess
      payment_method: donation
        ? (donation.payment_method ?? undefined)
        : "cash",
      donation_date: donation?.donation_date ?? getToday(),
    },
  });

  // Each branch has one currency, so there is nothing to choose
  const branchId = useWatch({ control, name: "branch_id" });
  const currency =
    donation?.currency ??
    holders.find(({ value }) => value === branchId)?.currency;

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
        {
          ...values,
          id,
          branch_id: branch_id === HEAD_OFFICE ? undefined : branch_id,
          donor_phone: donor_phone || undefined,
        },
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
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
        {!donation && (
          <FormSelect
            control={control}
            name="branch_id"
            label={isHeadOffice ? "Given to" : "Branch"}
            placeholder="Select a branch"
            options={holders.map(({ value, label, currency }) => ({
              value,
              label: `${label} (${currency})`,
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
        <FormSelect
          control={control}
          name="payment_method"
          label="Paid by"
          placeholder="Choose how it was paid"
          options={Object.entries(PAYMENT_METHOD_LABELS).map(
            ([value, label]) => ({ value, label })
          )}
          required
        />
        <FormInput
          control={control}
          name="donation_date"
          label="Donation date"
          type="date"
          max={getToday()}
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
