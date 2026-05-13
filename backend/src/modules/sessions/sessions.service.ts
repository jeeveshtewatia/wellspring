import { prisma } from '@/lib/prisma';
import { NotFoundError } from '@/shared/errors';
import { logAudit } from '@/shared/audit';
import type { AuthenticatedRequest } from '@/shared/context';
import { SessionType } from '@prisma/client';

/**
 * Guard: verify program belongs to creator.
 * Prevents relational tenant leakage.
 */
async function verifyProgramOwnership(programId: string, creatorId: string) {
  const program = await prisma.program.findFirst({
    where: { id: programId, creatorId },
  });
  if (!program) throw new NotFoundError('Program', programId);
  return program;
}

export async function listSessions(programId: string, creatorId: string) {
  await verifyProgramOwnership(programId, creatorId);
  return prisma.session.findMany({
    where: { programId, creatorId },
    orderBy: { order: 'asc' },
  });
}

export async function getSession(id: string, creatorId: string) {
  const session = await prisma.session.findFirst({ where: { id, creatorId } });
  if (!session) throw new NotFoundError('Session', id);
  return session;
}

export async function createSession(
  programId: string,
  creatorId: string,
  input: {
    title: string;
    description?: string;
    duration?: number;
    instructorName?: string;
    tags?: string[];
    type?: SessionType;
    videoUrl?: string;
  },
  req?: AuthenticatedRequest,
) {
  await verifyProgramOwnership(programId, creatorId);

  const maxOrder = await prisma.session.aggregate({
    where: { programId },
    _max: { order: true },
  });
  const nextOrder = (maxOrder._max.order ?? 0) + 1;

  const session = await prisma.session.create({
    data: {
      programId,
      creatorId,
      title: input.title,
      description: input.description ?? null,
      duration: input.duration ?? null,
      instructorName: input.instructorName ?? null,
      tags: input.tags ?? [],
      type: input.type ?? 'AUDIO',
      videoUrl: input.videoUrl ?? null,
      order: nextOrder,
    },
  });

  await logAudit(creatorId, 'CREATE', 'SESSION', session.id, { title: input.title, programId }, req);
  return session;
}

export async function updateSession(
  id: string,
  creatorId: string,
  input: {
    title?: string;
    description?: string;
    duration?: number;
    instructorName?: string;
    tags?: string[];
    type?: SessionType;
    videoUrl?: string;
    mediaKey?: string;
  },
  req?: AuthenticatedRequest,
) {
  const existing = await prisma.session.findFirst({ where: { id, creatorId } });
  if (!existing) throw new NotFoundError('Session', id);

  const updateData: Record<string, unknown> = {};
  if (input.title !== undefined) updateData['title'] = input.title;
  if (input.description !== undefined) updateData['description'] = input.description;
  if (input.duration !== undefined) updateData['duration'] = input.duration;
  if (input.instructorName !== undefined) updateData['instructorName'] = input.instructorName;
  if (input.tags !== undefined) updateData['tags'] = input.tags;
  if (input.type !== undefined) updateData['type'] = input.type;
  if (input.videoUrl !== undefined) updateData['videoUrl'] = input.videoUrl;
  if (input.mediaKey !== undefined) updateData['mediaKey'] = input.mediaKey;

  const session = await prisma.session.update({ where: { id }, data: updateData });
  await logAudit(creatorId, 'UPDATE', 'SESSION', session.id, updateData, req);
  return session;
}

export async function deleteSession(
  id: string,
  creatorId: string,
  req?: AuthenticatedRequest,
) {
  const existing = await prisma.session.findFirst({ where: { id, creatorId } });
  if (!existing) throw new NotFoundError('Session', id);

  await prisma.$transaction(async (tx) => {
    await tx.session.delete({ where: { id } });
    const remaining = await tx.session.findMany({
      where: { programId: existing.programId },
      orderBy: { order: 'asc' },
    });
    for (let i = 0; i < remaining.length; i++) {
      if (remaining[i]!.order !== i + 1) {
        await tx.session.update({
          where: { id: remaining[i]!.id },
          data: { order: i + 1 },
        });
      }
    }
  });

  await logAudit(creatorId, 'DELETE', 'SESSION', id, { title: existing.title, programId: existing.programId }, req);
  return { message: 'Session deleted' };
}

export async function reorderSessions(
  programId: string,
  creatorId: string,
  sessionIds: string[],
  req?: AuthenticatedRequest,
) {
  await verifyProgramOwnership(programId, creatorId);

  const sessions = await prisma.session.findMany({
    where: { programId, creatorId },
  });
  const existingIds = new Set(sessions.map((s) => s.id));
  for (const sid of sessionIds) {
    if (!existingIds.has(sid)) throw new NotFoundError('Session', sid);
  }

  await prisma.$transaction(async (tx) => {
    // 1. Temporarily negate orders to avoid unique constraint collisions
    // We only negate the sessions we are about to reorder to be safe
    for (const sid of sessionIds) {
      await tx.session.update({
        where: { id: sid },
        data: { order: { multiply: -1 } },
      });
    }

    // 2. Apply new orders
    for (let i = 0; i < sessionIds.length; i++) {
      await tx.session.update({
        where: { id: sessionIds[i] },
        data: { order: i + 1 },
      });
    }
  });

  await logAudit(creatorId, 'REORDER', 'SESSION', programId, { sessionIds }, req);
  return prisma.session.findMany({
    where: { programId, creatorId },
    orderBy: { order: 'asc' },
  });
}
