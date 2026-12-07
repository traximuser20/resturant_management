import { ConflictException, NotFoundException } from '@nestjs/common';
import { StaffService } from './staff.service.js';

function makePrisma() {
  return {
    shift: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    attendance: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    payrollRecord: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    order: { groupBy: vi.fn() },
    user: { findMany: vi.fn() },
  } as any;
}

describe('StaffService', () => {
  let service: StaffService;
  let prisma: ReturnType<typeof makePrisma>;

  beforeEach(() => {
    prisma = makePrisma();
    service = new StaffService(prisma);
  });

  describe('clockIn', () => {
    it('rejects a second clock-in while a shift is still open', async () => {
      prisma.attendance.findFirst.mockResolvedValue({ id: 'a1', clockOut: null });

      await expect(service.clockIn('r1', 'u1')).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.attendance.findFirst).toHaveBeenCalledWith({
        where: { restaurantId: 'r1', userId: 'u1', clockOut: null },
      });
      expect(prisma.attendance.create).not.toHaveBeenCalled();
    });

    it('creates a PRESENT attendance row when no shift is open', async () => {
      prisma.attendance.findFirst.mockResolvedValue(null);
      prisma.attendance.create.mockResolvedValue({ id: 'a1' });

      await service.clockIn('r1', 'u1', 's1');

      expect(prisma.attendance.create).toHaveBeenCalledWith({
        data: {
          restaurantId: 'r1',
          userId: 'u1',
          shiftId: 's1',
          clockIn: expect.any(Date),
          status: 'PRESENT',
        },
      });
    });
  });

  describe('clockOut', () => {
    it('throws NotFound for an attendance row outside the tenant', async () => {
      prisma.attendance.findFirst.mockResolvedValue(null);
      await expect(service.clockOut('r1', 'a1')).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.attendance.update).not.toHaveBeenCalled();
    });
  });

  describe('metrics', () => {
    it('combines order revenue and attendance hours per active user', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'u1', firstName: 'Ada', lastName: 'Lovelace', role: 'WAITER' },
        { id: 'u2', firstName: 'Bo', lastName: 'Chen', role: 'CHEF' },
      ]);
      prisma.order.groupBy.mockResolvedValue([
        { waiterId: 'u1', _count: { _all: 2 }, _sum: { total: 3000 } },
      ]);
      const start = new Date('2026-02-01T09:00:00Z');
      prisma.attendance.findMany.mockResolvedValue([
        { userId: 'u1', clockIn: start, clockOut: new Date('2026-02-01T10:30:00Z') },
      ]);

      const rows = await service.metrics('r1');

      expect(prisma.order.groupBy).toHaveBeenCalledWith({
        by: ['waiterId'],
        where: { restaurantId: 'r1', waiterId: { not: null } },
        _count: { _all: true },
        _sum: { total: true },
      });
      const ada = rows.find((r) => r.userId === 'u1');
      expect(ada).toMatchObject({
        name: 'Ada Lovelace',
        role: 'WAITER',
        orders: 2,
        revenue: 3000,
        avgOrder: 1500,
        hoursWorked: 1.5,
      });
      const bo = rows.find((r) => r.userId === 'u2');
      expect(bo).toMatchObject({ orders: 0, revenue: 0, avgOrder: 0, hoursWorked: 0 });
      expect(rows[0].userId).toBe('u1');
    });

    it('applies the date range to orders and attendance', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      prisma.order.groupBy.mockResolvedValue([]);
      prisma.attendance.findMany.mockResolvedValue([]);

      await service.metrics('r1', '2026-01-01', '2026-01-31');

      expect(prisma.order.groupBy).toHaveBeenCalledWith({
        by: ['waiterId'],
        where: {
          restaurantId: 'r1',
          waiterId: { not: null },
          createdAt: { gte: new Date('2026-01-01'), lte: new Date('2026-01-31') },
        },
        _count: { _all: true },
        _sum: { total: true },
      });
      expect(prisma.attendance.findMany).toHaveBeenCalledWith({
        where: {
          restaurantId: 'r1',
          clockIn: { gte: new Date('2026-01-01'), lte: new Date('2026-01-31') },
        },
        select: { userId: true, clockIn: true, clockOut: true },
      });
    });
  });

  describe('createPayroll', () => {
    it('computes total pay from hours and hourly rate', async () => {
      prisma.payrollRecord.create.mockResolvedValue({ id: 'p1' });

      await service.createPayroll('r1', {
        userId: 'u1',
        periodStart: '2026-01-01',
        periodEnd: '2026-01-31',
        hoursWorked: 12.5,
        hourlyRate: 2000,
      });

      expect(prisma.payrollRecord.create).toHaveBeenCalledWith({
        data: {
          restaurantId: 'r1',
          userId: 'u1',
          periodStart: new Date('2026-01-01'),
          periodEnd: new Date('2026-01-31'),
          hoursWorked: 12.5,
          hourlyRate: 2000,
          totalPay: 25000,
        },
      });
    });
  });
});
