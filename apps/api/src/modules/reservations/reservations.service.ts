import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ReservationsService {
  constructor(private prisma: PrismaService) {}

  list(restaurantId: string) {
    return this.prisma.reservation.findMany({
      where: { restaurantId },
      orderBy: { startTime: 'asc' },
    });
  }

  create(restaurantId: string, data: any) {
    return this.prisma.reservation.create({ data: { ...data, restaurantId } });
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
