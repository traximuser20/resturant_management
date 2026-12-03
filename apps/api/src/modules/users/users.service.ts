import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(restaurantId: string) {
    return this.prisma.user.findMany({ where: { restaurantId }, select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true, createdAt: true } });
  }

  async findOne(restaurantId: string, id: string) {
    const u = await this.prisma.user.findFirst({ where: { id, restaurantId } });
    if (!u) throw new NotFoundException();
    return u;
  }

  async update(restaurantId: string, id: string, data: any) {
    await this.findOne(restaurantId, id);
    return this.prisma.user.update({ where: { id }, data });
  }

  async remove(restaurantId: string, id: string) {
    await this.findOne(restaurantId, id);
    return this.prisma.user.delete({ where: { id } });
  }
}
