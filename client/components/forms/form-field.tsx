"use client";

import { useId } from "react";
import {
  useController,
  type Control,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Props shared by every form input. `TOutput` is the type after Zod transforms. */
export interface FormControlProps<TValues extends FieldValues, TOutput = TValues> {
  control: Control<TValues, unknown, TOutput>;
  name: FieldPath<TValues>;
  label: string;
  description?: string;
  required?: boolean;
  className?: string;
}

interface FormFieldProps<TValues extends FieldValues, TOutput>
  extends FormControlProps<TValues, TOutput> {
  children: (
    field: ControllerRenderProps<TValues, FieldPath<TValues>>,
    /** Spread onto the input to link it to its label, hint and error */
    inputProps: {
      id: string;
      "aria-invalid": boolean;
      "aria-describedby": string | undefined;
      "aria-required": boolean | undefined;
    }
  ) => React.ReactNode;
}

/** Label, hint and error around an input. Use it to build new form inputs. */
export function FormField<TValues extends FieldValues, TOutput = TValues>({
  control,
  name,
  label,
  description,
  required,
  className,
  children,
}: FormFieldProps<TValues, TOutput>) {
  const id = useId();
  const {
    field,
    fieldState: { error },
  } = useController({ control, name });

  const message = error?.message ?? description;
  const messageId = `${id}-message`;

  return (
    // Long selected values shrink to fit instead of widening the form
    <div className={cn("grid min-w-0 grid-cols-1 gap-2", className)}>
      <Label htmlFor={id}>
        {label}
        {required && (
          <span className="text-destructive" aria-hidden>
            *
          </span>
        )}
      </Label>

      {children(field, {
        id,
        "aria-invalid": !!error,
        "aria-describedby": message ? messageId : undefined,
        "aria-required": required,
      })}

      {message && (
        <p
          id={messageId}
          className={cn(
            "text-xs",
            error ? "font-medium text-destructive" : "text-muted-foreground"
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
