"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FormDialogProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** Mount it to open and unmount it to close, so the form always starts fresh. */
export function FormDialog({
  title,
  description,
  onClose,
  children,
}: FormDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-md"
        onOpenAutoFocus={(event) => {
          // Focusing an input would open the keyboard before the user is ready
          if (!window.matchMedia("(pointer: coarse)").matches) return;
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
        {...(!description && { "aria-describedby": undefined })}
      >
        {/* A long name or email wraps instead of widening the dialog */}
        <DialogHeader className="pr-8 wrap-anywhere">
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
