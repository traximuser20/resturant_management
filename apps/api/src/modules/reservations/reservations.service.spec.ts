import { ConflictException, NotFoundException } from '@nestjs/common';
import { ReservationsService } from './reservations.service.js';

function makePrisma() {
  return {
    reservation: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    waitlistEntry: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    table: { findMany: vi.fn() },
  } as any;
}

describe('ReservationsService', () => {
  let service: ReservationsService;
  let prisma: ReturnType<typeof makePrisma>;
  let notifications: { enqueue: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = makePrisma();
    notifications = { enqueue: vi.fn().mockResolvedValue(undefined) };
    service = new ReservationsService(prisma, notifications as any);
  });

  describe('create', () => {
    it('rejects a reservation overlapping an active booking of the same table', async () => {
      prisma.reservation.findFirst.mockResolvedValue({ id: 'other' });

      await expect(
        service.create('r1', {
          customerName: 'Ada',
          partySize: 2,
          tableId: 't1',
          startTime: '2026-02-01T19:00:00Z',
          endTime: '2026-02-01T21:00:00Z',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(prisma.reservation.findFirst).toHaveBeenCalledWith({
        where: {
          restaurantId: 'r1',
          tableId: 't1',
          status: { in: ['PENDING', 'CONFIRMED', 'SEATED'] },
          startTime: { lt: new Date('2026-02-01T21:00:00Z') },
          endTime: { gt: new Date('2026-02-01T19:00:00Z') },
        },
      });
      expect(prisma.reservation.create).not.toHaveBeenCalled();
    });

    it('creates the reservation with parsed dates and emails the guest', async () => {
      prisma.reservation.findFirst.mockResolvedValue(null);
      prisma.reservation.create.mockImplementation(async ({ data }: any) => ({
        id: 'res1',
        ...data,
      }));

      await service.create('r1', {
        customerName: 'Ada',
        customerEmail: 'ada@example.com',
        partySize: 2,
        tableId: 't1',
        startTime: '2026-02-01T19:00:00Z',
        endTime: '2026-02-01T21:00:00Z',
      });

      expect(prisma.reservation.create).toHaveBeenCalledWith({
        data: {
          restaurantId: 'r1',
          customerName: 'Ada',
          customerEmail: 'ada@example.com',
          partySize: 2,
          tableId: 't1',
          startTime: new Date('2026-02-01T19:00:00Z'),
          endTime: new Date('2026-02-01T21:00:00Z'),
        },
      });
      expect(notifications.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          restaurantId: 'r1',
          to: 'ada@example.com',
          type: 'reservation-confirmed',
        }),
      );
    });
  });

  describe('availability', () => {
    it('returns hourly slots with booked and available table counts', async () => {
      prisma.table.findMany.mockResolvedValue([
        { id: 't2', seats: 4 },
        { id: 't3', seats: 6 },
      ]);
      prisma.reservation.findMany.mockResolvedValue([
        { startTime: new Date('2026-02-01T19:10:00Z'), endTime: new Date('2026-02-01T20:10:00Z') },
      ]);

      const res = await service.availability('r1', '2026-02-01', 4);

      expect(prisma.table.findMany).toHaveBeenCalledWith({
        where: { restaurantId: 'r1', isActive: true, seats: { gte: 4 } },
        select: { id: true, seats: true },
      });
      expect(prisma.reservation.findMany).toHaveBeenCalledWith({
        where: {
          restaurantId: 'r1',
          status: { in: ['PENDING', 'CONFIRMED', 'SEATED'] },
          startTime: { gte: new Date('2026-02-01T00:00:00Z') },
          endTime: { lte: new Date('2026-02-02T00:00:00Z') },
        },
        select: { startTime: true, endTime: true },
      });

      const at18 = res.slots.find((s) => s.time === '2026-02-01T18:00:00.000Z');
      const at19 = res.slots.find((s) => s.time === '2026-02-01T19:00:00.000Z');
      expect(at18).toMatchObject({ booked: 0, available: 2 });
      expect(at19).toMatchObject({ booked: 1, available: 1 });
      expect(res.slots.length).toBe(12);
    });
  });

  describe('update', () => {
    it('emails the guest only when moving into CONFIRMED', async () => {
      prisma.reservation.findFirst.mockResolvedValue({
        id: 'res1',
        status: 'PENDING',
        customerName: 'Ada',
        customerEmail: 'ada@example.com',
        partySize: 2,
        startTime: new Date('2026-02-01T19:00:00Z'),
      });
      prisma.reservation.update.mockResolvedValue({
        id: 'res1',
        status: 'CONFIRMED',
        customerEmail: 'ada@example.com',
      });

      await service.update('r1', 'res1', { status: 'CONFIRMED' });
      expect(notifications.enqueue).toHaveBeenCalledTimes(1);

      notifications.enqueue.mockClear();
      prisma.reservation.findFirst.mockResolvedValue({
        id: 'res1',
        status: 'CONFIRMED',
        customerEmail: 'ada@example.com',
      });
      prisma.reservation.update.mockResolvedValue({ id: 'res1', status: 'SEATED' });

      await service.update('r1', 'res1', { status: 'SEATED' });
      expect(notifications.enqueue).not.toHaveBeenCalled();
    });
  });

  describe('updateWaitlist', () => {
    it('throws NotFound outside the tenant', async () => {
      prisma.waitlistEntry.findFirst.mockResolvedValue(null);
      await expect(service.updateWaitlist('r1', 'w1', 'SEATED')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.waitlistEntry.update).not.toHaveBeenCalled();
    });

    it('updates the waitlist status for a tenant entry', async () => {
      prisma.waitlistEntry.findFirst.mockResolvedValue({ id: 'w1' });
      prisma.waitlistEntry.update.mockResolvedValue({ id: 'w1', status: 'SEATED' });

      const res = await service.updateWaitlist('r1', 'w1', 'SEATED');

      expect(prisma.waitlistEntry.findFirst).toHaveBeenCalledWith({
        where: { id: 'w1', restaurantId: 'r1' },
      });
      expect(prisma.waitlistEntry.update).toHaveBeenCalledWith({
        where: { id: 'w1' },
        data: { status: 'SEATED' },
      });
      expect(res.status).toBe('SEATED');
    });
  });
});
