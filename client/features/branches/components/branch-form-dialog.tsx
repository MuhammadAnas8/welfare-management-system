"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormDialog } from "@/components/forms/form-dialog";
import { FormInput } from "@/components/forms/form-input";
import { FormSelect } from "@/components/forms/form-select";
import { FormTextarea } from "@/components/forms/form-textarea";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useCurrencies } from "@/features/donations/donations.queries";
import type { Branch } from "@/types/api/branches.types";
import type { CurrencyCode } from "@/types/api/donations.types";

import { useCreateBranch, useUpdateBranch } from "../branches.queries";
import { branchSchema, type BranchFormValues } from "../branches.schemas";
import { COUNTRY_CURRENCIES } from "../branches.utils";

interface BranchFormDialogProps {
  /** Leave out to add a new branch */
  branch?: Branch;
  onClose: () => void;
}

export function BranchFormDialog({ branch, onClose }: BranchFormDialogProps) {
  const createBranch = useCreateBranch();
  const updateBranch = useUpdateBranch();
  const { data: currencies = [] } = useCurrencies();

  const { control, handleSubmit, setValue } = useForm<BranchFormValues>({
    resolver: zodResolver(branchSchema),
    defaultValues: {
      name: branch?.name ?? "",
      country: branch?.country ?? "Pakistan",
      currency_code: branch?.currency_code ?? "PKR",
      description: branch?.description ?? "",
    },
  });

  const countries = Object.keys(COUNTRY_CURRENCIES);
  // Older branches can have a country that is not in the list
  if (branch && !countries.includes(branch.country)) {
    countries.push(branch.country);
  }

  function onSubmit({ description, currency_code, ...values }: BranchFormValues) {
    const input = {
      ...values,
      currency_code: currency_code as CurrencyCode,
      description: description || null,
    };

    if (branch) {
      updateBranch.mutate({ id: branch.id, input }, { onSuccess: onClose });
    } else {
      createBranch.mutate(input, { onSuccess: onClose });
    }
  }

  return (
    <FormDialog title={branch ? "Edit branch" : "Add branch"} onClose={onClose}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-4"
        noValidate
      >
        <FormInput
          control={control}
          name="name"
          label="Name"
          placeholder="Lahore"
          autoComplete="off"
          required
        />
        <FormSelect
          control={control}
          name="country"
          label="Country"
          options={countries.map((country) => ({
            value: country,
            label: country,
          }))}
          onValueChange={(country) => {
            // An existing branch's currency may be locked by its records
            if (!branch) {
              setValue("currency_code", COUNTRY_CURRENCIES[country]);
            }
          }}
          required
        />
        <FormSelect
          control={control}
          name="currency_code"
          label="Currency"
          description={
            branch
              ? "Can't be changed once the branch has records."
              : "The branch's only currency."
          }
          options={currencies.map(({ code, name }) => ({
            value: code,
            label: `${name} (${code})`,
          }))}
          required
        />
        <FormTextarea control={control} name="description" label="Description" />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton
            isSubmitting={createBranch.isPending || updateBranch.isPending}
          >
            {branch ? "Save changes" : "Add branch"}
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
