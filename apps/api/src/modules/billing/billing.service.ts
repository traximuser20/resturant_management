import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class BillingService {
  constructor(private prisma: PrismaService) {}

  async createInvoice(restaurantId: string, data: any) {
    const order = data.orderId
      ? await this.prisma.order.findFirst({
          where: { id: data.orderId, restaurantId },
        })
      : null;
    const invoice = await this.prisma.invoice.create({
      data: {
        restaurantId,
        orderId: data.orderId,
        invoiceNumber: `INV-${Date.now()}`,
        subtotal: data.subtotal || 0,
        tax: data.tax || 0,
        discount: data.discount || 0,
        tip: data.tip || 0,
        total: data.total || 0,
        status: 'UNPAID',
      },
    });
    if (Array.isArray(data.items)) {
      for (const it of data.items) {
        await this.prisma.invoiceItem.create({
          data: { invoiceId: invoice.id, ...it },
        });
      }
    }
    return this.prisma.invoice.findUnique({
      where: { id: invoice.id },
      include: { items: true, payments: true },
    });
  }

  listInvoices(restaurantId: string) {
    return this.prisma.invoice.findMany({
      where: { restaurantId },
      include: { items: true, payments: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(restaurantId: string, id: string) {
    const inv = await this.prisma.invoice.findFirst({
      where: { id, restaurantId },
      include: { items: true, payments: true },
    });
    if (!inv) throw new NotFoundException();
    return inv;
  }

  async addPayment(restaurantId: string, invoiceId: string, data: any) {
    const inv = await this.findOne(restaurantId, invoiceId);
    const payment = await this.prisma.payment.create({
      data: {
        restaurantId,
        invoiceId,
        method: data.method,
        amount: data.amount,
        status: 'COMPLETED',
      },
    });
    const paid = inv.payments.reduce((s, p) => s + p.amount, 0) + data.amount;
    if (paid >= inv.total) {
      await this.prisma.invoice.update({
        where: { id: invoiceId },
        data: { status: 'PAID', paidAt: new Date() },
      });
    }
    return payment;
  }

  listDiscounts(restaurantId: string) {
    return this.prisma.discount.findMany({ where: { restaurantId } });
  }
  createDiscount(restaurantId: string, data: any) {
    return this.prisma.discount.create({ data: { ...data, restaurantId } });
  }

  listCoupons(restaurantId: string) {
    return this.prisma.coupon.findMany({ where: { restaurantId } });
  }
  createCoupon(restaurantId: string, data: any) {
    return this.prisma.coupon.create({ data: { ...data, restaurantId } });
  }

  async validateCoupon(restaurantId: string, code: string) {
    const c = await this.prisma.coupon.findFirst({
      where: { restaurantId, code, isActive: true },
    });
    if (!c) throw new NotFoundException('Invalid coupon');
    if (c.expiresAt && c.expiresAt < new Date())
      throw new NotFoundException('Expired');
    if (c.maxUses && c.usedCount >= c.maxUses)
      throw new NotFoundException('Used up');
    return c;
  }
}
