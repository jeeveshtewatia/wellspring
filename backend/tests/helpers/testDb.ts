import { PrismaClient, SessionType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient({
  datasources: { db: { url: process.env['DATABASE_URL'] } },
});

export async function cleanDb(): Promise<void> {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.session.deleteMany(),
    prisma.importBatch.deleteMany(),
    prisma.program.deleteMany(),
    prisma.creator.deleteMany(),
  ]);
}

export async function disconnectTestDb(): Promise<void> {
  await prisma.$disconnect();
}

export interface TestCreator {
  id: string;
  email: string;
  name: string;
  password: string;
}

export async function createTestCreator(overrides?: {
  email?: string;
  name?: string;
  password?: string;
}): Promise<TestCreator> {
  const password = overrides?.password ?? 'TestPassword123!';
  const email = overrides?.email ?? `creator-${randomUUID()}@test.com`;
  const name = overrides?.name ?? 'Test Creator';
  const passwordHash = await bcrypt.hash(password, 1);
  const creator = await prisma.creator.create({
    data: { email, passwordHash, name },
  });
  return { id: creator.id, email, name, password };
}

export interface TestProgram {
  id: string;
  creatorId: string;
  title: string;
}

export async function createTestProgram(
  creatorId: string,
  overrides?: { title?: string; isPublished?: boolean },
): Promise<TestProgram> {
  const program = await prisma.program.create({
    data: {
      creatorId,
      title: overrides?.title ?? `Program ${randomUUID()}`,
      isPublished: overrides?.isPublished ?? false,
    },
  });
  return { id: program.id, creatorId: program.creatorId, title: program.title };
}

export interface TestSession {
  id: string;
  programId: string;
  creatorId: string;
  title: string;
  type: SessionType;
  order: number;
}

export async function createTestSession(
  programId: string,
  creatorId: string,
  overrides?: { title?: string; order?: number; type?: SessionType },
): Promise<TestSession> {
  const session = await prisma.session.create({
    data: {
      programId,
      creatorId,
      title: overrides?.title ?? `Session ${randomUUID()}`,
      order: overrides?.order ?? 1,
      type: overrides?.type ?? SessionType.AUDIO,
    },
  });
  return {
    id: session.id,
    programId: session.programId,
    creatorId: session.creatorId,
    title: session.title,
    type: session.type,
    order: session.order,
  };
}

export { prisma as testPrisma };
