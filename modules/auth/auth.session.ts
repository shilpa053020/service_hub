import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  verifySessionAndLoadUser,
} from "./auth.service";
import type { AuthUser } from "./auth.types";

export function getSessionCookieOptions(maxAgeSeconds?: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds ?? Math.floor(SESSION_DURATION_MS / 1000),
  };
}

/**
 * Reads and verifies the current request's Firebase session cookie and loads the
 * authoritative PostgreSQL user. Memoized per React server request.
 */
export const getServerSessionUser = cache(
  async (): Promise<AuthUser | null> => {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!sessionCookie) {
      return null;
    }

    return verifySessionAndLoadUser(sessionCookie);
  }
);
