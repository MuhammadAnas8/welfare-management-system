"use client";

import type { FieldValues } from "react-hook-form";

import { Input } from "@/components/ui/input";

import { FormField, type FormControlProps } from "./form-field";

interface FormCurrencyInputProps<TValues extends FieldValues, TOutput>
  extends FormControlProps<TValues, TOutput> {
  /** Currency code shown before the amount */
  currency?: string;
  disabled?: boolean;
}

/** Amount input. The form value is a number, or undefined while empty. */
export function FormCurrencyInput<
  TValues extends FieldValues,
  TOutput = TValues,
>({
  currency = "PKR",
  disabled,
  ...fieldProps
}: FormCurrencyInputProps<TValues, TOutput>) {
  return (
    <FormField {...fieldProps}>
      {(field, a11y) => (
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
            {currency}
          </span>
          <Input
            {...field}
            {...a11y}
            type="number"
            inputMode="decimal"
            step="any"
            min={0}
            disabled={disabled}
            className="pl-14 text-right tabular-nums"
            value={field.value ?? ""}
            onChange={(event) =>
              field.onChange(
                event.target.value === ""
                  ? undefined
                  : event.target.valueAsNumber
              )
            }
            // Scrolling the page must not change a focused amount
            onWheel={(event) => event.currentTarget.blur()}
          />
        </div>
      )}
    </FormField>
  );
}
