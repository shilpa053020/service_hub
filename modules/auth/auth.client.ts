"use client";

import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { ConfigurationError } from "@/lib/errors";
import { getFirebaseClientAuth } from "@/lib/firebase/client";

function getFirebaseClientCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

export function mapFirebaseClientAuthError(error: unknown): string {
  if (error instanceof ConfigurationError) {
    return error.message;
  }

  const code = getFirebaseClientCode(error);
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "Invalid email or password.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network error. Please check your connection and try again.";
    default:
      return "Unable to complete authentication. Please try again.";
  }
}

export async function signInWithFirebaseEmail(
  email: string,
  password: string
): Promise<string> {
  const auth = getFirebaseClientAuth();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user.getIdToken(true);
}

/**
 * Sends a Firebase password reset email.
 * Swallows `auth/user-not-found` so callers cannot enumerate registered emails.
 */
export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const auth = getFirebaseClientAuth();
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    const code = getFirebaseClientCode(error);
    if (code === "auth/user-not-found") {
      return;
    }
    throw error;
  }
}

export async function signOutFirebaseClient(): Promise<void> {
  try {
    const auth = getFirebaseClientAuth();
    await signOut(auth);
  } catch {
    // Ignore client sign-out errors if Firebase env is unconfigured or already signed out.
  }
}
