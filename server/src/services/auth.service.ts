// ─── Auth service ─────────────────────────────────────────────────────────────
// All password handling lives here. Controllers deal in DTOs and never see a
// hash, which keeps the "never return a password hash" rule enforceable by
// reading one file.

import bcrypt from 'bcryptjs';
import type { Prisma, User } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { emailInUse, invalidCredentials } from '../utils/errors';
import type { LoginInput, RegisterInput } from '../validators/auth.validators';

/**
 * Work factor for bcrypt. 12 keeps a single hash in the ~250ms range on
 * commodity hardware — slow enough to make offline cracking expensive, fast
 * enough that a login does not feel broken.
 */
const BCRYPT_ROUNDS = 12;

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  role: string;
  professionalType: string | null;
  hasCompletedOnboarding: boolean;
  createdAt: string;
  /** Drives whether the admin area is offered in the UI. The API enforces
   *  this independently — the flag is a convenience, never the gate. */
  isAdmin: boolean;
}

/** The only shape of a user that ever leaves the server. */
export function toAuthUserDto(user: User): AuthUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    professionalType: user.professionalType,
    hasCompletedOnboarding: user.hasCompletedOnboarding,
    createdAt: user.createdAt.toISOString(),
    isAdmin: env.adminEmails.includes(user.email.toLowerCase()),
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthUserDto> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw emailInUse();

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  try {
    // The profile row is created alongside the user so that every downstream
    // feature can assume it exists rather than defending against null.
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        professionalType: input.professionalType ?? null,
        profile: {
          create: {
            professionalType: input.professionalType ?? '',
          },
        },
      },
    });

    return toAuthUserDto(user);
  } catch (error) {
    // Two simultaneous registrations for one address both pass the check above;
    // the unique index is what actually decides, so translate its violation.
    if ((error as Prisma.PrismaClientKnownRequestError)?.code === 'P2002') throw emailInUse();
    throw error;
  }
}

export async function authenticateUser(input: LoginInput): Promise<AuthUserDto> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  if (!user) {
    // Hash anyway so a missing account and a wrong password take comparable
    // time; skipping it here would let response timing enumerate addresses.
    await bcrypt.compare(input.password, '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv');
    throw invalidCredentials();
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) throw invalidCredentials();

  return toAuthUserDto(user);
}

export async function getUserById(userId: string): Promise<AuthUserDto | null> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return user ? toAuthUserDto(user) : null;
}

export async function markOnboardingComplete(userId: string): Promise<AuthUserDto> {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { hasCompletedOnboarding: true },
  });
  return toAuthUserDto(user);
}
