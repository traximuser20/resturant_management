import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface AuditEntry {
  restaurantId: string;
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}

export interface AuditQuery {
  action?: string;
  take?: number;
  skip?: number;
}

const MAX_PAGE = 200;

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  /** Best-effort audit write: auditing must never break the request it records. */
  async log(entry: AuditEntry): Promise<void> {
    try {
      await this.prisma.auditLog.create({ data: entry as any });
    } catch {
      // intentionally swallowed; callers are business operations
    }
  }

  async list(restaurantId: string, query: AuditQuery = {}) {
    const take = Math.min(Math.max(query.take ?? 100, 1), MAX_PAGE);
    const skip = Math.max(query.skip ?? 0, 0);
    const where = { restaurantId, ...(query.action ? { action: query.action } : {}) };

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
        include: { user: { select: { id: true, firstName: true, lastName: true, role: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { items, total, take, skip };
  }
}
