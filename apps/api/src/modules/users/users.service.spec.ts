import { UsersService } from './users.service.js';
import { NotFoundException } from '@nestjs/common';

const USER = {
  id: 'u1',
  restaurantId: 'r1',
  email: 'ada@demo.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  avatarUrl: null,
  passwordHash: '$2b$10$abcdefghijklmnopqrstuvx',
};

function makePrisma(record: any = USER) {
  return {
    user: { findUnique: vi.fn(), update: vi.fn() },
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
      const me = await service.me({ userId: USER.id, restaurantId: USER.restaurantId, role: 'ADMIN' });
      expect(me).toMatchObject({ id: USER.id, email: USER.email, firstName: USER.firstName });
      expect(me).not.toHaveProperty('passwordHash');
    });

    it('throws when the user no longer exists', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.me({ userId: 'missing', restaurantId: 'r1', role: 'ADMIN' })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('updateMe', () => {
    it('applies only the fields provided', async () => {
      prisma.user.findUnique.mockResolvedValue(USER);
      prisma.user.update.mockResolvedValue({ ...USER, firstName: 'Grace', avatarUrl: 'data:image/png;base64,abc' });

      const updated = await service.updateMe({ userId: USER.id, restaurantId: USER.restaurantId, role: 'ADMIN' }, {
        firstName: 'Grace',
        avatarUrl: 'data:image/png;base64,abc',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: USER.id },
        data: { firstName: 'Grace', avatarUrl: 'data:image/png;base64,abc' },
      });
      expect(updated).toMatchObject({ firstName: 'Grace', avatarUrl: 'data:image/png;base64,abc' });
      expect(updated).not.toHaveProperty('passwordHash');
    });

    it('moves the member to another restaurant when restaurantId is provided', async () => {
      prisma.user.findUnique.mockResolvedValue(USER);
      prisma.user.update.mockResolvedValue({ ...USER, restaurantId: 'r2' });

      const updated = await service.updateMe({ userId: USER.id, restaurantId: USER.restaurantId, role: 'ADMIN' }, {
        restaurantId: 'r2',
      });
      expect(prisma.user.update).toHaveBeenCalledWith({ where: { id: USER.id }, data: { restaurantId: 'r2' } });
      expect(updated.restaurantId).toBe('r2');
    });

    it('throws when the user no longer exists', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.updateMe({ userId: 'missing', restaurantId: 'r1', role: 'ADMIN' }, { firstName: 'X' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
