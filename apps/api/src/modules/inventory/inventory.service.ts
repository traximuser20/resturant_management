import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  listIngredients(restaurantId: string) {
    return this.prisma.ingredient.findMany({ where: { restaurantId } });
  }
  createIngredient(restaurantId: string, data: any) {
    return this.prisma.ingredient.create({ data: { ...data, restaurantId } });
  }
  async updateIngredient(restaurantId: string, id: string, data: any) {
    const i = await this.prisma.ingredient.findFirst({
      where: { id, restaurantId },
    });
    if (!i) throw new NotFoundException();
    return this.prisma.ingredient.update({ where: { id }, data });
  }
  async removeIngredient(restaurantId: string, id: string) {
    const i = await this.prisma.ingredient.findFirst({
      where: { id, restaurantId },
    });
    if (!i) throw new NotFoundException();
    return this.prisma.ingredient.delete({ where: { id } });
  }

  async adjustStock(
    restaurantId: string,
    ingredientId: string,
    quantity: number,
    type: string,
    reason?: string,
  ) {
    const ing = await this.prisma.ingredient.findFirst({
      where: { id: ingredientId, restaurantId },
    });
    if (!ing) throw new NotFoundException();
    await this.prisma.stockMovement.create({
      data: { restaurantId, ingredientId, type: type as any, quantity, reason },
    });
    const delta = type === 'OUT' || type === 'WASTE' ? -quantity : quantity;
    return this.prisma.ingredient.update({
      where: { id: ingredientId },
      data: { currentStock: ing.currentStock + delta },
    });
  }

  listSuppliers(restaurantId: string) {
    return this.prisma.supplier.findMany({ where: { restaurantId } });
  }
  createSupplier(restaurantId: string, data: any) {
    return this.prisma.supplier.create({ data: { ...data, restaurantId } });
  }

  listPOs(restaurantId: string) {
    return this.prisma.purchaseOrder.findMany({
      where: { restaurantId },
      include: { items: true, supplier: true },
    });
  }
  createPO(restaurantId: string, data: any) {
    return this.prisma.purchaseOrder.create({
      data: { ...data, restaurantId },
    });
  }

  async receivePO(restaurantId: string, id: string) {
    const po = await this.prisma.purchaseOrder.findFirst({
      where: { id, restaurantId },
      include: { items: true },
    });
    if (!po) throw new NotFoundException();
    for (const it of po.items) {
      await this.adjustStock(
        restaurantId,
        it.ingredientId,
        it.quantity,
        'IN',
        `PO ${id}`,
      );
    }
    return this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: 'RECEIVED' },
    });
  }

  listRecipes(restaurantId: string, menuItemId?: string) {
    return this.prisma.recipe.findMany({
      where: { restaurantId, ...(menuItemId ? { menuItemId } : {}) },
      include: { ingredient: true },
    });
  }
  createRecipe(restaurantId: string, data: any) {
    return this.prisma.recipe.create({ data: { ...data, restaurantId } });
  }
}
