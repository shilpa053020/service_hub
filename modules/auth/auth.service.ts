import "server-only";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from "@/lib/errors";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";
import {
  createAuthUserWithRole,
  findAuthUserByEmail,
  findAuthUserByFirebaseUid,
} from "./auth.repository";
import { registerSchema, type RegisterInput } from "./auth.schema";
import type { AuthUser } from "./auth.types";

export const SESSION_COOKIE_NAME = "sh_session";
export const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000; // 5 days
const MAX_AUTH_TIME_AGE_SECONDS = 5 * 60; // 5 minutes for fresh ID tokens

function getFirebaseErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

/**
 * Registers a CUSTOMER or PROVIDER in Firebase Authentication and PostgreSQL.
 * Rolls back the Firebase user if PostgreSQL persistence fails.
 */
export async function registerUser(rawInput: RegisterInput): Promise<AuthUser> {
  const input = registerSchema.parse(rawInput);

  const existingDbUser = await findAuthUserByEmail(input.email);
  if (existingDbUser) {
    throw new ConflictError("An account with this email already exists.");
  }

  const adminAuth = getFirebaseAdminAuth();
  let firebaseUid: string;

  try {
    const firebaseUser = await adminAuth.createUser({
      email: input.email,
      password: input.password,
      displayName: `${input.firstName} ${input.lastName}`.trim(),
    });
    firebaseUid = firebaseUser.uid;
  } catch (error) {
    const code = getFirebaseErrorCode(error);
    if (code === "auth/email-already-exists") {
      throw new ConflictError("An account with this email already exists.");
    }
    if (code === "auth/invalid-password") {
      throw new BadRequestError(
        "Password does not meet authentication security requirements."
      );
    }
    if (code === "auth/invalid-email") {
      throw new BadRequestError("Please enter a valid email address.");
    }
    throw error;
  }

  try {
    return await createAuthUserWithRole({
      firebaseUid,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      role: input.role,
    });
  } catch (dbError) {
    // Cleanup orphaned Firebase account if PostgreSQL creation failed.
    try {
      await adminAuth.deleteUser(firebaseUid);
    } catch (cleanupError) {
      console.error(
        `[AUTH_CLEANUP_FAILED] Failed to rollback Firebase user ${firebaseUid}:`,
        cleanupError
      );
    }
    throw dbError;
  }
}

/**
 * Verifies a fresh Firebase ID token, confirms the user in PostgreSQL,
 * and mints an HttpOnly Firebase session cookie.
 */
export async function createSessionFromIdToken(idToken: string): Promise<{
  sessionCookie: string;
  user: AuthUser;
}> {
  const adminAuth = getFirebaseAdminAuth();

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(idToken, true);
  } catch {
    throw new UnauthorizedError("Invalid or expired authentication credentials.");
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (nowSeconds - decoded.auth_time > MAX_AUTH_TIME_AGE_SECONDS) {
    throw new UnauthorizedError("Recent sign-in is required. Please log in again.");
  }

  const user = await findAuthUserByFirebaseUid(decoded.uid);
  if (!user) {
    throw new UnauthorizedError(
      "No ServiceHub account found for this login. Please register first."
    );
  }

  if (!user.isActive) {
    throw new ForbiddenError(
      "Your account is currently inactive. Please contact support."
    );
  }

  const sessionCookie = await adminAuth.createSessionCookie(idToken, {
    expiresIn: SESSION_DURATION_MS,
  });

  return { sessionCookie, user };
}

/**
 * Verifies a Firebase session cookie (with revocation check) and loads the
 * authoritative user and roles from PostgreSQL.
 */
export async function verifySessionAndLoadUser(
  sessionCookie: string
): Promise<AuthUser | null> {
  if (!sessionCookie) {
    return null;
  }

  try {
    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    const user = await findAuthUserByFirebaseUid(decoded.uid);

    if (!user || !user.isActive) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

/**
 * Revokes Firebase refresh tokens associated with a session cookie if valid.
 */
export async function revokeSessionCookie(sessionCookie: string): Promise<void> {
  if (!sessionCookie) {
    return;
  }

  try {
    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, false);
    await adminAuth.revokeRefreshTokens(decoded.sub);
  } catch {
    // Ignore invalid/expired cookies during logout so cookie clearing always succeeds.
  }
}
