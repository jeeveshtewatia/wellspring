import { parse } from 'csv-parse/sync';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { NotFoundError, ValidationError } from '@/shared/errors';
import { logAudit } from '@/shared/audit';
import type { AuthenticatedRequest } from '@/shared/context';

interface RowError {
  row: number;
  errors: string[];
}

interface ImportResult {
  batchId: string;
  totalRows: number;
  successRows: number;
  failedRows: number;
  errors: RowError[];
}

/**
 * Process a CSV import of sessions into a program.
 *
 * CSV expected columns: title, description, duration, instructorName, tags
 * - title is required
 * - duration should be a positive integer (seconds)
 * - tags should be comma-separated within the field
 *
 * Idempotency: clientImportId is unique per creator at the DB level.
 * If the same clientImportId is sent again, we return the cached result.
 */
export async function importSessions(
  programId: string,
  creatorId: string,
  clientImportId: string,
  csvContent: string,
  req?: AuthenticatedRequest,
): Promise<ImportResult> {
  // Verify program belongs to this creator (relational tenant leakage protection)
  const program = await prisma.program.findFirst({
    where: { id: programId, creatorId },
  });
  if (!program) throw new NotFoundError('Program', programId);

  // Idempotency check: if this import already exists, return cached result
  const existing = await prisma.importBatch.findUnique({
    where: { creatorId_clientImportId: { creatorId, clientImportId } },
  });
  if (existing) {
    return {
      batchId: existing.id,
      totalRows: existing.totalRows,
      successRows: existing.successRows,
      failedRows: existing.failedRows,
      errors: (existing.results as unknown as RowError[]) ?? [],
    };
  }

  // Parse CSV
  let records: Record<string, string>[];
  try {
    records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
    }) as Record<string, string>[];
  } catch {
    throw new ValidationError('Invalid CSV format');
  }

  if (records.length === 0) {
    throw new ValidationError('CSV file is empty');
  }

  // Validate rows
  const errors: RowError[] = [];
  const validRows: Array<{
    title: string;
    description?: string;
    duration?: number;
    instructorName?: string;
    tags: string[];
    order: number;
  }> = [];

  // Get current max order
  const maxOrder = await prisma.session.aggregate({
    where: { programId },
    _max: { order: true },
  });
  let nextOrder = (maxOrder._max.order ?? 0) + 1;

  for (let i = 0; i < records.length; i++) {
    const row = records[i]!;
    const rowErrors: string[] = [];

    if (!row['title']?.trim()) {
      rowErrors.push('title is required');
    }

    let duration: number | undefined;
    if (row['duration']) {
      duration = parseInt(row['duration'], 10);
      if (isNaN(duration) || duration <= 0) {
        rowErrors.push('duration must be a positive integer');
      }
    }

    if (rowErrors.length > 0) {
      errors.push({ row: i + 1, errors: rowErrors });
    } else {
      validRows.push({
        title: row['title']!.trim(),
        description: row['description']?.trim() || undefined,
        duration,
        instructorName: row['instructorName']?.trim() || undefined,
        tags: row['tags'] ? row['tags'].split(',').map((t) => t.trim()).filter(Boolean) : [],
        order: nextOrder++,
      });
    }
  }

  // Create import batch and sessions in a transaction
  const batch = await prisma.$transaction(async (tx) => {
    // Create sessions for valid rows
    if (validRows.length > 0) {
      await tx.session.createMany({
        data: validRows.map((row) => ({
          programId,
          creatorId,
          title: row.title,
          description: row.description ?? null,
          duration: row.duration ?? null,
          instructorName: row.instructorName ?? null,
          tags: row.tags,
          order: row.order,
        })),
      });
    }

    // Create import batch record
    return tx.importBatch.create({
      data: {
        creatorId,
        clientImportId,
        programId,
        status: errors.length > 0 && validRows.length === 0 ? 'FAILED' : 'COMPLETED',
        totalRows: records.length,
        successRows: validRows.length,
        failedRows: errors.length,
        results: errors.length > 0 ? (errors as unknown as Prisma.InputJsonValue) : undefined,
      },
    });
  });

  await logAudit(
    creatorId,
    'IMPORT',
    'IMPORT_BATCH',
    batch.id,
    {
      programId,
      totalRows: records.length,
      successRows: validRows.length,
      failedRows: errors.length,
    },
    req,
  );

  return {
    batchId: batch.id,
    totalRows: records.length,
    successRows: validRows.length,
    failedRows: errors.length,
    errors,
  };
}

export async function getImportBatch(id: string, creatorId: string) {
  const batch = await prisma.importBatch.findFirst({
    where: { id, creatorId },
  });
  if (!batch) throw new NotFoundError('ImportBatch', id);
  return batch;
}
