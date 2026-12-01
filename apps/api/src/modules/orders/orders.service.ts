import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async create(restaurantId: string, data: any) {
    const count = await this.prisma.order.count({ where: { restaurantId } });
    const order = await this.prisma.order.create({
      data: {
        restaurantId,
        orderNumber: count + 1,
        type: data.type || 'DINE_IN',
        tableId: data.tableId,
        customerId: data.customerId,
        waiterId: data.waiterId,
        notes: data.notes,
        status: 'PENDING',
      },
    });
    if (Array.isArray(data.items)) {
      for (const it of data.items) {
        const mi = await this.prisma.menuItem.findUnique({ where: { id: it.menuItemId } });
        await this.prisma.orderItem.create({
          data: {
            restaurantId,
            orderId: order.id,
            menuItemId: it.menuItemId,
            variantId: it.variantId,
            quantity: it.quantity || 1,
            unitPrice: mi?.price || 0,
            totalPrice: (mi?.price || 0) * (it.quantity || 1),
            modifiers: it.modifiers,
            notes: it.notes,
          },
        });
      }
    }
    return this.findOne(restaurantId, order.id);
  }

  list(restaurantId: string, status?: string) {
    return this.prisma.order.findMany({
      where: { restaurantId, ...(status ? { status: status as any } : {}) },
      include: { items: { include: { menuItem: true } }, table: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(restaurantId: string, id: string) {
    const o = await this.prisma.order.findFirst({ where: { id, restaurantId }, include: { items: { include: { menuItem: true } }, table: true, notes_list: true } });
    if (!o) throw new NotFoundException();
    return o;
  }

  async updateStatus(restaurantId: string, id: string, status: string) {
    await this.findOne(restaurantId, id);
    return this.prisma.order.update({ where: { id }, data: { status: status as any } });
  }

  async addItem(restaurantId: string, orderId: string, item: any) {
    await this.findOne(restaurantId, orderId);
    const mi = await this.prisma.menuItem.findUnique({ where: { id: item.menuItemId } });
    return this.prisma.orderItem.create({
      data: {
        restaurantId,
        orderId,
        menuItemId: item.menuItemId,
        variantId: item.variantId,
        quantity: item.quantity || 1,
        unitPrice: mi?.price || 0,
        totalPrice: (mi?.price || 0) * (item.quantity || 1),
        modifiers: item.modifiers,
        notes: item.notes,
      },
    });
  }

  async removeItem(restaurantId: string, orderId: string, itemId: string) {
    const o = await this.findOne(restaurantId, orderId);
    return this.prisma.orderItem.delete({ where: { id: itemId } });
  }
}
