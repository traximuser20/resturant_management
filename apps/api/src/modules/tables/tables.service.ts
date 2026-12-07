import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class TablesService {
  constructor(private prisma: PrismaService) {}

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
    await this.findOne(restaurantId, tableAId);
    await this.findOne(restaurantId, tableBId);
    return this.prisma.tableMerge.create({
      data: { restaurantId, tableAId, tableBId },
    });
  }
}
