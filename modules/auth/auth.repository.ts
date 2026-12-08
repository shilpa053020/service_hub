import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AuthUser, PublicRegistrationRole } from "./auth.types";

type UserWithRoles = Prisma.UserGetPayload<{
  include: { roles: true };
}>;

function mapUserRecord(record: UserWithRoles): AuthUser {
  return {
    id: record.id,
    firebaseUid: record.firebaseUid,
    firstName: record.firstName,
    lastName: record.lastName,
    email: record.email,
    isActive: record.isActive,
    roles: record.roles.map((entry) => entry.role),
  };
}

export async function findAuthUserByEmail(
  email: string
): Promise<AuthUser | null> {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalized },
    include: { roles: true },
  });

  return user ? mapUserRecord(user) : null;
}

export async function findAuthUserByFirebaseUid(
  firebaseUid: string
): Promise<AuthUser | null> {
  const user = await prisma.user.findUnique({
    where: { firebaseUid },
    include: { roles: true },
  });

  return user ? mapUserRecord(user) : null;
}

export interface CreateAuthUserParams {
  firebaseUid: string;
  firstName: string;
  lastName: string;
  email: string;
  role: PublicRegistrationRole;
}

export async function createAuthUserWithRole(
  params: CreateAuthUserParams
): Promise<AuthUser> {
  const created = await prisma.$transaction(async (tx) => {
    return tx.user.create({
      data: {
        firebaseUid: params.firebaseUid,
        firstName: params.firstName.trim(),
        lastName: params.lastName.trim(),
        email: params.email.trim().toLowerCase(),
        isActive: true,
        roles: {
          create: {
            role: params.role,
          },
        },
      },
      include: { roles: true },
    });
  });

  return mapUserRecord(created);
}
