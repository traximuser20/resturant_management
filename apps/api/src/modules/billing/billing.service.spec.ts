import { BillingService } from './billing.service.js';
import { NotFoundException } from '@nestjs/common';
import Stripe from 'stripe';

// Same construction shape the DI provider will use; spies mock the network calls.
function makeStripe() {
  return new Stripe('sk_test_placeholder', { apiVersion: '2024-06-20' });
}

function makePrisma() {
  return {
    invoice: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    restaurant: { findFirst: vi.fn() },
    payment: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      findUnique: vi.fn(),
    },
  } as any;
}

describe('BillingService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let stripe: Stripe;
  let service: BillingService;

  beforeEach(() => {
    prisma = makePrisma();
    stripe = makeStripe();
    service = new BillingService(prisma as any, stripe as any);
  });

  describe('createPaymentIntent', () => {
    it('throws NotFound when the invoice does not exist', async () => {
      prisma.invoice.findFirst.mockResolvedValue(null);
      vi.spyOn(stripe.paymentIntents, 'create').mockResolvedValue({} as any);
      await expect(service.createPaymentIntent('r1', 'nope')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
    });

    it('creates a PaymentIntent for the invoice total and returns the clientSecret', async () => {
      prisma.invoice.findFirst.mockResolvedValue({
        id: 'inv1',
        restaurantId: 'r1',
        orderId: 'o1',
        total: 2500,
        status: 'UNPAID',
      });
      prisma.restaurant.findFirst.mockResolvedValue({ id: 'r1', currency: 'USD' });
      vi.spyOn(stripe.paymentIntents, 'create').mockResolvedValue({
        id: 'pi_123',
        client_secret: 'pi_123_secret_xyz',
        amount: 2500,
        metadata: { restaurantId: 'r1', invoiceId: 'inv1' },
      } as any);

      const res = await service.createPaymentIntent('r1', 'inv1');

      expect(stripe.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 2500,
          currency: 'USD',
          metadata: expect.objectContaining({ restaurantId: 'r1', invoiceId: 'inv1' }),
        }),
      );
      expect(res).toEqual({ clientSecret: 'pi_123_secret_xyz', paymentIntentId: 'pi_123' });
    });
  });

  describe('handleWebhook', () => {
    it('returns received for unhandled event types', async () => {
      const res = await service.handleWebhook({
        type: 'some.other.event',
        data: { object: {} },
      } as any);
      expect(res).toEqual({ received: true });
    });

    it('marks the invoice PAID and records a COMPLETED payment on payment_intent.succeeded', async () => {
      vi.spyOn(stripe.paymentIntents, 'retrieve').mockResolvedValue({
        id: 'pi_123',
        amount_received: 2500,
        metadata: { restaurantId: 'r1', invoiceId: 'inv1' },
      } as any);
      prisma.invoice.findFirst.mockResolvedValue({
        id: 'inv1',
        restaurantId: 'r1',
        orderId: 'o1',
        total: 2500,
        status: 'UNPAID',
      });
      prisma.payment.findFirst.mockResolvedValue(null);
      prisma.invoice.update.mockResolvedValue({ id: 'inv1', status: 'PAID' });
      prisma.payment.create.mockResolvedValue({ id: 'pay1', status: 'COMPLETED' });

      const res = await service.handleWebhook({
        type: 'payment_intent.succeeded',
        data: { object: { id: 'pi_123', metadata: { restaurantId: 'r1', invoiceId: 'inv1' } } },
      } as any);

      expect(stripe.paymentIntents.retrieve).toHaveBeenCalledWith('pi_123');
      expect(prisma.invoice.update).toHaveBeenCalledWith({
        where: { id: 'inv1' },
        data: expect.objectContaining({ status: 'PAID' }),
      });
      expect(prisma.payment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            invoiceId: 'inv1',
            method: 'CARD',
            status: 'COMPLETED',
          }),
        }),
      );
      expect(res).toEqual({ received: true });
    });

    it('marks the related payment FAILED on payment_intent.payment_failed', async () => {
      prisma.payment.findFirst.mockResolvedValue({
        id: 'pay1',
        invoiceId: 'inv1',
        stripePaymentIntentId: 'pi_123',
        status: 'COMPLETED',
      });
      prisma.payment.findMany.mockResolvedValue([
        { id: 'pay1', invoiceId: 'inv1', stripePaymentIntentId: 'pi_123', status: 'COMPLETED' },
      ]);

      const res = await service.handleWebhook({
        type: 'payment_intent.payment_failed',
        data: { object: { id: 'pi_123', metadata: { restaurantId: 'r1', invoiceId: 'inv1' } } },
      } as any);

      expect(prisma.payment.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'pay1' },
          data: expect.objectContaining({ status: 'FAILED' }),
        }),
      );
      expect(res).toEqual({ received: true });
    });
  });

  describe('refundPayment', () => {
    it('throws NotFound when the invoice does not exist', async () => {
      prisma.invoice.findFirst.mockResolvedValue(null);
      vi.spyOn(stripe.refunds, 'create').mockResolvedValue({ id: 're_1' } as any);
      await expect(service.refundPayment('r1', 'nope')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(stripe.refunds.create).not.toHaveBeenCalled();
    });

    it('creates a refund against the invoice payment and marks it REFUNDED', async () => {
      prisma.invoice.findFirst.mockResolvedValue({
        id: 'inv1',
        restaurantId: 'r1',
        orderId: 'o1',
        total: 2500,
        status: 'PAID',
      });
      prisma.payment.findMany.mockResolvedValue([
        { id: 'pay1', invoiceId: 'inv1', stripePaymentIntentId: 'pi_123', amount: 2500, status: 'COMPLETED' },
      ]);
      vi.spyOn(stripe.refunds, 'create').mockResolvedValue({ id: 're_1' } as any);
      prisma.payment.update.mockResolvedValue({ id: 'pay1', status: 'REFUNDED' });

      const res = await service.refundPayment('r1', 'inv1');

      expect(stripe.refunds.create).toHaveBeenCalledWith(
        expect.objectContaining({ payment_intent: 'pi_123', amount: 2500 }),
      );
      expect(prisma.payment.update).toHaveBeenCalledWith({
        where: { id: 'pay1' },
        data: { status: 'REFUNDED' },
      });
      expect(res).toEqual({ refundId: 're_1' });
    });
  });
});
