import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirebaseAdminConfig } from "@/lib/env";

/**
 * Lazily initializes and returns the singleton Firebase Admin App.
 */
export function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }

  const { projectId, clientEmail, privateKey } = getFirebaseAdminConfig();

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

/**
 * Returns the server-side Firebase Admin Auth service.
 */
export function getFirebaseAdminAuth(): Auth {
  return getAuth(getFirebaseAdminApp());
}
