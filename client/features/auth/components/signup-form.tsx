"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormInput } from "@/components/forms/form-input";
import { FormPasswordInput } from "@/components/forms/form-password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { getApiErrorMessage } from "@/lib/api/error";
import { authService } from "@/services/auth.service";

import { signupSchema, type SignupFormValues } from "../auth.schemas";

export function SignupForm() {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function onSubmit(values: SignupFormValues) {
    try {
      const { accessToken } = await authService.signup(values);

      if (accessToken) {
        toast.success("Account created successfully");
        router.replace("/dashboard");
      } else {
        toast.success("Account created. Check your email to confirm it.");
        router.replace("/login");
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormInput
        control={control}
        name="name"
        label="Full name"
        autoComplete="name"
        icon={User}
      />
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
        description="At least 6 characters"
        autoComplete="new-password"
      />
      <SubmitButton isSubmitting={isSubmitting} className="w-full">
        Create account
      </SubmitButton>
    </form>
  );
}
