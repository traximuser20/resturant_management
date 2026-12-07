import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import Stripe from 'stripe';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../common/audit/audit.service.js';

@Injectable()
export class BillingService {
  constructor(
    private prisma: PrismaService,
    private readonly stripe: Stripe,
    @Optional() private readonly audit?: AuditService,
  ) {}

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
    const paid = inv.payments.reduce((s: number, p: any) => s + p.amount, 0) + data.amount;
    if (paid >= inv.total) {
      await this.prisma.invoice.update({
        where: { id: invoiceId },
        data: { status: 'PAID', paidAt: new Date() },
      });
    }
    return payment;
  }

  async createPaymentIntent(restaurantId: string, invoiceId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, restaurantId },
    });
    if (!invoice) throw new NotFoundException();
    const restaurant = await this.prisma.restaurant.findFirst({
      where: { id: restaurantId },
    });
    const currency = restaurant?.currency ?? 'USD';
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: invoice.total,
      currency,
      metadata: {
        restaurantId,
        invoiceId,
        ...(invoice.orderId ? { orderId: invoice.orderId } : {}),
      },
    });
    return { clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id };
  }

  async handleWebhook(event: Stripe.Event) {
    switch (event.type) {
      case 'payment_intent.succeeded':
        return this.onPaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
      case 'payment_intent.payment_failed':
        return this.onPaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
      default:
        return { received: true };
    }
  }

  private async onPaymentIntentSucceeded(pi: Stripe.PaymentIntent) {
    const retrieved = await this.stripe.paymentIntents.retrieve(pi.id);
    const metadata = (retrieved.metadata ?? (pi.metadata ?? {})) as Record<string, string>;
    const invoiceId = metadata.invoiceId;
    if (!invoiceId) return { received: true };
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, restaurantId: metadata.restaurantId ?? '' },
    });
    if (!invoice) return { received: true };
    await this.prisma.invoice.update({
      where: { id: invoice.id },
      data: { status: 'PAID', paidAt: new Date() },
    });
    const existing = await this.prisma.payment.findFirst({
      where: { invoiceId: invoice.id, stripePaymentIntentId: retrieved.id },
    });
    if (!existing) {
      await this.prisma.payment.create({
        data: {
          restaurantId: invoice.restaurantId,
          invoiceId: invoice.id,
          method: 'CARD',
          status: 'COMPLETED',
          amount: retrieved.amount_received ?? invoice.total,
          stripePaymentIntentId: retrieved.id,
        },
      });
    }
    return { received: true };
  }

  private async onPaymentIntentFailed(pi: Stripe.PaymentIntent) {
    const metadata = (pi.metadata ?? {}) as Record<string, string>;
    const invoiceId = metadata.invoiceId;
    if (!invoiceId) return { received: true };
    const payments = await this.prisma.payment.findMany({
      where: { invoiceId, status: { in: ['COMPLETED', 'PENDING'] } },
    });
    for (const p of payments) {
      if (p.stripePaymentIntentId === pi.id) {
        await this.prisma.payment.update({
          where: { id: p.id },
          data: { status: 'FAILED' },
        });
      }
    }
    return { received: true };
  }

  async refundPayment(restaurantId: string, invoiceId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, restaurantId },
    });
    if (!invoice) throw new NotFoundException();
    const payments = await this.prisma.payment.findMany({
      where: { invoiceId: invoice.id, status: { in: ['COMPLETED', 'PENDING'] } },
    });
    const payment = payments?.[0];
    if (!payment?.stripePaymentIntentId) return { refundId: null };
    const refund = await this.stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      amount: payment.amount,
    });
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'REFUNDED' },
    });
    await this.audit?.log({
      restaurantId,
      action: 'PAYMENT_REFUND',
      entity: 'Invoice',
      entityId: invoice.id,
      metadata: {
        refundId: refund.id,
        paymentId: payment.id,
        amount: payment.amount,
      },
    });
    return { refundId: refund.id };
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
    if (c.expiresAt && c.expiresAt < new Date()) throw new NotFoundException('Expired');
    if (c.maxUses && c.usedCount >= c.maxUses) throw new NotFoundException('Used up');
    return c;
  }
}
