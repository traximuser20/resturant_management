import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { AuditService } from '../../common/audit/audit.service.js';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    @Optional() private readonly audit?: AuditService,
  ) {}

  async findAll(restaurantId: string) {
    return this.prisma.user.findMany({
      where: { restaurantId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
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

  /** Change the current staff member's password (verifies the current password, revokes sessions). */
  async changePassword(user: any, dto: ChangePasswordDto) {
    const u = await this.prisma.user.findUnique({ where: { id: user.userId } });
    if (!u) throw new NotFoundException();
    const ok = await bcrypt.compare(dto.currentPassword, u.passwordHash);
    if (!ok) throw new BadRequestException('Current password is incorrect');
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: u.id },
      data: { passwordHash },
    });
    // Drop all sessions that may have been opened with the old password.
    await this.prisma.refreshToken.updateMany({
      where: { userId: u.id, revoked: false },
      data: { revoked: true },
    });
    await this.prisma.auditLog.create({
      data: {
        restaurantId: u.restaurantId,
        userId: u.id,
        action: 'PASSWORD_CHANGED',
        entity: 'User',
        entityId: u.id,
      },
    });
    return { ok: true };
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
    const updated = await this.prisma.user.update({
      where: { id: u.id },
      data,
    });
    const { passwordHash: _pw, ...safe } = updated;
    return safe;
  }

  async update(restaurantId: string, id: string, data: any) {
    const before = await this.findOne(restaurantId, id);
    const updated = await this.prisma.user.update({ where: { id }, data });
    if (data.role && data.role !== before.role) {
      await this.audit?.log({
        restaurantId,
        action: 'ROLE_CHANGE',
        entity: 'User',
        entityId: id,
        metadata: { from: before.role, to: data.role },
      });
    }
    return updated;
  }

  async remove(restaurantId: string, id: string) {
    const user = await this.findOne(restaurantId, id);
    const removed = await this.prisma.user.delete({ where: { id } });
    await this.audit?.log({
      restaurantId,
      action: 'USER_DELETED',
      entity: 'User',
      entityId: id,
      metadata: { email: user.email, role: user.role },
    });
    return removed;
  }
}
