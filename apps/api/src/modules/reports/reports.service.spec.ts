import { ReportsService, csvCell, toCsv } from './reports.service.js';

function makePrisma() {
  return {
    order: {
      findMany: vi.fn(),
      aggregate: vi.fn(),
      groupBy: vi.fn(),
    },
    orderItem: { groupBy: vi.fn() },
    menuItem: { findMany: vi.fn() },
    $queryRaw: vi.fn(),
  } as any;
}

describe('ReportsService', () => {
  let service: ReportsService;
  let prisma: ReturnType<typeof makePrisma>;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ReportsService(prisma);
  });

  describe('csv helpers', () => {
    it('neutralizes spreadsheet formula injection', () => {
      expect(csvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
      expect(csvCell('+1')).toBe("'+1");
      expect(csvCell('-1+2')).toBe("'-1+2");
      expect(csvCell('@cmd')).toBe("'@cmd");
    });

    it('escapes commas, quotes and newlines', () => {
      expect(csvCell('plain')).toBe('plain');
      expect(csvCell('a,b')).toBe('"a,b"');
      expect(csvCell('say "hi"')).toBe('"say ""hi"""');
      expect(csvCell('line1\nline2')).toBe('"line1\nline2"');
      expect(csvCell(null)).toBe('');
      expect(csvCell(undefined)).toBe('');
    });

    it('builds a CRLF csv document with a header row', () => {
      expect(toCsv(['a', 'b'], [[1, 2]])).toBe('a,b\r\n1,2\r\n');
    });
  });

  describe('ordersCsv', () => {
    it('exports tenant orders in the date range, bounded by a take limit', async () => {
      prisma.order.findMany.mockResolvedValue([
        {
          orderNumber: 7,
          createdAt: new Date('2026-02-03T10:00:00Z'),
          type: 'DINE_IN',
          status: 'PAID',
          table: { number: 4 },
          subtotal: 1000,
          tax: 100,
          total: 1100,
        },
      ]);

      const csv = await service.ordersCsv('r1', '2026-01-01', '2026-03-01');

      expect(prisma.order.findMany).toHaveBeenCalledWith({
        where: {
          restaurantId: 'r1',
          createdAt: { gte: new Date('2026-01-01'), lte: new Date('2026-03-01') },
        },
        include: { table: { select: { number: true } } },
        orderBy: { createdAt: 'asc' },
        take: 10000,
      });
      const lines = csv.split('\r\n');
      expect(lines[0]).toBe('Order #,Created At,Type,Status,Table,Subtotal,Tax,Total');
      expect(lines[1]).toContain('7,2026-02-03T10:00:00.000Z,DINE_IN,PAID,4,1000,100,1100');
    });
  });

  describe('salesSummary', () => {
    it('aggregates revenue and status counts with date filters', async () => {
      prisma.order.aggregate.mockResolvedValue({ _sum: { total: 12345 }, _count: 3 });
      prisma.order.groupBy.mockResolvedValue([
        { status: 'PAID', _count: { _all: 2 } },
        { status: 'PENDING', _count: { _all: 1 } },
      ]);

      const res = await service.salesSummary('r1', '2026-01-01');

      expect(prisma.order.aggregate).toHaveBeenCalledWith({
        where: { restaurantId: 'r1', createdAt: { gte: new Date('2026-01-01') } },
        _sum: { total: true },
        _count: true,
      });
      expect(res).toEqual({
        count: 3,
        totalRevenue: 12345,
        byStatus: { PAID: 2, PENDING: 1 },
      });
    });
  });

  describe('salesByHour', () => {
    it('returns a sparse hour -> revenue map from a grouped query', async () => {
      prisma.$queryRaw.mockResolvedValue([
        { hour: 9, revenue: 1000 },
        { hour: 10, revenue: 500 },
      ]);

      const res = await service.salesByHour('r1');

      expect(prisma.$queryRaw).toHaveBeenCalled();
      expect(res).toEqual({ 9: 1000, 10: 500 });
    });
  });

  describe('buildSalesPdf', () => {
    it('renders a PDF buffer with the summary and top items', async () => {
      prisma.order.aggregate.mockResolvedValue({ _sum: { total: 5000 }, _count: 2 });
      prisma.order.groupBy.mockResolvedValue([{ status: 'PAID', _count: { _all: 2 } }]);
      prisma.orderItem.groupBy.mockResolvedValue([
        { menuItemId: 'mi1', _sum: { quantity: 3, totalPrice: 3600 } },
      ]);
      prisma.menuItem.findMany.mockResolvedValue([{ id: 'mi1', name: 'Burger' }]);

      const buf = await service.buildSalesPdf('r1');

      expect(Buffer.isBuffer(buf)).toBe(true);
      expect(buf.subarray(0, 4).toString()).toBe('%PDF');
      expect(buf.length).toBeGreaterThan(500);
    });
  });
});
