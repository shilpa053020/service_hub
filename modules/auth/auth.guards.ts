import "server-only";
import { redirect } from "next/navigation";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { getServerSessionUser } from "./auth.session";
import {
  getDefaultRedirectPath,
  type AuthRole,
  type AuthUser,
} from "./auth.types";

export function hasAnyRole(user: AuthUser, allowedRoles: AuthRole[]): boolean {
  return allowedRoles.some((role) => user.roles.includes(role));
}

/**
 * Server Component / Server Action guard requiring an authenticated active user.
 */
export async function requireAuth(redirectTo = "/login"): Promise<AuthUser> {
  const user = await getServerSessionUser();
  if (!user) {
    redirect(redirectTo);
  }
  return user;
}

/**
 * Server Component / Server Action guard requiring at least one permitted role.
 */
export async function requireRole(
  allowedRoles: AuthRole[],
  options?: { loginPath?: string; unauthorizedPath?: string }
): Promise<AuthUser> {
  const user = await requireAuth(options?.loginPath ?? "/login");
  if (!hasAnyRole(user, allowedRoles)) {
    redirect(options?.unauthorizedPath ?? "/unauthorized");
  }
  return user;
}

/**
 * Redirects already-authenticated users away from guest-only pages (/login, /register).
 */
export async function redirectIfAuthenticated(): Promise<void> {
  const user = await getServerSessionUser();
  if (user) {
    redirect(getDefaultRedirectPath(user.roles));
  }
}

/**
 * Route Handler guard requiring an authenticated active user.
 */
export async function requireApiAuth(): Promise<AuthUser> {
  const user = await getServerSessionUser();
  if (!user) {
    throw new UnauthorizedError("Authentication is required.");
  }
  return user;
}

/**
 * Route Handler guard requiring at least one permitted role.
 */
export async function requireApiRole(
  allowedRoles: AuthRole[]
): Promise<AuthUser> {
  const user = await requireApiAuth();
  if (!hasAnyRole(user, allowedRoles)) {
    throw new ForbiddenError(
      "You do not have permission to access this resource."
    );
  }
  return user;
}
