"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormCurrencyInput } from "@/components/forms/form-currency-input";
import { FormDialog } from "@/components/forms/form-dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

interface AmountDialogProps {
  title: string;
  description: string;
  label: string;
  currency: string;
  /** undefined leaves the field empty */
  defaultAmount: number | undefined;
  allowZero?: boolean;
  isSubmitting: boolean;
  onSave: (amount: number) => void;
  onClose: () => void;
}

/** Changes one amount */
export function AmountDialog({
  title,
  description,
  label,
  currency,
  defaultAmount,
  allowZero = false,
  isSubmitting,
  onSave,
  onClose,
}: AmountDialogProps) {
  const amount = z.number("Enter an amount");
  const schema = z.object({
    amount: allowZero
      ? amount.min(0, "The amount can't be below zero")
      : amount.positive("The amount must be more than zero"),
  });
  const { control, handleSubmit } = useForm<
    z.input<typeof schema>,
    unknown,
    z.output<typeof schema>
  >({
    resolver: zodResolver(schema),
    defaultValues: { amount: defaultAmount },
  });

  return (
    <FormDialog title={title} description={description} onClose={onClose}>
      <form
        onSubmit={handleSubmit(({ amount }) => onSave(amount))}
        className="grid gap-4"
        noValidate
      >
        <FormCurrencyInput
          control={control}
          name="amount"
          label={label}
          currency={currency}
          required
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton isSubmitting={isSubmitting}>Save</SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
