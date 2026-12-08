import { Suspense } from "react";
import type { Metadata } from "next";
import { GuestOnly } from "@/components/auth/guest-only";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create Account | ServiceHub",
  description: "Register as a Customer or Service Provider on ServiceHub.",
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[520px] w-full max-w-md animate-pulse rounded-xl border bg-card" />
      }
    >
      <GuestOnly>
        <RegisterForm />
      </GuestOnly>
    </Suspense>
  );
}
