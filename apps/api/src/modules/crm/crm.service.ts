import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class CrmService {
  constructor(private prisma: PrismaService) {}

  listCustomers(restaurantId: string) {
    return this.prisma.customer.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
    });
  }
  createCustomer(restaurantId: string, data: any) {
    return this.prisma.customer.create({ data: { ...data, restaurantId } });
  }
  async findOne(restaurantId: string, id: string) {
    const c = await this.prisma.customer.findFirst({
      where: { id, restaurantId },
    });
    if (!c) throw new NotFoundException();
    return c;
  }
  async update(restaurantId: string, id: string, data: any) {
    await this.findOne(restaurantId, id);
    return this.prisma.customer.update({ where: { id }, data });
  }
  async remove(restaurantId: string, id: string) {
    await this.findOne(restaurantId, id);
    return this.prisma.customer.delete({ where: { id } });
  }
  async orderHistory(restaurantId: string, customerId: string) {
    await this.findOne(restaurantId, customerId);
    return this.prisma.order.findMany({
      where: { restaurantId, customerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async accrueLoyalty(
    restaurantId: string,
    customerId: string,
    points: number,
    reason?: string,
  ) {
    await this.findOne(restaurantId, customerId);
    await this.prisma.loyaltyTransaction.create({
      data: { restaurantId, customerId, points, type: 'accrual', reason },
    });
    return this.prisma.customer.update({
      where: { id: customerId },
      data: { loyaltyPoints: { increment: points } },
    });
  }

  listReviews(restaurantId: string) {
    return this.prisma.review.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
    });
  }
  createReview(restaurantId: string, data: any) {
    return this.prisma.review.create({ data: { ...data, restaurantId } });
  }
}
