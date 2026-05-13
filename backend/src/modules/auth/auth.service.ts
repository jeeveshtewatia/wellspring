import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { env } from '@/config/env';
import { ConflictError, UnauthorizedError, NotFoundError } from '@/shared/errors';

function generateToken(creatorId: string, email: string): string {
  return jwt.sign({ creatorId, email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function signup(input: { email: string; password: string; name: string }) {
  const existing = await prisma.creator.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new ConflictError('Email already registered');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const creator = await prisma.creator.create({
    data: { email: input.email, passwordHash, name: input.name },
  });

  const token = generateToken(creator.id, creator.email);
  return {
    token,
    creator: { id: creator.id, email: creator.email, name: creator.name },
  };
}

export async function login(input: { email: string; password: string }) {
  const creator = await prisma.creator.findUnique({ where: { email: input.email } });
  if (!creator) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const valid = await bcrypt.compare(input.password, creator.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const token = generateToken(creator.id, creator.email);
  return {
    token,
    creator: { id: creator.id, email: creator.email, name: creator.name },
  };
}

export async function resetPassword(
  creatorId: string,
  input: { currentPassword: string; newPassword: string },
) {
  const creator = await prisma.creator.findUnique({ where: { id: creatorId } });
  if (!creator) {
    throw new NotFoundError('Creator', creatorId);
  }

  const valid = await bcrypt.compare(input.currentPassword, creator.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Current password is incorrect');
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 10);
  await prisma.creator.update({
    where: { id: creatorId },
    data: { passwordHash },
  });

  return { message: 'Password updated successfully' };
}

export async function getMe(creatorId: string) {
  const creator = await prisma.creator.findUnique({
    where: { id: creatorId },
    select: { id: true, email: true, name: true, createdAt: true },
  });
  if (!creator) {
    throw new NotFoundError('Creator', creatorId);
  }
  return creator;
}
