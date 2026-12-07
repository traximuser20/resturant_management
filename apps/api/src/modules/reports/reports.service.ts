import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Cells that start with these characters are interpreted as formulas by spreadsheets. */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  if (FORMULA_PREFIX.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  private whereFor(restaurantId: string, from?: string, to?: string) {
    const where: any = { restaurantId };
    if (from || to) {
      where.createdAt = {
        ...(from ? { gte: new Date(from) } : {}),
        ...(to ? { lte: new Date(to) } : {}),
      };
    }
    return where;
  }

  async salesSummary(restaurantId: string, from?: string, to?: string) {
    const where = this.whereFor(restaurantId, from, to);
    const [agg, counts] = await Promise.all([
      this.prisma.order.aggregate({ where, _sum: { total: true }, _count: true }),
      this.prisma.order.groupBy({ by: ['status'], where, _count: { _all: true } }),
    ]);
    return {
      count: agg._count,
      totalRevenue: agg._sum.total ?? 0,
      byStatus: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
    };
  }

  async topItems(restaurantId: string, limit = 10, from?: string, to?: string) {
    const items = await this.prisma.orderItem.groupBy({
      by: ['menuItemId'],
      where: {
        restaurantId,
        ...(from || to
          ? {
              order: {
                createdAt: {
                  ...(from ? { gte: new Date(from) } : {}),
                  ...(to ? { lte: new Date(to) } : {}),
                },
              },
            }
          : {}),
      },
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

  async salesByHour(restaurantId: string, from?: string, to?: string) {
    const fromDate = from ? new Date(from) : new Date(0);
    const toDate = to ? new Date(to) : new Date('2999-12-31T23:59:59.999Z');
    const rows = await this.prisma.$queryRaw<Array<{ hour: number; revenue: number }>>`
      SELECT EXTRACT(HOUR FROM o."createdAt")::int AS hour,
             COALESCE(SUM(o.total), 0)::int AS revenue
      FROM "Order" o
      WHERE o."restaurantId" = ${restaurantId}
        AND o."createdAt" >= ${fromDate}
        AND o."createdAt" <= ${toDate}
      GROUP BY 1
      ORDER BY 1
    `;
    return Object.fromEntries(rows.map((r) => [r.hour, r.revenue]));
  }

  /** Order-level CSV export, capped so a single request cannot stream the whole table. */
  async ordersCsv(restaurantId: string, from?: string, to?: string) {
    const orders = await this.prisma.order.findMany({
      where: this.whereFor(restaurantId, from, to),
      include: { table: { select: { number: true } } },
      orderBy: { createdAt: 'asc' },
      take: 10000,
    });
    return toCsv(
      ['Order #', 'Created At', 'Type', 'Status', 'Table', 'Subtotal', 'Tax', 'Total'],
      orders.map((o) => [
        o.orderNumber,
        o.createdAt.toISOString(),
        o.type,
        o.status,
        o.table?.number ?? '',
        o.subtotal,
        o.tax,
        o.total,
      ]),
    );
  }

  async buildSalesPdf(restaurantId: string, from?: string, to?: string): Promise<Buffer> {
    const [summary, top] = await Promise.all([
      this.salesSummary(restaurantId, from, to),
      this.topItems(restaurantId, 10, from, to),
    ]);
    const range = from || to ? `${from || 'start'} → ${to || 'now'}` : 'All time';

    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(20).text('Sales Report', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('#555555').text(`Range: ${range}`, { align: 'center' });
      doc.moveDown(1.5);

      doc.fillColor('#000000').fontSize(14).text('Summary');
      doc.moveDown(0.5);
      doc.fontSize(11);
      doc.text(`Orders: ${summary.count}`);
      doc.text(`Revenue: $${(summary.totalRevenue / 100).toFixed(2)}`);
      doc.text(
        `Average order: $${(summary.totalRevenue / (summary.count || 1) / 100).toFixed(2)}`,
      );
      doc.moveDown(0.5);
      doc.text('By status:');
      for (const [status, count] of Object.entries(summary.byStatus)) {
        doc.text(`  ${status}: ${count}`);
      }

      doc.moveDown(1.5);
      doc.fontSize(14).text('Top items');
      doc.moveDown(0.5);
      doc.fontSize(11);
      if (top.length === 0) {
        doc.text('No sales yet.');
      }
      for (const [i, item] of top.entries()) {
        const name = item.menuItem?.name ?? item.menuItemId;
        const revenue = ((item._sum.totalPrice ?? 0) / 100).toFixed(2);
        doc.text(`${i + 1}. ${name} — qty ${item._sum.quantity ?? 0} — $${revenue}`);
      }

      doc.moveDown(2);
      doc.fontSize(8).fillColor('#888888').text(`Generated ${new Date().toISOString()}`, {
        align: 'center',
      });
      doc.end();
    });
  }
}
