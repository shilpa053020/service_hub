import { Suspense } from "react";
import type { Metadata } from "next";
import { GuestOnly } from "@/components/auth/guest-only";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign In | ServiceHub",
  description: "Sign in to your ServiceHub account.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[380px] w-full max-w-md animate-pulse rounded-xl border bg-card" />
      }
    >
      <GuestOnly>
        <LoginForm />
      </GuestOnly>
    </Suspense>
  );
}
