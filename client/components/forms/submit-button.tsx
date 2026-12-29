import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface SubmitButtonProps
  extends Omit<React.ComponentProps<typeof Button>, "type" | "asChild"> {
  isSubmitting: boolean;
}

export function SubmitButton({
  isSubmitting,
  disabled,
  children,
  ...props
}: SubmitButtonProps) {
  return (
    <Button type="submit" disabled={isSubmitting || disabled} {...props}>
      {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
