import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrdersGateway } from './orders.gateway.js';
import { NotificationsService } from '../notifications/notifications.service.js';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private gateway: OrdersGateway,
    private readonly notifications: NotificationsService,
  ) {}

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
        const mi = await this.prisma.menuItem.findUnique({
          where: { id: it.menuItemId },
        });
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
        // deduct stock via recipe
        const recipes = await this.prisma.recipe.findMany({
          where: { menuItemId: it.menuItemId },
        });
        for (const r of recipes) {
          const ing = await this.prisma.ingredient.findUnique({
            where: { id: r.ingredientId },
          });
          if (ing) {
            await this.prisma.stockMovement.create({
              data: {
                restaurantId,
                ingredientId: r.ingredientId,
                type: 'OUT',
                quantity: r.quantity * (it.quantity || 1),
                reason: `Order ${order.id}`,
              },
            });
            await this.prisma.ingredient.update({
              where: { id: r.ingredientId },
              data: {
                currentStock:
                  ing.currentStock - r.quantity * (it.quantity || 1),
              },
            });
          }
        }
      }
    }
    // create KDS tickets grouped by station
    const orderWithItems = await this.prisma.order.findUnique({
      where: { id: order.id },
      include: { items: { include: { menuItem: true } } },
    });
    const byStation: Record<string, any[]> = {};
    for (const it of orderWithItems?.items || []) {
      const code = it.menuItem?.station || 'grill';
      byStation[code] = byStation[code] || [];
      byStation[code].push(it);
    }
    for (const [code, its] of Object.entries(byStation)) {
      const station = await this.prisma.kitchenStation.findUnique({
        where: { restaurantId_code: { restaurantId, code } },
      });
      if (station) {
        const ticket = await this.prisma.ticket.create({
          data: {
            restaurantId,
            orderId: order.id,
            stationId: station.id,
            status: 'NEW',
          },
        });
        for (const it of its) {
          await this.prisma.ticketItem.create({
            data: {
              ticketId: ticket.id,
              orderItemId: it.id,
              quantity: it.quantity,
            },
          });
        }
      }
    }
    const result = await this.findOne(restaurantId, order.id);
    this.gateway.emitOrderCreated(restaurantId, result);
    return result;
  }

  async list(restaurantId: string, status?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { restaurantId, ...(status ? { status: status as any } : {}) },
        include: { items: { include: { menuItem: true } }, table: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({
        where: { restaurantId, ...(status ? { status: status as any } : {}) },
      }),
    ]);
    return { data, total, page, limit };
  }

  async findOne(restaurantId: string, id: string) {
    const o = await this.prisma.order.findFirst({
      where: { id, restaurantId },
      include: {
        items: { include: { menuItem: true } },
        table: true,
        notes_list: true,
      },
    });
    if (!o) throw new NotFoundException();
    return o;
  }

  async updateStatus(restaurantId: string, id: string, status: string) {
    const order = await this.findOne(restaurantId, id);
    const updated = await this.prisma.order.update({
      where: { id },
      data: { status: status as any },
    });
    this.gateway.emitStatusChanged(restaurantId, updated);

    // Notify the order customer (guest) that the order status changed.
    const customer = updated.customerId
      ? await this.prisma.customer.findUnique({ where: { id: updated.customerId } })
      : null;
    if (customer?.email) {
      await this.notifications.enqueue({
        restaurantId,
        to: customer.email,
        type: 'order-status',
        title: `Order #${updated.orderNumber} is now ${updated.status}`,
        body: `Order #${updated.orderNumber} status is now ${updated.status}.`,
      });
    }
    if (status === 'PAID') {
      const existing = await this.prisma.invoice.findUnique({
        where: { orderId: id },
      });
      if (!existing) {
        const items = order.items || [];
        const subtotal = items.reduce(
          (s: number, i: any) => s + (i.totalPrice || 0),
          0,
        );
        const tax = Math.round(subtotal * 0.1);
        const invoice = await this.prisma.invoice.create({
          data: {
            restaurantId,
            orderId: id,
            invoiceNumber: `INV-${Date.now()}`,
            subtotal,
            tax,
            total: subtotal + tax,
            status: 'PAID',
            paidAt: new Date(),
          },
        });
        for (const it of items) {
          await this.prisma.invoiceItem.create({
            data: {
              invoiceId: invoice.id,
              menuItemId: it.menuItemId,
              description: it.menuItem?.name || 'Item',
              quantity: it.quantity,
              unitPrice: it.unitPrice,
              total: it.totalPrice,
            },
          });
        }
      }
    }
    return updated;
  }

  async addItem(restaurantId: string, orderId: string, item: any) {
    await this.findOne(restaurantId, orderId);
    const mi = await this.prisma.menuItem.findUnique({
      where: { id: item.menuItemId },
    });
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

  async addNote(restaurantId: string, orderId: string, content: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurantId },
    });
    if (!order) throw new NotFoundException();
    const note = await this.prisma.orderNote.create({
      data: { orderId, content },
    });
    const notes = await this.prisma.orderNote.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
    return { orderId, notes };
  }

  async removeItem(restaurantId: string, orderId: string, itemId: string) {
    const o = await this.findOne(restaurantId, orderId);
    return this.prisma.orderItem.delete({ where: { id: itemId } });
  }
}
