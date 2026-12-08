import { z } from "zod";
import { ConfigurationError } from "./errors";

const firebaseClientEnvSchema = z.object({
  apiKey: z.string().min(1, "NEXT_PUBLIC_FIREBASE_API_KEY is required"),
  authDomain: z.string().min(1, "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN is required"),
  projectId: z.string().min(1, "NEXT_PUBLIC_FIREBASE_PROJECT_ID is required"),
  storageBucket: z.string().optional(),
  messagingSenderId: z.string().optional(),
  appId: z.string().min(1, "NEXT_PUBLIC_FIREBASE_APP_ID is required"),
});

const firebaseAdminEnvSchema = z.object({
  projectId: z.string().min(1, "FIREBASE_PROJECT_ID is required"),
  clientEmail: z.email("FIREBASE_CLIENT_EMAIL must be a valid service account email"),
  privateKey: z.string().min(1, "FIREBASE_PRIVATE_KEY is required"),
});

export type FirebaseClientConfig = z.infer<typeof firebaseClientEnvSchema>;
export type FirebaseAdminConfig = z.infer<typeof firebaseAdminEnvSchema>;

/**
 * Validates and returns public Firebase client configuration.
 * Uses direct NEXT_PUBLIC_* references so Next.js inlines them in client bundles.
 */
export function getFirebaseClientConfig(): FirebaseClientConfig {
  const parsed = firebaseClientEnvSchema.safeParse({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || undefined,
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || undefined,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  });

  if (!parsed.success) {
    throw new ConfigurationError(
      "Firebase client authentication is not configured. Check NEXT_PUBLIC_FIREBASE_* environment variables."
    );
  }

  return parsed.data;
}

/**
 * Validates and returns server-only Firebase Admin SDK credentials.
 */
export function getFirebaseAdminConfig(): FirebaseAdminConfig {
  if (typeof window !== "undefined") {
    throw new Error("Firebase Admin configuration cannot be accessed on the client.");
  }

  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
  const normalizedPrivateKey = rawPrivateKey
    ? rawPrivateKey.replace(/\\n/g, "\n")
    : undefined;

  const parsed = firebaseAdminEnvSchema.safeParse({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: normalizedPrivateKey,
  });

  if (!parsed.success) {
    throw new ConfigurationError(
      "Firebase Admin SDK is not configured. Check FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY."
    );
  }

  return parsed.data;
}
