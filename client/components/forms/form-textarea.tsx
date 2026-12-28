"use client";

import type { FieldValues } from "react-hook-form";

import { Textarea } from "@/components/ui/textarea";

import { FormField, type FormControlProps } from "./form-field";

interface FormTextareaProps<TValues extends FieldValues, TOutput>
  extends FormControlProps<TValues, TOutput>,
    Pick<React.ComponentProps<"textarea">, "placeholder" | "rows" | "disabled"> {}

export function FormTextarea<TValues extends FieldValues, TOutput = TValues>({
  control,
  name,
  label,
  description,
  required,
  className,
  ...textareaProps
}: FormTextareaProps<TValues, TOutput>) {
  return (
    <FormField {...{ control, name, label, description, required, className }}>
      {(field, a11y) => (
        <Textarea
          {...textareaProps}
          {...field}
          {...a11y}
          value={field.value ?? ""}
        />
      )}
    </FormField>
  );
}
