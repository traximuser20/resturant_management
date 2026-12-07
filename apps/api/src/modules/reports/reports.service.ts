import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async salesSummary(restaurantId: string, from?: string, to?: string) {
    const where: any = { restaurantId };
    if (from || to)
      where.createdAt = {
        ...(from ? { gte: new Date(from) } : {}),
        ...(to ? { lte: new Date(to) } : {}),
      };
    const orders = await this.prisma.order.findMany({ where });
    const totalRevenue = orders.reduce((s, o) => s + (o.total || 0), 0);
    return {
      count: orders.length,
      totalRevenue,
      byStatus: orders.reduce((acc: any, o) => {
        acc[o.status] = (acc[o.status] || 0) + 1;
        return acc;
      }, {}),
    };
  }

  async topItems(restaurantId: string, limit = 10) {
    const items = await this.prisma.orderItem.groupBy({
      by: ['menuItemId'],
      where: { restaurantId },
      _sum: { quantity: true, totalPrice: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });
    const ids = items.map((i) => i.menuItemId);
    const menus = await this.prisma.menuItem.findMany({
      where: { id: { in: ids } },
    });
    return items.map((i) => ({
      ...i,
      menuItem: menus.find((m) => m.id === i.menuItemId),
    }));
  }

  async salesByHour(restaurantId: string) {
    const orders = await this.prisma.order.findMany({
      where: { restaurantId },
      select: { createdAt: true, total: true },
    });
    const byHour: Record<number, number> = {};
    for (const o of orders) {
      const h = new Date(o.createdAt).getUTCHours();
      byHour[h] = (byHour[h] || 0) + (o.total || 0);
    }
    return byHour;
  }
}
