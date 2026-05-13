import { prisma } from '@/lib/prisma';
import type { AuthenticatedRequest } from '@/shared/context';
import type { Prisma } from '@prisma/client';

type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'IMPORT' | 'REORDER';
type ResourceType = 'PROGRAM' | 'SESSION' | 'IMPORT_BATCH';

/**
 * Log an audit entry for a write operation.
 * Called explicitly in every service write method — no magic.
 */
export async function logAudit(
  creatorId: string,
  action: AuditAction,
  resourceType: ResourceType,
  resourceId: string,
  payload?: Record<string, unknown>,
  req?: AuthenticatedRequest,
): Promise<void> {
  const data: Prisma.AuditLogUncheckedCreateInput = {
    creatorId,
    action,
    resourceType,
    resourceId,
    ipAddress: req?.ip ?? null,
    userAgent: req?.get('user-agent') ?? null,
    requestId: req?.requestId ?? null,
  };
  if (payload !== undefined) {
    data.payload = payload as Prisma.InputJsonValue;
  }
  await prisma.auditLog.create({ data });
}
