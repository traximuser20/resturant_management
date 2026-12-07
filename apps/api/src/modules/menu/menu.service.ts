import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class MenuService {
  constructor(private prisma: PrismaService) {}

  // Categories
  listCategories(restaurantId: string) {
    return this.prisma.category.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
    });
  }
  createCategory(restaurantId: string, data: any) {
    return this.prisma.category.create({ data: { ...data, restaurantId } });
  }
  async updateCategory(restaurantId: string, id: string, data: any) {
    const c = await this.prisma.category.findFirst({
      where: { id, restaurantId },
    });
    if (!c) throw new NotFoundException();
    return this.prisma.category.update({ where: { id }, data });
  }
  async deleteCategory(restaurantId: string, id: string) {
    const c = await this.prisma.category.findFirst({
      where: { id, restaurantId },
    });
    if (!c) throw new NotFoundException();
    return this.prisma.category.delete({ where: { id } });
  }

  // Items
  listItems(restaurantId: string, categoryId?: string) {
    return this.prisma.menuItem.findMany({
      where: { restaurantId, ...(categoryId ? { categoryId } : {}) },
      include: {
        variants: true,
        modifierGroups: { include: { modifiers: true } },
      },
    });
  }
  createItem(restaurantId: string, data: any) {
    return this.prisma.menuItem.create({ data: { ...data, restaurantId } });
  }
  async updateItem(restaurantId: string, id: string, data: any) {
    const i = await this.prisma.menuItem.findFirst({
      where: { id, restaurantId },
    });
    if (!i) throw new NotFoundException();
    return this.prisma.menuItem.update({ where: { id }, data });
  }
  async deleteItem(restaurantId: string, id: string) {
    const i = await this.prisma.menuItem.findFirst({
      where: { id, restaurantId },
    });
    if (!i) throw new NotFoundException();
    return this.prisma.menuItem.delete({ where: { id } });
  }
  async toggleAvailability(
    restaurantId: string,
    id: string,
    isAvailable: boolean,
  ) {
    const i = await this.prisma.menuItem.findFirst({
      where: { id, restaurantId },
    });
    if (!i) throw new NotFoundException();
    return this.prisma.menuItem.update({
      where: { id },
      data: { isAvailable },
    });
  }
}
