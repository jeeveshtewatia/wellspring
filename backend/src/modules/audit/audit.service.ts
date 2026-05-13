import { prisma } from '@/lib/prisma';
import { paginate, buildPaginatedResponse } from '@/shared/pagination';

interface AuditFilter {
  startDate?: string;
  endDate?: string;
  action?: string;
}

export async function listAuditLogs(
  creatorId: string,
  page: number,
  limit: number,
  filters: AuditFilter,
) {
  const where: Record<string, unknown> = { creatorId };

  if (filters.action) {
    where['action'] = filters.action;
  }

  if (filters.startDate || filters.endDate) {
    const createdAt: Record<string, Date> = {};
    if (filters.startDate) createdAt['gte'] = new Date(filters.startDate);
    if (filters.endDate) createdAt['lte'] = new Date(filters.endDate);
    where['createdAt'] = createdAt;
  }

  const { skip, take } = paginate(page, limit);
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return buildPaginatedResponse(logs, total, page, limit);
}
