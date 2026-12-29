"use client";

import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

import { FormDialog } from "./form-dialog";
import { SubmitButton } from "./submit-button";

interface ConfirmDialogProps {
  title: string;
  description: string;
  /** Text of the confirm button */
  confirmLabel: string;
  isSubmitting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before an action that takes something away. Use VoidDialog when the server needs a reason. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  isSubmitting,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <FormDialog title={title} description={description} onClose={onClose}>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <SubmitButton
          variant="destructive"
          isSubmitting={isSubmitting}
          onClick={onConfirm}
        >
          {confirmLabel}
        </SubmitButton>
      </DialogFooter>
    </FormDialog>
  );
}
