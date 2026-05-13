import { getPresignedUploadUrl } from '@/lib/s3';
import { NotFoundError, ValidationError } from '@/shared/errors';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/shared/audit';
import type { AuthenticatedRequest } from '@/shared/context';

const ALLOWED_CONTENT_TYPES = [
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
  'video/mp4',
  'video/webm',
  'video/quicktime',
];

export async function requestPresignedUrl(
  creatorId: string,
  input: {
    programId: string;
    sessionId: string;
    filename: string;
    contentType: string;
  },
  req?: AuthenticatedRequest,
) {
  // Validate content type
  if (!ALLOWED_CONTENT_TYPES.includes(input.contentType)) {
    throw new ValidationError(
      `Invalid content type. Allowed: ${ALLOWED_CONTENT_TYPES.join(', ')}`,
    );
  }

  // Verify session belongs to this creator (tenant scoping)
  const session = await prisma.session.findFirst({
    where: { id: input.sessionId, creatorId },
  });
  if (!session) throw new NotFoundError('Session', input.sessionId);

  // Verify program belongs to this creator
  const program = await prisma.program.findFirst({
    where: { id: input.programId, creatorId },
  });
  if (!program) throw new NotFoundError('Program', input.programId);

  // Tenant-scoped S3 key
  const sanitizedFilename = input.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `creators/${creatorId}/programs/${input.programId}/sessions/${input.sessionId}/${sanitizedFilename}`;

  const uploadUrl = await getPresignedUploadUrl(key, input.contentType);

  // Update session with media key
  await prisma.session.update({
    where: { id: input.sessionId },
    data: { mediaKey: key },
  });

  await logAudit(
    creatorId,
    'UPDATE',
    'SESSION',
    input.sessionId,
    { mediaKey: key, filename: input.filename },
    req,
  );

  return { uploadUrl, key };
}
