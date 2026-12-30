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
import {
  countMonths,
  formatMonth,
  formatMonths,
  getThisMonth,
  getToday,
  moveMonth,
} from "@/lib/dates";
import type { Branch } from "@/types/api/branches.types";
import type { Donation } from "@/types/api/donations.types";
import type { Donor } from "@/types/api/donors.types";

import { useCreateDonation, useUpdateDonation } from "../donations.queries";
import {
  donationSchema,
  ONE_TIME,
  type DonationFormInput,
  type DonationFormValues,
} from "../donations.schemas";
import { getMonthsOptions, PAYMENT_METHOD_LABELS } from "../donations.utils";
import { DonorField } from "./donor-field";

const getMonths = ({ covers_from, covers_to }: Donation) =>
  covers_from && covers_to
    ? String(countMonths(covers_from, covers_to))
    : ONE_TIME;

/** Two years back and one ahead, and the chosen month if it is further away */
function getStartMonths(selected: string) {
  const months = Array.from({ length: 37 }, (_, index) =>
    moveMonth(getThisMonth(), 12 - index)
  );
  if (!months.includes(selected)) months.push(selected);

  return months
    .sort()
    .reverse()
    .map((month) => ({ value: month, label: formatMonth(month) }));
}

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

  const { control, handleSubmit, setValue } = useForm<
    DonationFormInput,
    unknown,
    DonationFormValues
  >({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      branch_id: donation
        ? (donation.branch_id ?? HEAD_OFFICE)
        : (defaultHolder?.value ?? ""),
      donor_id: donation?.donor_id ?? "",
      donor_name: donation?.donor_name ?? "",
      donor_phone: donation?.donor_phone ?? "",
      amount: donation?.amount,
      // Older donations don't have it, and shouldn't get a guess
      payment_method: donation
        ? (donation.payment_method ?? undefined)
        : "cash",
      donation_date: donation?.donation_date ?? getToday(),
      // Left empty for a new one, so nobody forgets to choose
      months: donation ? getMonths(donation) : "",
      covers_from: donation?.covers_from ?? getThisMonth(),
    },
  });

  // Each branch has one currency, so there is nothing to choose
  const [branchId, donorId, donorName, months, coversFrom] = useWatch({
    control,
    name: ["branch_id", "donor_id", "donor_name", "months", "covers_from"],
  });
  const isMonthly = !!months && months !== ONE_TIME;
  const currency =
    donation?.currency ??
    holders.find(({ value }) => value === branchId)?.currency;

  function selectDonor({ id, name, phone, paid_until }: Donor) {
    setValue("donor_id", id);
    setValue("donor_name", name, { shouldValidate: true });
    setValue("donor_phone", phone ?? "");
    // The first month they have not paid
    if (paid_until) setValue("covers_from", moveMonth(paid_until, 1));
  }

  function clearDonor() {
    setValue("donor_id", "");
    setValue("donor_name", "");
    setValue("donor_phone", "");
  }

  function onSubmit({
    branch_id,
    donor_id,
    donor_name,
    donor_phone,
    months,
    covers_from,
    ...values
  }: DonationFormValues) {
    const covers =
      months === ONE_TIME
        ? null
        : {
            covers_from,
            covers_to: moveMonth(covers_from, Number(months) - 1),
          };

    if (donation) {
      updateDonation.mutate(
        {
          id: donation.id,
          input: {
            ...values,
            ...(covers ?? { covers_from: null, covers_to: null }),
            // The name belongs to the donor, and is corrected there
            ...(donor_id
              ? { donor_id }
              : {
                  donor_id: null,
                  donor_name,
                  donor_phone: donor_phone || null,
                }),
          },
        },
        { onSuccess: onClose }
      );
    } else {
      createDonation.mutate(
        {
          ...values,
          ...covers,
          id,
          branch_id: branch_id === HEAD_OFFICE ? undefined : branch_id,
          ...(donor_id
            ? { donor_id }
            : { donor_name, donor_phone: donor_phone || undefined }),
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
            // Donors belong to one branch
            onValueChange={() => donorId && clearDonor()}
            required
          />
        )}
        <DonorField
          control={control}
          branchId={branchId}
          donorId={donorId}
          name={donorName}
          onSelect={selectDonor}
          onClear={clearDonor}
        />
        {!donorId && (
          <FormInput
            control={control}
            name="donor_phone"
            label="Phone"
            type="tel"
            autoComplete="off"
            placeholder="+92 300 1234567"
          />
        )}
        <FormSelect
          control={control}
          name="months"
          label="Pays for"
          placeholder="Choose what it pays for"
          options={getMonthsOptions(months)}
          required
        />
        {isMonthly && (
          <FormSelect
            control={control}
            name="covers_from"
            label="Starting from"
            description={`Pays for ${formatMonths(coversFrom, moveMonth(coversFrom, Number(months) - 1))}`}
            options={getStartMonths(coversFrom)}
            required
          />
        )}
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
