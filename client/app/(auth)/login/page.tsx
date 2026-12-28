import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Welcome back"
      description="Enter your credentials to access your account"
      footer={{
        text: "Don't have an account?",
        linkText: "Create account",
        href: "/signup",
      }}
    >
      <LoginForm />
    </AuthCard>
  );
}
