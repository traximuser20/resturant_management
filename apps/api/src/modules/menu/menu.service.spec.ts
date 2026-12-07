import { MenuService } from './menu.service.js';
import { NotFoundException } from '@nestjs/common';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn().mockResolvedValue('https://restaurant.s3.amazonaws.com/menu/r1/mi1/abc.png'),
}));

const mockedGetSignedUrl = vi.mocked(getSignedUrl);

function makePrisma() {
  return {
    menuItem: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    category: {
      findMany: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  } as any;
}

describe('MenuService', () => {
  let service: MenuService;
  let prisma: ReturnType<typeof makePrisma>;

  beforeEach(() => {
    prisma = makePrisma();
    mockedGetSignedUrl.mockClear();
    service = new MenuService(prisma as any, { send: vi.fn() } as any, { get: () => 'restaurant' } as any);
  });

  describe('createUploadUrl', () => {
    it('returns a presigned PUT url for a tenant menu item image', async () => {
      prisma.menuItem.findFirst.mockResolvedValue({ id: 'mi1', restaurantId: 'r1' });

      const res = await service.createUploadUrl('r1', 'mi1', 'image/png');

      expect(prisma.menuItem.findFirst).toHaveBeenCalledWith({
        where: { id: 'mi1', restaurantId: 'r1' },
      });
      expect(mockedGetSignedUrl).toHaveBeenCalledTimes(1);
      expect(res.uploadUrl).toBe('https://restaurant.s3.amazonaws.com/menu/r1/mi1/abc.png');
      expect(res.key).toContain(`menu/r1/mi1/`);
      expect(res.expiresIn).toBe(300);
    });

    it('throws NotFound when the menu item is not found in the tenant', async () => {
      prisma.menuItem.findFirst.mockResolvedValue(null);

      await expect(service.createUploadUrl('r1', 'missing', 'image/png')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(mockedGetSignedUrl).not.toHaveBeenCalled();
    });
  });
});
