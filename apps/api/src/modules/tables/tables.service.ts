import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrdersService } from '../orders/orders.service.js';

const DEFAULT_WEB_APP_URL = 'http://localhost:5173';

@Injectable()
export class TablesService {
  constructor(
    private prisma: PrismaService,
    private orders: OrdersService,
  ) {}

  list(restaurantId: string) {
    return this.prisma.table.findMany({
      where: { restaurantId },
      orderBy: { number: 'asc' },
    });
  }

  create(restaurantId: string, data: any) {
    return this.prisma.table.create({ data: { ...data, restaurantId } });
  }

  async findOne(restaurantId: string, id: string) {
    const t = await this.prisma.table.findFirst({
      where: { id, restaurantId },
    });
    if (!t) throw new NotFoundException();
    return t;
  }

  async update(restaurantId: string, id: string, data: any) {
    await this.findOne(restaurantId, id);
    return this.prisma.table.update({ where: { id }, data });
  }

  async remove(restaurantId: string, id: string) {
    await this.findOne(restaurantId, id);
    return this.prisma.table.delete({ where: { id } });
  }

  async setStatus(restaurantId: string, id: string, status: string) {
    await this.findOne(restaurantId, id);
    return this.prisma.table.update({
      where: { id },
      data: { status: status as any },
    });
  }

  async merge(restaurantId: string, tableAId: string, tableBId: string) {
    if (tableAId === tableBId) {
      throw new BadRequestException('A table cannot be merged with itself');
    }
    await this.findOne(restaurantId, tableAId);
    await this.findOne(restaurantId, tableBId);
    const existing = await this.prisma.tableMerge.findFirst({
      where: {
        restaurantId,
        splitAt: null,
        OR: [
          { tableAId, tableBId },
          { tableAId: tableBId, tableBId: tableAId },
        ],
      },
    });
    if (existing) throw new ConflictException('Tables are already merged');
    return this.prisma.tableMerge.create({
      data: { restaurantId, tableAId, tableBId },
    });
  }

  listMerges(restaurantId: string) {
    return this.prisma.tableMerge.findMany({
      where: { restaurantId, splitAt: null },
      include: { tableA: true, tableB: true },
      orderBy: { mergedAt: 'desc' },
    });
  }

  async split(restaurantId: string, mergeId: string) {
    const merge = await this.prisma.tableMerge.findFirst({
      where: { id: mergeId, restaurantId, splitAt: null },
    });
    if (!merge) throw new NotFoundException();
    return this.prisma.tableMerge.update({
      where: { id: mergeId },
      data: { splitAt: new Date() },
    });
  }

  /**
   * Builds (and persists on first use) the opaque QR token for a table and
   * returns the customer-facing ordering URL plus a PNG data URL for printing.
   */
  async createQr(restaurantId: string, id: string, webAppUrl?: string) {
    const table = await this.findOne(restaurantId, id);
    const token: string = table.qrCode ?? randomBytes(16).toString('hex');
    if (!table.qrCode) {
      await this.prisma.table.update({ where: { id }, data: { qrCode: token } });
    }
    const base = (webAppUrl ?? process.env.WEB_APP_URL ?? DEFAULT_WEB_APP_URL).replace(/\/+$/, '');
    const url = `${base}/order/${token}`;
    const dataUrl = await QRCode.toDataURL(url, { margin: 1, width: 256 });
    return { tableId: table.id, token, url, dataUrl };
  }

  private findActiveByToken(token: string) {
    return this.prisma.table.findFirst({
      where: { qrCode: token, isActive: true },
      include: { restaurant: true },
    });
  }

  async getPublicMenu(token: string) {
    const table = await this.findActiveByToken(token);
    if (!table) throw new NotFoundException();
    const categories = await this.prisma.category.findMany({
      where: { restaurantId: table.restaurantId },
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
    return {
      restaurant: { name: table.restaurant.name },
      table: { number: table.number, section: table.section },
      categories,
    };
  }

  async createPublicOrder(
    token: string,
    data: {
      notes?: string;
      items: Array<{ menuItemId: string; quantity?: number; notes?: string }>;
    },
  ) {
    const table = await this.findActiveByToken(token);
    if (!table) throw new NotFoundException();
    const items = Array.isArray(data.items) ? data.items : [];
    if (items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }
    const ids = [...new Set(items.map((i) => i.menuItemId))];
    const available = await this.prisma.menuItem.count({
      where: { restaurantId: table.restaurantId, id: { in: ids }, isAvailable: true },
    });
    if (available !== ids.length) {
      throw new BadRequestException('Order contains unavailable or unknown menu items');
    }
    const order = await this.orders.create(table.restaurantId, {
      type: 'DINE_IN',
      tableId: table.id,
      notes: data.notes,
      items,
    });
    await this.prisma.table.update({
      where: { id: table.id },
      data: { status: 'OCCUPIED' },
    });
    return order;
  }
}
