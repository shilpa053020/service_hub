"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Loader2,
  UserCheck,
} from "lucide-react";
import { cn } from "cn";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/auth/password-input";
import {
  mapFirebaseClientAuthError,
  signInWithFirebaseEmail,
} from "@/modules/auth/auth.client";
import {
  extractZodFieldErrors,
  registerSchema,
} from "@/modules/auth/auth.schema";
import type { PublicRegistrationRole } from "@/modules/auth/auth.types";

type FieldErrors = Record<string, string[]>;

export function RegisterForm() {
  const router = useRouter();
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [role, setRole] = React.useState<PublicRegistrationRole>("CUSTOMER");
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSuccessMessage(null);

    const parsed = registerSchema.safeParse({
      firstName,
      lastName,
      email,
      password,
      confirmPassword,
      role,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setIsSubmitting(true);
    try {
      const registerResponse = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const registerJson = await registerResponse.json();
      if (!registerResponse.ok || !registerJson.success) {
        if (registerJson?.error?.fieldErrors) {
          setFieldErrors(registerJson.error.fieldErrors);
        }
        setFormError(
          registerJson?.error?.message ??
            "Unable to create your account. Please try again."
        );
        return;
      }

      try {
        const idToken = await signInWithFirebaseEmail(
          parsed.data.email,
          parsed.data.password
        );
        const sessionResponse = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });

        const sessionJson = await sessionResponse.json();
        if (!sessionResponse.ok || !sessionJson.success) {
          setSuccessMessage(
            "Your account was created! Please sign in to continue."
          );
          return;
        }

        setSuccessMessage("Account created successfully. Redirecting...");
        router.push(sessionJson.data.redirectTo || "/dashboard");
        router.refresh();
      } catch (signInError) {
        setSuccessMessage(
          `Your account was created, but automatic sign-in failed (${mapFirebaseClientAuthError(
            signInError
          )}). Please sign in on the login page.`
        );
      }
    } catch {
      setFormError(
        "Unable to reach the server. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md border-border/80 shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-2xl">Create your account</CardTitle>
        <CardDescription>
          Join ServiceHub to book trusted local pros or offer your services.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{formError}</span>
            </Alert>
          )}

          {successMessage && (
            <Alert variant="success">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>{successMessage}</span>
            </Alert>
          )}

          <div className="space-y-2">
            <Label>Account type</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("CUSTOMER")}
                aria-pressed={role === "CUSTOMER"}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all",
                  role === "CUSTOMER"
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border hover:bg-muted/50"
                )}
              >
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <UserCheck className="size-4 text-primary" />
                  <span>Customer</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Hire local professionals
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole("PROVIDER")}
                aria-pressed={role === "PROVIDER"}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all",
                  role === "PROVIDER"
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border hover:bg-muted/50"
                )}
              >
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Briefcase className="size-4 text-primary" />
                  <span>Provider</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Offer local services
                </span>
              </button>
            </div>
            {fieldErrors.role?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.role[0]}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                name="firstName"
                autoComplete="given-name"
                placeholder="Jane"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                aria-invalid={Boolean(fieldErrors.firstName)}
                disabled={isSubmitting}
              />
              {fieldErrors.firstName?.[0] && (
                <p className="text-xs text-destructive">
                  {fieldErrors.firstName[0]}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                name="lastName"
                autoComplete="family-name"
                placeholder="Doe"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                aria-invalid={Boolean(fieldErrors.lastName)}
                disabled={isSubmitting}
              />
              {fieldErrors.lastName?.[0] && (
                <p className="text-xs text-destructive">
                  {fieldErrors.lastName[0]}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="jane@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              disabled={isSubmitting}
            />
            {fieldErrors.email?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.email[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              disabled={isSubmitting}
            />
            {fieldErrors.password?.[0] ? (
              <ul className="space-y-0.5 text-xs text-destructive">
                {fieldErrors.password.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                Use 8+ characters with uppercase, lowercase, number, and symbol.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              disabled={isSubmitting}
            />
            {fieldErrors.confirmPassword?.[0] && (
              <p className="text-xs text-destructive">
                {fieldErrors.confirmPassword[0]}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create account</span>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t pt-4 text-sm text-muted-foreground">
        Already have an account?&nbsp;
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
