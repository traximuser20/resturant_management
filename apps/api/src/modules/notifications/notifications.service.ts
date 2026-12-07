import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  list(restaurantId: string, userId?: string) {
    return this.prisma.notification.findMany({
      where: { restaurantId, ...(userId ? { userId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(restaurantId: string, data: any) {
    return this.prisma.notification.create({ data: { ...data, restaurantId } });
  }

  async markRead(restaurantId: string, id: string) {
    const n = await this.prisma.notification.findFirst({
      where: { id, restaurantId },
    });
    if (!n) return null;
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }
}
