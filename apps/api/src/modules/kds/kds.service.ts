import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class KdsService {
  constructor(private prisma: PrismaService) {}

  listStations(restaurantId: string) {
    return this.prisma.kitchenStation.findMany({ where: { restaurantId } });
  }
  createStation(restaurantId: string, data: any) {
    return this.prisma.kitchenStation.create({
      data: { ...data, restaurantId },
    });
  }

  listTickets(restaurantId: string, stationId?: string, status?: string) {
    return this.prisma.ticket.findMany({
      where: {
        restaurantId,
        ...(stationId ? { stationId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        items: { include: { orderItem: { include: { menuItem: true } } } },
        order: true,
        station: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createTicket(restaurantId: string, data: any) {
    return this.prisma.ticket.create({ data: { ...data, restaurantId } });
  }

  async updateStatus(restaurantId: string, id: string, status: string) {
    const t = await this.prisma.ticket.findFirst({
      where: { id, restaurantId },
    });
    if (!t) throw new NotFoundException();
    const data: any = { status };
    if (status === 'IN_PROGRESS' && !t.startedAt) data.startedAt = new Date();
    if (status === 'DONE' || status === 'BUMPED') {
      data.completedAt = new Date();
      if (t.startedAt)
        data.prepTimeSec = Math.round(
          (Date.now() - t.startedAt.getTime()) / 1000,
        );
    }
    return this.prisma.ticket.update({ where: { id }, data });
  }
}
