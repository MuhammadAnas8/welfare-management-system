"use client";

import type { LucideIcon } from "lucide-react";
import type { FieldValues } from "react-hook-form";

import { Input } from "@/components/ui/input";

import { FormField, type FormControlProps } from "./form-field";

interface FormInputProps<TValues extends FieldValues, TOutput>
  extends FormControlProps<TValues, TOutput>,
    Pick<
      React.ComponentProps<"input">,
      "type" | "placeholder" | "autoComplete" | "inputMode" | "disabled" | "max"
    > {
  icon?: LucideIcon;
}

export function FormInput<TValues extends FieldValues, TOutput = TValues>({
  control,
  name,
  label,
  description,
  required,
  className,
  icon: Icon,
  ...inputProps
}: FormInputProps<TValues, TOutput>) {
  return (
    <FormField {...{ control, name, label, description, required, className }}>
      {(field, a11y) => (
        <div className="relative">
          {Icon && (
            <Icon
              className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-muted-foreground"
              aria-hidden
            />
          )}
          <Input
            {...inputProps}
            {...field}
            {...a11y}
            value={field.value ?? ""}
            className={Icon && "pl-10"}
          />
        </div>
      )}
    </FormField>
  );
}
