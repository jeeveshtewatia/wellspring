import { prisma } from '@/lib/prisma';
import { NotFoundError } from '@/shared/errors';
import { logAudit } from '@/shared/audit';
import { paginate, buildPaginatedResponse } from '@/shared/pagination';
import type { AuthenticatedRequest } from '@/shared/context';

export async function listPrograms(
  creatorId: string,
  page: number,
  limit: number,
) {
  const { skip, take } = paginate(page, limit);
  const [programs, total] = await Promise.all([
    prisma.program.findMany({
      where: { creatorId },
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { sessions: true } } },
    }),
    prisma.program.count({ where: { creatorId } }),
  ]);
  return buildPaginatedResponse(programs, total, page, limit);
}

export async function getProgram(id: string, creatorId: string) {
  const program = await prisma.program.findFirst({
    where: { id, creatorId },
    include: { _count: { select: { sessions: true } } },
  });
  if (!program) throw new NotFoundError('Program', id);
  return program;
}

export async function createProgram(
  creatorId: string,
  input: { title: string; description?: string },
  req?: AuthenticatedRequest,
) {
  const program = await prisma.program.create({
    data: {
      creatorId,
      title: input.title,
      description: input.description ?? null,
    },
  });
  await logAudit(creatorId, 'CREATE', 'PROGRAM', program.id, { title: input.title }, req);
  return program;
}

export async function updateProgram(
  id: string,
  creatorId: string,
  input: { title?: string; description?: string; isPublished?: boolean },
  req?: AuthenticatedRequest,
) {
  const existing = await prisma.program.findFirst({ where: { id, creatorId } });
  if (!existing) throw new NotFoundError('Program', id);

  const program = await prisma.program.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
    },
  });
  await logAudit(creatorId, 'UPDATE', 'PROGRAM', program.id, input as Record<string, unknown>, req);
  return program;
}

export async function deleteProgram(
  id: string,
  creatorId: string,
  req?: AuthenticatedRequest,
) {
  const existing = await prisma.program.findFirst({ where: { id, creatorId } });
  if (!existing) throw new NotFoundError('Program', id);

  await prisma.program.delete({ where: { id } });
  await logAudit(creatorId, 'DELETE', 'PROGRAM', id, { title: existing.title }, req);
  return { message: 'Program deleted' };
}
