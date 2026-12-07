import { UsersService } from './users.service.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

const PASSWORD_HASH = bcrypt.hashSync('admin123', 10);
const USER = {
  id: 'u1',
  restaurantId: 'r1',
  email: 'ada@demo.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  avatarUrl: null,
  passwordHash: PASSWORD_HASH,
};

function makePrisma(_record: any = USER) {
  return {
    user: { findUnique: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn() },
    refreshToken: { updateMany: vi.fn() },
  } as any;
}

describe('UsersService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: UsersService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new UsersService(prisma);
  });

  describe('me', () => {
    it('returns the profile without the password hash', async () => {
      prisma.user.findUnique.mockResolvedValue(USER);
      const me = await service.me({
        userId: USER.id,
        restaurantId: USER.restaurantId,
        role: 'ADMIN',
      });
      expect(me).toMatchObject({
        id: USER.id,
        email: USER.email,
        firstName: USER.firstName,
      });
      expect(me).not.toHaveProperty('passwordHash');
    });

    it('throws when the user no longer exists', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.me({ userId: 'missing', restaurantId: 'r1', role: 'ADMIN' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('updateMe', () => {
    it('applies only the fields provided', async () => {
      prisma.user.findUnique.mockResolvedValue(USER);
      prisma.user.update.mockResolvedValue({
        ...USER,
        firstName: 'Grace',
        avatarUrl: 'data:image/png;base64,abc',
      });

      const updated = await service.updateMe(
        { userId: USER.id, restaurantId: USER.restaurantId, role: 'ADMIN' },
        {
          firstName: 'Grace',
          avatarUrl: 'data:image/png;base64,abc',
        },
      );

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: USER.id },
        data: { firstName: 'Grace', avatarUrl: 'data:image/png;base64,abc' },
      });
      expect(updated).toMatchObject({
        firstName: 'Grace',
        avatarUrl: 'data:image/png;base64,abc',
      });
      expect(updated).not.toHaveProperty('passwordHash');
    });

    it('moves the member to another restaurant when restaurantId is provided', async () => {
      prisma.user.findUnique.mockResolvedValue(USER);
      prisma.user.update.mockResolvedValue({ ...USER, restaurantId: 'r2' });

      const updated = await service.updateMe(
        { userId: USER.id, restaurantId: USER.restaurantId, role: 'ADMIN' },
        {
          restaurantId: 'r2',
        },
      );
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: USER.id },
        data: { restaurantId: 'r2' },
      });
      expect(updated.restaurantId).toBe('r2');
    });

    it('throws when the user no longer exists', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.updateMe(
          { userId: 'missing', restaurantId: 'r1', role: 'ADMIN' },
          { firstName: 'X' },
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update (admin)', () => {
    it('audits a role change but not an ordinary profile edit', async () => {
      const audit = { log: vi.fn() };
      const withAudit = new UsersService(prisma, audit as any);
      prisma.user.findFirst = vi.fn().mockResolvedValue({ ...USER, role: 'WAITER' });
      prisma.user.update.mockResolvedValue({ ...USER, role: 'MANAGER' });

      await withAudit.update('r1', USER.id, { role: 'MANAGER' });
      expect(audit.log).toHaveBeenCalledWith(
        expect.objectContaining({
          restaurantId: 'r1',
          action: 'ROLE_CHANGE',
          entityId: USER.id,
          metadata: { from: 'WAITER', to: 'MANAGER' },
        }),
      );

      audit.log.mockClear();
      prisma.user.findFirst.mockResolvedValue({ ...USER, role: 'MANAGER' });
      await withAudit.update('r1', USER.id, { role: 'MANAGER' });
      expect(audit.log).not.toHaveBeenCalled();
    });
  });

  describe('changePassword', () => {
    it('rejects a wrong current password', async () => {
      prisma.user.findUnique.mockResolvedValue(USER);
      await expect(
        service.changePassword(
          { userId: USER.id, restaurantId: USER.restaurantId, role: 'ADMIN' },
          {
            currentPassword: 'wrong123',
            newPassword: 'brandnew1',
          },
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('hashes the new password, revokes sessions and audits', async () => {
      prisma.user.findUnique.mockResolvedValue(USER);
      prisma.user.update.mockResolvedValue({
        ...USER,
        passwordHash: 'newhash',
      });

      const res = await service.changePassword(
        { userId: USER.id, restaurantId: USER.restaurantId, role: 'ADMIN' },
        {
          currentPassword: 'admin123',
          newPassword: 'brandnew1',
        },
      );

      expect(res).toEqual({ ok: true });
      expect(prisma.user.update).toHaveBeenCalled();
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: USER.id, revoked: false },
        data: { revoked: true },
      });
      expect(prisma.auditLog.create.mock.calls[0][0].data.action).toBe(
        'PASSWORD_CHANGED',
      );
    });
  });
});
