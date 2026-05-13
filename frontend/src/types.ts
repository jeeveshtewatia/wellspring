export interface Creator {
  id: string;
  email: string;
  name: string;
  createdAt?: string;
}

export interface Program {
  id: string;
  creatorId: string;
  title: string;
  description: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { sessions: number };
}

export interface Session {
  id: string;
  programId: string;
  creatorId: string;
  title: string;
  description: string | null;
  duration: number | null;
  instructorName: string | null;
  tags: string[];
  type: 'AUDIO' | 'VIDEO';
  videoUrl: string | null;
  mediaKey: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  creatorId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  payload: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ImportResult {
  batchId: string;
  totalRows: number;
  successRows: number;
  failedRows: number;
  errors: { row: number; errors: string[] }[];
}
