"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormInput } from "@/components/forms/form-input";
import { FormPasswordInput } from "@/components/forms/form-password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { getApiErrorMessage } from "@/lib/api/error";
import { authService } from "@/services/auth.service";

import { loginSchema, type LoginFormValues } from "../auth.schemas";

export function LoginForm() {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    try {
      await authService.login(values);
      toast.success("Logged in successfully");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormInput
        control={control}
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        icon={Mail}
      />
      <FormPasswordInput
        control={control}
        name="password"
        label="Password"
        autoComplete="current-password"
      />
      <SubmitButton isSubmitting={isSubmitting} className="w-full">
        Sign in
      </SubmitButton>
    </form>
  );
}
