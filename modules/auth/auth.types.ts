import type { Role } from "@prisma/client";

export type AuthRole = Role;

export const PUBLIC_REGISTRATION_ROLES = ["CUSTOMER", "PROVIDER"] as const;
export type PublicRegistrationRole = (typeof PUBLIC_REGISTRATION_ROLES)[number];

export interface AuthUser {
  id: string;
  firebaseUid: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  isActive: boolean;
  roles: AuthRole[];
}

export function getDefaultRedirectPath(roles: AuthRole[]): string {
  if (roles.includes("ADMIN")) return "/admin";
  if (roles.includes("PROVIDER")) return "/provider";
  if (roles.includes("CUSTOMER")) return "/customer";
  return "/dashboard";
}
