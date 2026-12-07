import { OrdersService } from './orders.service.js';
import { NotFoundException } from '@nestjs/common';

function makePrisma() {
  return {
    order: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    orderNote: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
  } as any;
}

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: ReturnType<typeof makePrisma>;

  beforeEach(() => {
    prisma = makePrisma();
    service = new OrdersService(
      prisma as any,
      { emitStatusChanged: vi.fn(), emitOrderCreated: vi.fn() } as any,
      { enqueue: vi.fn() } as any,
    );
  });

  describe('addNote', () => {
    it('creates an order note for a tenant-scoped order', async () => {
      prisma.order.findFirst.mockResolvedValue({ id: 'o1', restaurantId: 'r1' });
      prisma.orderNote.create.mockResolvedValue({ id: 'n1', orderId: 'o1', content: 'Fire grill' });
      prisma.orderNote.findMany.mockResolvedValue([{ id: 'n1', content: 'Fire grill' }]);

      const res = await service.addNote('r1', 'o1', 'Fire grill');

      expect(prisma.order.findFirst).toHaveBeenCalledWith({
        where: { id: 'o1', restaurantId: 'r1' },
      });
      expect(prisma.orderNote.create).toHaveBeenCalledWith({
        data: { orderId: 'o1', content: 'Fire grill' },
      });
      expect(res.notes).toEqual([{ id: 'n1', content: 'Fire grill' }]);
    });

    it('throws NotFound when the order is not found in the tenant', async () => {
      prisma.order.findFirst.mockResolvedValue(null);

      await expect(service.addNote('r1', 'missing', 'Fire grill')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.orderNote.create).not.toHaveBeenCalled();
    });
  });
});
