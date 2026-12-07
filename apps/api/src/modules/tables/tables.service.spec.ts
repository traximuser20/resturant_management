import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { TablesService } from './tables.service.js';
import QRCode from 'qrcode';

vi.mock('qrcode', () => ({
  default: { toDataURL: vi.fn() },
}));

const mockedToDataUrl = vi.mocked(QRCode.toDataURL);

function makePrisma() {
  return {
    table: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    tableMerge: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    category: { findMany: vi.fn() },
    menuItem: { count: vi.fn() },
  } as any;
}

describe('TablesService', () => {
  let service: TablesService;
  let prisma: ReturnType<typeof makePrisma>;
  let orders: { create: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = makePrisma();
    orders = { create: vi.fn().mockResolvedValue({ id: 'order-1' }) };
    mockedToDataUrl.mockReset();
    mockedToDataUrl.mockResolvedValue('data:image/png;base64,qr');
    service = new TablesService(prisma, orders as any);
  });

  describe('merge', () => {
    it('rejects merging a table with itself', async () => {
      await expect(service.merge('r1', 't1', 't1')).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.tableMerge.create).not.toHaveBeenCalled();
    });

    it('rejects a duplicate active merge in either direction', async () => {
      prisma.table.findFirst.mockResolvedValue({ id: 't1' });
      prisma.tableMerge.findFirst.mockResolvedValue({ id: 'm1' });

      await expect(service.merge('r1', 't1', 't2')).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.tableMerge.findFirst).toHaveBeenCalledWith({
        where: {
          restaurantId: 'r1',
          splitAt: null,
          OR: [
            { tableAId: 't1', tableBId: 't2' },
            { tableAId: 't2', tableBId: 't1' },
          ],
        },
      });
      expect(prisma.tableMerge.create).not.toHaveBeenCalled();
    });

    it('creates a merge for two tables in the same restaurant', async () => {
      prisma.table.findFirst.mockResolvedValue({ id: 't1' });
      prisma.tableMerge.findFirst.mockResolvedValue(null);
      prisma.tableMerge.create.mockResolvedValue({ id: 'm1' });

      const res = await service.merge('r1', 't1', 't2');

      expect(prisma.tableMerge.create).toHaveBeenCalledWith({
        data: { restaurantId: 'r1', tableAId: 't1', tableBId: 't2' },
      });
      expect(res).toEqual({ id: 'm1' });
    });
  });

  describe('split', () => {
    it('marks an active merge as split', async () => {
      prisma.tableMerge.findFirst.mockResolvedValue({ id: 'm1', restaurantId: 'r1', splitAt: null });
      prisma.tableMerge.update.mockResolvedValue({ id: 'm1', splitAt: new Date() });

      await service.split('r1', 'm1');

      expect(prisma.tableMerge.findFirst).toHaveBeenCalledWith({
        where: { id: 'm1', restaurantId: 'r1', splitAt: null },
      });
      expect(prisma.tableMerge.update).toHaveBeenCalledWith({
        where: { id: 'm1' },
        data: { splitAt: expect.any(Date) },
      });
    });

    it('throws NotFound when the merge is not active or not in the tenant', async () => {
      prisma.tableMerge.findFirst.mockResolvedValue(null);
      await expect(service.split('r1', 'm1')).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.tableMerge.update).not.toHaveBeenCalled();
    });
  });

  describe('createQr', () => {
    it('persists a fresh token and returns the ordering url with a data url', async () => {
      prisma.table.findFirst.mockResolvedValue({ id: 't1', number: 3, qrCode: null });
      prisma.table.update.mockResolvedValue({ id: 't1' });

      const res = await service.createQr('r1', 't1', 'https://order.example.com/');

      expect(res.token).toMatch(/^[a-f0-9]{32}$/);
      expect(res.url).toBe(`https://order.example.com/order/${res.token}`);
      expect(prisma.table.update).toHaveBeenCalledWith({
        where: { id: 't1' },
        data: { qrCode: res.token },
      });
      expect(mockedToDataUrl).toHaveBeenCalledWith(res.url, { margin: 1, width: 256 });
      expect(res.dataUrl).toBe('data:image/png;base64,qr');
    });

    it('reuses the existing token without writing again', async () => {
      prisma.table.findFirst.mockResolvedValue({ id: 't1', number: 3, qrCode: 'abc123' });

      const res = await service.createQr('r1', 't1', 'https://order.example.com');

      expect(res.token).toBe('abc123');
      expect(res.url).toBe('https://order.example.com/order/abc123');
      expect(prisma.table.update).not.toHaveBeenCalled();
    });
  });

  describe('public ordering', () => {
    it('returns NotFound for an unknown or inactive token', async () => {
      prisma.table.findFirst.mockResolvedValue(null);
      await expect(service.getPublicMenu('nope')).rejects.toBeInstanceOf(NotFoundException);
      await expect(
        service.createPublicOrder('nope', { items: [{ menuItemId: 'x', quantity: 1 }] }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns the menu of the restaurant that owns the QR token, available items only', async () => {
      prisma.table.findFirst.mockResolvedValue({
        id: 't1',
        restaurantId: 'r1',
        number: 3,
        section: 'Patio',
        restaurant: { name: 'Demo Bistro' },
      });
      prisma.category.findMany.mockResolvedValue([
        { id: 'c1', name: 'Mains', menuItems: [{ id: 'mi1', name: 'Burger', price: 1200 }] },
      ]);

      const res = await service.getPublicMenu('abc123');

      expect(prisma.table.findFirst).toHaveBeenCalledWith({
        where: { qrCode: 'abc123', isActive: true },
        include: { restaurant: true },
      });
      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: { restaurantId: 'r1' },
        orderBy: { sortOrder: 'asc' },
        include: {
          menuItems: {
            where: { isAvailable: true },
            include: {
              variants: true,
              modifierGroups: { include: { modifiers: true } },
            },
          },
        },
      });
      expect(res.restaurant.name).toBe('Demo Bistro');
      expect(res.table).toEqual({ number: 3, section: 'Patio' });
      expect(res.categories).toHaveLength(1);
    });

    it('rejects an order with no items or items outside the restaurant menu', async () => {
      prisma.table.findFirst.mockResolvedValue({ id: 't1', restaurantId: 'r1' });

      await expect(service.createPublicOrder('abc', { items: [] })).rejects.toBeInstanceOf(
        BadRequestException,
      );

      prisma.menuItem.count.mockResolvedValue(0);
      await expect(
        service.createPublicOrder('abc', {
          items: [{ menuItemId: 'mi1', quantity: 1 }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(orders.create).not.toHaveBeenCalled();
    });

    it('creates a dine-in order for the QR table and occupies it', async () => {
      prisma.table.findFirst.mockResolvedValue({ id: 't1', restaurantId: 'r1' });
      prisma.menuItem.count.mockResolvedValue(1);

      const res = await service.createPublicOrder('abc', {
        notes: 'no onions',
        items: [{ menuItemId: 'mi1', quantity: 2 }],
      });

      expect(prisma.menuItem.count).toHaveBeenCalledWith({
        where: { restaurantId: 'r1', id: { in: ['mi1'] }, isAvailable: true },
      });
      expect(orders.create).toHaveBeenCalledWith('r1', {
        type: 'DINE_IN',
        tableId: 't1',
        notes: 'no onions',
        items: [{ menuItemId: 'mi1', quantity: 2 }],
      });
      expect(prisma.table.update).toHaveBeenCalledWith({
        where: { id: 't1' },
        data: { status: 'OCCUPIED' },
      });
      expect(res).toEqual({ id: 'order-1' });
    });
  });
});
