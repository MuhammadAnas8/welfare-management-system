"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";

import { FormCurrencyInput } from "@/components/forms/form-currency-input";
import { FormDialog } from "@/components/forms/form-dialog";
import { FormSelect } from "@/components/forms/form-select";
import { FormTextarea } from "@/components/forms/form-textarea";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { createId } from "@/lib/create-id";
import type { Branch } from "@/types/api/branches.types";

import { useRequestTransfer } from "../transfers.queries";
import { requestTransferSchema } from "../transfers.schemas";

interface RequestFundsDialogProps {
  /** Branches the user can ask for */
  branches: Branch[];
  onClose: () => void;
}

export function RequestFundsDialog({
  branches,
  onClose,
}: RequestFundsDialogProps) {
  const requestTransfer = useRequestTransfer();
  const [id] = useState(createId);
  const { control, handleSubmit } = useForm<
    z.input<typeof requestTransferSchema>,
    unknown,
    z.output<typeof requestTransferSchema>
  >({
    resolver: zodResolver(requestTransferSchema),
    defaultValues: {
      branch_id: branches.length === 1 ? branches[0].id : "",
      amount: undefined,
      reason: "",
    },
  });

  const branchId = useWatch({ control, name: "branch_id" });
  const branch = branches.find(({ id }) => id === branchId);

  return (
    <FormDialog
      title="Ask for funds"
      description="Head Office picks which branch sends the money."
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit((values) =>
          requestTransfer.mutate({ ...values, id }, { onSuccess: onClose })
        )}
        className="grid gap-4"
        noValidate
      >
        {branches.length > 1 && (
          <FormSelect
            control={control}
            name="branch_id"
            label="Branch"
            placeholder="Select a branch"
            options={branches.map(({ id, name }) => ({
              value: id,
              label: name,
            }))}
            required
          />
        )}
        <FormCurrencyInput
          control={control}
          name="amount"
          label="Amount needed"
          currency={branch?.currency_code}
          required
        />
        <FormTextarea
          control={control}
          name="reason"
          label="What is it for?"
          placeholder="Emergency medical help"
          required
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton isSubmitting={requestTransfer.isPending}>
            Send request
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
