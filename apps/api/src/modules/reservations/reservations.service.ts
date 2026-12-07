import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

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
    const reservation = await this.prisma.reservation.create({
      data: { ...data, restaurantId },
    });
    // Notify the guest that their reservation was accepted.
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

  async findOne(restaurantId: string, id: string) {
    const r = await this.prisma.reservation.findFirst({
      where: { id, restaurantId },
    });
    if (!r) throw new NotFoundException();
    return r;
  }

  async update(restaurantId: string, id: string, data: any) {
    await this.findOne(restaurantId, id);
    return this.prisma.reservation.update({ where: { id }, data });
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
}
