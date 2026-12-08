"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirebaseClientConfig } from "@/lib/env";

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

/**
 * Lazily initializes and returns the singleton Firebase client App.
 */
export function getFirebaseClientApp(): FirebaseApp {
  if (cachedApp) {
    return cachedApp;
  }

  if (getApps().length > 0) {
    cachedApp = getApp();
    return cachedApp;
  }

  const config = getFirebaseClientConfig();
  cachedApp = initializeApp(config);
  return cachedApp;
}

/**
 * Returns the singleton Firebase client Auth instance.
 */
export function getFirebaseClientAuth(): Auth {
  if (cachedAuth) {
    return cachedAuth;
  }

  cachedAuth = getAuth(getFirebaseClientApp());
  return cachedAuth;
}
