"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormPasswordInput } from "@/components/forms/form-password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { getApiErrorMessage } from "@/lib/api/error";
import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { authService } from "@/services/auth.service";

import { newPasswordSchema, type NewPasswordFormValues } from "../auth.schemas";
import { AuthCard } from "./auth-card";

/** The token is after the #, which browsers never send to a server */
export function InviteForm() {
  const isMounted = useIsMounted();
  if (!isMounted) return <LoadingState />;

  return <InviteCard />;
}

function InviteCard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token] = useState(() => window.location.hash.slice(1));

  const invite = useQuery({
    queryKey: QUERY_KEYS.auth.invite(token),
    queryFn: () => authService.checkInvite(token),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "" },
  });

  async function onSubmit({ password }: NewPasswordFormValues) {
    try {
      await authService.acceptInvite({ token, password });
      // Someone else may have been signed in on this phone. Not the invite
      // itself: this page would ask for it again, and it is used now.
      queryClient.removeQueries({
        predicate: ({ queryKey }) => queryKey[1] !== "invite",
      });
      toast.success("Welcome to Seri Welfare");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  // The server refused the link. Anything else, such as no internet, can be
  // tried again.
  const isRefused =
    isAxiosError(invite.error) && invite.error.response?.status === 400;
  if (!token || isRefused) {
    return (
      <AuthCard
        title="This link does not work"
        description={
          token
            ? "It was already used, or is too old."
            : "Part of it is missing. Open the whole link you were sent."
        }
      >
        <div className="grid gap-4 text-center text-sm">
          <Button asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <p className="text-muted-foreground">
            Never chose a password? Ask an admin for a new link.
          </p>
        </div>
      </AuthCard>
    );
  }
  if (invite.error) {
    return <ErrorState error={invite.error} onRetry={invite.refetch} />;
  }
  if (!invite.data) return <LoadingState />;

  const { full_name, email } = invite.data;
  return (
    <AuthCard
      title={full_name ? `Welcome, ${full_name}` : "Welcome"}
      description="Choose a password. You will use it with your email to sign in."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <p className="rounded-lg bg-muted p-3 text-sm">
          Your email: <span className="font-medium break-all">{email}</span>
        </p>
        {/* So the phone saves the password for the right account */}
        <input
          type="email"
          name="email"
          value={email}
          autoComplete="username"
          readOnly
          hidden
        />
        <FormPasswordInput
          control={control}
          name="password"
          label="New password"
          description="At least 8 characters"
          autoComplete="new-password"
        />
        <SubmitButton isSubmitting={isSubmitting} className="w-full">
          Save and sign in
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
