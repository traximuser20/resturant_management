import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { ReservationStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

const ACTIVE_STATUSES: ReservationStatus[] = ['PENDING', 'CONFIRMED', 'SEATED'];
const OPEN_HOUR = 11;
const CLOSE_HOUR = 22;

@Injectable()
export class ReservationsService {
  constructor(
    private prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  list(restaurantId: string) {
    return this.prisma.reservation.findMany({
      where: { restaurantId },
      orderBy: { startTime: 'asc' },
    });
  }

  async create(restaurantId: string, data: any) {
    const startTime = new Date(data.startTime);
    const endTime = new Date(data.endTime);

    if (data.tableId) {
      const overlap = await this.prisma.reservation.findFirst({
        where: {
          restaurantId,
          tableId: data.tableId,
          status: { in: ACTIVE_STATUSES },
          startTime: { lt: endTime },
          endTime: { gt: startTime },
        },
      });
      if (overlap) {
        throw new ConflictException('That table is already booked for this time');
      }
    }

    const reservation = await this.prisma.reservation.create({
      data: { ...data, restaurantId, startTime, endTime },
    });
    if (reservation.customerEmail) {
      await this.notifications.enqueue({
        restaurantId,
        to: reservation.customerEmail,
        type: 'reservation-confirmed',
        title: `Reservation confirmed — ${reservation.customerName}`,
        body: `Party of ${reservation.partySize} at ${reservation.startTime.toISOString()}`,
        customerName: reservation.customerName,
      });
    }
    return reservation;
  }

  /**
   * Hourly availability for a calendar day. A slot is "booked" when any active
   * reservation overlaps it; capacity counts tables that can seat the party.
   */
  async availability(restaurantId: string, date: string, partySize?: number) {
    const dayStart = new Date(`${date.slice(0, 10)}T00:00:00.000Z`);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const [tables, reservations] = await Promise.all([
      this.prisma.table.findMany({
        where: {
          restaurantId,
          isActive: true,
          ...(partySize ? { seats: { gte: partySize } } : {}),
        },
        select: { id: true, seats: true },
      }),
      this.prisma.reservation.findMany({
        where: {
          restaurantId,
          status: { in: ACTIVE_STATUSES },
          startTime: { gte: dayStart },
          endTime: { lte: dayEnd },
        },
        select: { startTime: true, endTime: true },
      }),
    ]);

    const slots = [];
    for (let hour = OPEN_HOUR; hour <= CLOSE_HOUR; hour++) {
      const slotStart = new Date(dayStart.getTime() + hour * 60 * 60 * 1000);
      const slotEnd = new Date(slotStart.getTime() + 60 * 60 * 1000);
      const booked = reservations.filter(
        (r) => r.startTime < slotEnd && r.endTime > slotStart,
      ).length;
      slots.push({
        time: slotStart.toISOString(),
        booked,
        available: Math.max(0, tables.length - booked),
      });
    }
    return { date: date.slice(0, 10), partySize: partySize ?? null, slots };
  }

  async findOne(restaurantId: string, id: string) {
    const r = await this.prisma.reservation.findFirst({
      where: { id, restaurantId },
    });
    if (!r) throw new NotFoundException();
    return r;
  }

  async update(restaurantId: string, id: string, data: any) {
    const previous = await this.findOne(restaurantId, id);
    const updated = await this.prisma.reservation.update({
      where: { id },
      data: {
        ...data,
        ...(data.startTime ? { startTime: new Date(data.startTime) } : {}),
        ...(data.endTime ? { endTime: new Date(data.endTime) } : {}),
      },
    });
    const email = updated.customerEmail ?? previous.customerEmail;
    if (data.status === 'CONFIRMED' && previous.status !== 'CONFIRMED' && email) {
      await this.notifications.enqueue({
        restaurantId,
        to: email,
        type: 'reservation-confirmed',
        title: `Reservation confirmed — ${updated.customerName ?? previous.customerName}`,
        body: `Party of ${updated.partySize ?? previous.partySize} at ${(
          updated.startTime ?? previous.startTime
        ).toISOString()}`,
        customerName: updated.customerName ?? previous.customerName,
      });
    }
    return updated;
  }

  async remove(restaurantId: string, id: string) {
    await this.findOne(restaurantId, id);
    return this.prisma.reservation.delete({ where: { id } });
  }

  listWaitlist(restaurantId: string) {
    return this.prisma.waitlistEntry.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'asc' },
    });
  }
  addWaitlist(restaurantId: string, data: any) {
    return this.prisma.waitlistEntry.create({
      data: { ...data, restaurantId },
    });
  }

  async updateWaitlist(restaurantId: string, id: string, status: string) {
    const entry = await this.prisma.waitlistEntry.findFirst({
      where: { id, restaurantId },
    });
    if (!entry) throw new NotFoundException();
    return this.prisma.waitlistEntry.update({
      where: { id },
      data: { status },
    });
  }
}
