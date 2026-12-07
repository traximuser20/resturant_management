import { AuthService } from './auth.service.js';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

const SALT_PREFIX = '$2b$10$' + 'a'.repeat(22); // 29 chars: cost prefix + bcrypt salt
const PASSWORD_HASH = SALT_PREFIX + 'whateverthehashis';

function makePrisma() {
  return {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    restaurant: { findUnique: vi.fn() },
    auditLog: { create: vi.fn() },
    refreshToken: {
      create: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  } as any;
}

function makeJwt() {
  return {
    signAsync: vi.fn().mockResolvedValue('signed-token'),
    verify: vi.fn(),
  } as any;
}

describe('AuthService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let jwt: ReturnType<typeof makeJwt>;
  let service: AuthService;

  beforeEach(() => {
    prisma = makePrisma();
    jwt = makeJwt();
    service = new AuthService(prisma, jwt);
  });

  describe('register', () => {
    it('rejects an email that already exists in the restaurant', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
      await expect(
        service.register({
          email: 'a@b.com',
          password: 'secret1',
          firstName: 'A',
          lastName: 'B',
          restaurantId: 'r1',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it('creates the user with a hashed password and issues tokens', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'u1',
        restaurantId: 'r1',
        role: 'WAITER',
      });
      const res = await service.register({
        email: 'a@b.com',
        password: 'secret1',
        firstName: 'Ada',
        lastName: 'Lovelace',
        restaurantId: 'r1',
      });
      const created = prisma.user.create.mock.calls[0][0].data;
      expect(created.firstName).toBe('Ada');
      expect(created.passwordHash).not.toBe('secret1');
      expect(created.passwordHash).toMatch(/^\$2[aby]\$10\$/);
      expect(res.accessToken).toBe('signed-token');
      expect(res.user).toMatchObject({ id: 'u1', restaurantId: 'r1' });
    });
  });

  describe('login', () => {
    it('rejects unknown or inactive accounts', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.login({
          email: 'a@b.com',
          password: 'secret1',
          restaurantId: 'r1',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a wrong password', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        isActive: true,
        passwordHash: PASSWORD_HASH,
      });
      await expect(
        service.login({
          email: 'a@b.com',
          password: 'nope123',
          restaurantId: 'r1',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(prisma.auditLog.create).not.toHaveBeenCalled();
    });
  });

  describe('recoverRestaurantIds', () => {
    it('returns the restaurants an email belongs to and audits the lookup', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'u1', restaurantId: 'r1', restaurant: { name: 'Demo Bistro' } },
        { id: 'u2', restaurantId: 'r2', restaurant: { name: 'Second Site' } },
      ]);
      const res = await service.recoverRestaurantIds('a@b.com');
      expect(res.restaurants).toEqual([
        { id: 'r1', name: 'Demo Bistro' },
        { id: 'r2', name: 'Second Site' },
      ]);
      expect(prisma.auditLog.create).toHaveBeenCalledTimes(2);
      expect(prisma.auditLog.create.mock.calls[0][0].data.action).toBe(
        'FORGOT_RESTAURANT_ID',
      );
    });

    it('returns an empty list for an unknown email', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      expect(await service.recoverRestaurantIds('nobody@b.com')).toEqual({
        restaurants: [],
      });
      expect(prisma.auditLog.create).not.toHaveBeenCalled();
    });
  });

  describe('recoverEmails', () => {
    it('returns an empty list for an unknown restaurant without touching users', async () => {
      prisma.restaurant.findUnique.mockResolvedValue(null);
      expect(
        await service.recoverEmails({
          restaurantId: 'nope',
          firstName: 'Ada',
          lastName: 'Lovelace',
        }),
      ).toEqual({
        emails: [],
      });
      expect(prisma.user.findMany).not.toHaveBeenCalled();
    });

    it('returns matching emails case-insensitively', async () => {
      prisma.restaurant.findUnique.mockResolvedValue({ id: 'r1' });
      prisma.user.findMany.mockResolvedValue([
        { id: 'u1', email: 'ada@demo.com' },
      ]);
      const res = await service.recoverEmails({
        restaurantId: 'r1',
        firstName: 'ada',
        lastName: 'lovelace',
      });
      expect(res.emails).toEqual(['ada@demo.com']);
      const where = prisma.user.findMany.mock.calls[0][0].where;
      expect(where.firstName).toEqual({ equals: 'ada', mode: 'insensitive' });
      expect(prisma.auditLog.create.mock.calls[0][0].data.action).toBe(
        'FORGOT_EMAIL',
      );
    });

    it('returns no emails when the name does not match anyone', async () => {
      prisma.restaurant.findUnique.mockResolvedValue({ id: 'r1' });
      prisma.user.findMany.mockResolvedValue([]);
      expect(
        await service.recoverEmails({
          restaurantId: 'r1',
          firstName: 'No',
          lastName: 'Body',
        }),
      ).toEqual({
        emails: [],
      });
      expect(prisma.auditLog.create).not.toHaveBeenCalled();
    });
  });

  describe('requestPasswordReset', () => {
    it('404s for an unknown account', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.requestPasswordReset({
          restaurantId: 'r1',
          email: 'ghost@demo.com',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('issues a token bound to the current password salt', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        restaurantId: 'r1',
        email: 'a@b.com',
        isActive: true,
        passwordHash: PASSWORD_HASH,
      });
      const res = await service.requestPasswordReset({
        restaurantId: 'r1',
        email: 'a@b.com',
      });
      expect(res.token).toBe('signed-token');
      expect(res.expiresInMinutes).toBe(15);
      const payload = jwt.signAsync.mock.calls[0][0];
      expect(payload).toMatchObject({
        sub: 'u1',
        restaurantId: 'r1',
        ph: SALT_PREFIX,
      });
      expect(jwt.signAsync.mock.calls[0][1]).toMatchObject({
        expiresIn: '15m',
      });
      expect(prisma.auditLog.create.mock.calls[0][0].data.action).toBe(
        'PASSWORD_RESET_REQUESTED',
      );
    });
  });

  describe('resetPassword', () => {
    const base = {
      restaurantId: 'r1',
      email: 'a@b.com',
      token: 'tok',
      newPassword: 'brandnew1',
    };
    const user = {
      id: 'u1',
      restaurantId: 'r1',
      email: 'a@b.com',
      isActive: true,
      passwordHash: PASSWORD_HASH,
    };

    it('404s for an unknown account', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.resetPassword(base)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('rejects an expired or forged token', async () => {
      prisma.user.findUnique.mockResolvedValue(user);
      jwt.verify.mockImplementation(() => {
        throw new Error('jwt expired');
      });
      await expect(service.resetPassword(base)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('rejects a token that was already used (password salt no longer matches)', async () => {
      prisma.user.findUnique.mockResolvedValue(user);
      jwt.verify.mockReturnValue({ sub: 'u1', ph: '$2b$10$' + 'b'.repeat(22) });
      await expect(service.resetPassword(base)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('rejects a token issued for another account', async () => {
      prisma.user.findUnique.mockResolvedValue(user);
      jwt.verify.mockReturnValue({ sub: 'someone-else', ph: SALT_PREFIX });
      await expect(service.resetPassword(base)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('updates the password, revokes sessions and audits on success', async () => {
      prisma.user.findUnique.mockResolvedValue(user);
      jwt.verify.mockReturnValue({ sub: 'u1', ph: SALT_PREFIX });
      prisma.user.update.mockResolvedValue({ ...user, passwordHash: 'new' });

      const res = await service.resetPassword(base);

      expect(res).toEqual({ ok: true });
      const update = prisma.user.update.mock.calls[0][0];
      expect(update.where).toEqual({ id: 'u1' });
      expect(update.data.passwordHash).not.toBe('brandnew1');
      expect(update.data.passwordHash).toMatch(/^\$2[aby]\$10\$/);
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', revoked: false },
        data: { revoked: true },
      });
      expect(prisma.auditLog.create.mock.calls[0][0].data.action).toBe(
        'PASSWORD_RESET',
      );
    });
  });
});
