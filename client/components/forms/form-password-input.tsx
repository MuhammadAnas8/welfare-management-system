"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import type { FieldValues } from "react-hook-form";

import { Input } from "@/components/ui/input";

import { FormField, type FormControlProps } from "./form-field";

interface FormPasswordInputProps<TValues extends FieldValues, TOutput>
  extends FormControlProps<TValues, TOutput> {
  autoComplete: "current-password" | "new-password";
}

export function FormPasswordInput<
  TValues extends FieldValues,
  TOutput = TValues,
>({ autoComplete, ...fieldProps }: FormPasswordInputProps<TValues, TOutput>) {
  const [isVisible, setIsVisible] = useState(false);
  const VisibilityIcon = isVisible ? EyeOff : Eye;

  return (
    <FormField {...fieldProps}>
      {(field, a11y) => (
        <div className="relative">
          <Lock
            className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            {...field}
            {...a11y}
            value={field.value ?? ""}
            type={isVisible ? "text" : "password"}
            autoComplete={autoComplete}
            autoCapitalize="none"
            spellCheck={false}
            className="px-11"
          />
          <button
            type="button"
            aria-label={isVisible ? "Hide password" : "Show password"}
            onClick={() => setIsVisible(!isVisible)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <VisibilityIcon className="size-4" />
          </button>
        </div>
      )}
    </FormField>
  );
}
