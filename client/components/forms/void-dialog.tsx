"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

import { FormDialog } from "./form-dialog";
import { FormTextarea } from "./form-textarea";
import { SubmitButton } from "./submit-button";

const voidSchema = z.object({
  reason: z.string().trim().min(1, "Enter a reason"),
});

type VoidFormValues = z.infer<typeof voidSchema>;

interface VoidDialogProps {
  title: string;
  description: string;
  isSubmitting: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

/** Asks for the reason the server requires when voiding a record. */
export function VoidDialog({
  title,
  description,
  isSubmitting,
  onConfirm,
  onClose,
}: VoidDialogProps) {
  const { control, handleSubmit } = useForm<VoidFormValues>({
    resolver: zodResolver(voidSchema),
    defaultValues: { reason: "" },
  });

  return (
    <FormDialog title={title} description={description} onClose={onClose}>
      <form
        onSubmit={handleSubmit(({ reason }) => onConfirm(reason))}
        className="grid gap-4"
        noValidate
      >
        <FormTextarea
          control={control}
          name="reason"
          label="Reason"
          placeholder="Entered the wrong amount"
          required
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton variant="destructive" isSubmitting={isSubmitting}>
            Void
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
