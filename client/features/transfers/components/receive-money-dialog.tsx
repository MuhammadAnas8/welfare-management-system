"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";

import { FormCurrencyInput } from "@/components/forms/form-currency-input";
import { FormDialog } from "@/components/forms/form-dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import type { Transfer } from "@/types/api/transfers.types";

import { useReceiveTransfer } from "../transfers.queries";
import { receiveTransferSchema } from "../transfers.schemas";
import {
  formatRate,
  formatTransferAmount,
  getSenderName,
} from "../transfers.utils";

interface ReceiveMoneyDialogProps {
  transfer: Transfer;
  onClose: () => void;
}

export function ReceiveMoneyDialog({
  transfer,
  onClose,
}: ReceiveMoneyDialogProps) {
  const receiveTransfer = useReceiveTransfer();
  const {
    amount_original: sent,
    currency_original: sentCurrency,
    currency_received: currency,
  } = transfer;

  const { control, handleSubmit } = useForm<
    z.input<typeof receiveTransferSchema>,
    unknown,
    z.output<typeof receiveTransferSchema>
  >({
    resolver: zodResolver(receiveTransferSchema),
    defaultValues: {
      amount: sentCurrency === currency ? (sent ?? undefined) : undefined,
    },
  });

  const amount = useWatch({ control, name: "amount" });
  const rate =
    amount > 0 && sent && sentCurrency
      ? formatRate(
          { amount: sent, currency: sentCurrency },
          { amount, currency }
        )
      : null;

  return (
    <FormDialog
      title="Confirm money received"
      description={`${getSenderName(transfer)} sent ${formatTransferAmount(transfer)}. Enter the amount that really arrived.`}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit(({ amount }) =>
          receiveTransfer.mutate(
            { id: transfer.id, amount },
            { onSuccess: onClose }
          )
        )}
        className="grid gap-4"
        noValidate
      >
        <FormCurrencyInput
          control={control}
          name="amount"
          label="Amount received"
          currency={currency}
          description={
            rate ? `Rate: ${rate}` : "You can correct it for 7 days."
          }
          required
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton isSubmitting={receiveTransfer.isPending}>
            Confirm
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
