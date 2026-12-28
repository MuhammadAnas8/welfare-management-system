"use client";

import type { FieldValues } from "react-hook-form";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { FormField, type FormControlProps } from "./form-field";

export interface SelectOption {
  value: string;
  label: string;
}

interface FormSelectProps<TValues extends FieldValues, TOutput>
  extends FormControlProps<TValues, TOutput> {
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  /** Runs after the form value is updated */
  onValueChange?: (value: string) => void;
}

export function FormSelect<TValues extends FieldValues, TOutput = TValues>({
  options,
  placeholder = "Select an option",
  disabled,
  onValueChange,
  ...fieldProps
}: FormSelectProps<TValues, TOutput>) {
  return (
    <FormField {...fieldProps}>
      {(field, a11y) => (
        <Select
          name={field.name}
          value={field.value ?? ""}
          onValueChange={(value) => {
            // Radix can emit "" while the options are changing
            if (!value) return;
            field.onChange(value);
            onValueChange?.(value);
          }}
          disabled={disabled}
        >
          <SelectTrigger
            {...a11y}
            ref={field.ref}
            onBlur={field.onBlur}
            className="w-full"
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
