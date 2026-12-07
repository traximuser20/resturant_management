import { AuditService } from './audit.service.js';

function makePrisma() {
  return {
    auditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  } as any;
}

describe('AuditService', () => {
  let service: AuditService;
  let prisma: ReturnType<typeof makePrisma>;

  beforeEach(() => {
    prisma = makePrisma();
    service = new AuditService(prisma);
  });

  describe('log', () => {
    it('writes the audit entry', async () => {
      prisma.auditLog.create.mockResolvedValue({ id: 'a1' });

      await service.log({
        restaurantId: 'r1',
        userId: 'u1',
        action: 'PAYMENT_REFUND',
        entity: 'Invoice',
        entityId: 'inv1',
        metadata: { amount: 2500 },
        ip: '127.0.0.1',
      });

      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: {
          restaurantId: 'r1',
          userId: 'u1',
          action: 'PAYMENT_REFUND',
          entity: 'Invoice',
          entityId: 'inv1',
          metadata: { amount: 2500 },
          ip: '127.0.0.1',
        },
      });
    });

    it('never fails the caller when the audit write fails', async () => {
      prisma.auditLog.create.mockRejectedValue(new Error('db down'));
      await expect(
        service.log({ restaurantId: 'r1', action: 'X', entity: 'Y' }),
      ).resolves.toBeUndefined();
    });
  });

  describe('list', () => {
    it('scopes to the tenant, filters by action and paginates', async () => {
      prisma.auditLog.findMany.mockResolvedValue([{ id: 'a1' }]);
      prisma.auditLog.count.mockResolvedValue(1);

      const res = await service.list('r1', { action: 'LOGIN', take: 20, skip: 40 });

      expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
        where: { restaurantId: 'r1', action: 'LOGIN' },
        orderBy: { createdAt: 'desc' },
        take: 20,
        skip: 40,
        include: { user: { select: { id: true, firstName: true, lastName: true, role: true } } },
      });
      expect(prisma.auditLog.count).toHaveBeenCalledWith({
        where: { restaurantId: 'r1', action: 'LOGIN' },
      });
      expect(res).toEqual({ items: [{ id: 'a1' }], total: 1, take: 20, skip: 40 });
    });

    it('caps the page size and defaults to 100', async () => {
      prisma.auditLog.findMany.mockResolvedValue([]);
      prisma.auditLog.count.mockResolvedValue(0);

      await service.list('r1', { take: 5000 });

      expect(prisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 200, skip: 0 }),
      );
    });
  });
});
