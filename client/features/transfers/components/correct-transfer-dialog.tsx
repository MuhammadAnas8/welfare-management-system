"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { FormCurrencyInput } from "@/components/forms/form-currency-input";
import { FormDialog } from "@/components/forms/form-dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { usePermissions } from "@/hooks/use-permissions";
import type { Transfer } from "@/types/api/transfers.types";

import { useCorrectTransfer } from "../transfers.queries";
import { correctTransferSchema } from "../transfers.schemas";
import { getTransferActions, getTransferTitle } from "../transfers.utils";

interface CorrectTransferDialogProps {
  transfer: Transfer;
  /** Opens the question about money that never arrived */
  onUndo: () => void;
  onClose: () => void;
}

/** Each side corrects its own amount */
export function CorrectTransferDialog({
  transfer,
  onUndo,
  onClose,
}: CorrectTransferDialogProps) {
  const correctTransfer = useCorrectTransfer();
  const { canCorrectSent, canCorrectReceived } = getTransferActions(
    transfer,
    usePermissions()
  );

  const { control, handleSubmit } = useForm<
    z.input<typeof correctTransferSchema>,
    unknown,
    z.output<typeof correctTransferSchema>
  >({
    resolver: zodResolver(correctTransferSchema),
    defaultValues: {
      amount: transfer.amount_original ?? undefined,
      // Not there while the money is on the way
      received_amount: transfer.received_amount ?? undefined,
    },
  });

  function onSubmit(values: z.output<typeof correctTransferSchema>) {
    const isSentWrong =
      canCorrectSent && values.amount !== transfer.amount_original;
    const isReceivedWrong =
      canCorrectReceived && values.received_amount !== transfer.received_amount;

    if (!isSentWrong && !isReceivedWrong) return onClose();
    correctTransfer.mutate(
      {
        id: transfer.id,
        input: {
          ...(isSentWrong && { amount: values.amount }),
          ...(isReceivedWrong && { received_amount: values.received_amount }),
        },
      },
      { onSuccess: onClose }
    );
  }

  return (
    <FormDialog
      title="Correct a mistake"
      description={getTransferTitle(transfer)}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
        {canCorrectSent && (
          <FormCurrencyInput
            control={control}
            name="amount"
            label="Amount sent"
            currency={transfer.currency_original ?? undefined}
            required
          />
        )}
        {canCorrectReceived && (
          <>
            <FormCurrencyInput
              control={control}
              name="received_amount"
              label="Amount received"
              currency={transfer.currency_received}
              required
            />
            <Button type="button" variant="outline" onClick={onUndo}>
              The money never arrived
            </Button>
          </>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton isSubmitting={correctTransfer.isPending}>
            Save changes
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
