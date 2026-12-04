import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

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

  /** Self-service: the authenticated staff member reading/updating their own profile. */
  async me(user: any) {
    const u = await this.prisma.user.findUnique({ where: { id: user.userId } });
    if (!u) throw new NotFoundException();
    const { passwordHash: _pw, ...safe } = u;
    return safe;
  }

  async updateMe(user: any, dto: UpdateProfileDto) {
    const u = await this.prisma.user.findUnique({ where: { id: user.userId } });
    if (!u) throw new NotFoundException();
    const data: Record<string, any> = {};
    if (dto.firstName !== undefined) data.firstName = dto.firstName;
    if (dto.lastName !== undefined) data.lastName = dto.lastName;
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.avatarUrl !== undefined) data.avatarUrl = dto.avatarUrl;
    if (dto.restaurantId !== undefined) data.restaurantId = dto.restaurantId;
    const updated = await this.prisma.user.update({ where: { id: u.id }, data });
    const { passwordHash: _pw, ...safe } = updated;
    return safe;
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
